/** Validation rules for auth requests (see auth.types.js). */
export const signUpSchema = {
  name: { type: 'string', nullable: true },
  email: { type: 'string', required: true },
  password: { type: 'string', required: true },
};

export const signInSchema = {
  email: { type: 'string', required: true },
  password: { type: 'string', required: true },
};

export const googleSignInSchema = {
  idToken: { type: 'string', required: true },
};

export const PASSWORD_MIN_LENGTH = 8;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
