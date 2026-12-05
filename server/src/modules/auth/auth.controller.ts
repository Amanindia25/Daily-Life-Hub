import type { Request, Response } from 'express';
import { currentToken, currentUser } from '../../middleware/requireAuth.js';
import { authService } from './auth.service.js';

/** HTTP handlers for /api/auth. */
export const authController = {
  signUp: async (req: Request, res: Response) => res.status(201).json(await authService.signUp(req.body ?? {})),
  signIn: async (req: Request, res: Response) => res.json(await authService.signIn(req.body ?? {})),
  google: async (req: Request, res: Response) => {
    const { created, ...result } = await authService.signInWithGoogle(req.body ?? {});
    res.status(created ? 201 : 200).json(result);
  },
  signOut: async (req: Request, res: Response) => {
    await authService.signOut(currentToken(req));
    res.sendStatus(204);
  },
  me: (req: Request, res: Response) => res.json(currentUser(req)),
};
