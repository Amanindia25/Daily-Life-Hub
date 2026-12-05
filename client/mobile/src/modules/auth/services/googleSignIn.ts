import { Platform } from 'react-native';

type GoogleSignInLib = typeof import('@react-native-google-signin/google-signin');

/**
 * "Continue with Google" on Android / iOS, via @react-native-google-signin.
 *
 * Needs EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (the *Web* OAuth client id from Google
 * Cloud Console) and a development / EAS build: the native module is not in
 * Expo Go, so it is loaded lazily and the rest of the app works without it.
 */
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

export const isGoogleConfigured = WEB_CLIENT_ID.length > 0 && Platform.OS !== 'web';

let lib: GoogleSignInLib | null | undefined; // undefined = not loaded yet, null = not available in this build
let configured = false;

function loadLib(): GoogleSignInLib | null {
  if (lib === undefined) {
    try {
      // Lazy require on purpose (see above); require() is untyped, so its result is typed here.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      lib = require('@react-native-google-signin/google-signin') as GoogleSignInLib;
    } catch {
      lib = null;
    }
  }
  return lib;
}

/**
 * Shows Google's account picker and returns an ID token for the server, or
 * null if the user closed the picker. Throws an Error with a readable message.
 */
export async function getGoogleIdToken(): Promise<string | null> {
  if (!isGoogleConfigured) {
    throw new Error('Google sign-in is not set up yet. Use email for now, or continue as a guest.');
  }
  const g = loadLib();
  if (!g) {
    throw new Error('Google sign-in needs the latest app build (it does not work in Expo Go).');
  }
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = g;
  if (!configured) {
    GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    configured = true;
  }
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Forget the last Google account so the picker always lets the user choose.
    await GoogleSignin.signOut().catch(() => {});
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null; // cancelled
    const idToken = response.data?.idToken;
    if (!idToken) throw new Error('Google did not return an ID token. Check the Web client id.');
    return idToken;
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS) return null;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Google Play services are not available on this device.');
      }
      throw new Error('Google sign-in failed. Please try again.');
    }
    throw error;
  }
}

/** Best effort: forget the Google account on this device when signing out. */
export function signOutOfGoogle(): void {
  if (!isGoogleConfigured || configured === false) return;
  loadLib()?.GoogleSignin.signOut().catch(() => {});
}
