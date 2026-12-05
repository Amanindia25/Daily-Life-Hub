import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * The signed-in account, or null for guest mode.
 * Kept in memory for synchronous reads (storage.js picks the data folder from
 * it) and persisted in the device's secure storage (localStorage on web).
 *
 * @typedef {import('../modules/auth/auth.types').Session} Session
 */
const KEY = 'dailylifehub.session';
const WELCOME_KEY = 'dailylifehub.welcomeSeen';
let current = null;

const isWeb = Platform.OS === 'web';
const store = {
  get: (key) => (isWeb ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null) : SecureStore.getItemAsync(key)),
  set: (key, value) => (isWeb ? Promise.resolve(globalThis.localStorage?.setItem(key, value)) : SecureStore.setItemAsync(key, value)),
  remove: (key) => (isWeb ? Promise.resolve(globalThis.localStorage?.removeItem(key)) : SecureStore.deleteItemAsync(key)),
};
const persist = {
  get: () => store.get(KEY),
  set: (value) => store.set(KEY, value),
  remove: () => store.remove(KEY),
};

/** Whether the welcome (sign in / sign up / guest) screen was already shown on this device. */
export async function wasWelcomeSeen() {
  try {
    return (await store.get(WELCOME_KEY)) === '1';
  } catch {
    return true; // never block the app on this
  }
}

export async function markWelcomeSeen() {
  try {
    await store.set(WELCOME_KEY, '1');
  } catch (error) {
    console.warn('Could not save welcome flag:', error);
  }
}

/** @returns {Session | null} */
export function getSession() {
  return current;
}

/** Load the saved session on app start. */
export async function restoreSession() {
  try {
    const raw = await persist.get();
    const parsed = raw ? JSON.parse(raw) : null;
    current = parsed?.token && parsed?.user?.id ? parsed : null;
  } catch (error) {
    console.warn('Could not restore session:', error);
    current = null;
  }
  return current;
}

/** @param {Session} session */
export async function setSession(session) {
  current = session;
  try {
    await persist.set(JSON.stringify(session));
  } catch (error) {
    console.warn('Could not save session:', error);
  }
}

export async function clearSession() {
  current = null;
  try {
    await persist.remove();
  } catch (error) {
    console.warn('Could not clear session:', error);
  }
}
