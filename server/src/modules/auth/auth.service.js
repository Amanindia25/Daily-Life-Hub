import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { env } from '../../config/env.js';
import { db } from '../../lib/db.js';
import { GLOBAL_SCOPE } from '../../lib/fileStore.js';
import { assertValid } from '../../lib/validate.js';
import { HttpError, badRequest, conflict, unauthorized } from '../../utils/httpError.js';
import { EMAIL_PATTERN, PASSWORD_MIN_LENGTH, googleSignInSchema, signInSchema, signUpSchema } from './auth.schema.js';

const scryptAsync = promisify(scrypt);
const USERS = 'users';
const SESSIONS = 'sessions';
const SESSION_DAYS = 30;

export const AUTH_COLLECTIONS = [USERS, SESSIONS];
export const AUTH_INDEXES = { [USERS]: ['email'] };

const normalizeEmail = (email) => email.trim().toLowerCase();
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored ?? '').split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected);
}

/** @returns {import('./auth.types.js').PublicUser} */
function toPublic(user) {
  const { id, email, name, photo, createdAt } = user;
  return { id, email, name, ...(photo ? { photo } : {}), createdAt };
}

async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  await db().insert(SESSIONS, GLOBAL_SCOPE, {
    id: hashToken(token),
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  });
  return token;
}

/**
 * Checks a Google ID token with Google and returns its claims. The token must
 * be issued for one of our OAuth clients (GOOGLE_CLIENT_IDS) to a verified email.
 */
async function verifyGoogleIdToken(idToken) {
  if (env.googleClientIds.length === 0) {
    throw new HttpError(503, 'Google sign-in is not set up on the server (GOOGLE_CLIENT_IDS)');
  }
  let response;
  try {
    response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new HttpError(502, 'Could not reach Google, please try again');
  }
  const claims = response.ok ? await response.json().catch(() => null) : null;
  const valid =
    claims &&
    env.googleClientIds.includes(claims.aud) &&
    ['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) &&
    Number(claims.exp) * 1000 > Date.now() &&
    (claims.email_verified === true || claims.email_verified === 'true') &&
    typeof claims.email === 'string' &&
    typeof claims.sub === 'string';
  if (!valid) throw unauthorized('Google sign-in failed, please try again');
  return claims;
}

// Same work for unknown emails as for wrong passwords, so timing doesn't reveal which.
const DUMMY_HASH = await hashPassword('dummy-password');

export const authService = {
  /** @returns {Promise<import('./auth.types.js').AuthResult>} */
  async signUp(data) {
    assertValid(signUpSchema, data);
    const email = normalizeEmail(data.email);
    if (!EMAIL_PATTERN.test(email)) throw badRequest('Enter a valid email address');
    if (data.password.length < PASSWORD_MIN_LENGTH) {
      throw badRequest(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`);
    }
    if (await db().findOne(USERS, GLOBAL_SCOPE, 'email', email)) {
      throw conflict('An account with this email already exists');
    }
    const user = {
      id: randomUUID(),
      email,
      name: (data.name ?? '').trim(),
      passwordHash: await hashPassword(data.password),
      createdAt: new Date().toISOString(),
    };
    // insert() returns null if the email was taken by a concurrent sign-up (unique index).
    if (!(await db().insert(USERS, GLOBAL_SCOPE, user))) {
      throw conflict('An account with this email already exists');
    }
    return { token: await createSession(user.id), user: toPublic(user) };
  },

  /** @returns {Promise<import('./auth.types.js').AuthResult>} */
  async signIn(data) {
    assertValid(signInSchema, data);
    const user = await db().findOne(USERS, GLOBAL_SCOPE, 'email', normalizeEmail(data.email));
    const ok = await verifyPassword(data.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw unauthorized('Incorrect email or password');
    return { token: await createSession(user.id), user: toPublic(user) };
  },

  /**
   * Sign in or sign up with a Google ID token. A new email creates an account;
   * an existing account with the same (Google-verified) email is linked to Google.
   * @returns {Promise<import('./auth.types.js').AuthResult & { created: boolean }>}
   */
  async signInWithGoogle(data) {
    assertValid(googleSignInSchema, data);
    const claims = await verifyGoogleIdToken(data.idToken);
    const email = normalizeEmail(claims.email);
    const photo = typeof claims.picture === 'string' ? claims.picture : undefined;

    let user = await db().findOne(USERS, GLOBAL_SCOPE, 'email', email);
    let created = false;
    if (user) {
      if (user.googleId && user.googleId !== claims.sub) throw unauthorized('Google sign-in failed, please try again');
      if (!user.googleId || (photo && user.photo !== photo)) {
        user = await db().patch(USERS, GLOBAL_SCOPE, user.id, {
          googleId: claims.sub,
          ...(photo ? { photo } : {}),
          ...(user.name ? {} : { name: (claims.name ?? '').trim() }),
        });
      }
    } else {
      user = await db().insert(USERS, GLOBAL_SCOPE, {
        id: randomUUID(),
        email,
        name: (claims.name ?? '').trim(),
        passwordHash: null,
        googleId: claims.sub,
        ...(photo ? { photo } : {}),
        createdAt: new Date().toISOString(),
      });
      created = Boolean(user);
      // Lost a race with a concurrent sign-up for the same email: use that account.
      if (!user) user = await db().findOne(USERS, GLOBAL_SCOPE, 'email', email);
      if (!user) throw conflict('Please try again');
    }
    return { token: await createSession(user.id), user: toPublic(user), created };
  },

  async signOut(token) {
    await db().remove(SESSIONS, GLOBAL_SCOPE, hashToken(token));
  },

  /** The user a token belongs to, or null if it is unknown or expired. */
  async authenticate(token) {
    const id = hashToken(token);
    const session = await db().get(SESSIONS, GLOBAL_SCOPE, id);
    if (!session) return null;
    if (new Date(session.expiresAt) <= new Date()) {
      await db().remove(SESSIONS, GLOBAL_SCOPE, id);
      return null;
    }
    const user = await db().get(USERS, GLOBAL_SCOPE, session.userId);
    return user ? toPublic(user) : null;
  },
};
