import { MongoClient } from 'mongodb';
import type { StoredItem, Store } from './fileStore.js';

/** A document as saved in Mongo: the item plus the internal fields. */
interface MongoDoc {
  id: string;
  _owner: string;
  _pos: number;
  [field: string]: unknown;
}

/**
 * MongoDB-backed store (same interface as fileStore.ts). Each collection holds
 * one document per item. `_owner` is the scope (user id, or GLOBAL_SCOPE), so
 * each user only ever reads and writes their own documents. Mongo's `_id`,
 * `_owner` and `_pos` (list order) are never returned to callers.
 *
 * `indexes` lists extra unique fields per collection, e.g. { users: ['email'] }.
 */
export async function createMongoStore(
  uri: string,
  dbName: string,
  collections: string[],
  indexes: Record<string, string[]> = {}
): Promise<Store> {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);

  await Promise.all(
    collections.map(async (name) => {
      const c = db.collection(name);
      // Older versions used a global unique `id` index; ids are now unique per owner.
      await c.dropIndex('id_1').catch(() => {});
      await c.createIndex({ _owner: 1, id: 1 }, { unique: true });
      await c.createIndex({ _owner: 1, _pos: 1 });
      for (const field of indexes[name] ?? []) {
        await c.createIndex({ _owner: 1, [field]: 1 }, { unique: true });
      }
    })
  );

  const col = (name: string) => db.collection<MongoDoc>(name);
  const hide = { projection: { _id: 0, _owner: 0, _pos: 0 } };

  async function nextPos(name: string, scope: string): Promise<number> {
    const last = await col(name).findOne(
      { _owner: scope },
      { sort: { _pos: -1 }, projection: { _pos: 1 } }
    );
    return (last?._pos ?? -1) + 1;
  }

  // Documents are read with `hide`, so what comes back is the item as the
  // caller stored it: the casts to `T` below rely on that.
  return {
    kind: 'mongodb',

    list: async <T extends StoredItem>(name: string, scope: string) =>
      (await col(name).find({ _owner: scope }, hide).sort({ _pos: 1 }).toArray()) as StoredItem[] as T[],

    async replaceAll(name, scope, items) {
      const ids = items.map((item) => item.id);
      // Upsert every item, then drop the ones no longer in the list. Done in
      // this order so a failure part-way never loses data.
      if (items.length > 0) {
        await col(name).bulkWrite(
          items.map((item, index) => ({
            replaceOne: {
              filter: { _owner: scope, id: item.id },
              replacement: { ...stripInternal(item), id: item.id, _owner: scope, _pos: index },
              upsert: true,
            },
          })),
          { ordered: false }
        );
      }
      await col(name).deleteMany({ _owner: scope, id: { $nin: ids } });
    },

    async insert(name, scope, item) {
      try {
        await col(name).insertOne({
          ...stripInternal(item),
          id: item.id,
          _owner: scope,
          _pos: await nextPos(name, scope),
        });
        return item;
      } catch (error) {
        // duplicate id (or unique field)
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) return null;
        throw error;
      }
    },

    get: async <T extends StoredItem>(name: string, scope: string, id: string) =>
      (await col(name).findOne({ _owner: scope, id }, hide)) as T | null,

    findOne: async <T extends StoredItem>(name: string, scope: string, field: string, value: unknown) =>
      (await col(name).findOne({ _owner: scope, [field]: value }, hide)) as T | null,

    patch: async <T extends StoredItem>(name: string, scope: string, id: string, changes: Record<string, unknown>) =>
      (await col(name).findOneAndUpdate(
        { _owner: scope, id },
        { $set: { ...stripInternal(changes), id } },
        { ...hide, returnDocument: 'after' }
      )) as T | null,

    async remove(name, scope, id) {
      const result = await col(name).deleteOne({ _owner: scope, id });
      return result.deletedCount > 0;
    },

    close: () => client.close(),
  };
}

// Never let a client write the internal fields.
function stripInternal(item: Record<string, unknown>): Record<string, unknown> {
  // eslint-disable-next-line no-unused-vars
  const { _id, _owner, _pos, ...rest } = item;
  return rest;
}
