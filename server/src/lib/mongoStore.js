import { MongoClient } from 'mongodb';

/**
 * MongoDB-backed store (same interface as fileStore.js). Each collection holds
 * one document per item. `_owner` is the scope (user id, or GLOBAL_SCOPE), so
 * each user only ever reads and writes their own documents. Mongo's `_id`,
 * `_owner` and `_pos` (list order) are never returned to callers.
 *
 * `indexes` lists extra unique fields per collection, e.g. { users: ['email'] }.
 */
export async function createMongoStore(uri, dbName, collections, indexes = {}) {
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

  const col = (name) => db.collection(name);
  const hide = { projection: { _id: 0, _owner: 0, _pos: 0 } };

  async function nextPos(name, scope) {
    const last = await col(name).findOne(
      { _owner: scope },
      { sort: { _pos: -1 }, projection: { _pos: 1 } }
    );
    return (last?._pos ?? -1) + 1;
  }

  return {
    kind: 'mongodb',

    list: (name, scope) => col(name).find({ _owner: scope }, hide).sort({ _pos: 1 }).toArray(),

    async replaceAll(name, scope, items) {
      const ids = items.map((item) => item.id);
      // Upsert every item, then drop the ones no longer in the list. Done in
      // this order so a failure part-way never loses data.
      if (items.length > 0) {
        await col(name).bulkWrite(
          items.map((item, index) => ({
            replaceOne: {
              filter: { _owner: scope, id: item.id },
              replacement: { ...stripInternal(item), _owner: scope, _pos: index },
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
          _owner: scope,
          _pos: await nextPos(name, scope),
        });
        return item;
      } catch (error) {
        if (error.code === 11000) return null; // duplicate id (or unique field)
        throw error;
      }
    },

    get: (name, scope, id) => col(name).findOne({ _owner: scope, id }, hide),

    findOne: (name, scope, field, value) =>
      col(name).findOne({ _owner: scope, [field]: value }, hide),

    patch: (name, scope, id, changes) =>
      col(name).findOneAndUpdate(
        { _owner: scope, id },
        { $set: { ...stripInternal(changes), id } },
        { ...hide, returnDocument: 'after' }
      ),

    async remove(name, scope, id) {
      const result = await col(name).deleteOne({ _owner: scope, id });
      return result.deletedCount > 0;
    },

    close: () => client.close(),
  };
}

// Never let a client write the internal fields.
function stripInternal(item) {
  // eslint-disable-next-line no-unused-vars
  const { _id, _owner, _pos, ...rest } = item;
  return rest;
}
