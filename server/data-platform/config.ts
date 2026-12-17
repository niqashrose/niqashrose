import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { DEFAULT_DATA_VIEW_CONFIG, type DataViewConfig } from '../../src/types/cms.ts';
import type {
  DataViewAccessStatus,
  DataViewExchangeMode,
  DataViewTimeframe,
} from '../../src/types/dataView.ts';
import { getMarketStorage } from './storage/marketStorage.ts';

export interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

export interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

export interface DataPlatformAuthRequest extends Request {
  adminUser?: { uid: string; email: string };
  authUser?: VerifiedUser;
}

export const DATA_PLATFORM_CONFIG_DIR = path.resolve(
  process.cwd(),
  process.env.DATA_PLATFORM_DATA_DIR || 'uploads',
);

if (!fs.existsSync(DATA_PLATFORM_CONFIG_DIR)) {
  fs.mkdirSync(DATA_PLATFORM_CONFIG_DIR, { recursive: true });
}

export const DATA_VIEW_CONFIG_PATH = path.join(DATA_PLATFORM_CONFIG_DIR, 'data-view-config.json');
export const DATA_VIEW_PREFS_PATH = path.join(DATA_PLATFORM_CONFIG_DIR, 'data-view-user-prefs.json');
export const DATA_PLATFORM_DB_PATH = path.resolve(
  process.cwd(),
  process.env.DATA_PLATFORM_DB_PATH || path.join(DATA_PLATFORM_CONFIG_DIR, 'data-platform.sqlite'),
);

export const DATA_PLATFORM_PORT = Number(process.env.DATA_PLATFORM_PORT || process.env.PORT || 3001);
export const DATA_PLATFORM_STORAGE_DRIVER: 'sqlite' | 'postgres-timescale' =
  process.env.DATA_PLATFORM_STORAGE_DRIVER === 'postgres-timescale'
    ? 'postgres-timescale'
    : 'sqlite';

export function getAllowedOrigins(): string[] {
  const raw = process.env.DATA_PLATFORM_ALLOWED_ORIGINS || '';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  let fileCfg: FirebaseAppletConfig = {};
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    fileCfg = JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    fileCfg = {};
  }
  return {
    apiKey: process.env.FIREBASE_API_KEY || fileCfg.apiKey,
    projectId: process.env.FIREBASE_PROJECT_ID || fileCfg.projectId,
    firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || fileCfg.firestoreDatabaseId,
  };
}

const firebaseCfg = loadFirebaseAppletConfig();

export const OWNER_ADMIN_EMAILS: readonly string[] = [
  'niqashrose@gmail.com',
  'niqashrose12@gmail.com',
];

export function getAllowedAdminEmails(): string[] {
  return [...OWNER_ADMIN_EMAILS];
}

export async function verifyFirebaseUserToken(idToken: string): Promise<VerifiedUser | null> {
  if (!idToken || !firebaseCfg.apiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseCfg.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user?.email) return null;
    const emailLower = user.email.toLowerCase();
    const allowedAdmins = getAllowedAdminEmails();
    const isAdmin = Boolean(user.emailVerified && allowedAdmins.includes(emailLower));
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
      isAdmin,
    };
  } catch {
    return null;
  }
}

export function parseExchangeMode(raw: unknown, fallback: DataViewExchangeMode = 'combined'): DataViewExchangeMode {
  const s = String(raw || '').toLowerCase();
  if (s === 'binance' || s === 'bybit' || s === 'okx' || s === 'mexc' || s === 'bitget') {
    return s;
  }
  if (s === 'combined') return 'combined';
  return fallback;
}

export function parseTimeframe(raw: unknown, fallback: DataViewTimeframe = '1m'): DataViewTimeframe {
  const valid: DataViewTimeframe[] = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d'];
  const s = String(raw || '');
  return valid.includes(s as DataViewTimeframe) ? (s as DataViewTimeframe) : fallback;
}

export function sanitizeSymbolParam(raw: unknown, fallback = 'BTCUSDT'): string {
  const clean = String(raw || fallback)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 20);
  if (!clean) return fallback;
  return clean.endsWith('USDT') ? clean : `${clean}USDT`;
}

let dataViewConfigCache: { loadedAt: number; config: DataViewConfig } | null = null;

export function sanitizeDataViewConfig(raw: Partial<DataViewConfig> | undefined): DataViewConfig {
  const base = DEFAULT_DATA_VIEW_CONFIG;
  const r = raw || {};
  const validMode =
    r.accessMode === 'members' || r.accessMode === 'admin-only' ? r.accessMode : 'public';
  const validExchange = parseExchangeMode(r.defaultExchange, 'combined');
  const validTf = parseTimeframe(r.defaultTimeframe, '1m');

  return {
    enabled: r.enabled !== false,
    accessMode: validMode,
    allowedEmails: Array.isArray(r.allowedEmails)
      ? Array.from(
          new Set(
            r.allowedEmails
              .map((e) => String(e || '').trim().toLowerCase())
              .filter((e) => e.includes('@')),
          ),
        ).slice(0, 500)
      : base.allowedEmails,
    modules: {
      candlestickChart: r.modules?.candlestickChart !== false,
      orderFlow: r.modules?.orderFlow !== false,
      liquidityHeatmap: r.modules?.liquidityHeatmap !== false,
      whaleOrders: r.modules?.whaleOrders !== false,
      footprintChart: r.modules?.footprintChart !== false,
      cvdPanel: r.modules?.cvdPanel !== false,
      marketActivity: r.modules?.marketActivity !== false,
    },
    defaultSymbol:
      typeof r.defaultSymbol === 'string' && r.defaultSymbol.trim()
        ? r.defaultSymbol.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)
        : base.defaultSymbol,
    defaultExchange: validExchange,
    defaultTimeframe: validTf,
    whaleThresholdUsd:
      typeof r.whaleThresholdUsd === 'number' && Number.isFinite(r.whaleThresholdUsd)
        ? Math.max(5_000, Math.min(10_000_000, Math.round(r.whaleThresholdUsd)))
        : base.whaleThresholdUsd,
  };
}

export function loadDataViewConfig(): DataViewConfig {
  const now = Date.now();
  if (dataViewConfigCache && now - dataViewConfigCache.loadedAt < 10_000) {
    return dataViewConfigCache.config;
  }
  try {
    if (fs.existsSync(DATA_VIEW_CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_VIEW_CONFIG_PATH, 'utf8')) as {
        dataView?: Partial<DataViewConfig>;
      };
      const cfg = sanitizeDataViewConfig(parsed.dataView);
      dataViewConfigCache = { loadedAt: now, config: cfg };
      return cfg;
    }
  } catch {
    // ignore corrupt disk config
  }
  dataViewConfigCache = { loadedAt: now, config: DEFAULT_DATA_VIEW_CONFIG };
  return DEFAULT_DATA_VIEW_CONFIG;
}

export function saveDataViewConfigToDisk(cfg: DataViewConfig, updatedBy: string): DataViewConfig {
  const clean = sanitizeDataViewConfig(cfg);
  dataViewConfigCache = { loadedAt: Date.now(), config: clean };
  fs.writeFileSync(
    DATA_VIEW_CONFIG_PATH,
    JSON.stringify({ dataView: clean, updatedAt: new Date().toISOString(), updatedBy }, null, 2),
    'utf8',
  );
  return clean;
}

export async function evaluateDataViewAccess(
  token: string | null,
  sessionId: string | null = null,
): Promise<{
  status: number;
  code?: string;
  access: DataViewAccessStatus;
  user: VerifiedUser | null;
  error?: string;
}> {
  const cfg = loadDataViewConfig();
  const user = token ? await verifyFirebaseUserToken(token) : null;

  const baseStatus: Omit<DataViewAccessStatus, 'allowed' | 'reason'> = {
    accessMode: cfg.accessMode,
    enabled: cfg.enabled,
    isAdmin: Boolean(user?.isAdmin),
    userEmail: user?.email || null,
    modules: cfg.modules,
    whaleThresholdUsd: cfg.whaleThresholdUsd,
  };

  if (!user || !user.emailVerified) {
    return {
      status: 401,
      code: 'AUTH_REQUIRED',
      user: null,
      error: 'Please sign in with your verified Gmail account to access this trading workspace.',
      access: { ...baseStatus, userEmail: null, isAdmin: false, allowed: false, reason: 'auth_required', code: 'AUTH_REQUIRED' },
    };
  }

  const sessionCheck = getMarketStorage().verifySingleUserSession(user.email, sessionId);
  if (!sessionCheck.valid) {
    const code =
      sessionCheck.reason === 'replaced_by_other_device'
        ? 'SESSION_REPLACED'
        : sessionCheck.reason === 'session_required'
          ? 'SESSION_REQUIRED'
          : 'SESSION_LOGGED_OUT';
    const error =
      code === 'SESSION_REPLACED'
        ? 'This Gmail account was signed in on another device or browser. This session has been signed out.'
        : 'Your active single-device session has ended. Please sign in again.';
    return {
      status: 401,
      code,
      user,
      error,
      access: {
        ...baseStatus,
        allowed: false,
        reason: code === 'SESSION_REPLACED' ? 'session_replaced' : 'auth_required',
        code,
      },
    };
  }

  if (!cfg.enabled && !user.isAdmin) {
    return {
      status: 403,
      user,
      error: 'DATA VIEW is currently disabled by the site administrator.',
      access: { ...baseStatus, allowed: false, reason: 'disabled' },
    };
  }

  if (cfg.accessMode === 'admin-only' && !user.isAdmin) {
    return {
      status: 403,
      user,
      error: 'DATA VIEW is restricted to verified Owner Administrators.',
      access: { ...baseStatus, allowed: false, reason: 'admin_only' },
    };
  }

  if (cfg.accessMode === 'members') {
    const emailLower = user.email.toLowerCase();
    const isMember = user.isAdmin || (user.emailVerified && cfg.allowedEmails.includes(emailLower));
    if (!isMember) {
      return {
        status: 403,
        user,
        error: 'Your account is not on the authorized DATA VIEW member allowlist.',
        access: { ...baseStatus, allowed: false, reason: 'not_authorized' },
      };
    }
  }

  return {
    status: 200,
    user,
    access: { ...baseStatus, allowed: true },
  };
}

export async function requireDataViewAccess(
  req: DataPlatformAuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.match(/^Bearer\s+(.+)$/i)?.[1] || null;
  const sessionId =
    typeof req.headers['x-session-id'] === 'string' ? req.headers['x-session-id'].trim() : null;
  const result = await evaluateDataViewAccess(token, sessionId);
  if (!result.access.allowed) {
    res.status(result.status).json({
      error: result.error || 'Access denied.',
      code: result.code || result.access.code,
      access: result.access,
    });
    return;
  }
  req.authUser = result.user || undefined;
  next();
}

export async function requireDataPlatformAdmin(
  req: DataPlatformAuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Administrator authorization token required.', code: 'AUTH_REQUIRED' });
    return;
  }
  const user = await verifyFirebaseUserToken(match[1]);
  if (!user || !user.emailVerified) {
    res.status(401).json({ error: 'Valid verified account required.', code: 'AUTH_REQUIRED' });
    return;
  }
  const sessionId =
    typeof req.headers['x-session-id'] === 'string' ? req.headers['x-session-id'].trim() : null;
  const sessionCheck = getMarketStorage().verifySingleUserSession(user.email, sessionId);
  if (!sessionCheck.valid) {
    const code =
      sessionCheck.reason === 'replaced_by_other_device'
        ? 'SESSION_REPLACED'
        : sessionCheck.reason === 'session_required'
          ? 'SESSION_REQUIRED'
          : 'SESSION_LOGGED_OUT';
    res.status(401).json({
      error: 'Active single-device session expired or replaced by another login.',
      code,
    });
    return;
  }
  if (!user.isAdmin) {
    res.status(403).json({ error: 'Forbidden: Verified administrator privileges required.' });
    return;
  }
  req.adminUser = { uid: user.uid, email: user.email };
  next();
}
