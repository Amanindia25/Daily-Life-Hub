import { Directory, File, Paths } from 'expo-file-system';
import { fetchCollection, replaceCollection } from './api';
import { getSession } from './session';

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

function accountDir(session) {
  if (!session) return Paths.document;
  const dir = new Directory(Paths.document, 'users', session.user.id);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

async function readJson(file) {
  if (!file.exists) return null;
  const parsed = JSON.parse((await file.text()) || '[]');
  return Array.isArray(parsed) ? parsed : [];
}

async function writeJson(file, data) {
  if (!file.exists) file.create({ intermediates: true });
  await file.write(JSON.stringify(data, null, 2));
}

function setMarker(file, on) {
  try {
    if (on && !file.exists) file.create({ intermediates: true });
    if (!on && file.exists) file.delete();
  } catch (error) {
    console.warn('Could not update sync marker:', error);
  }
}

export function createJsonStore(filename, seed = []) {
  const collection = filename.replace(/\.json$/, '');
  let bound = null; // the account this store was last loaded for
  let pending = null; // latest data waiting to be pushed
  let pushing = false;

  function bind() {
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
  function schedulePush(b, data) {
    if (!b.session || b.provisional) return;
    setMarker(b.unsynced, true);
    pending = { b, data };
    if (pushing) return;
    pushing = true;
    (async () => {
      while (pending) {
        const job = pending;
        pending = null;
        try {
          await replaceCollection(collection, job.data, job.b.session.token);
          job.b.lastSynced = JSON.stringify(job.data);
          if (!pending) setMarker(job.b.unsynced, false);
        } catch (error) {
          console.warn(`Could not sync ${collection}, will retry later:`, error.message);
        }
      }
      pushing = false;
    })();
  }

  async function save(data) {
    const b = bound ?? bind();
    try {
      await writeJson(b.file, data);
    } catch (error) {
      console.warn(`Failed to save ${filename}:`, error);
    }
    if (b.session && JSON.stringify(data) !== b.lastSynced) schedulePush(b, data);
  }

  async function load() {
    const b = bind();
    try {
      const local = await readJson(b.file);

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

      let remote;
      try {
        remote = await fetchCollection(collection, b.session.token);
      } catch (error) {
        console.warn(`Could not fetch ${collection} from server:`, error.message);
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
      const guest = await readJson(new File(Paths.document, filename));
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
