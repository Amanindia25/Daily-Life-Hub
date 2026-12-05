import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { authController } from './auth.controller.js';

/**
 * POST /api/auth/signup    { name?, email, password } -> { token, user }
 * POST /api/auth/signin    { email, password }        -> { token, user }
 * POST /api/auth/google    { idToken }                -> { token, user }  (sign in or sign up with Google)
 * POST /api/auth/signout   (signed in)                -> 204
 * GET  /api/auth/me        (signed in)                -> user
 */
export const authRoutes = Router();
authRoutes.post('/signup', authController.signUp);
authRoutes.post('/signin', authController.signIn);
authRoutes.post('/google', authController.google);
authRoutes.post('/signout', requireAuth, authController.signOut);
authRoutes.get('/me', requireAuth, authController.me);
