/** Auth module data types (mirror of server/src/modules/auth/auth.types.ts). */

export interface User {
  id: string;
  email: string;
  name: string;
  /** profile picture (Google accounts) */
  photo?: string;
  createdAt: string;
}

/** Saved in secure storage while signed in. */
export interface Session {
  /** sent as "Authorization: Bearer <token>" */
  token: string;
  user: User;
}

/** Response of sign up / sign in / Google sign-in. */
export interface AuthResult {
  token: string;
  user: User;
}
