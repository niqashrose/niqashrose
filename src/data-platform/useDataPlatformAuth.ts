import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  clearLastSessionNotice,
  getLastSessionNotice,
  getStoredSessionId,
  installSessionFetchInterceptor,
  loginWithGoogleAndClaimSession,
  logoutActiveSession,
  subscribeSessionEvents,
  verifyStoredSessionForUser,
} from '../lib/sessionAuth';

export function useDataPlatformAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(() => getLastSessionNotice());
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    installSessionFetchInterceptor();
    const unsubSession = subscribeSessionEvents(() => {
      setSessionNotice(getLastSessionNotice());
      setSessionId(getStoredSessionId(auth.currentUser?.uid));
    });

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setSessionId(null);
        setAuthReady(true);
        return;
      }

      const verified = await verifyStoredSessionForUser(nextUser);
      if (verified.valid) {
        setUser(nextUser);
        setSessionId(verified.sessionId);
      } else {
        setUser(null);
        setSessionId(null);
      }
      setSessionNotice(getLastSessionNotice());
      setAuthReady(true);
    });

    return () => {
      unsubSession();
      unsubAuth();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await loginWithGoogleAndClaimSession();
      setUser(res.user);
      setSessionId(res.sessionId);
      setSessionNotice(null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to complete Gmail sign-in.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await logoutActiveSession();
      setUser(null);
      setSessionId(null);
      setSessionNotice(null);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const clearAuthFeedback = useCallback(() => {
    setAuthError(null);
    clearLastSessionNotice();
    setSessionNotice(null);
  }, []);

  return {
    user,
    authReady,
    sessionId,
    sessionNotice,
    authError,
    authBusy,
    signInWithGoogle,
    signOutUser,
    clearAuthFeedback,
  };
}
