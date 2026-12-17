import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  DATA_PLATFORM_PORT,
  evaluateDataViewAccess,
  getAllowedOrigins,
} from './config.ts';
import { createDataPlatformRouter } from './routes.ts';
import { startLiquidationHub, stopLiquidationHub } from './engines/liquidationHub.ts';
import { attachDataViewWebSocketServer, stopAllDataViewSessions } from '../dataViewEngine.ts';
import { getMarketStorage } from './storage/marketStorage.ts';

const isProduction = process.env.NODE_ENV === 'production';
const DIST_DATA_DIR = path.resolve(process.cwd(), 'dist-data');

async function startStandaloneDataPlatform(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Origin-restricted CORS when standalone backend serves an independent domain (e.g. data.tradewithrose.com)
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.length > 0) {
    app.use((req, res, next) => {
      const origin = req.headers.origin;
      if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  // Warm SQLite schema & retention worker immediately on boot
  getMarketStorage();

  // Mount independent Data Intelligence API router
  app.use(createDataPlatformRouter());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'trade-with-rose-data-intelligence-standalone' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(process.cwd(), 'vite.data.config.ts'),
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/ws/')) {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), 'data.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    app.use(express.static(DIST_DATA_DIR, { index: false }));
    app.get('*', (_req, res) => {
      const entry = path.join(DIST_DATA_DIR, 'data.html');
      const fallback = path.join(DIST_DATA_DIR, 'index.html');
      const target = fs.existsSync(entry) ? entry : fallback;
      res.sendFile(target);
    });
  }

  const server = app.listen(DATA_PLATFORM_PORT, '0.0.0.0', () => {
    console.log(
      `Trade With Rose Data Intelligence standalone server listening on http://0.0.0.0:${DATA_PLATFORM_PORT}`,
    );
    startLiquidationHub();
  });

  attachDataViewWebSocketServer(server, async (token) => {
    const result = await evaluateDataViewAccess(token);
    return {
      allowed: result.access.allowed,
      status: result.status,
      error: result.error,
      whaleThresholdUsd: result.access.whaleThresholdUsd,
    };
  });

  const shutdown = () => {
    stopAllDataViewSessions();
    stopLiquidationHub();
    server.close(() => process.exit(0));
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startStandaloneDataPlatform().catch((err) => {
  console.error('Failed to start Data Intelligence standalone server:', err);
  process.exit(1);
});
