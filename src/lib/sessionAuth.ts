import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { dataPlatformApiUrl } from '../data-platform/apiClient';

const SESSION_STORAGE_KEY = 'twr_active_session_v1';

export interface StoredSessionRecord {
  uid: string;
  email: string;
  sessionId: string;
  issuedAt: number;
}

export type SessionInvalidReason =
  | 'SESSION_REPLACED'
  | 'SESSION_LOGGED_OUT'
  | 'SESSION_REQUIRED'
  | 'AUTH_REQUIRED';

let fetchInterceptorInstalled = false;
let claimInProgress = false;
let activeWatcherCleanup: (() => void) | null = null;
let lastInvalidationNotice: string | null = null;
let invalidationInProgress = false;

const sessionListeners = new Set<() => void>();

function notifySessionChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('twr:session-changed'));
  }
  for (const fn of sessionListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeSessionEvents(listener: () => void): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export function getLastSessionNotice(): string | null {
  return lastInvalidationNotice;
}

export function clearLastSessionNotice(): void {
  lastInvalidationNotice = null;
  notifySessionChange();
}

export function readStoredSession(): StoredSessionRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSessionRecord>;
    if (
      typeof parsed.uid === 'string' &&
      parsed.uid &&
      typeof parsed.email === 'string' &&
      parsed.email &&
      typeof parsed.sessionId === 'string' &&
      parsed.sessionId
    ) {
      return {
        uid: parsed.uid,
        email: parsed.email,
        sessionId: parsed.sessionId,
        issuedAt: typeof parsed.issuedAt === 'number' ? parsed.issuedAt : Date.now(),
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return null;
}

export function getStoredSessionId(uid?: string | null): string | null {
  const rec = readStoredSession();
  if (!rec) return null;
  if (uid && rec.uid !== uid) return null;
  return rec.sessionId;
}

function writeStoredSession(record: StoredSessionRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent || '';
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  let os = 'Desktop';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} on ${os}`;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error || '');

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in popup was closed before finishing. Please try again.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and retry.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Google Authentication. Please check your connection.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication settings yet.';
    case 'auth/user-disabled':
      return 'This Google account has been disabled.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many login attempts. Please wait a moment and try again.';
    default:
      return msg || 'Unable to complete Gmail authentication. Please try again.';
  }
}

export function stopSessionWatcher(): void {
  if (activeWatcherCleanup) {
    activeWatcherCleanup();
    activeWatcherCleanup = null;
  }
}

export async function handleSessionInvalidated(
  reason: SessionInvalidReason,
  customMessage?: string,
): Promise<void> {
  if (invalidationInProgress || claimInProgress) return;
  invalidationInProgress = true;
  try {
    stopSessionWatcher();
    clearStoredSession();
    lastInvalidationNotice =
      customMessage ||
      (reason === 'SESSION_REPLACED'
        ? 'You were automatically logged out because this Gmail account signed in on another device or browser.'
        : 'Your active session ended. Please sign in again.');
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch {
      // ignore signOut failure
    }
    notifySessionChange();
  } finally {
    invalidationInProgress = false;
  }
}

const PUBLIC_API_PREFIXES = [
  '/api/health',
  '/api/cms/public',
  '/api/experience-3d/public',
  '/api/website-themes/public',
  '/api/hero-videos',
  '/api/background-music',
  '/api/whatsapp-support',
  '/api/theme/catalog-public',
  '/api/data-view/config-public',
  '/api/contact',
  '/api/analytics/',
  '/api/market/',
  '/api/rose-ai/chat',
  '/api/download/apk/',
  '/api/auth/session/',
];

function shouldAttachSessionHeaders(rawUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl, window.location.origin);
  } catch {
    return false;
  }

  const sameOrigin = parsed.origin === window.location.origin;
  const dataPlatformOrigin = (() => {
    try {
      return new URL(dataPlatformApiUrl('/api/health'), window.location.origin).origin;
    } catch {
      return window.location.origin;
    }
  })();

  if (!sameOrigin && parsed.origin !== dataPlatformOrigin) return false;
  if (!parsed.pathname.startsWith('/api/')) return false;

  return !PUBLIC_API_PREFIXES.some((prefix) => parsed.pathname.startsWith(prefix));
}

export function installSessionFetchInterceptor(): void {
  if (fetchInterceptorInstalled || typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return;
  }
  fetchInterceptorInstalled = true;
  const origFetch = window.fetch.bind(window);

  const wrappedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    if (!shouldAttachSessionHeaders(rawUrl)) {
      return origFetch(input, init);
    }

    const headers = new Headers(
      init?.headers || (input instanceof Request ? input.headers : undefined),
    );

    const currentUser = auth.currentUser;
    if (currentUser) {
      if (!headers.has('Authorization')) {
        try {
          const token = await currentUser.getIdToken();
          if (token) headers.set('Authorization', `Bearer ${token}`);
        } catch {
          // proceed without token if unavailable
        }
      }
      if (!headers.has('X-Session-Id')) {
        const sid = getStoredSessionId(currentUser.uid);
        if (sid) headers.set('X-Session-Id', sid);
      }
    }

    const response = await origFetch(input, { ...init, headers });

    if (response.status === 401 && currentUser && !claimInProgress) {
      try {
        const cloned = response.clone();
        const body = (await cloned.json().catch(() => null)) as {
          code?: string;
          error?: string;
        } | null;
        if (
          body?.code === 'SESSION_REPLACED' ||
          body?.code === 'SESSION_LOGGED_OUT' ||
          body?.code === 'SESSION_REQUIRED'
        ) {
          void handleSessionInvalidated(body.code, body.error);
        }
      } catch {
        // ignore JSON parse issues on non-JSON responses
      }
    }

    return response;
  };

  try {
    const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (ownDesc && ownDesc.writable) {
      window.fetch = wrappedFetch;
      return;
    }
    if (!ownDesc || ownDesc.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        writable: true,
        configurable: true,
        enumerable: ownDesc?.enumerable ?? true,
      });
    }
  } catch {
    // Some strict browser sandboxes forbid redefining window.fetch; avoid crashing startup
  }
}

export async function loginWithGoogleAndClaimSession(): Promise<{
  user: User;
  sessionId: string;
  replacedPrevious: boolean;
}> {
  installSessionFetchInterceptor();
  claimInProgress = true;
  lastInvalidationNotice = null;
  notifySessionChange();

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    const user = cred.user;
    if (!user.email || !user.emailVerified) {
      await signOut(auth).catch(() => {});
      throw new Error('Please use a verified Gmail / Google account.');
    }

    const token = await user.getIdToken(true);
    const resp = await fetch(dataPlatformApiUrl('/api/auth/session/claim'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        deviceLabel: detectDeviceLabel(),
      }),
    });

    const data = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      sessionId?: string;
      replacedPrevious?: boolean;
      error?: string;
    };

    if (!resp.ok || !data.sessionId) {
      await signOut(auth).catch(() => {});
      throw new Error(data.error || 'Failed to register active device session on server.');
    }

    writeStoredSession({
      uid: user.uid,
      email: user.email,
      sessionId: data.sessionId,
      issuedAt: Date.now(),
    });

    startSessionWatcher(user, data.sessionId);
    notifySessionChange();

    return {
      user,
      sessionId: data.sessionId,
      replacedPrevious: Boolean(data.replacedPrevious),
    };
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  } finally {
    claimInProgress = false;
  }
}

export async function verifyStoredSessionForUser(user: User): Promise<{
  valid: boolean;
  sessionId: string | null;
  reason?: SessionInvalidReason;
}> {
  installSessionFetchInterceptor();
  if (claimInProgress) {
    const sid = getStoredSessionId(user.uid);
    return { valid: Boolean(sid), sessionId: sid };
  }

  const stored = readStoredSession();
  const sessionId = stored && stored.uid === user.uid ? stored.sessionId : null;
  if (!sessionId) {
    await handleSessionInvalidated(
      'SESSION_REQUIRED',
      'Please sign in with Gmail to activate your single-device session.',
    );
    return { valid: false, sessionId: null, reason: 'SESSION_REQUIRED' };
  }

  try {
    const token = await user.getIdToken();
    const resp = await fetch(dataPlatformApiUrl('/api/auth/session/verify'), {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Session-Id': sessionId,
      },
    });

    if (resp.ok) {
      startSessionWatcher(user, sessionId);
      return { valid: true, sessionId };
    }

    if (resp.status === 401 || resp.status === 403) {
      const data = (await resp.json().catch(() => ({}))) as {
        code?: SessionInvalidReason;
        error?: string;
      };
      const reason: SessionInvalidReason = data.code || 'SESSION_REPLACED';
      await handleSessionInvalidated(reason, data.error);
      return { valid: false, sessionId: null, reason };
    }

    // Transient 5xx: preserve local valid session without breaking refresh
    startSessionWatcher(user, sessionId);
    return { valid: true, sessionId };
  } catch {
    // Brief network error on page reload should not kill a valid stored session
    startSessionWatcher(user, sessionId);
    return { valid: true, sessionId };
  }
}

export async function logoutActiveSession(): Promise<void> {
  stopSessionWatcher();
  lastInvalidationNotice = null;
  const user = auth.currentUser;
  const sessionId = getStoredSessionId(user?.uid);

  if (user && sessionId) {
    try {
      const token = await user.getIdToken();
      await fetch(dataPlatformApiUrl('/api/auth/session/logout'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Session-Id': sessionId,
        },
        body: JSON.stringify({}),
      });
    } catch {
      // Proceed with local signOut even if server request fails
    }
  }

  clearStoredSession();
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
  notifySessionChange();
}

export function startSessionWatcher(user: User, sessionId: string): void {
  stopSessionWatcher();
  if (typeof window === 'undefined') return;

  let stopped = false;
  let source: EventSource | null = null;
  let reconnectTimer: number | null = null;
  let lastVerifyAt = Date.now();

  const connectSse = async () => {
    if (stopped || typeof EventSource === 'undefined') return;
    try {
      const token = await user.getIdToken();
      if (stopped || !token) return;
      const url = dataPlatformApiUrl(
        `/api/auth/session/events?token=${encodeURIComponent(token)}&sessionId=${encodeURIComponent(sessionId)}`,
      );
      source = new EventSource(url);

      source.addEventListener('session_revoked', (ev) => {
        if (stopped) return;
        let payload: { reason?: SessionInvalidReason; message?: string } = {};
        try {
          payload = JSON.parse((ev as MessageEvent).data || '{}');
        } catch {
          // ignore
        }
        void handleSessionInvalidated(payload.reason || 'SESSION_REPLACED', payload.message);
      });

      source.onerror = () => {
        if (stopped) return;
        source?.close();
        source = null;
        if (reconnectTimer) window.clearTimeout(reconnectTimer);
        reconnectTimer = window.setTimeout(() => {
          void connectSse();
        }, 8000);
      };
    } catch {
      // retry shortly
    }
  };

  void connectSse();

  const verifyNow = async () => {
    if (stopped || claimInProgress) return;
    if (Date.now() - lastVerifyAt < 6000) return;
    lastVerifyAt = Date.now();
    try {
      const token = await user.getIdToken();
      const resp = await fetch(dataPlatformApiUrl('/api/auth/session/verify'), {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Session-Id': sessionId,
        },
      });
      if (resp.status === 401 || resp.status === 403) {
        const data = (await resp.json().catch(() => ({}))) as {
          code?: SessionInvalidReason;
          error?: string;
        };
        void handleSessionInvalidated(data.code || 'SESSION_REPLACED', data.error);
      }
    } catch {
      // ignore transient offline checks
    }
  };

  const onVisibilityOrFocus = () => {
    if (document.visibilityState === 'visible') {
      void verifyNow();
    }
  };

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === SESSION_STORAGE_KEY && !ev.newValue) {
      void handleSessionInvalidated('SESSION_LOGGED_OUT', 'Signed out in another browser tab.');
    }
  };

  const heartbeatInterval = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void verifyNow();
    }
  }, 30_000);

  document.addEventListener('visibilitychange', onVisibilityOrFocus);
  window.addEventListener('focus', onVisibilityOrFocus);
  window.addEventListener('storage', onStorage);

  activeWatcherCleanup = () => {
    stopped = true;
    if (reconnectTimer) window.clearTimeout(reconnectTimer);
    window.clearInterval(heartbeatInterval);
    document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    window.removeEventListener('focus', onVisibilityOrFocus);
    window.removeEventListener('storage', onStorage);
    try {
      source?.close();
    } catch {
      // ignore
    }
    source = null;
  };
}
