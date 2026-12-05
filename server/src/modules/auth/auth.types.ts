/** Auth module data types. */

/** Stored in the "users" collection. */
export interface User {
  id: string;
  /** lower-case, unique */
  email: string;
  name: string;
  /** "scrypt$<salt hex>$<hash hex>", never returned by the API; null for Google-only accounts */
  passwordHash: string | null;
  /** Google account id ("sub"), set once the user signs in with Google */
  googleId?: string;
  /** profile picture URL from Google */
  photo?: string;
  createdAt: string;
}

/** What the API returns. Mirrored as `User` in the client's auth.types.ts. */
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  photo?: string;
  createdAt: string;
}

/** Stored in the "sessions" collection. */
export interface Session {
  /** SHA-256 of the token (the token itself is never stored) */
  id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

/** Response of sign up / sign in. */
export interface AuthResult {
  /** send as "Authorization: Bearer <token>" */
  token: string;
  user: PublicUser;
}
