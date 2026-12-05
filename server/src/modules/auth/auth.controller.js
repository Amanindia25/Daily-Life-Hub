import { authService } from './auth.service.js';

/** HTTP handlers for /api/auth. */
export const authController = {
  signUp: async (req, res) => res.status(201).json(await authService.signUp(req.body ?? {})),
  signIn: async (req, res) => res.json(await authService.signIn(req.body ?? {})),
  google: async (req, res) => {
    const { created, ...result } = await authService.signInWithGoogle(req.body ?? {});
    res.status(created ? 201 : 200).json(result);
  },
  signOut: async (req, res) => {
    await authService.signOut(req.token);
    res.sendStatus(204);
  },
  me: (req, res) => res.json(req.user),
};
