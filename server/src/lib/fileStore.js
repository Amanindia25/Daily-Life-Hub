import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Every store implements the same interface. `scope` keeps data apart:
 * it is the user's id for app data, or GLOBAL_SCOPE for users/sessions.
 *   list(name, scope)                       -> items[]
 *   replaceAll(name, scope, items)          -> void
 *   insert(name, scope, item)               -> item, or null if the id already exists
 *   get(name, scope, id)                    -> item | null
 *   findOne(name, scope, field, value)      -> item | null
 *   patch(name, scope, id, changes)         -> updated item | null
 *   remove(name, scope, id)                 -> boolean
 *   close()                                 -> void
 */
export const GLOBAL_SCOPE = '_global';

/**
 * File-backed store: `<dataDir>/<scope>/<name>.json`, one JSON array each.
 * Used for local development when no MONGODB_URI is configured.
 */
export function createFileStore(dataDir) {
  // Writes to one file run one after another so they never interleave.
  const queues = new Map();

  function fileFor(name, scope) {
    if (!/^[\w-]+$/.test(scope)) throw new Error(`Invalid scope "${scope}"`);
    return path.join(dataDir, scope, `${name}.json`);
  }

  async function read(name, scope) {
    try {
      const parsed = JSON.parse(await readFile(fileFor(name, scope), 'utf8'));
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }

  async function write(name, scope, items) {
    const target = fileFor(name, scope);
    await mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(items, null, 2));
    await rename(tmp, target); // atomic replace
  }

  /** Run `fn(items)` against one file; a returned `items` is saved. */
  function update(name, scope, fn) {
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

  return {
    kind: 'file',
    list: read,
    replaceAll: (name, scope, items) => update(name, scope, () => ({ items, value: undefined })),
    insert: (name, scope, item) =>
      update(name, scope, (items) =>
        items.some((i) => i.id === item.id)
          ? { value: null }
          : { items: [...items, item], value: item }
      ),
    get: async (name, scope, id) => (await read(name, scope)).find((i) => i.id === id) ?? null,
    findOne: async (name, scope, field, value) =>
      (await read(name, scope)).find((i) => i[field] === value) ?? null,
    patch: (name, scope, id, changes) =>
      update(name, scope, (items) => {
        const index = items.findIndex((i) => i.id === id);
        if (index === -1) return { value: null };
        const item = { ...items[index], ...changes, id };
        return { items: items.with(index, item), value: item };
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
