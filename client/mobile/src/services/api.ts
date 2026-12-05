import type { AuthResult, User } from '../modules/auth/auth.types';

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
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  /** sent as JSON */
  body?: unknown;
  /** session token, sent as "Authorization: Bearer <token>" */
  token?: string;
}

/**
 * Sends a JSON request and resolves with the parsed response body, typed as T
 * (the server's response shape is trusted, not validated).
 */
async function request<T>(path: string, { method = 'GET', body, token }: RequestOptions = {}): Promise<T> {
  if (!isApiEnabled) throw new ApiError('Server is not configured', 0);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        // Skips ngrok's free-plan warning page when the API runs behind `npm run tunnel`.
        'ngrok-skip-browser-warning': '1',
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
  // 204 No Content: only used by endpoints whose callers type T as null.
  if (response.status === 204) return null as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    // 502-504 without our JSON error body come from a proxy (e.g. ngrok) while
    // the server is down or restarting.
    const fallback =
      response.status >= 502 && response.status <= 504
        ? 'The server is not responding right now. Please try again in a moment.'
        : `Request failed (${response.status})`;
    throw new ApiError(errorMessage(data) || fallback, response.status);
  }
  // The server's JSON is trusted to match the endpoint's documented shape.
  return data as T;
}

/** The `error` field of an error response body, if any. */
function errorMessage(data: unknown): string | undefined {
  if (typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string') {
    return data.error;
  }
  return undefined;
}

// --- Auth ---
export const signUpRequest = (name: string, email: string, password: string) =>
  request<AuthResult>('/api/auth/signup', { method: 'POST', body: { name, email, password } });
export const signInRequest = (email: string, password: string) =>
  request<AuthResult>('/api/auth/signin', { method: 'POST', body: { email, password } });
export const googleSignInRequest = (idToken: string) =>
  request<AuthResult>('/api/auth/google', { method: 'POST', body: { idToken } });
export const signOutRequest = (token: string) => request<null>('/api/auth/signout', { method: 'POST', token });
export const fetchMe = (token: string) => request<User>('/api/auth/me', { token });

// --- Module data (the signed-in user's own) ---
export const fetchCollection = <T>(name: string, token: string) => request<T[]>(`/api/${name}`, { token });
export const replaceCollection = <T>(name: string, items: readonly T[], token: string) =>
  request<T[]>(`/api/${name}`, { method: 'PUT', body: items, token });
