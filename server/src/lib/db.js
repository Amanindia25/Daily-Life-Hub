import { env } from '../config/env.js';
import { createFileStore } from './fileStore.js';
import { createMongoStore } from './mongoStore.js';

let store = null;

/**
 * Connect to MongoDB when MONGODB_URI is set, otherwise use JSON files.
 * @param {string[]} collections  every collection used by the modules
 * @param {Record<string, string[]>} indexes  extra unique fields, e.g. { users: ['email'] }
 */
export async function connectDb(collections, indexes = {}) {
  if (env.mongodbUri) {
    store = await createMongoStore(env.mongodbUri, env.mongodbDb, collections, indexes);
    console.log(`Connected to MongoDB database "${env.mongodbDb}"`);
  } else {
    store = createFileStore(env.dataDir);
    console.log(`MONGODB_URI not set: storing data in JSON files in ${env.dataDir}`);
  }
  return store;
}

/** The active store. Module services call this on every request. */
export function db() {
  if (!store) throw new Error('Database not connected: call connectDb() first');
  return store;
}

export async function disconnectDb() {
  await store?.close();
  store = null;
}
