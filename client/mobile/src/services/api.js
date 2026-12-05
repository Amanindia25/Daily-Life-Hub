/**
 * Client for the Daily Life Hub backend (see /server).
 *
 * Set EXPO_PUBLIC_API_URL (e.g. in client/mobile/.env) to enable sign-in,
 * for example: EXPO_PUBLIC_API_URL=http://192.168.1.10:4000
 * Without it the app works as a guest only, fully offline.
 */
const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');
const TIMEOUT_MS = 10000;

export const isApiEnabled = API_URL.length > 0;

/** Error from the API. `status` is the HTTP status (0 = network error / timeout). */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  if (!isApiEnabled) throw new ApiError('Server is not configured', 0);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet connection.', 0);
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status);
  }
  return data;
}

// --- Auth ---
export const signUpRequest = (name, email, password) =>
  request('/api/auth/signup', { method: 'POST', body: { name, email, password } });
export const signInRequest = (email, password) =>
  request('/api/auth/signin', { method: 'POST', body: { email, password } });
export const googleSignInRequest = (idToken) =>
  request('/api/auth/google', { method: 'POST', body: { idToken } });
export const signOutRequest = (token) => request('/api/auth/signout', { method: 'POST', token });
export const fetchMe = (token) => request('/api/auth/me', { token });

// --- Module data (the signed-in user's own) ---
export const fetchCollection = (name, token) => request(`/api/${name}`, { token });
export const replaceCollection = (name, items, token) =>
  request(`/api/${name}`, { method: 'PUT', body: items, token });
