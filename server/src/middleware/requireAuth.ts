import type { NextFunction, Request, Response } from 'express';
import { authService } from '../modules/auth/auth.service.js';
import type { PublicUser } from '../modules/auth/auth.types.js';
import { unauthorized } from '../utils/httpError.js';

/**
 * Requires "Authorization: Bearer <token>". Sets req.user (PublicUser) and
 * req.token, or responds 401.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();
  const user = await authService.authenticate(token);
  if (!user) throw unauthorized('Session expired, please sign in again');
  req.user = user;
  req.token = token;
  next();
}

/** The signed-in user of a request behind requireAuth (401 if there is none). */
export function currentUser(req: Request): PublicUser {
  if (!req.user) throw unauthorized();
  return req.user;
}

/** The bearer token of a request behind requireAuth (401 if there is none). */
export function currentToken(req: Request): string {
  if (!req.token) throw unauthorized();
  return req.token;
}
