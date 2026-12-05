import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { db } from './db.js';
import type { StoredItem } from './fileStore.js';
import { currentUser, requireAuth } from '../middleware/requireAuth.js';
import { assertValid } from './validate.js';
import type { Schema } from './validate.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';

/**
 * Building blocks shared by every module. A module's service, controller and
 * routes files call these and add anything specific to that module.
 */

export interface CrudServiceOptions {
  collection: string;
  schema: Schema;
  label?: string;
}

/** What createCrudService returns; `T` is the collection's item type. */
export interface CrudService<T extends StoredItem> {
  collection: string;
  list(userId: string): Promise<T[]>;
  /** Replace the whole list (the mobile app syncs its local copy this way). */
  replaceAll(userId: string, items: unknown): Promise<T[]>;
  create(userId: string, data: unknown): Promise<T>;
  getById(userId: string, id: string): Promise<T>;
  update(userId: string, id: string, changes: unknown): Promise<T>;
  remove(userId: string, id: string): Promise<void>;
}

/**
 * An Express handler; Express 5 forwards thrown (or rejected) errors.
 * Route params (`:id`) are plain strings.
 */
export type Handler = (req: Request<Record<string, string>>, res: Response) => unknown;

export interface CrudController {
  list: Handler;
  replaceAll: Handler;
  create: Handler;
  getById: Handler;
  update: Handler;
  remove: Handler;
}

function hasStringId(item: unknown): item is StoredItem {
  return typeof item === 'object' && item !== null && 'id' in item && typeof item.id === 'string';
}

/**
 * Data access + validation for one collection. Every method takes the
 * signed-in user's id first, so a user only sees their own data.
 */
export function createCrudService<T extends StoredItem>({ collection, schema, label = 'Item' }: CrudServiceOptions): CrudService<T> {
  return {
    collection,

    list: (userId) => db().list<T>(collection, userId),

    async replaceAll(userId, items) {
      if (!Array.isArray(items)) throw badRequest('Body must be a JSON array');
      const list: unknown[] = items;
      list.forEach((item, i) => {
        if (!hasStringId(item)) throw badRequest(`Item ${i} needs a string "id"`);
        assertValid(schema, item, { path: `[${i}]` });
      });
      // Every item was checked above.
      const valid = list as T[];
      if (new Set(valid.map((i) => i.id)).size !== valid.length) {
        throw badRequest('Item ids must be unique');
      }
      await db().replaceAll(collection, userId, valid);
      return valid;
    },

    async create(userId, data) {
      assertValid(schema, data);
      const now = new Date().toISOString();
      // Validated against the module's schema above.
      const item = { id: randomUUID(), createdAt: now, updatedAt: now, ...data } as StoredItem as T;
      const created = await db().insert(collection, userId, item);
      if (!created) throw conflict(`${label} "${item.id}" already exists`);
      return created;
    },

    async getById(userId, id) {
      const item = await db().get<T>(collection, userId, id);
      if (!item) throw notFound(`${label} not found`);
      return item;
    },

    async update(userId, id, changes) {
      assertValid(schema, changes, { partial: true });
      const updated = await db().patch<T>(collection, userId, id, {
        ...changes,
        updatedAt: new Date().toISOString(),
      });
      if (!updated) throw notFound(`${label} not found`);
      return updated;
    },

    async remove(userId, id) {
      if (!(await db().remove(collection, userId, id))) throw notFound(`${label} not found`);
    },
  };
}

/**
 * HTTP handlers that call a service. Express 5 forwards thrown errors.
 * `req.user` is set by the requireAuth middleware.
 */
export function createCrudController<T extends StoredItem>(service: CrudService<T>): CrudController {
  return {
    list: async (req, res) => res.json(await service.list(currentUser(req).id)),
    replaceAll: async (req, res) => res.json(await service.replaceAll(currentUser(req).id, req.body)),
    create: async (req, res) => res.status(201).json(await service.create(currentUser(req).id, req.body)),
    getById: async (req, res) => res.json(await service.getById(currentUser(req).id, req.params.id)),
    update: async (req, res) => res.json(await service.update(currentUser(req).id, req.params.id, req.body)),
    remove: async (req, res) => {
      await service.remove(currentUser(req).id, req.params.id);
      res.sendStatus(204);
    },
  };
}

/** Standard REST routes for a controller. All require a signed-in user. */
export function createCrudRouter(controller: CrudController): Router {
  const router = Router();
  router.use(requireAuth);
  router.get('/', controller.list);
  router.put('/', controller.replaceAll);
  router.post('/', controller.create);
  router.get('/:id', controller.getById);
  router.patch('/:id', controller.update);
  router.delete('/:id', controller.remove);
  return router;
}
