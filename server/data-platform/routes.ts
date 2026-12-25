import fs from 'node:fs';
import express from 'express';
import type { Request, Response } from 'express';
import {
  DATA_PLATFORM_PORT,
  DATA_PLATFORM_STORAGE_DRIVER,
  DATA_VIEW_PREFS_PATH,
  evaluateDataViewAccess,
  loadDataViewConfig,
  parseExchangeMode,
  parseTimeframe,
  requireDataPlatformAdmin,
  requireDataViewAccess,
  requireDataViewAccessForFeature,
  sanitizeDataViewConfig,
  sanitizeSymbolParam,
  saveDataViewConfigToDisk,
  verifyFirebaseUserToken,
  type DataPlatformAuthRequest,
} from './config.ts';
import { getOwnerPanelStore } from '../ownerPanelStore.ts';
import {
  broadcastSessionInvalidation,
  extractAuthCredentials,
  handleSessionEventsSse,
  requireAuthenticatedSession,
  verifyAuthenticatedSession,
  type SessionAuthenticatedRequest,
} from '../authSession.ts';
import { getMarketStorage } from './storage/marketStorage.ts';
import { getLiquidationsFeed } from './engines/liquidationHub.ts';
import {
  computeEstimatedLiquidationMap,
  computeVolumeAndMarketProfile,
  fetchDerivativesAnalytics,
} from './connectors/analyticsFetchers.ts';
import {
  fetchFuturesKlines,
  getDataViewSymbolsCatalog,
  getOrCreateDataViewSession,
} from '../dataViewEngine.ts';
import type { DataViewConfig } from '../../src/types/cms.ts';
import type { AlertMetricType, DataViewSymbolInfo } from '../../src/types/dataView.ts';

const VALID_ALERT_METRICS = new Set<AlertMetricType>([
  'price_above',
  'price_below',
  'funding_above',
  'funding_below',
  'whale_trade_above',
  'liquidation_above',
]);

const VALID_ARCHIVE_TYPES = new Set([
  'candles',
  'whales',
  'liquidations',
  'oi',
  'funding',
  'heatmaps',
]);

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization || '';
  return authHeader.match(/^Bearer\s+(.+)$/i)?.[1] || null;
}

async function resolveSymbolInfo(symbol: string): Promise<DataViewSymbolInfo> {
  try {
    const catalog = await getDataViewSymbolsCatalog();
    const match = catalog.find((s) => s.symbol === symbol);
    if (match) return match;
  } catch {
    // fallback if catalog temporarily unreachable
  }
  const baseAsset = symbol.endsWith('USDT') ? symbol.slice(0, -4) : symbol;
  return {
    symbol,
    baseAsset,
    quoteAsset: 'USDT',
    exchanges: ['binance', 'bybit', 'okx', 'mexc', 'bitget'],
    lastPrice: 0,
    change24h: 0,
    volume24hUsd: 0,
    markPrice: null,
    fundingRate: null,
    openInterestUsd: null,
    okxInstId: `${baseAsset}-USDT-SWAP`,
  };
}

export function createDataPlatformRouter(): express.Router {
  const router = express.Router();

  // ============================================================================
  // Compatible Data View Config, Access, Catalog & Live Stream Endpoints
  // ============================================================================

  router.get('/api/data-view/config-public', (_req: Request, res: Response) => {
    const cfg = loadDataViewConfig();
    res.json({
      ok: true,
      dataView: {
        enabled: cfg.enabled,
        accessMode: cfg.accessMode,
        modules: cfg.modules,
        defaultSymbol: cfg.defaultSymbol,
        defaultExchange: cfg.defaultExchange,
        defaultTimeframe: cfg.defaultTimeframe,
        whaleThresholdUsd: cfg.whaleThresholdUsd,
      },
    });
  });

  // ============================================================================
  // Single-Device Session Authentication Endpoints (1 Gmail = 1 Active Session)
  // ============================================================================

  router.post('/api/auth/session/claim', async (req: Request, res: Response) => {
    const { token } = extractAuthCredentials(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication token required.', code: 'AUTH_REQUIRED' });
      return;
    }
    const user = await verifyFirebaseUserToken(token);
    if (!user) {
      res.status(401).json({ error: 'Invalid or expired authentication token.', code: 'AUTH_REQUIRED' });
      return;
    }
    if (!user.emailVerified) {
      res.status(403).json({ error: 'A verified Gmail / Google account is required.', code: 'EMAIL_UNVERIFIED' });
      return;
    }

    const body = (req.body || {}) as { deviceLabel?: unknown };
    const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 80) : '';
    const deviceLabel =
      typeof body.deviceLabel === 'string' && body.deviceLabel.trim()
        ? body.deviceLabel.trim().slice(0, 120)
        : ua || 'Web Browser';

    const claimed = getMarketStorage().claimSingleUserSession({
      uid: user.uid,
      email: user.email,
      deviceLabel,
    });
    getOwnerPanelStore().upsertMemberOnLogin({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
    });

    // Immediately terminate any previous active browser/device session for this Gmail
    broadcastSessionInvalidation(user.email, claimed.sessionId, 'SESSION_REPLACED');

    res.json({
      ok: true,
      sessionId: claimed.sessionId,
      replacedPrevious: claimed.replacedPrevious,
      createdAt: claimed.createdAt,
      uid: user.uid,
      email: user.email,
      isAdmin: user.isAdmin,
    });
  });

  router.get('/api/auth/session/verify', async (req: Request, res: Response) => {
    const { token, sessionId } = extractAuthCredentials(req);
    const result = await verifyAuthenticatedSession(token, sessionId);
    if (!result.ok || !result.user) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }
    res.json({
      ok: true,
      uid: result.user.uid,
      email: result.user.email,
      isAdmin: result.user.isAdmin,
      sessionId: result.sessionId,
    });
  });

  router.post('/api/auth/session/logout', async (req: Request, res: Response) => {
    const { token, sessionId } = extractAuthCredentials(req);
    if (!token) {
      res.json({ ok: true, revoked: false });
      return;
    }
    const user = await verifyFirebaseUserToken(token);
    if (!user) {
      res.json({ ok: true, revoked: false });
      return;
    }
    const { revoked } = getMarketStorage().revokeSingleUserSession(user.email, sessionId);
    if (revoked) {
      broadcastSessionInvalidation(user.email, null, 'SESSION_LOGGED_OUT');
    }
    res.json({ ok: true, revoked });
  });

  router.get('/api/auth/session/events', (req: Request, res: Response) => {
    void handleSessionEventsSse(req, res);
  });

  router.get('/api/data-view/access', async (req: Request, res: Response) => {
    const { token, sessionId } = extractAuthCredentials(req);
    const feature = req.query.feature === 'deep-data' ? 'deep-data' : 'data-view';
    const result = await evaluateDataViewAccess(token, sessionId, feature);
    res.json(result.access);
  });

  router.get('/api/data-view/config', requireDataPlatformAdmin, (_req: Request, res: Response) => {
    res.json({ ok: true, dataView: loadDataViewConfig() });
  });

  router.post(
    '/api/data-view/config',
    requireDataPlatformAdmin,
    (req: DataPlatformAuthRequest, res: Response) => {
      const body = (req.body || {}) as { dataView?: Partial<DataViewConfig> };
      const raw =
        body.dataView && typeof body.dataView === 'object'
          ? body.dataView
          : (req.body as Partial<DataViewConfig>);
      const clean = sanitizeDataViewConfig(raw);
      try {
        saveDataViewConfigToDisk(clean, req.adminUser?.email || 'admin');
        res.json({ ok: true, dataView: clean });
      } catch (err) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Failed to save Data View configuration.',
        });
      }
    },
  );

  router.get('/api/data-view/symbols', requireDataViewAccess, async (_req: Request, res: Response) => {
    try {
      const symbols = await getDataViewSymbolsCatalog();
      res.json({
        ok: true,
        marketType: 'USDT-PERPETUAL-FUTURES',
        exchanges: ['binance', 'bybit', 'okx', 'mexc', 'bitget'],
        symbols,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to load USDT Perpetual Futures catalog.',
      });
    }
  });

  router.get('/api/data-view/bootstrap', requireDataViewAccess, async (req: Request, res: Response) => {
    try {
      const cfg = loadDataViewConfig();
      const symbol = sanitizeSymbolParam(req.query.symbol, cfg.defaultSymbol || 'BTCUSDT');
      const exchangeMode = parseExchangeMode(req.query.exchange, cfg.defaultExchange || 'combined');
      const timeframe = parseTimeframe(req.query.timeframe, cfg.defaultTimeframe || '1m');
      const reqThreshold = Number(req.query.whaleThresholdUsd);
      const whaleThresholdUsd =
        Number.isFinite(reqThreshold) && reqThreshold >= 5000
          ? Math.min(10_000_000, Math.round(reqThreshold))
          : cfg.whaleThresholdUsd;

      const session = await getOrCreateDataViewSession(
        symbol,
        exchangeMode,
        timeframe,
        whaleThresholdUsd,
      );
      res.json(session.getBootstrapPayload());
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to bootstrap Data View market session.',
      });
    }
  });

  router.get('/api/data-view/klines', requireDataViewAccess, async (req: Request, res: Response) => {
    try {
      const cfg = loadDataViewConfig();
      const symbol = sanitizeSymbolParam(req.query.symbol, cfg.defaultSymbol || 'BTCUSDT');
      const exchangeMode = parseExchangeMode(req.query.exchange, cfg.defaultExchange || 'combined');
      const timeframe = parseTimeframe(req.query.timeframe, cfg.defaultTimeframe || '1m');
      const limit = Math.max(50, Math.min(500, Number(req.query.limit) || 240));
      const candles = await fetchFuturesKlines(symbol, exchangeMode, timeframe, limit);
      res.json({ ok: true, symbol, exchangeMode, timeframe, candles });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to load Futures klines.',
      });
    }
  });

  router.get(
    '/api/data-view/preferences',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      try {
        const sqlitePrefs = getMarketStorage().getUserSettings(user.uid);
        if (sqlitePrefs) {
          res.json({ ok: true, preferences: sqlitePrefs });
          return;
        }
        if (fs.existsSync(DATA_VIEW_PREFS_PATH)) {
          const all = JSON.parse(fs.readFileSync(DATA_VIEW_PREFS_PATH, 'utf8')) as Record<string, unknown>;
          res.json({ ok: true, preferences: all[user.uid] || null });
          return;
        }
      } catch {
        // non-fatal fallback
      }
      res.json({ ok: true, preferences: null });
    },
  );

  router.post(
    '/api/data-view/preferences',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;

    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const record = {
        ...body,
        updatedAt: new Date().toISOString(),
      };
      getMarketStorage().saveUserSettings(user.uid, record);

      let all: Record<string, unknown> = {};
      if (fs.existsSync(DATA_VIEW_PREFS_PATH)) {
        try {
          all = JSON.parse(fs.readFileSync(DATA_VIEW_PREFS_PATH, 'utf8')) as Record<string, unknown>;
        } catch {
          all = {};
        }
      }
      all[user.uid] = record;
      fs.writeFileSync(DATA_VIEW_PREFS_PATH, JSON.stringify(all, null, 2), 'utf8');
      res.json({ ok: true, preferences: record });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save preferences.',
      });
    }
  });

  // ============================================================================
  // Independent Data Intelligence Platform Extended APIs
  // ============================================================================

  router.get('/api/data-platform/health', (_req: Request, res: Response) => {
    const storage = getMarketStorage();
    const liqStats = getLiquidationsFeed('ALL', 'all', 25).stats;
    res.json({
      ok: true,
      service: 'trade-with-rose-data-intelligence',
      readOnly: true,
      exchanges: ['binance', 'bybit', 'okx', 'mexc', 'bitget'],
      liquidationStreams: liqStats.streamStatus,
      storage: storage.getStorageDiagnostics(),
      deployment: {
        standalonePort: DATA_PLATFORM_PORT,
        storageDriver: DATA_PLATFORM_STORAGE_DRIVER,
        targetDomain: 'data.tradewithrose.com',
      },
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/api/data-platform/derivatives', requireDataViewAccess, async (req: Request, res: Response) => {
    try {
      const symbol = sanitizeSymbolParam(req.query.symbol, 'BTCUSDT');
      const timeframe = parseTimeframe(req.query.timeframe, '1h');
      const symInfo = await resolveSymbolInfo(symbol);
      const analytics = await fetchDerivativesAnalytics(symInfo, timeframe);
      try {
        getMarketStorage().saveAnalyticsSnapshot(symbol, 'derivatives_bundle', timeframe, {
          venueComparison: analytics.venueComparison,
          fetchedAt: analytics.fetchedAt,
        });
      } catch {
        // non-fatal
      }
      res.json({ ok: true, ...analytics });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to fetch multi-exchange derivatives analytics.',
      });
    }
  });

  router.get('/api/data-platform/liquidations', requireDataViewAccess, (req: Request, res: Response) => {
    const rawSym = String(req.query.symbol || 'ALL').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const symbol = !rawSym || rawSym === 'ALL' ? 'ALL' : rawSym.endsWith('USDT') ? rawSym : `${rawSym}USDT`;
    const rawEx = String(req.query.exchange || 'all').toLowerCase();
    const exchange =
      rawEx === 'binance' || rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc' || rawEx === 'bitget'
        ? rawEx
        : 'all';
    const limit = Math.max(10, Math.min(200, Number(req.query.limit) || 100));

    const feed = getLiquidationsFeed(symbol, exchange, limit);
    res.json({
      ok: true,
      symbol,
      exchange,
      ...feed,
    });
  });

  router.get('/api/data-platform/liquidation-map', requireDataViewAccess, async (req: Request, res: Response) => {
    try {
      const symbol = sanitizeSymbolParam(req.query.symbol, 'BTCUSDT');
      const exchangeMode = parseExchangeMode(req.query.exchange, 'combined');
      const timeframe = parseTimeframe(req.query.timeframe, '15m');

      const [symInfo, candles, analytics] = await Promise.all([
        resolveSymbolInfo(symbol),
        fetchFuturesKlines(symbol, exchangeMode, timeframe, 120),
        resolveSymbolInfo(symbol).then((info) => fetchDerivativesAnalytics(info, timeframe)).catch(() => null),
      ]);

      const latestGlobalLs =
        analytics && analytics.longShortAccounts.length > 0
          ? analytics.longShortAccounts[analytics.longShortAccounts.length - 1].longShortRatio
          : null;

      const venueOiSum = analytics
        ? analytics.venueComparison.reduce((acc, v) => acc + (v.openInterestUsd || 0), 0)
        : 0;

      const mapPayload = computeEstimatedLiquidationMap(
        symbol,
        candles,
        venueOiSum > 0 ? venueOiSum : symInfo.openInterestUsd,
        latestGlobalLs,
      );

      res.json({ ok: true, ...mapPayload });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to compute estimated liquidation clusters.',
      });
    }
  });

  router.get('/api/data-platform/volume-profile', requireDataViewAccess, async (req: Request, res: Response) => {
    try {
      const symbol = sanitizeSymbolParam(req.query.symbol, 'BTCUSDT');
      const exchangeMode = parseExchangeMode(req.query.exchange, 'combined');
      const timeframe = parseTimeframe(req.query.timeframe, '15m');
      const limit = Math.max(40, Math.min(240, Number(req.query.limit) || 140));

      const session = await getOrCreateDataViewSession(symbol, exchangeMode, timeframe, 100_000).catch(
        () => null,
      );
      const bootstrap = session ? session.getBootstrapPayload() : null;
      const candles =
        bootstrap && bootstrap.candles.length >= 20
          ? bootstrap.candles.slice(-limit)
          : await fetchFuturesKlines(symbol, exchangeMode, timeframe, limit);

      const profile = computeVolumeAndMarketProfile(
        symbol,
        exchangeMode,
        timeframe,
        candles,
        bootstrap?.footprintCandles || [],
      );

      try {
        getMarketStorage().saveAnalyticsSnapshot(symbol, 'volume_profile', timeframe, {
          pocPrice: profile.pocPrice,
          vahPrice: profile.vahPrice,
          valPrice: profile.valPrice,
          totalVolume: profile.totalVolume,
        });
      } catch {
        // non-fatal
      }

      res.json({ ok: true, ...profile });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to calculate Volume Profile & Market Profile.',
      });
    }
  });

  router.get('/api/data-platform/archive', requireDataViewAccess, (req: Request, res: Response) => {
    const rawType = String(req.query.type || 'candles').toLowerCase();
    const type = VALID_ARCHIVE_TYPES.has(rawType)
      ? (rawType as 'candles' | 'whales' | 'liquidations' | 'oi' | 'funding' | 'heatmaps')
      : 'candles';
    const rawSym = String(req.query.symbol || 'BTCUSDT').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const symbol =
      type === 'liquidations' && (!rawSym || rawSym === 'ALL')
        ? 'ALL'
        : sanitizeSymbolParam(rawSym, 'BTCUSDT');
    const limit = Math.max(10, Math.min(250, Number(req.query.limit) || 100));

    const storage = getMarketStorage();
    const rows = storage.queryArchive(type, symbol, limit);
    res.json({
      ok: true,
      type,
      symbol,
      count: rows.length,
      rows,
      diagnostics: storage.getStorageDiagnostics(),
    });
  });

  router.get('/api/data-platform/deepmap-playback', requireDataViewAccessForFeature('deep-data'), (req: Request, res: Response) => {
    const cfg = loadDataViewConfig();
    const symbol = sanitizeSymbolParam(req.query.symbol, cfg.defaultSymbol || 'BTCUSDT');
    const exchangeMode = parseExchangeMode(req.query.exchange, cfg.defaultExchange || 'combined');
    const timeframe = parseTimeframe(req.query.timeframe, cfg.defaultTimeframe || '1m');
    const limit = Math.max(20, Math.min(360, Number(req.query.limit) || 180));

    const storage = getMarketStorage();
    const playback = storage.getDeepMapPlaybackSeries(symbol, exchangeMode, timeframe, limit);
    res.json({ ok: true, ...playback });
  });

  // Alerts CRUD (Protected by Firebase Authentication + Single Active Session)
  router.get(
    '/api/data-platform/alerts',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const { rules, history } = getMarketStorage().listUserAlerts(user.uid);
      res.json({ ok: true, rules, history });
    },
  );

  router.post(
    '/api/data-platform/alerts',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;

      const body = (req.body || {}) as Record<string, unknown>;
      const metric = String(body.metric || '') as AlertMetricType;
      if (!VALID_ALERT_METRICS.has(metric)) {
        res.status(400).json({ error: 'Invalid alert metric type.' });
        return;
      }

      const rawSym = String(body.symbol || 'BTCUSDT').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const symbol =
        metric === 'liquidation_above' && (!rawSym || rawSym === 'ALL')
          ? 'ALL'
          : sanitizeSymbolParam(rawSym, 'BTCUSDT');
      const exchange = parseExchangeMode(body.exchange, 'combined');
      const threshold = Number(body.threshold);

      if (!Number.isFinite(threshold)) {
        res.status(400).json({ error: 'Alert threshold must be a valid finite number.' });
        return;
      }
      if (
        (metric === 'price_above' ||
          metric === 'price_below' ||
          metric === 'whale_trade_above' ||
          metric === 'liquidation_above') &&
        threshold <= 0
      ) {
        res.status(400).json({ error: 'Price and USD alert thresholds must be greater than zero.' });
        return;
      }
      if ((metric === 'funding_above' || metric === 'funding_below') && Math.abs(threshold) > 10) {
        res.status(400).json({ error: 'Funding percentage threshold must be between -10% and +10%.' });
        return;
      }

      const cooldownMin = Number(body.cooldownMin || 15);
      const note = typeof body.note === 'string' ? body.note : '';

      const rule = getMarketStorage().createUserAlert(user.uid, {
        symbol,
        exchange,
        metric,
        threshold,
        cooldownMin: Number.isFinite(cooldownMin) ? cooldownMin : 15,
        note,
      });
      res.status(201).json({ ok: true, rule });
    },
  );

  router.patch(
    '/api/data-platform/alerts/:id',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const id = String(req.params.id || '').trim();
      const enabled = Boolean((req.body as { enabled?: unknown })?.enabled);
      const updated = getMarketStorage().toggleUserAlert(user.uid, id, enabled);
      if (!updated) {
        res.status(404).json({ error: 'Alert rule not found.' });
        return;
      }
      res.json({ ok: true, id, enabled });
    },
  );

  router.delete(
    '/api/data-platform/alerts/:id',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const id = String(req.params.id || '').trim();
      const removed = getMarketStorage().deleteUserAlert(user.uid, id);
      if (!removed) {
        res.status(404).json({ error: 'Alert rule not found.' });
        return;
      }
      res.json({ ok: true, id });
    },
  );

  router.get(
    '/api/data-platform/settings',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const settings = getMarketStorage().getUserSettings(user.uid);
      res.json({ ok: true, settings });
    },
  );

  router.post(
    '/api/data-platform/settings',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const clean = {
        ...body,
        updatedAt: new Date().toISOString(),
      };
      getMarketStorage().saveUserSettings(user.uid, clean);
      res.json({ ok: true, settings: clean });
    },
  );

  return router;
}
