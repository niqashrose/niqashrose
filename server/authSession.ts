import type { NextFunction, Request, Response } from 'express';
import { verifyFirebaseUserToken, type VerifiedUser } from './data-platform/config.ts';
import { getMarketStorage } from './data-platform/storage/marketStorage.ts';

export type SessionErrorCode =
  | 'AUTH_REQUIRED'
  | 'EMAIL_UNVERIFIED'
  | 'SESSION_REQUIRED'
  | 'SESSION_REPLACED'
  | 'SESSION_LOGGED_OUT'
  | 'ADMIN_REQUIRED';

export interface SessionVerificationResult {
  ok: boolean;
  status: number;
  code?: SessionErrorCode;
  error?: string;
  user: VerifiedUser | null;
  sessionId: string | null;
}

export interface SessionAuthenticatedRequest extends Request {
  authUser?: VerifiedUser;
  activeSessionId?: string;
  adminUser?: { uid: string; email: string };
}

interface SseSessionListener {
  emailLower: string;
  sessionId: string;
  res: Response;
  heartbeat: ReturnType<typeof setInterval>;
}

const sseListeners = new Set<SseSessionListener>();
const sessionInvalidationHooks = new Set<
  (emailLower: string, activeSessionId: string | null, reason: SessionErrorCode) => void
>();

export function registerSessionInvalidationHook(
  hook: (emailLower: string, activeSessionId: string | null, reason: SessionErrorCode) => void,
): () => void {
  sessionInvalidationHooks.add(hook);
  return () => {
    sessionInvalidationHooks.delete(hook);
  };
}

export function extractAuthCredentials(req: Request): {
  token: string | null;
  sessionId: string | null;
} {
  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || null;
  const queryToken = typeof req.query.token === 'string' && req.query.token.trim()
    ? req.query.token.trim()
    : null;

  const headerSession = typeof req.headers['x-session-id'] === 'string'
    ? req.headers['x-session-id'].trim()
    : '';
  const querySession = typeof req.query.sessionId === 'string'
    ? req.query.sessionId.trim()
    : '';

  return {
    token: bearer || queryToken,
    sessionId: headerSession || querySession || null,
  };
}

export function broadcastSessionInvalidation(
  email: string,
  activeSessionId: string | null,
  reason: SessionErrorCode,
): void {
  const emailLower = email.trim().toLowerCase();
  const payload = JSON.stringify({
    reason,
    message:
      reason === 'SESSION_REPLACED'
        ? 'Your account signed in on another device or browser. This session has been signed out.'
        : 'Your active session was ended.',
    ts: Date.now(),
  });

  for (const listener of Array.from(sseListeners)) {
    if (listener.emailLower !== emailLower) continue;
    if (activeSessionId && listener.sessionId === activeSessionId) continue;
    try {
      listener.res.write(`event: session_revoked\ndata: ${payload}\n\n`);
      listener.res.end();
    } catch {
      // ignore closed socket
    } finally {
      clearInterval(listener.heartbeat);
      sseListeners.delete(listener);
    }
  }

  for (const hook of sessionInvalidationHooks) {
    try {
      hook(emailLower, activeSessionId, reason);
    } catch {
      // non-fatal hook cleanup
    }
  }
}

export async function verifyAuthenticatedSession(
  idToken: string | null,
  sessionId: string | null,
): Promise<SessionVerificationResult> {
  if (!idToken) {
    return {
      ok: false,
      status: 401,
      code: 'AUTH_REQUIRED',
      error: 'Authentication required. Please sign in with your Gmail account.',
      user: null,
      sessionId: null,
    };
  }

  const user = await verifyFirebaseUserToken(idToken);
  if (!user) {
    return {
      ok: false,
      status: 401,
      code: 'AUTH_REQUIRED',
      error: 'Invalid or expired authentication token. Please sign in again.',
      user: null,
      sessionId: null,
    };
  }

  if (!user.emailVerified) {
    return {
      ok: false,
      status: 403,
      code: 'EMAIL_UNVERIFIED',
      error: 'A verified Gmail / Google account email is required.',
      user,
      sessionId: null,
    };
  }

  const check = getMarketStorage().verifySingleUserSession(user.email, sessionId);
  if (!check.valid) {
    const code: SessionErrorCode =
      check.reason === 'replaced_by_other_device'
        ? 'SESSION_REPLACED'
        : check.reason === 'session_required'
          ? 'SESSION_REQUIRED'
          : 'SESSION_LOGGED_OUT';
    const error =
      code === 'SESSION_REPLACED'
        ? 'This account is now active on another device or browser. You have been signed out here.'
        : code === 'SESSION_REQUIRED'
          ? 'Please sign in again to start a verified single-device session.'
          : 'Your session was signed out or expired. Please sign in again.';
    return {
      ok: false,
      status: 401,
      code,
      error,
      user,
      sessionId: null,
    };
  }

  return {
    ok: true,
    status: 200,
    user,
    sessionId: check.activeSessionId || sessionId,
  };
}

export async function requireAuthenticatedSession(
  req: SessionAuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const { token, sessionId } = extractAuthCredentials(req);
  const result = await verifyAuthenticatedSession(token, sessionId);
  if (!result.ok || !result.user) {
    res.status(result.status).json({
      error: result.error || 'Authentication required.',
      code: result.code || 'AUTH_REQUIRED',
    });
    return;
  }
  req.authUser = result.user;
  req.activeSessionId = result.sessionId || undefined;
  next();
}

export async function requireAuthenticatedAdminSession(
  req: SessionAuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const { token, sessionId } = extractAuthCredentials(req);
  const result = await verifyAuthenticatedSession(token, sessionId);
  if (!result.ok || !result.user) {
    res.status(result.status).json({
      error: result.error || 'Administrator authentication required.',
      code: result.code || 'AUTH_REQUIRED',
    });
    return;
  }
  if (!result.user.isAdmin) {
    res.status(403).json({
      error: 'Forbidden: Verified administrator privileges required.',
      code: 'ADMIN_REQUIRED',
    });
    return;
  }
  req.authUser = result.user;
  req.activeSessionId = result.sessionId || undefined;
  req.adminUser = { uid: result.user.uid, email: result.user.email };
  next();
}

export async function handleSessionEventsSse(req: Request, res: Response): Promise<void> {
  const { token, sessionId } = extractAuthCredentials(req);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const check = await verifyAuthenticatedSession(token, sessionId);
  if (!check.ok || !check.user || !check.sessionId) {
    res.write(
      `event: session_revoked\ndata: ${JSON.stringify({
        reason: check.code || 'SESSION_LOGGED_OUT',
        message: check.error || 'Session is no longer active.',
      })}\n\n`,
    );
    res.end();
    return;
  }

  const emailLower = check.user.email.trim().toLowerCase();
  res.write(
    `event: session_ok\ndata: ${JSON.stringify({
      email: check.user.email,
      ts: Date.now(),
    })}\n\n`,
  );

  const heartbeat = setInterval(() => {
    try {
      res.write(`: keepalive ${Date.now()}\n\n`);
    } catch {
      // handled on close
    }
  }, 25_000);

  const listener: SseSessionListener = {
    emailLower,
    sessionId: check.sessionId,
    res,
    heartbeat,
  };
  sseListeners.add(listener);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseListeners.delete(listener);
  });
}
