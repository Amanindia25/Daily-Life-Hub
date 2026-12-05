import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { db } from './db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { assertValid } from './validate.js';
import { badRequest, conflict, notFound } from '../utils/httpError.js';

/**
 * Building blocks shared by every module. A module's service, controller and
 * routes files call these and add anything specific to that module.
 */

/**
 * Data access + validation for one collection. Every method takes the
 * signed-in user's id first, so a user only sees their own data.
 */
export function createCrudService({ collection, schema, label = 'Item' }) {
  return {
    collection,

    list: (userId) => db().list(collection, userId),

    /** Replace the whole list (the mobile app syncs its local copy this way). */
    async replaceAll(userId, items) {
      if (!Array.isArray(items)) throw badRequest('Body must be a JSON array');
      items.forEach((item, i) => {
        if (typeof item?.id !== 'string') throw badRequest(`Item ${i} needs a string "id"`);
        assertValid(schema, item, { path: `[${i}]` });
      });
      if (new Set(items.map((i) => i.id)).size !== items.length) {
        throw badRequest('Item ids must be unique');
      }
      await db().replaceAll(collection, userId, items);
      return items;
    },

    async create(userId, data) {
      assertValid(schema, data);
      const now = new Date().toISOString();
      const item = { id: randomUUID(), createdAt: now, updatedAt: now, ...data };
      const created = await db().insert(collection, userId, item);
      if (!created) throw conflict(`${label} "${item.id}" already exists`);
      return created;
    },

    async getById(userId, id) {
      const item = await db().get(collection, userId, id);
      if (!item) throw notFound(`${label} not found`);
      return item;
    },

    async update(userId, id, changes) {
      assertValid(schema, changes, { partial: true });
      const updated = await db().patch(collection, userId, id, {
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
export function createCrudController(service) {
  return {
    list: async (req, res) => res.json(await service.list(req.user.id)),
    replaceAll: async (req, res) => res.json(await service.replaceAll(req.user.id, req.body)),
    create: async (req, res) => res.status(201).json(await service.create(req.user.id, req.body)),
    getById: async (req, res) => res.json(await service.getById(req.user.id, req.params.id)),
    update: async (req, res) => res.json(await service.update(req.user.id, req.params.id, req.body)),
    remove: async (req, res) => {
      await service.remove(req.user.id, req.params.id);
      res.sendStatus(204);
    },
  };
}

/** Standard REST routes for a controller. All require a signed-in user. */
export function createCrudRouter(controller) {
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
