import { authService } from '../modules/auth/auth.service.js';
import { unauthorized } from '../utils/httpError.js';

/**
 * Requires "Authorization: Bearer <token>". Sets req.user (PublicUser) and
 * req.token, or responds 401.
 */
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();
  const user = await authService.authenticate(token);
  if (!user) throw unauthorized('Session expired, please sign in again');
  req.user = user;
  req.token = token;
  next();
}
