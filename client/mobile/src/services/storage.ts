import { Directory, File, Paths } from 'expo-file-system';
import { fetchCollection, replaceCollection } from './api';
import { getSession } from './session';
import type { Session } from '../modules/auth/auth.types';

/**
 * A tiny JSON-file store per module, in the app's document directory.
 *
 * Guest (not signed in): `<documents>/<name>.json`, exactly as before sign-in
 *   existed. Nothing is sent to the server.
 * Signed in: `<documents>/users/<userId>/<name>.json`, kept in sync with that
 *   user's data on the server:
 *   - every save is written locally first, then pushed to the server;
 *   - if a push fails (offline), a `<name>.unsynced` marker is left and the
 *     local copy is pushed on the next load;
 *   - otherwise each load takes the server's copy (so other devices' changes
 *     show up);
 *   - the very first time an account is used on a device and the server has
 *     nothing yet, it starts from this device's guest data.
 *
 * The account is fixed when `load()` runs; the app remounts its screens when
 * the account changes, so every store is loaded again for the new account.
 */

/** A module's local JSON file (array of T), synced with the server while signed in. */
export interface JsonStore<T> {
  load(): Promise<T[]>;
  save(data: T[]): Promise<void>;
}

/** The account (and its files) a store is bound to. */
interface Binding {
  session: Session | null;
  file: File;
  unsynced: File;
  /** JSON of what the server is known to have */
  lastSynced: string | null;
  /** signed in but server data could not be fetched yet */
  provisional: boolean;
}

function accountDir(session: Session | null): Directory {
  if (!session) return Paths.document;
  const dir = new Directory(Paths.document, 'users', session.user.id);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

async function readJson<T>(file: File): Promise<T[] | null> {
  if (!file.exists) return null;
  const parsed: unknown = JSON.parse((await file.text()) || '[]');
  // The file is only ever written by this store, so its items are trusted to be T.
  return Array.isArray(parsed) ? (parsed as T[]) : [];
}

async function writeJson<T>(file: File, data: readonly T[]): Promise<void> {
  if (!file.exists) file.create({ intermediates: true });
  await file.write(JSON.stringify(data, null, 2));
}

function setMarker(file: File, on: boolean): void {
  try {
    if (on && !file.exists) file.create({ intermediates: true });
    if (!on && file.exists) file.delete();
  } catch (error) {
    console.warn('Could not update sync marker:', error);
  }
}

/** `error.message` of a caught value, like the JS original logged. */
function messageOf(error: unknown): unknown {
  return error instanceof Error ? error.message : error;
}

export function createJsonStore<T>(filename: string, seed: T[] = []): JsonStore<T> {
  const collection = filename.replace(/\.json$/, '');
  let bound: Binding | null = null; // the account this store was last loaded for
  let pending: { b: Binding; session: Session; data: T[] } | null = null; // latest data waiting to be pushed
  let pushing = false;

  function bind(): Binding {
    const session = getSession();
    const dir = accountDir(session);
    bound = {
      session,
      file: new File(dir, filename),
      unsynced: new File(dir, `${collection}.unsynced`),
      lastSynced: null, // JSON of what the server is known to have
      provisional: false, // signed in but server data could not be fetched yet
    };
    return bound;
  }

  /** Push to the server one request at a time, always sending the newest data. */
  function schedulePush(b: Binding, data: T[]): void {
    if (!b.session || b.provisional) return;
    setMarker(b.unsynced, true);
    pending = { b, session: b.session, data };
    if (pushing) return;
    pushing = true;
    (async () => {
      while (pending) {
        const job: { b: Binding; session: Session; data: T[] } = pending;
        pending = null;
        try {
          await replaceCollection(collection, job.data, job.session.token);
          job.b.lastSynced = JSON.stringify(job.data);
          if (!pending) setMarker(job.b.unsynced, false);
        } catch (error) {
          console.warn(`Could not sync ${collection}, will retry later:`, messageOf(error));
        }
      }
      pushing = false;
    })();
  }

  async function save(data: T[]): Promise<void> {
    const b = bound ?? bind();
    try {
      await writeJson(b.file, data);
    } catch (error) {
      console.warn(`Failed to save ${filename}:`, error);
    }
    if (b.session && JSON.stringify(data) !== b.lastSynced) schedulePush(b, data);
  }

  async function load(): Promise<T[]> {
    const b = bind();
    try {
      const local = await readJson<T>(b.file);

      if (!b.session) {
        if (local !== null) return local;
        await writeJson(b.file, seed);
        return seed;
      }

      // Changes made offline that never reached the server: local wins.
      if (local !== null && b.unsynced.exists) {
        schedulePush(b, local);
        return local;
      }

      let remote: T[];
      try {
        remote = await fetchCollection<T>(collection, b.session.token);
      } catch (error) {
        console.warn(`Could not fetch ${collection} from server:`, messageOf(error));
        if (local !== null) return local;
        // First use of this account here and we're offline: don't push
        // anything until the server's data has been fetched once.
        b.provisional = true;
        return [];
      }

      if (remote.length > 0 || local !== null) {
        await writeJson(b.file, remote);
        b.lastSynced = JSON.stringify(remote);
        return remote;
      }

      // New account on this device and nothing on the server: start from
      // this device's guest data (guest data itself is left unchanged).
      const guest = await readJson<T>(new File(Paths.document, filename));
      const initial = guest ?? seed;
      await writeJson(b.file, initial);
      schedulePush(b, initial);
      return initial;
    } catch (error) {
      console.warn(`Failed to load ${filename}, using seed data:`, error);
      return seed;
    }
  }

  return { load, save };
}
