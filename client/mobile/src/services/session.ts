import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { Session } from '../modules/auth/auth.types';

export type { Session };

/**
 * The signed-in account, or null for guest mode.
 * Kept in memory for synchronous reads (storage.ts picks the data folder from
 * it) and persisted in the device's secure storage (localStorage on web).
 */
const KEY = 'dailylifehub.session';
const WELCOME_KEY = 'dailylifehub.welcomeSeen';
let current: Session | null = null;

const isWeb = Platform.OS === 'web';
const store = {
  get: (key: string): Promise<string | null> =>
    isWeb ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null) : SecureStore.getItemAsync(key),
  set: (key: string, value: string): Promise<void> =>
    isWeb ? Promise.resolve(globalThis.localStorage?.setItem(key, value)) : SecureStore.setItemAsync(key, value),
  remove: (key: string): Promise<void> =>
    isWeb ? Promise.resolve(globalThis.localStorage?.removeItem(key)) : SecureStore.deleteItemAsync(key),
};
const persist = {
  get: () => store.get(KEY),
  set: (value: string) => store.set(KEY, value),
  remove: () => store.remove(KEY),
};

/** Whether the welcome (sign in / sign up / guest) screen was already shown on this device. */
export async function wasWelcomeSeen(): Promise<boolean> {
  try {
    return (await store.get(WELCOME_KEY)) === '1';
  } catch {
    return true; // never block the app on this
  }
}

export async function markWelcomeSeen(): Promise<void> {
  try {
    await store.set(WELCOME_KEY, '1');
  } catch (error) {
    console.warn('Could not save welcome flag:', error);
  }
}

export function getSession(): Session | null {
  return current;
}

/** A saved session needs at least a token and a user id. */
function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null || !('token' in value) || !('user' in value)) return false;
  const { token, user } = value;
  return !!token && typeof user === 'object' && user !== null && 'id' in user && !!user.id;
}

/** Load the saved session on app start. */
export async function restoreSession(): Promise<Session | null> {
  try {
    const raw = await persist.get();
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    current = isSession(parsed) ? parsed : null;
  } catch (error) {
    console.warn('Could not restore session:', error);
    current = null;
  }
  return current;
}

export async function setSession(session: Session): Promise<void> {
  current = session;
  try {
    await persist.set(JSON.stringify(session));
  } catch (error) {
    console.warn('Could not save session:', error);
  }
}

export async function clearSession(): Promise<void> {
  current = null;
  try {
    await persist.remove();
  } catch (error) {
    console.warn('Could not clear session:', error);
  }
}
