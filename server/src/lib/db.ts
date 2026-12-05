import { env } from '../config/env.js';
import { createFileStore } from './fileStore.js';
import type { Store } from './fileStore.js';
import { createMongoStore } from './mongoStore.js';

let store: Store | null = null;

/**
 * Connect to MongoDB when MONGODB_URI is set, otherwise use JSON files.
 * @param collections  every collection used by the modules
 * @param indexes  extra unique fields, e.g. { users: ['email'] }
 */
export async function connectDb(collections: string[], indexes: Record<string, string[]> = {}): Promise<Store> {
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
export function db(): Store {
  if (!store) throw new Error('Database not connected: call connectDb() first');
  return store;
}

export async function disconnectDb(): Promise<void> {
  await store?.close();
  store = null;
}
