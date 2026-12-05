import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Every stored item has a string `id`, unique within its collection and scope. */
export type StoredItem = { id: string };

/**
 * Every store implements the same interface. `scope` keeps data apart:
 * it is the user's id for app data, or GLOBAL_SCOPE for users/sessions.
 * `T` is the item type the caller stores in that collection.
 */
export interface Store {
  readonly kind: 'file' | 'mongodb';
  /** -> items[] */
  list<T extends StoredItem>(name: string, scope: string): Promise<T[]>;
  /** -> void */
  replaceAll<T extends StoredItem>(name: string, scope: string, items: T[]): Promise<void>;
  /** -> item, or null if the id already exists */
  insert<T extends StoredItem>(name: string, scope: string, item: T): Promise<T | null>;
  /** -> item | null */
  get<T extends StoredItem>(name: string, scope: string, id: string): Promise<T | null>;
  /** -> item | null */
  findOne<T extends StoredItem>(name: string, scope: string, field: string, value: unknown): Promise<T | null>;
  /** -> updated item | null */
  patch<T extends StoredItem>(name: string, scope: string, id: string, changes: Record<string, unknown>): Promise<T | null>;
  /** -> boolean */
  remove(name: string, scope: string, id: string): Promise<boolean>;
  /** -> void */
  close(): Promise<void>;
}

export const GLOBAL_SCOPE = '_global';

/** What an update callback returns: `items` to save (if any) and the call's result. */
interface UpdateResult<V> {
  items?: StoredItem[];
  value: V;
}

/**
 * File-backed store: `<dataDir>/<scope>/<name>.json`, one JSON array each.
 * Used for local development when no MONGODB_URI is configured.
 */
export function createFileStore(dataDir: string): Store {
  // Writes to one file run one after another so they never interleave.
  const queues = new Map<string, Promise<unknown>>();

  function fileFor(name: string, scope: string): string {
    if (!/^[\w-]+$/.test(scope)) throw new Error(`Invalid scope "${scope}"`);
    return path.join(dataDir, scope, `${name}.json`);
  }

  async function read(name: string, scope: string): Promise<StoredItem[]> {
    try {
      const parsed: unknown = JSON.parse(await readFile(fileFor(name, scope), 'utf8'));
      // The file only ever holds items this store wrote.
      return Array.isArray(parsed) ? (parsed as StoredItem[]) : [];
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
      throw error;
    }
  }

  async function write(name: string, scope: string, items: StoredItem[]): Promise<void> {
    const target = fileFor(name, scope);
    await mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(items, null, 2));
    await rename(tmp, target); // atomic replace
  }

  /** Run `fn(items)` against one file; a returned `items` is saved. */
  function update<V>(
    name: string,
    scope: string,
    fn: (items: StoredItem[]) => UpdateResult<V> | Promise<UpdateResult<V>>
  ): Promise<V> {
    const key = `${scope}/${name}`;
    const previous = queues.get(key) ?? Promise.resolve();
    const next = previous
      .catch(() => {})
      .then(async () => {
        const result = await fn(await read(name, scope));
        if (result.items) await write(name, scope, result.items);
        return result.value;
      });
    queues.set(key, next);
    return next;
  }

  // Items are stored as given, so reading one back as `T` gives what the caller stored.
  return {
    kind: 'file',
    list: <T extends StoredItem>(name: string, scope: string) => read(name, scope) as Promise<T[]>,
    replaceAll: (name, scope, items) => update(name, scope, () => ({ items, value: undefined })),
    insert: <T extends StoredItem>(name: string, scope: string, item: T) =>
      update<T | null>(name, scope, (items) =>
        items.some((i) => i.id === item.id)
          ? { value: null }
          : { items: [...items, item], value: item }
      ),
    get: async <T extends StoredItem>(name: string, scope: string, id: string) =>
      ((await read(name, scope)).find((i) => i.id === id) ?? null) as T | null,
    findOne: async <T extends StoredItem>(name: string, scope: string, field: string, value: unknown) =>
      ((await read(name, scope)).find((i: Record<string, unknown>) => i[field] === value) ?? null) as T | null,
    patch: <T extends StoredItem>(name: string, scope: string, id: string, changes: Record<string, unknown>) =>
      update<T | null>(name, scope, (items) => {
        const index = items.findIndex((i) => i.id === id);
        if (index === -1) return { value: null };
        const item = { ...items[index], ...changes, id };
        return { items: items.with(index, item), value: item as T };
      }),
    remove: (name, scope, id) =>
      update(name, scope, (items) => {
        const rest = items.filter((i) => i.id !== id);
        return rest.length === items.length
          ? { value: false }
          : { items: rest, value: true };
      }),
    close: async () => {},
  };
}
