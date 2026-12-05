import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMe, googleSignInRequest, isApiEnabled, signInRequest, signOutRequest, signUpRequest } from '../../services/api';
import { clearSession, markWelcomeSeen, restoreSession, setSession, wasWelcomeSeen } from '../../services/session';
import { getGoogleIdToken, signOutOfGoogle } from './services/googleSignIn';

const AuthContext = createContext(null);

/**
 * Optional sign-in. `session` is null in guest mode (the default), and the
 * app works exactly as it does without an account.
 *
 * The sign-in screen opens once on the first launch (with "Continue as
 * guest"), and afterwards only from the person icon in the screen headers.
 */
export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [session, setSessionState] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await restoreSession();
      if (cancelled) return;
      setSessionState(saved);
      setReady(true);
      if (!saved && isApiEnabled && !(await wasWelcomeSeen()) && !cancelled) setAccountOpen(true);
      if (!saved || !isApiEnabled) return;
      // Refresh the profile; a rejected token means the session ended on the server.
      try {
        const user = await fetchMe(saved.token);
        if (cancelled) return;
        const next = { ...saved, user };
        await setSession(next);
        setSessionState(next);
      } catch (error) {
        if (error.status === 401 && !cancelled) {
          await clearSession();
          setSessionState(null);
        } // offline: keep the saved session
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const start = useCallback(async (result) => {
    const next = { token: result.token, user: result.user };
    await setSession(next);
    // Same render as the sign-in, so the account sheet never flashes open.
    setSessionState(next);
    setAccountOpen(false);
    markWelcomeSeen();
  }, []);

  const signIn = useCallback(
    async (email, password) => start(await signInRequest(email.trim(), password)),
    [start]
  );

  const signUp = useCallback(
    async (name, email, password) => start(await signUpRequest(name.trim(), email.trim(), password)),
    [start]
  );

  /** Resolves false if the user closed Google's account picker. */
  const signInWithGoogle = useCallback(async () => {
    const idToken = await getGoogleIdToken();
    if (!idToken) return false;
    await start(await googleSignInRequest(idToken));
    return true;
  }, [start]);

  const signOut = useCallback(async () => {
    const token = session?.token;
    await clearSession();
    setSessionState(null);
    signOutOfGoogle();
    if (token) signOutRequest(token).catch(() => {}); // best effort
  }, [session]);

  const closeAccount = useCallback(() => {
    setAccountOpen(false);
    markWelcomeSeen();
  }, []);

  const value = useMemo(
    () => ({
      ready,
      session,
      user: session?.user ?? null,
      isGuest: !session,
      canSignIn: isApiEnabled,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      accountOpen,
      openAccount: () => setAccountOpen(true),
      closeAccount,
    }),
    [ready, session, signIn, signUp, signInWithGoogle, signOut, accountOpen, closeAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
