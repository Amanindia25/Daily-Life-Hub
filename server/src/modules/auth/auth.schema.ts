import type { Schema } from '../../lib/validate.js';

/** Validation rules for auth requests (see auth.types.ts). */
export const signUpSchema = {
  name: { type: 'string', nullable: true },
  email: { type: 'string', required: true },
  password: { type: 'string', required: true },
} satisfies Schema;

export const signInSchema = {
  email: { type: 'string', required: true },
  password: { type: 'string', required: true },
} satisfies Schema;

export const googleSignInSchema = {
  idToken: { type: 'string', required: true },
} satisfies Schema;

export const PASSWORD_MIN_LENGTH = 8;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
