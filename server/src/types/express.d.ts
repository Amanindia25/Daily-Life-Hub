import type { PublicUser } from '../modules/auth/auth.types.js';

// Fields set on the request by middleware/requireAuth.ts.
declare global {
  namespace Express {
    interface Request {
      /** The signed-in user (set by requireAuth). */
      user?: PublicUser;
      /** The bearer token of the request (set by requireAuth). */
      token?: string;
    }
  }
}

export {};
