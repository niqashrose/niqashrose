import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  getAssetDetails,
  getExchangeKlines,
  getExchangeOrderBook,
  getFuturesBubblesData,
  getFuturesContractChanges,
  getFuturesFvgScannerData,
  getLiveBubbleMarketCaps,
  getLiveRsiHeatmap,
  getMarketOverview,
  getMarketTickers,
} from './server/marketService.ts';
import { scanTokenExchangeListings } from './server/tokenExchangeScanner.ts';
import {
  getLiveFutures1hAlerts,
  scanTokenLargeLimitOrders,
  scanTokenMultiExchangeWalls,
} from './server/tokenWallScanner.ts';
import {
  registerSseClient,
  setHubDynamicSymbolsProvider,
  startLiveStreamHub,
  stopLiveStreamHub,
} from './server/liveStreamHub.ts';
import {
  checkRoseAiRateLimit,
  generateRoseAiReply,
  RoseAiServiceError,
} from './server/roseAiService.ts';
import {
  DEFAULT_WHATSAPP_WELCOME_MESSAGE,
  validateAndBuildWhatsApp,
} from './src/lib/whatsapp.ts';
import {
  attachDataViewWebSocketServer,
  stopAllDataViewSessions,
} from './server/dataViewEngine.ts';
import {
  evaluateDataViewAccess,
  loadFirebaseAppletConfig,
  saveDataViewConfigToDisk,
  verifyFirebaseUserToken,
} from './server/data-platform/config.ts';
import {
  getPublishedConfigFromStore,
  loadSiteCmsState,
  makeCmsId,
  saveSiteCmsState,
} from './server/siteCmsStore.ts';
import { createDataPlatformRouter } from './server/data-platform/routes.ts';
import { createOwnerPanelRouter } from './server/ownerRoutes.ts';
import {
  startLiquidationHub,
  stopLiquidationHub,
} from './server/data-platform/engines/liquidationHub.ts';
import { closeMarketStorage, getMarketStorage } from './server/data-platform/storage/marketStorage.ts';
import {
  requireAuthenticatedAdminSession,
  requireAuthenticatedSession,
} from './server/authSession.ts';
import type {
  BubbleTimeframe,
  ExchangeId,
  FvgScannerTimeframe,
  KlineInterval,
  MarketCategory,
} from './src/types/market.ts';
import {
  createDefaultOwnerThemeCatalog,
  sanitizeOwnerThemeCatalog,
} from './src/utils/themeManager.ts';
import {
  WEBSITE_THEME_IDS,
  applyWebsiteThemeAction,
  createDefaultWebsiteThemeState,
  isValidWebsiteThemeAction,
  isValidWebsiteThemeId,
  sanitizeWebsiteThemeState,
  type WebsiteThemeRegistryState,
} from './src/types/websiteTheme.ts';
import {
  createDefaultExperience3DConfig,
  sanitizeExperience3DConfig,
  type Experience3DConfigState,
} from './src/types/experience3d.ts';
import {
  DEFAULT_ANDROID_APK_URL,
  isValidApkAppId,
  resolveApkDownloadTarget,
  VALID_APK_APP_IDS,
} from './server/apkDownload.ts';
import {
  buildAppShareUrl,
  getAllCatalogApps,
  normalizeAppImageUrl,
  resolveAppFromConfig,
} from './src/utils/appCatalog.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const DIST_DATA_DIR = path.resolve(process.cwd(), 'dist-data');
const DIST_DEEPMAP_DIR = path.resolve(process.cwd(), 'dist-deepmap');
const SEO_SNAPSHOT_PATH = path.join(UPLOADS_DIR, 'seo-snapshot.json');
const HERO_VIDEOS_CONFIG_PATH = path.join(UPLOADS_DIR, 'hero-videos-config.json');
const BACKGROUND_MUSIC_CONFIG_PATH = path.join(UPLOADS_DIR, 'background-music-config.json');
const WHATSAPP_SUPPORT_CONFIG_PATH = path.join(UPLOADS_DIR, 'whatsapp-support-config.json');
const THEME_CATALOG_CONFIG_PATH = path.join(UPLOADS_DIR, 'theme-catalog-config.json');
const WEBSITE_THEMES_CONFIG_PATH = path.join(UPLOADS_DIR, 'website-themes-config.json');
const EXPERIENCE_3D_CONFIG_PATH = path.join(UPLOADS_DIR, 'experience-3d-config.json');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const firebaseConfig = loadFirebaseAppletConfig();

interface VerifiedAdmin {
  uid: string;
  email: string;
}

interface AuthenticatedRequest extends Request {
  adminUser?: VerifiedAdmin;
}

const requireAdmin = requireAuthenticatedAdminSession;

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
  'audio/x-m4a',
  'audio/webm',
]);
const ALLOWED_AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.webm']);
const ALLOWED_APK_MIMES = new Set([
  'application/vnd.android.package-archive',
  'application/octet-stream',
  'application/zip',
  'application/x-zip-compressed',
]);

function isApkUpload(file: Express.Multer.File): boolean {
  const ext = path.extname(file.originalname).toLowerCase();
  return ext === '.apk' && ALLOWED_APK_MIMES.has(file.mimetype);
}

function isAudioUpload(file: Express.Multer.File): boolean {
  const ext = path.extname(file.originalname).toLowerCase();
  return ALLOWED_AUDIO_EXTS.has(ext) && ALLOWED_AUDIO_MIMES.has(file.mimetype.toLowerCase());
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',
      'audio/wav': '.wav',
      'audio/x-wav': '.wav',
      'audio/wave': '.wav',
      'audio/ogg': '.ogg',
      'audio/mp4': '.m4a',
      'audio/aac': '.aac',
      'audio/x-m4a': '.m4a',
      'audio/webm': '.webm',
    };
    const rawExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const mimeKey = file.mimetype.toLowerCase();
    const ext = isApkUpload(file) ? '.apk' : extMap[mimeKey] || rawExt;
    const safeBase =
      path
        .basename(file.originalname, path.extname(file.originalname))
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .slice(0, 40) || 'asset';
    const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 150 * 1024 * 1024, // 150 MB max (supports Android APKs & HD videos)
  },
  fileFilter: (_req, file, cb) => {
    if (
      ALLOWED_IMAGE_MIMES.has(file.mimetype) ||
      ALLOWED_VIDEO_MIMES.has(file.mimetype) ||
      isAudioUpload(file) ||
      isApkUpload(file)
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Unsupported file format. Allowed: JPG, PNG, WEBP, GIF, MP4, WEBM, MP3, WAV, OGG, M4A, AAC, APK.',
        ),
      );
    }
  },
});

// ============================================================================
// SEO & Social Crawler Metadata Store (synced from Admin + Firestore REST)
// ============================================================================

interface RouteMetaRecord {
  title: string;
  description: string;
  image: string;
  type?: string;
}

interface SeoSnapshot {
  brandName: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultImage: string;
  routes: Record<string, RouteMetaRecord>;
  apps: {
    signals: { apkUrl: string; apkFilename: string; enabled: boolean; comingSoon: boolean };
    'trading-bot': { apkUrl: string; apkFilename: string; enabled: boolean; comingSoon: boolean };
    academy: { apkUrl: string; apkFilename: string; enabled: boolean; comingSoon: boolean };
    'rose-ai-studio': { apkUrl: string; apkFilename: string; enabled: boolean; comingSoon: boolean };
    'rose-ai-business': { apkUrl: string; apkFilename: string; enabled: boolean; comingSoon: boolean };
  };
  customSlugs: string[];
  updatedAt: number;
}

const DEFAULT_SEO_SNAPSHOT: SeoSnapshot = {
  brandName: 'TRADE WITH ROSE',
  defaultTitle: 'Trade With Rose — The Future of Intelligent Crypto Trading',
  defaultDescription:
    'Explore Trade With Rose: cryptocurrency trading signals, automation technology, educational academy, live market charts, and AI-powered market structure intelligence.',
  defaultImage: '/assets/images/animated_pro_og_preview.jpg',
  routes: {
    '/apps/signals': {
      title: 'Trade With Rose Signals App — Official Download & Features',
      description:
        'Download the official Trade With Rose Signals App. Receive structured crypto setups, entry zones, stop-loss invalidation, and staged take-profit targets.',
      image: '/assets/images/signals_app_showcase_1794703795157.jpg',
    },
    '/apps/trading-bot': {
      title: 'Trade With Rose Trading Bot — Algorithmic Risk-Managed Execution',
      description:
        'Explore the Trade With Rose Trading Bot. Non-custodial exchange API automation with strict daily drawdown guardrails and position-sizing controls.',
      image: '/assets/images/trading_bot_core_1794703796115.jpg',
    },
    '/apps/academy': {
      title: 'Trade With Rose Academy — Market Structure, Liquidity & FVG Mastery',
      description:
        'Master cryptocurrency price delivery, institutional liquidity sweeps, Fair Value Gaps, Order Blocks, and risk management with Trade With Rose Academy.',
      image: '/assets/images/academy_mastery_hub_1794703796094.jpg',
    },
    '/apps/rose-ai-studio': {
      title: 'Rose AI Studio — Your All-in-One AI Creation & Model Studio',
      description:
        'Create AI videos, images, voice and music, train custom voice and character animation models, and save and reuse AI models inside Rose AI Studio.',
      image: '/assets/images/rose_ai_studio_cover_1798043761404.jpg',
    },
    '/apps/rose-ai-business': {
      title: 'Rose AI Business Manager — Your Intelligent AI Business Assistant',
      description:
        'Unify Facebook, Instagram, WhatsApp Business, TikTok, and Discord with AI customer replies, unified inbox, post creation, analytics, and owner approval controls.',
      image: '/assets/images/rose_ai_business_cover_1798043764873.jpg',
    },
  },
  apps: {
    signals: { apkUrl: '', apkFilename: '', enabled: false, comingSoon: true },
    'trading-bot': { apkUrl: '', apkFilename: '', enabled: false, comingSoon: true },
    academy: { apkUrl: '', apkFilename: '', enabled: false, comingSoon: true },
    'rose-ai-studio': { apkUrl: '', apkFilename: '', enabled: false, comingSoon: true },
    'rose-ai-business': { apkUrl: '', apkFilename: '', enabled: false, comingSoon: true },
  },
  customSlugs: [],
  updatedAt: 0,
};

let seoCache: SeoSnapshot | null = null;

function loadSeoSnapshotFromDisk(): SeoSnapshot {
  if (seoCache) return seoCache;
  try {
    if (fs.existsSync(SEO_SNAPSHOT_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(SEO_SNAPSHOT_PATH, 'utf8')) as SeoSnapshot;
      seoCache = parsed;
      return parsed;
    }
  } catch {
    // ignore corrupt cache
  }
  return DEFAULT_SEO_SNAPSHOT;
}

function saveSeoSnapshotToDisk(snapshot: SeoSnapshot): void {
  seoCache = snapshot;
  try {
    fs.writeFileSync(SEO_SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2), 'utf8');
  } catch {
    // ignore disk write issues
  }
}

function getEffectiveSeoSnapshot(): SeoSnapshot {
  const existing = loadSeoSnapshotFromDisk();
  const published = getPublishedConfigFromStore() as Record<string, any> | null;
  if (!published) {
    if (!existing.defaultImage || existing.defaultImage === '/assets/images/hero_crypto_vault_1794703794245.jpg') {
      return { ...existing, defaultImage: '/assets/images/animated_pro_og_preview.jpg' };
    }
    return existing;
  }
  const seo = (published.seo || {}) as Record<string, string>;
  const signals = (published.signalsApp || {}) as Record<string, any>;
  const bot = (published.tradingBot || {}) as Record<string, any>;
  const academy = (published.academy || {}) as Record<string, any>;
  const studio = (published.roseAiStudio || {}) as Record<string, any>;
  const business = (published.roseAiBusiness || {}) as Record<string, any>;
  const state = loadSiteCmsState();

  const rawDefaultImage = String(seo.ogImageUrl || published.heroBannerUrl || existing.defaultImage || '');
  const resolvedDefaultImage =
    !rawDefaultImage || rawDefaultImage === '/assets/images/hero_crypto_vault_1794703794245.jpg'
      ? '/assets/images/animated_pro_og_preview.jpg'
      : rawDefaultImage;

  return {
    brandName: String(published.brandName || existing.brandName),
    defaultTitle: String(seo.siteTitle || existing.defaultTitle),
    defaultDescription: String(seo.metaDescription || existing.defaultDescription),
    defaultImage: resolvedDefaultImage,
    routes: {
      ...existing.routes,
      '/apps/signals': {
        title: String(signals.socialTitle || signals.title || existing.routes['/apps/signals'].title),
        description: String(
          signals.socialDescription || signals.description || existing.routes['/apps/signals'].description,
        ),
        image: String(
          signals.socialImageUrl || signals.showcaseImageUrl || existing.routes['/apps/signals'].image,
        ),
      },
      '/apps/trading-bot': {
        title: String(bot.socialTitle || bot.title || existing.routes['/apps/trading-bot'].title),
        description: String(
          bot.socialDescription || bot.description || existing.routes['/apps/trading-bot'].description,
        ),
        image: String(
          bot.socialImageUrl || bot.showcaseImageUrl || existing.routes['/apps/trading-bot'].image,
        ),
      },
      '/apps/academy': {
        title: String(academy.socialTitle || academy.title || existing.routes['/apps/academy'].title),
        description: String(
          academy.socialDescription || academy.description || existing.routes['/apps/academy'].description,
        ),
        image: String(
          academy.socialImageUrl || academy.showcaseImageUrl || existing.routes['/apps/academy'].image,
        ),
      },
      '/apps/rose-ai-studio': {
        title: String(
          studio.socialTitle ||
            studio.title ||
            existing.routes['/apps/rose-ai-studio']?.title ||
            DEFAULT_SEO_SNAPSHOT.routes['/apps/rose-ai-studio'].title,
        ),
        description: String(
          studio.socialDescription ||
            studio.description ||
            existing.routes['/apps/rose-ai-studio']?.description ||
            DEFAULT_SEO_SNAPSHOT.routes['/apps/rose-ai-studio'].description,
        ),
        image: String(
          studio.socialImageUrl ||
            studio.showcaseImageUrl ||
            existing.routes['/apps/rose-ai-studio']?.image ||
            DEFAULT_SEO_SNAPSHOT.routes['/apps/rose-ai-studio'].image,
        ),
      },
      '/apps/rose-ai-business': {
        title: String(
          business.socialTitle ||
            business.title ||
            existing.routes['/apps/rose-ai-business']?.title ||
            DEFAULT_SEO_SNAPSHOT.routes['/apps/rose-ai-business'].title,
        ),
        description: String(
          business.socialDescription ||
            business.description ||
            existing.routes['/apps/rose-ai-business']?.description ||
            DEFAULT_SEO_SNAPSHOT.routes['/apps/rose-ai-business'].description,
        ),
        image: String(
          business.socialImageUrl ||
            business.showcaseImageUrl ||
            existing.routes['/apps/rose-ai-business']?.image ||
            DEFAULT_SEO_SNAPSHOT.routes['/apps/rose-ai-business'].image,
        ),
      },
    },
    apps: {
      signals: {
        apkUrl: String(signals.androidApkUrl || existing.apps.signals?.apkUrl || ''),
        apkFilename: String(signals.apkFilename || existing.apps.signals?.apkFilename || 'trade-with-rose-signals.apk'),
        enabled: signals.apkEnabled !== undefined ? signals.apkEnabled !== false : Boolean(existing.apps.signals?.enabled),
        comingSoon: signals.comingSoon !== undefined ? Boolean(signals.comingSoon) : (existing.apps.signals?.comingSoon ?? true),
      },
      'trading-bot': {
        apkUrl: String(bot.androidUrl || existing.apps['trading-bot']?.apkUrl || ''),
        apkFilename: String(bot.apkFilename || existing.apps['trading-bot']?.apkFilename || 'trade-with-rose-bot.apk'),
        enabled: bot.apkEnabled !== undefined ? bot.apkEnabled !== false : Boolean(existing.apps['trading-bot']?.enabled),
        comingSoon: bot.comingSoon !== undefined ? Boolean(bot.comingSoon) : (existing.apps['trading-bot']?.comingSoon ?? true),
      },
      academy: {
        apkUrl: String(academy.androidApkUrl || academy.appUrl || existing.apps.academy?.apkUrl || ''),
        apkFilename: String(academy.apkFilename || existing.apps.academy?.apkFilename || 'trade-with-rose-academy.apk'),
        enabled: academy.apkEnabled !== undefined ? academy.apkEnabled !== false : Boolean(existing.apps.academy?.enabled),
        comingSoon: academy.comingSoon !== undefined ? Boolean(academy.comingSoon) : (existing.apps.academy?.comingSoon ?? true),
      },
      'rose-ai-studio': {
        apkUrl: String(studio.androidApkUrl || existing.apps['rose-ai-studio']?.apkUrl || ''),
        apkFilename: String(studio.apkFilename || existing.apps['rose-ai-studio']?.apkFilename || 'rose-ai-studio.apk'),
        enabled: studio.apkEnabled !== undefined ? studio.apkEnabled !== false : (existing.apps['rose-ai-studio']?.enabled ?? true),
        comingSoon: studio.comingSoon !== undefined ? Boolean(studio.comingSoon) : (existing.apps['rose-ai-studio']?.comingSoon ?? true),
      },
      'rose-ai-business': {
        apkUrl: String(business.androidApkUrl || existing.apps['rose-ai-business']?.apkUrl || ''),
        apkFilename: String(business.apkFilename || existing.apps['rose-ai-business']?.apkFilename || 'rose-ai-business-manager.apk'),
        enabled: business.apkEnabled !== undefined ? business.apkEnabled !== false : (existing.apps['rose-ai-business']?.enabled ?? true),
        comingSoon: business.comingSoon !== undefined ? Boolean(business.comingSoon) : (existing.apps['rose-ai-business']?.comingSoon ?? true),
      },
    },
    customSlugs:
      state.customPages.length > 0
        ? state.customPages.filter((p) => p.isPublished).map((p) => p.slug)
        : existing.customSlugs,
    updatedAt: existing.updatedAt || Date.now(),
  };
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function getBaseUrl(req: Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim();
  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim();
  const proto = forwardedProto || req.protocol || 'https';
  const host = forwardedHost || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function toAbsoluteUrl(rawUrl: string, baseUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return `${baseUrl}/assets/images/animated_pro_og_preview.jpg`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${baseUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

function buildEffectiveAppCatalogConfig(snapshot: SeoSnapshot): Record<string, any> {
  const published = (getPublishedConfigFromStore() as Record<string, any> | null) || {};
  const routes = snapshot.routes || {};
  const mergeApp = (
    existing: unknown,
    routeKey: string,
    snapApp: { apkUrl: string; apkFilename: string; enabled: boolean; comingSoon: boolean } | undefined,
    extra: Record<string, any> = {},
  ) => {
    const rec = existing && typeof existing === 'object' ? (existing as Record<string, any>) : {};
    const routeMeta = routes[routeKey];
    return {
      ...rec,
      ...extra,
      socialTitle: rec.socialTitle || routeMeta?.title || '',
      socialDescription: rec.socialDescription || routeMeta?.description || '',
      socialImageUrl: normalizeAppImageUrl(
        rec.socialImageUrl || routeMeta?.image || '',
        '',
      ),
      showcaseImageUrl: normalizeAppImageUrl(
        rec.showcaseImageUrl || routeMeta?.image || '',
        '',
      ),
      androidApkUrl: rec.androidApkUrl || snapApp?.apkUrl || '',
      apkFilename: rec.apkFilename || snapApp?.apkFilename || '',
      apkEnabled: rec.apkEnabled !== undefined ? rec.apkEnabled : snapApp?.enabled ?? true,
      comingSoon: rec.comingSoon !== undefined ? rec.comingSoon : snapApp?.comingSoon ?? false,
    };
  };

  return {
    ...published,
    brandName: published.brandName || snapshot.brandName || 'Trade With Rose',
    signalsApp: mergeApp(published.signalsApp, '/apps/signals', snapshot.apps?.signals),
    tradingBot: mergeApp(published.tradingBot, '/apps/trading-bot', snapshot.apps?.['trading-bot'], {
      androidUrl:
        (published.tradingBot as Record<string, any> | undefined)?.androidUrl ||
        snapshot.apps?.['trading-bot']?.apkUrl ||
        '',
    }),
    academy: mergeApp(published.academy, '/apps/academy', snapshot.apps?.academy),
    roseAiStudio: mergeApp(
      published.roseAiStudio,
      '/apps/rose-ai-studio',
      snapshot.apps?.['rose-ai-studio'],
    ),
    roseAiBusiness: mergeApp(
      published.roseAiBusiness,
      '/apps/rose-ai-business',
      snapshot.apps?.['rose-ai-business'],
    ),
  };
}

function injectCrawlerMeta(html: string, req: Request, snapshot: SeoSnapshot): string {
  const rawPath = (req.originalUrl || req.path || '/').split('?')[0];
  const cleanPath = rawPath.replace(/\/+$/, '') || '/';
  const baseUrl = getBaseUrl(req);

  const effectiveConfig = buildEffectiveAppCatalogConfig(snapshot);
  const appEntry = resolveAppFromConfig(effectiveConfig, cleanPath);

  const normalizedPath =
    cleanPath === '/apps/bot'
      ? '/apps/trading-bot'
      : cleanPath === '/academy'
        ? '/apps/academy'
        : cleanPath;
  const routeMeta =
    snapshot.routes[normalizedPath] ||
    snapshot.routes[cleanPath] ||
    (appEntry ? snapshot.routes[appEntry.legacyPath] : undefined);

  const title = appEntry
    ? appEntry.socialTitle || `${appEntry.title} — Trade With Rose`
    : routeMeta?.title || snapshot.defaultTitle;
  const description = appEntry
    ? appEntry.socialDescription || appEntry.shortDescription || appEntry.description
    : routeMeta?.description || snapshot.defaultDescription;
  const rawImg = appEntry
    ? normalizeAppImageUrl(
        appEntry.socialImageUrl || appEntry.coverImage,
        snapshot.defaultImage,
      )
    : normalizeAppImageUrl(routeMeta?.image, snapshot.defaultImage);
  const absImg = toAbsoluteUrl(rawImg, baseUrl);
  const canonical = appEntry
    ? buildAppShareUrl(baseUrl, appEntry.sharePath)
    : `${baseUrl}${cleanPath === '/' ? '' : cleanPath}`;
  const siteName = 'Trade With Rose';

  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const safeImg = escapeHtmlAttr(absImg);
  const safeUrl = escapeHtmlAttr(canonical);
  const safeBrand = escapeHtmlAttr(siteName);
  const safeImgAlt = escapeHtmlAttr(
    appEntry ? `${appEntry.title} cover preview` : `${siteName} preview`,
  );

  let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="website" />`,
  );
  out = out.replace(
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:site_name" content="${safeBrand}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:card"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:card" content="summary_large_image" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  );

  out = out.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace(/<meta\s+property="og:(?:url|image(?::[^"]+)?)"\s+content="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace(/<meta\s+name="twitter:(?:url|image(?::[^"]+)?)"\s+content="[^"]*"\s*\/?>\s*/gi, '');

  const lowerImgPath = absImg.toLowerCase();
  const imgMime = lowerImgPath.endsWith('.png')
    ? 'image/png'
    : lowerImgPath.endsWith('.webp')
      ? 'image/webp'
      : 'image/jpeg';

  const extraTagsList = [
    `<link rel="canonical" href="${safeUrl}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta property="og:image" content="${safeImg}" />`,
    `<meta property="og:image:secure_url" content="${safeImg}" />`,
    `<meta property="og:image:type" content="${imgMime}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${safeImgAlt}" />`,
    `<meta name="twitter:url" content="${safeUrl}" />`,
    `<meta name="twitter:image" content="${safeImg}" />`,
    `<meta name="twitter:image:alt" content="${safeImgAlt}" />`,
  ];

  if (appEntry) {
    const appJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: appEntry.title,
      alternateName: appEntry.subtitle || undefined,
      applicationCategory: appEntry.category || 'FinanceApplication',
      operatingSystem: appEntry.minAndroidVersion
        ? `Android (${appEntry.minAndroidVersion})`
        : 'Android',
      softwareVersion: appEntry.version || undefined,
      datePublished: appEntry.releaseDate || undefined,
      fileSize: appEntry.apkFileSize || undefined,
      description: appEntry.shortDescription || appEntry.description,
      image: absImg,
      screenshot: appEntry.screenshots.slice(0, 6).map((shot) => toAbsoluteUrl(shot, baseUrl)),
      url: canonical,
      author: {
        '@type': 'Organization',
        name: appEntry.developer || siteName,
        url: baseUrl,
      },
      publisher: {
        '@type': 'Organization',
        name: siteName,
        url: baseUrl,
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    };
    extraTagsList.push(
      `<script type="application/ld+json">${escapeJsonLd(appJsonLd)}</script>`,
    );
  }

  return out.replace('</head>', `    ${extraTagsList.join('\n    ')}\n  </head>`);
}

// ============================================================================
// Live Market Data Cache
// ============================================================================

interface MarketCoin {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number | null;
  high24h: number | null;
  low24h: number | null;
  sparkline: number[];
  tradingViewSymbol: string;
}

interface MarketCache {
  fetchedAt: number;
  source: string;
  coins: MarketCoin[];
}

let marketCache: MarketCache | null = null;
const MARKET_CACHE_TTL_MS = 25_000;

const TV_SYMBOL_MAP: Record<string, string> = {
  btc: 'BINANCE:BTCUSDT',
  eth: 'BINANCE:ETHUSDT',
  bnb: 'BINANCE:BNBUSDT',
  sol: 'BINANCE:SOLUSDT',
  xrp: 'BINANCE:XRPUSDT',
  ada: 'BINANCE:ADAUSDT',
  avax: 'BINANCE:AVAXUSDT',
  link: 'BINANCE:LINKUSDT',
  dot: 'BINANCE:DOTUSDT',
  doge: 'BINANCE:DOGEUSDT',
};

async function fetchCoinGeckoMarket(): Promise<MarketCoin[]> {
  const url =
    'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,binancecoin,solana,ripple,cardano,avalanche-2,chainlink,polkadot,dogecoin&order=market_cap_desc&per_page=10&page=1&sparkline=true&price_change_percentage=24h';
  const resp = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'TradeWithRose/1.0' },
    signal: AbortSignal.timeout(7000),
  });
  if (!resp.ok) {
    throw new Error(`CoinGecko responded with ${resp.status}`);
  }
  const rows = (await resp.json()) as Array<{
    id: string;
    symbol: string;
    name: string;
    current_price: number;
    price_change_percentage_24h: number;
    total_volume: number;
    market_cap: number;
    high_24h: number;
    low_24h: number;
    sparkline_in_7d?: { price?: number[] };
  }>;
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('CoinGecko returned empty market payload');
  }
  return rows.map((row) => ({
    id: row.id,
    symbol: row.symbol.toUpperCase(),
    name: row.name,
    price: row.current_price,
    change24h: row.price_change_percentage_24h ?? 0,
    volume24h: row.total_volume ?? 0,
    marketCap: row.market_cap ?? null,
    high24h: row.high_24h ?? null,
    low24h: row.low_24h ?? null,
    sparkline: (row.sparkline_in_7d?.price || []).slice(-24),
    tradingViewSymbol: TV_SYMBOL_MAP[row.symbol.toLowerCase()] || `BINANCE:${row.symbol.toUpperCase()}USDT`,
  }));
}

async function fetchBinanceFallbackMarket(): Promise<MarketCoin[]> {
  const pairs = [
    { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', pair: 'BTCUSDT' },
    { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', pair: 'ETHUSDT' },
    { id: 'binancecoin', symbol: 'BNB', name: 'BNB', pair: 'BNBUSDT' },
    { id: 'solana', symbol: 'SOL', name: 'Solana', pair: 'SOLUSDT' },
    { id: 'ripple', symbol: 'XRP', name: 'XRP', pair: 'XRPUSDT' },
    { id: 'cardano', symbol: 'ADA', name: 'Cardano', pair: 'ADAUSDT' },
    { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', pair: 'AVAXUSDT' },
    { id: 'chainlink', symbol: 'LINK', name: 'Chainlink', pair: 'LINKUSDT' },
  ];
  const symbolsParam = encodeURIComponent(JSON.stringify(pairs.map((p) => p.pair)));
  const resp = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${symbolsParam}`, {
    signal: AbortSignal.timeout(7000),
  });
  if (!resp.ok) {
    throw new Error(`Binance responded with ${resp.status}`);
  }
  const rows = (await resp.json()) as Array<{
    symbol: string;
    lastPrice: string;
    priceChangePercent: string;
    quoteVolume: string;
    highPrice: string;
    lowPrice: string;
  }>;
  const byPair = new Map(rows.map((r) => [r.symbol, r]));
  return pairs
    .map((meta): MarketCoin | null => {
      const r = byPair.get(meta.pair);
      if (!r) return null;
      return {
        id: meta.id,
        symbol: meta.symbol,
        name: meta.name,
        price: Number(r.lastPrice),
        change24h: Number(r.priceChangePercent),
        volume24h: Number(r.quoteVolume),
        marketCap: null,
        high24h: Number(r.highPrice),
        low24h: Number(r.lowPrice),
        sparkline: [],
        tradingViewSymbol: `BINANCE:${meta.pair}`,
      };
    })
    .filter((item): item is MarketCoin => item !== null);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Serve uploaded media & APK files safely
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: false,
      setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        if (filePath.toLowerCase().endsWith('.apk')) {
          res.setHeader('Content-Type', 'application/vnd.android.package-archive');
          res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
        }
      },
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'trade-with-rose' });
  });

  // Live Cryptocurrency Market Proxy
  app.get('/api/market/live', async (_req, res) => {
    const now = Date.now();
    if (marketCache && now - marketCache.fetchedAt < MARKET_CACHE_TTL_MS) {
      res.json({
        status: 'live',
        source: marketCache.source,
        updatedAt: new Date(marketCache.fetchedAt).toISOString(),
        coins: marketCache.coins,
      });
      return;
    }

    try {
      const coins = await fetchCoinGeckoMarket();
      marketCache = { fetchedAt: now, source: 'CoinGecko Live Market API', coins };
      res.json({
        status: 'live',
        source: marketCache.source,
        updatedAt: new Date(now).toISOString(),
        coins,
      });
      return;
    } catch {
      try {
        const coins = await fetchBinanceFallbackMarket();
        marketCache = { fetchedAt: now, source: 'Binance Spot 24h Live Feed', coins };
        res.json({
          status: 'live',
          source: marketCache.source,
          updatedAt: new Date(now).toISOString(),
          coins,
        });
        return;
      } catch (err) {
        if (marketCache) {
          res.json({
            status: 'cached',
            source: `${marketCache.source} (Cached)`,
            updatedAt: new Date(marketCache.fetchedAt).toISOString(),
            coins: marketCache.coins,
          });
          return;
        }
        res.status(503).json({
          status: 'unavailable',
          source: 'None',
          error: err instanceof Error ? err.message : 'Live market feeds temporarily unreachable.',
          coins: [],
        });
      }
    }
  });

  // Comprehensive Multi-Exchange Market Overview (Global BTC Dom, Trending, Provider Health)
  app.get('/api/market/overview', async (_req, res) => {
    try {
      const overview = await getMarketOverview();
      res.json(overview);
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'Failed to load market overview.',
      });
    }
  });

  // Separated Spot & USDT Perpetual Futures Tickers across Binance, Bybit, OKX, and MEXC
  app.get('/api/market/tickers', async (req, res) => {
    const rawType = String(req.query.marketType || 'spot').toLowerCase();
    const marketType: MarketCategory = rawType === 'futures' ? 'futures' : 'spot';
    const rawEx = String(req.query.exchange || 'all').toLowerCase();
    const exchange: 'all' | ExchangeId =
      rawEx === 'binance' || rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc'
        ? rawEx
        : 'all';

    try {
      const payload = await getMarketTickers(marketType, exchange);
      res.json(payload);
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'Failed to fetch market tickers.',
        marketType,
        tickers: [],
        providers: [],
      });
    }
  });

  // Exchange-Native OHLCV Candlesticks (1m, 3m, 5m, 15m, 30m, 1h, 4h, 12h, 1d, 1w, 1M, 1Y)
  app.get('/api/market/klines', async (req, res) => {
    const rawEx = String(req.query.exchange || 'binance').toLowerCase();
    const exchange: ExchangeId =
      rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc' ? rawEx : 'binance';
    const rawType = String(req.query.marketType || 'spot').toLowerCase();
    const marketType: MarketCategory = rawType === 'futures' ? 'futures' : 'spot';
    const symbol = String(req.query.symbol || 'BTCUSDT');
    const rawInt = String(req.query.interval || '1h');
    const validIntervals: KlineInterval[] = [
      '1m',
      '3m',
      '5m',
      '15m',
      '30m',
      '1h',
      '4h',
      '12h',
      '1d',
      '1w',
      '1M',
      '1Y',
    ];
    const interval: KlineInterval = validIntervals.includes(rawInt as KlineInterval)
      ? (rawInt as KlineInterval)
      : '1h';
    const limit = Number(req.query.limit || 260);

    try {
      const data = await getExchangeKlines(exchange, marketType, symbol, interval, limit);
      res.json(data);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to fetch OHLCV candles from exchange.',
      });
    }
  });

  // Genuine Exchange Order Book Depth Snapshot (Bid/Ask resting liquidity)
  app.get('/api/market/orderbook', async (req, res) => {
    const rawEx = String(req.query.exchange || 'binance').toLowerCase();
    const exchange: ExchangeId =
      rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc' ? rawEx : 'binance';
    const rawType = String(req.query.marketType || 'spot').toLowerCase();
    const marketType: MarketCategory = rawType === 'futures' ? 'futures' : 'spot';
    const symbol = String(req.query.symbol || 'BTCUSDT');
    const limit = Number(req.query.limit || 25);

    try {
      const book = await getExchangeOrderBook(exchange, marketType, symbol, limit);
      res.json(book);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to fetch exchange order book.',
      });
    }
  });

  // Dedicated Coin Market Details across Exchanges (Spot & Futures kept strictly separate)
  app.get('/api/market/details/:baseSymbol', async (req, res) => {
    const sym = String(req.params.baseSymbol || 'BTC');
    try {
      const details = await getAssetDetails(sym);
      res.json(details);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to fetch asset market details.',
      });
    }
  });

  // Live Wilder RSI Heatmap (Futures-Only perpetual contracts, never Spot or stored)
  app.get('/api/market/rsi-heatmap', async (req, res) => {
    const rawEx = String(req.query.exchange || 'all').toLowerCase();
    const exchange: 'all' | ExchangeId =
      rawEx === 'binance' || rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc'
        ? rawEx
        : 'all';
    const rawTf = String(req.query.timeframe || '1h');
    const validIntervals: KlineInterval[] = [
      '1m',
      '3m',
      '5m',
      '15m',
      '30m',
      '1h',
      '4h',
      '12h',
      '1d',
      '1w',
      '1M',
      '1Y',
    ];
    const timeframe: KlineInterval = validIntervals.includes(rawTf as KlineInterval)
      ? (rawTf as KlineInterval)
      : '1h';
    const period = Number(req.query.period || 14);
    const overbought = Number(req.query.overbought || 70);
    const oversold = Number(req.query.oversold || 30);
    const limit = Number(req.query.limit || 28);

    try {
      const payload = await getLiveRsiHeatmap({
        exchange,
        marketType: 'futures',
        timeframe,
        period,
        overbought,
        oversold,
        limit,
      });
      if (payload.status === 'unavailable' && payload.items.length === 0) {
        res.status(503).json(payload);
        return;
      }
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        status: 'unavailable',
        marketType: 'futures',
        items: [],
        error: err instanceof Error ? err.message : 'Failed to calculate live Futures RSI heatmap.',
      });
    }
  });

  // Live Futures-Only Multi-Timeframe Crypto Bubbles (strictly active USDT Perpetuals)
  app.get('/api/market/futures/bubbles', async (req, res) => {
    const rawEx = String(req.query.exchange || 'all').toLowerCase();
    const exchange: 'all' | ExchangeId =
      rawEx === 'binance' || rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc'
        ? rawEx
        : 'all';
    const rawTf = String(req.query.timeframe || '24h').toLowerCase();
    const validTfs: BubbleTimeframe[] = ['1m', '5m', '15m', '1h', '4h', '24h'];
    const timeframe: BubbleTimeframe = validTfs.includes(rawTf as BubbleTimeframe)
      ? (rawTf as BubbleTimeframe)
      : '24h';
    const limit = Number(req.query.limit || 240);

    try {
      const payload = await getFuturesBubblesData({ exchange, timeframe, limit });
      if (payload.status === 'unavailable' && payload.items.length === 0) {
        res.status(503).json(payload);
        return;
      }
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        status: 'unavailable',
        marketType: 'futures',
        items: [],
        providers: [],
        error: err instanceof Error ? err.message : 'Failed to fetch live Futures bubble feed.',
      });
    }
  });

  // Real-Time Confirmed FVG Scanner (15m / 1h / 1d Closed-Candle Patterns)
  app.get('/api/market/futures/fvg-scanner', async (req, res) => {
    const rawEx = String(req.query.exchange || 'binance').toLowerCase();
    const exchange: 'all' | ExchangeId =
      rawEx === 'binance' || rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc'
        ? rawEx
        : rawEx === 'all'
          ? 'all'
          : 'binance';
    const rawTf = String(req.query.timeframe || '1h').toLowerCase();
    const timeframe: FvgScannerTimeframe =
      rawTf === '3m' || rawTf === '5m' || rawTf === '15m' || rawTf === '1d'
        ? rawTf
        : '1h';
    const limit = Number(req.query.limit || 90);

    try {
      const payload = await getFuturesFvgScannerData({ exchange, timeframe, limit });
      if (payload.status === 'unavailable' && payload.scannedCount === 0) {
        res.status(503).json(payload);
        return;
      }
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        exchangeFilter: exchange,
        timeframe,
        marketType: 'futures',
        status: 'unavailable',
        scannedCount: 0,
        unconfirmedSkippedCount: 0,
        bullish: [],
        bearish: [],
        providers: [],
        updatedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Failed to scan Futures FVG setups.',
      });
    }
  });

  // Real-Time Multi-Exchange Spot & Futures Listing Scanner for Selected Token
  app.get('/api/market/token-exchanges', async (req, res) => {
    const rawSymbol = String(req.query.symbol || '').trim();
    const forceRefresh = String(req.query.refresh || '') === '1';

    if (!rawSymbol) {
      res.status(400).json({
        symbol: '',
        querySymbol: '',
        spotCount: 0,
        futuresCount: 0,
        totalSpotVenuesScanned: 0,
        totalFuturesVenuesScanned: 0,
        spotExchanges: [],
        futuresExchanges: [],
        status: 'unavailable',
        updatedAt: new Date().toISOString(),
        error: 'Token symbol is required.',
      });
      return;
    }

    try {
      const payload = await scanTokenExchangeListings(rawSymbol, forceRefresh);
      if (payload.status === 'unavailable' && payload.totalSpotVenuesScanned === 0 && payload.totalFuturesVenuesScanned === 0) {
        res.status(503).json(payload);
        return;
      }
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        symbol: rawSymbol.toUpperCase(),
        querySymbol: rawSymbol,
        spotCount: 0,
        futuresCount: 0,
        totalSpotVenuesScanned: 0,
        totalFuturesVenuesScanned: 0,
        spotExchanges: [],
        futuresExchanges: [],
        status: 'unavailable',
        updatedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Failed to scan token exchange listings.',
      });
    }
  });

  // Real-Time Multi-Exchange Futures Wall (Long vs Short), Spot Wall (Buy vs Sell), Live Volumes & 1H Change for Selected Token
  app.get('/api/market/token-walls', async (req, res) => {
    const rawSymbol = String(req.query.symbol || '').trim();
    const forceRefresh = String(req.query.refresh || '') === '1';

    const emptyAgg = {
      exchangeCount: 0,
      longBuyUsd: 0,
      shortSellUsd: 0,
      totalUsd: 0,
      longBuyPct: 50,
      shortSellPct: 50,
      dominantSide: 'neutral' as const,
      avgLongShortRatio: null,
      exchanges: [],
    };

    if (!rawSymbol) {
      res.status(400).json({
        symbol: '',
        querySymbol: '',
        lastPrice: null,
        change1hPct: null,
        change1hSource: null,
        futures: emptyAgg,
        spot: emptyAgg,
        futuresVol: emptyAgg,
        spotVol: emptyAgg,
        status: 'unavailable',
        updatedAt: new Date().toISOString(),
        error: 'Token symbol is required.',
      });
      return;
    }

    try {
      const payload = await scanTokenMultiExchangeWalls(rawSymbol, forceRefresh);
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        symbol: rawSymbol.toUpperCase(),
        querySymbol: rawSymbol,
        lastPrice: null,
        change1hPct: null,
        change1hSource: null,
        futures: emptyAgg,
        spot: emptyAgg,
        futuresVol: emptyAgg,
        spotVol: emptyAgg,
        status: 'unavailable',
        updatedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Failed to scan multi-exchange token walls.',
      });
    }
  });

  // Real-Time Multi-Exchange Resting Limit Order Lines (Futures Long/Short + Spot Buy/Sell)
  app.get('/api/market/token-large-orders', async (req, res) => {
    const rawSymbol = String(req.query.symbol || '').trim();
    const futuresMinRaw = Number(req.query.futuresMin);
    const spotMinRaw = Number(req.query.spotMin);
    const futuresEnabled = String(req.query.futuresEnabled ?? '1') !== '0';
    const spotEnabled = String(req.query.spotEnabled ?? '1') !== '0';
    const forceRefresh = String(req.query.refresh || '') === '1';

    const futuresMinUsd = Number.isFinite(futuresMinRaw) && futuresMinRaw >= 5_000 ? futuresMinRaw : 100_000;
    const spotMinUsd = Number.isFinite(spotMinRaw) && spotMinRaw >= 5_000 ? spotMinRaw : 100_000;

    if (!rawSymbol) {
      res.status(400).json({
        symbol: '',
        querySymbol: '',
        midPrice: null,
        futuresMinUsd,
        spotMinUsd,
        futuresOrders: [],
        spotOrders: [],
        futuresExchangeCount: 0,
        spotExchangeCount: 0,
        status: 'unavailable',
        updatedAt: new Date().toISOString(),
        error: 'Token symbol is required.',
      });
      return;
    }

    try {
      const payload = await scanTokenLargeLimitOrders(rawSymbol, {
        futuresMinUsd,
        spotMinUsd,
        futuresEnabled,
        spotEnabled,
        forceRefresh,
      });
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        symbol: rawSymbol.toUpperCase(),
        querySymbol: rawSymbol,
        midPrice: null,
        futuresMinUsd,
        spotMinUsd,
        futuresOrders: [],
        spotOrders: [],
        futuresExchangeCount: 0,
        spotExchangeCount: 0,
        status: 'unavailable',
        updatedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Failed to load resting large limit orders.',
      });
    }
  });

  // Live 1H >= 15% Futures Movers with 1-Hour Sticky Retention
  app.get('/api/market/futures/alerts-1h', async (req, res) => {
    const forceRefresh = String(req.query.refresh || '') === '1';
    try {
      const payload = await getLiveFutures1hAlerts(forceRefresh);
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        thresholdPct: 15,
        retentionMinutes: 60,
        status: 'unavailable',
        alerts: [],
        scannedCount: 0,
        updatedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Failed to fetch 1H Futures alerts.',
      });
    }
  });

  // On-demand single Futures contract multi-timeframe percentage changes (1m..24h)
  app.get('/api/market/futures/contract-changes', async (req, res) => {
    const rawEx = String(req.query.exchange || 'binance').toLowerCase();
    const exchange: ExchangeId =
      rawEx === 'bybit' || rawEx === 'okx' || rawEx === 'mexc' ? rawEx : 'binance';
    const pair = String(req.query.pair || 'BTCUSDT').toUpperCase();
    try {
      const payload = await getFuturesContractChanges(exchange, pair);
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to fetch Futures contract changes.',
      });
    }
  });

  // Transient CoinGecko Market Cap lookup
  app.get('/api/market/bubbles/caps', async (_req, res) => {
    const caps = await getLiveBubbleMarketCaps();
    if (caps.status === 'unavailable') {
      res.status(503).json(caps);
      return;
    }
    res.json(caps);
  });

  // Centralized Server-Sent Events (SSE) live ticker & health stream (avoids N*6 upstream exchange WS per visitor)
  app.get('/api/market/stream', (req, res) => {
    registerSseClient(req, res);
  });

  // Same-origin cached crypto token logo proxy for Canvas 2D Crypto Bubbles rendering
  interface CachedTokenIcon {
    buf: Buffer;
    contentType: string;
    fetchedAt: number;
  }
  const ICON_CACHE_TTL_MS = 24 * 60 * 60_000;
  const ICON_CACHE_MAX = 600;
  const tokenIconCache = new Map<string, CachedTokenIcon>();
  const tokenIconInflight = new Map<string, Promise<CachedTokenIcon>>();

  function buildTokenMonogramSvg(sym: string): Buffer {
    const label = sym.slice(0, 4);
    let hash = 0;
    for (let i = 0; i < label.length; i++) {
      hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
    }
    const palette = [
      ['#0EA5E9', '#1E3A8A'],
      ['#10B981', '#064E3B'],
      ['#8B5CF6', '#3B0764'],
      ['#F59E0B', '#78350F'],
      ['#EC4899', '#831843'],
      ['#06B6D4', '#164E63'],
    ];
    const [c1, c2] = palette[hash % palette.length];
    const fontSize = label.length <= 2 ? 26 : label.length === 3 ? 21 : 17;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><circle cx="32" cy="32" r="31" fill="url(#g)" stroke="rgba(255,255,255,0.28)" stroke-width="2"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" fill="#F8FAFC" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${fontSize}">${label}</text></svg>`;
    return Buffer.from(svg, 'utf8');
  }

  function setBoundedIconCache(key: string, entry: CachedTokenIcon): void {
    if (tokenIconCache.size >= ICON_CACHE_MAX && !tokenIconCache.has(key)) {
      const oldestKey = tokenIconCache.keys().next().value;
      if (oldestKey) tokenIconCache.delete(oldestKey);
    }
    tokenIconCache.set(key, entry);
  }

  app.get('/api/market/token-icon/:symbol', async (req, res) => {
    const raw = String(req.params.symbol || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (!raw || raw.length > 16) {
      res.status(404).end();
      return;
    }
    // Strip perpetual contract multiplier prefixes (e.g. 1000PEPE -> PEPE, 1MBABYDOGE -> BABYDOGE)
    const normalized = raw.replace(/^(1000000|100000|10000|1000|100|1M|K)(?=[A-Z]{2,})/, '') || raw;
    const cacheKey = normalized;

    const cached = tokenIconCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < ICON_CACHE_TTL_MS) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached.buf);
      return;
    }

    let pending = tokenIconInflight.get(cacheKey);
    if (!pending) {
      pending = (async (): Promise<CachedTokenIcon> => {
        const candidates = [
          `https://bin.bnbstatic.com/static/assets/logos/${normalized}.png`,
          `https://assets.coincap.io/assets/icons/${normalized.toLowerCase()}@2x.png`,
        ];
        for (const url of candidates) {
          try {
            const resp = await fetch(url, { signal: AbortSignal.timeout(4500) });
            if (resp.ok) {
              const ct = resp.headers.get('content-type') || 'image/png';
              if (ct.startsWith('image/')) {
                const buf = Buffer.from(await resp.arrayBuffer());
                if (buf.length > 64) {
                  const hit: CachedTokenIcon = { buf, contentType: ct, fetchedAt: Date.now() };
                  setBoundedIconCache(cacheKey, hit);
                  return hit;
                }
              }
            }
          } catch {
            // Try next candidate
          }
        }
        const fallback: CachedTokenIcon = {
          buf: buildTokenMonogramSvg(normalized),
          contentType: 'image/svg+xml',
          fetchedAt: Date.now(),
        };
        setBoundedIconCache(cacheKey, fallback);
        return fallback;
      })().finally(() => {
        tokenIconInflight.delete(cacheKey);
      });
      tokenIconInflight.set(cacheKey, pending);
    }

    const result = await pending;
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(result.buf);
  });

  // Server-side Gemini AI Trading Concept & Market Structure Analyzer (High Thinking)
  app.post('/api/ai/analyze', requireAuthenticatedSession, async (req, res) => {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Market Intelligence AI is awaiting a Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const { prompt, focusAsset, timeframe } = (req.body || {}) as {
      prompt?: string;
      focusAsset?: string;
      timeframe?: string;
    };

    const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 1200) : '';
    if (!cleanPrompt || cleanPrompt.length < 4) {
      res.status(400).json({ error: 'Please enter a trading concept or market structure question (at least 4 characters).' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = [
      'You are the Trade With Rose Market Intelligence Engine, an institutional-grade educational analyst specializing in cryptocurrency market structure, liquidity sweeps, Fair Value Gaps (FVG), order blocks, volume dynamics, and quantitative risk management.',
      'Provide deeply reasoned, structured, objective educational analysis.',
      'Never give personalized financial advice, never predict guaranteed price targets, and never claim guaranteed profits.',
      'Use clean markdown sections: Executive Summary, Market Structure & Liquidity Mechanics, Key Risk & Invalidation Scenarios, and Educational Checklist.',
    ].join(' ');

    const userContent = [
      focusAsset ? `Focus Asset: ${String(focusAsset).slice(0, 24)}` : '',
      timeframe ? `Timeframe Context: ${String(timeframe).slice(0, 16)}` : '',
      `Query: ${cleanPrompt}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContent,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });
      res.json({
        analysis: response.text || 'No analysis text was returned.',
        modelUsed: 'gemini-4-hydrogen',
        thinkingLevel: 'HIGH',
        disclaimer: 'Educational market analysis only. Not financial advice.',
      });
      return;
    } catch (primaryErr) {
      const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
      const lower = msg.toLowerCase();
      const isInvalidKey =
        lower.includes('api_key_invalid') ||
        lower.includes('api key not valid') ||
        lower.includes('403') ||
        lower.includes('permission_denied');

      if (!isInvalidKey) {
        try {
          const fallbackResp = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: userContent,
            config: {
              systemInstruction,
            },
          });
          res.json({
            analysis: fallbackResp.text || 'No analysis text was returned.',
            modelUsed: 'gemini-3.5-flash-lite',
            thinkingLevel: 'STANDARD',
            disclaimer: 'Educational market analysis only. Not financial advice.',
          });
          return;
        } catch (fallbackErr) {
          console.error('[AI Analyze] Fallback error:', fallbackErr);
          res.status(502).json({
            error: 'Market Intelligence AI is temporarily busy. Please try again in a few moments.',
          });
          return;
        }
      }

      console.error('[AI Analyze] Error:', primaryErr);
      res.status(503).json({
        error: 'Market Intelligence AI could not authenticate. Please verify the API key in Settings > Secrets.',
      });
    }
  });

  // Server-side ROSE AI ASSISTANT conversational chat endpoint (English & Urdu, rate-limited)
  app.post('/api/rose-ai/chat', async (req, res) => {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';
    const rate = checkRoseAiRateLimit(String(rawIp).trim());
    res.setHeader('X-RateLimit-Remaining', String(rate.remainingMinute));

    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: `Too many messages sent. Please wait ${rate.retryAfterSec} seconds before retrying.`,
        retryable: true,
      });
      return;
    }

    const body = (req.body || {}) as {
      message?: unknown;
      history?: unknown;
    };

    try {
      const result = await generateRoseAiReply({
        message: body.message,
        history: body.history,
      });
      res.json({
        reply: result.reply,
        assistantName: result.assistantName,
      });
    } catch (err) {
      if (err instanceof RoseAiServiceError) {
        res.status(err.status).json({
          error: err.message,
          retryable: err.retryable,
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to reach Rose AI right now. Please try again.',
        retryable: true,
      });
    }
  });

  // ============================================================================
  // Website Public & Admin CMS Endpoints (no dependency on blocked Firestore CMS collections)
  // ============================================================================

  app.get('/api/cms/public', (_req, res) => {
    const state = loadSiteCmsState();
    res.json({
      config: state.publishedConfig,
      videos: state.videos.filter((v) => v.isPublished),
      announcements: state.announcements.filter((a) => a.isPublished),
      customPages: state.customPages.filter((p) => p.isPublished),
    });
  });

  app.post('/api/contact', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 160) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 3000) : '';

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 2 || message.length < 5) {
      res.status(400).json({ error: 'Please provide a valid name, email, subject, and message.' });
      return;
    }

    const state = loadSiteCmsState();
    const item = {
      id: makeCmsId('msg'),
      name,
      email,
      subject,
      message,
      status: 'new' as const,
      createdAt: new Date().toISOString(),
    };
    saveSiteCmsState({
      ...state,
      contactMessages: [item, ...state.contactMessages].slice(0, 300),
    });
    res.json({ ok: true, id: item.id });
  });

  app.post('/api/analytics/pageview', (req, res) => {
    const body = (req.body || {}) as { routeKey?: unknown };
    const dateKey = new Date().toISOString().slice(0, 10);
    const routeKey =
      typeof body.routeKey === 'string' && body.routeKey.trim()
        ? body.routeKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40)
        : 'home';
    const state = loadSiteCmsState();
    const existing = state.analytics[dateKey] || {
      dateKey,
      totalViews: 0,
      routes: {},
      updatedAt: new Date().toISOString(),
    };
    const nextDay = {
      ...existing,
      totalViews: (existing.totalViews || 0) + 1,
      routes: {
        ...(existing.routes || {}),
        [routeKey]: ((existing.routes || {})[routeKey] || 0) + 1,
      },
      updatedAt: new Date().toISOString(),
    };
    saveSiteCmsState({
      ...state,
      analytics: { ...state.analytics, [dateKey]: nextDay },
    });
    res.json({ ok: true });
  });

  app.post('/api/analytics/download', (req, res) => {
    const body = (req.body || {}) as { appId?: unknown };
    const appId = String(body.appId || '');
    if (
      appId !== 'signals' &&
      appId !== 'trading-bot' &&
      appId !== 'academy' &&
      appId !== 'rose-ai-studio' &&
      appId !== 'rose-ai-business'
    ) {
      res.status(400).json({ error: 'Invalid appId.' });
      return;
    }
    const state = loadSiteCmsState();
    const existing = state.appDownloadStats[appId] || { appId, clicks: 0 };
    saveSiteCmsState({
      ...state,
      appDownloadStats: {
        ...state.appDownloadStats,
        [appId]: {
          appId,
          clicks: (existing.clicks || 0) + 1,
          updatedAt: new Date().toISOString(),
        },
      },
    });
    res.json({ ok: true });
  });

  app.get('/api/cms/admin', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const state = loadSiteCmsState();
    const analytics = Object.values(state.analytics).sort((a, b) =>
      a.dateKey < b.dateKey ? 1 : -1,
    );
    const appDownloadStats = Object.values(state.appDownloadStats);
    res.json({
      publishedConfig: state.publishedConfig,
      draftConfig: state.draftConfig,
      videos: state.videos,
      announcements: state.announcements,
      customPages: state.customPages,
      revisions: state.revisions,
      auditLogs: state.auditLogs,
      mediaAssets: state.mediaAssets,
      contactMessages: state.contactMessages,
      analytics,
      appDownloadStats,
    });
  });

  app.post('/api/cms/config/draft', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as { config?: Record<string, unknown> };
    if (!body.config || typeof body.config !== 'object') {
      res.status(400).json({ error: 'Missing config payload.' });
      return;
    }
    const state = loadSiteCmsState();
    const now = new Date().toISOString();
    const nextDraft = {
      ...(body.config as Record<string, unknown>),
      updatedAt: now,
      updatedBy: req.adminUser?.uid || 'admin',
    };
    const logEntry = {
      id: makeCmsId('log'),
      action: 'SAVE_DRAFT',
      target: 'siteConfig/draft',
      details: 'Saved design & content draft',
      actorUid: req.adminUser?.uid || 'admin',
      actorEmail: req.adminUser?.email || 'admin',
      createdAt: now,
    };
    saveSiteCmsState({
      ...state,
      draftConfig: nextDraft as any,
      auditLogs: [logEntry, ...state.auditLogs].slice(0, 120),
    });
    res.json({ ok: true, savedAt: now });
  });

  app.post('/api/cms/config/publish', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as {
      config?: Record<string, any>;
      revisionLabel?: string;
    };
    if (!body.config || typeof body.config !== 'object') {
      res.status(400).json({ error: 'Missing config payload.' });
      return;
    }
    const state = loadSiteCmsState();
    const now = new Date().toISOString();
    const label =
      typeof body.revisionLabel === 'string' && body.revisionLabel.trim()
        ? body.revisionLabel.trim().slice(0, 160)
        : 'Published Update';
    const nextPublished = {
      ...body.config,
      updatedAt: now,
      updatedBy: req.adminUser?.uid || 'admin',
    };
    const revision = {
      id: makeCmsId('rev'),
      label,
      snapshot: nextPublished as any,
      createdBy: req.adminUser?.uid || 'admin',
      createdByEmail: req.adminUser?.email || 'admin',
      createdAt: now,
    };
    const logEntry = {
      id: makeCmsId('log'),
      action: 'PUBLISH_CONFIG',
      target: 'siteConfig/main',
      details: label,
      actorUid: req.adminUser?.uid || 'admin',
      actorEmail: req.adminUser?.email || 'admin',
      createdAt: now,
    };
    saveSiteCmsState({
      ...state,
      publishedConfig: nextPublished as any,
      draftConfig: nextPublished as any,
      revisions: [revision, ...state.revisions].slice(0, 40),
      auditLogs: [logEntry, ...state.auditLogs].slice(0, 120),
    });
    if (body.config.dataView) {
      saveDataViewConfigToDisk(body.config.dataView, req.adminUser?.email || 'admin');
    }
    res.json({ ok: true, savedAt: now });
  });

  app.post('/api/cms/audit', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const logEntry = {
      id: makeCmsId('log'),
      action: String(body.action || 'ADMIN_ACTION').slice(0, 120),
      target: String(body.target || 'cms').slice(0, 160),
      details: String(body.details || '').slice(0, 400),
      actorUid: req.adminUser?.uid || 'admin',
      actorEmail: req.adminUser?.email || 'admin',
      createdAt: new Date().toISOString(),
    };
    saveSiteCmsState({
      ...state,
      auditLogs: [logEntry, ...state.auditLogs].slice(0, 120),
    });
    res.json({ ok: true });
  });

  app.post('/api/cms/videos', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const now = new Date().toISOString();
    const item = {
      id: makeCmsId('vid'),
      title: String(body.title || '').trim().slice(0, 160),
      description: String(body.description || '').trim().slice(0, 1200),
      category: body.category as any,
      thumbnailUrl: String(body.thumbnailUrl || '').trim().slice(0, 500),
      videoUrl: String(body.videoUrl || '').trim().slice(0, 500),
      youtubeId: String(body.youtubeId || '').trim().slice(0, 64),
      duration: String(body.duration || '10:00').trim().slice(0, 24) || '10:00',
      isPublished: body.isPublished !== false,
      authorUid: req.adminUser?.uid || 'admin',
      createdAt: now,
      updatedAt: now,
    };
    saveSiteCmsState({ ...state, videos: [item, ...state.videos] });
    res.json({ ok: true, item });
  });

  app.post('/api/cms/videos/seed', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as { items?: Array<Record<string, unknown>> };
    const list = Array.isArray(body.items) ? body.items : [];
    const state = loadSiteCmsState();
    const now = new Date().toISOString();
    const seeded = list.slice(0, 20).map((b) => ({
      id: makeCmsId('vid'),
      title: String(b.title || '').trim().slice(0, 160),
      description: String(b.description || '').trim().slice(0, 1200),
      category: b.category as any,
      thumbnailUrl: String(b.thumbnailUrl || '').trim().slice(0, 500),
      videoUrl: String(b.videoUrl || '').trim().slice(0, 500),
      youtubeId: String(b.youtubeId || '').trim().slice(0, 64),
      duration: String(b.duration || '10:00').trim().slice(0, 24) || '10:00',
      isPublished: b.isPublished !== false,
      authorUid: req.adminUser?.uid || 'admin',
      createdAt: now,
      updatedAt: now,
    }));
    saveSiteCmsState({ ...state, videos: [...seeded, ...state.videos] });
    res.json({ ok: true, count: seeded.length });
  });

  app.patch('/api/cms/videos/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const idx = state.videos.findIndex((v) => v.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    const existing = state.videos[idx];
    const updated = {
      ...existing,
      ...(body.title !== undefined ? { title: String(body.title).trim().slice(0, 160) } : {}),
      ...(body.description !== undefined ? { description: String(body.description).trim().slice(0, 1200) } : {}),
      ...(body.category !== undefined ? { category: body.category as any } : {}),
      ...(body.thumbnailUrl !== undefined ? { thumbnailUrl: String(body.thumbnailUrl).trim().slice(0, 500) } : {}),
      ...(body.videoUrl !== undefined ? { videoUrl: String(body.videoUrl).trim().slice(0, 500) } : {}),
      ...(body.youtubeId !== undefined ? { youtubeId: String(body.youtubeId).trim().slice(0, 64) } : {}),
      ...(body.duration !== undefined ? { duration: String(body.duration).trim().slice(0, 24) } : {}),
      ...(body.isPublished !== undefined ? { isPublished: Boolean(body.isPublished) } : {}),
      updatedAt: new Date().toISOString(),
    };
    const nextVideos = [...state.videos];
    nextVideos[idx] = updated;
    saveSiteCmsState({ ...state, videos: nextVideos });
    res.json({ ok: true, item: updated });
  });

  app.delete('/api/cms/videos/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadSiteCmsState();
    saveSiteCmsState({
      ...state,
      videos: state.videos.filter((v) => v.id !== id),
    });
    res.json({ ok: true });
  });

  app.post('/api/cms/announcements', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const now = new Date().toISOString();
    const item = {
      id: makeCmsId('ann'),
      title: String(body.title || '').trim().slice(0, 140),
      body: String(body.body || '').trim().slice(0, 1000),
      category: String(body.category || 'Ecosystem').trim().slice(0, 40) || 'Ecosystem',
      isPublished: body.isPublished !== false,
      authorUid: req.adminUser?.uid || 'admin',
      createdAt: now,
      updatedAt: now,
    };
    saveSiteCmsState({ ...state, announcements: [item, ...state.announcements] });
    res.json({ ok: true, item });
  });

  app.patch('/api/cms/announcements/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const idx = state.announcements.findIndex((a) => a.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    const next = [...state.announcements];
    next[idx] = {
      ...next[idx],
      ...(body.title !== undefined ? { title: String(body.title).trim().slice(0, 140) } : {}),
      ...(body.body !== undefined ? { body: String(body.body).trim().slice(0, 1000) } : {}),
      ...(body.category !== undefined ? { category: String(body.category).trim().slice(0, 40) } : {}),
      ...(body.isPublished !== undefined ? { isPublished: Boolean(body.isPublished) } : {}),
      updatedAt: new Date().toISOString(),
    };
    saveSiteCmsState({ ...state, announcements: next });
    res.json({ ok: true, item: next[idx] });
  });

  app.delete('/api/cms/announcements/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadSiteCmsState();
    saveSiteCmsState({
      ...state,
      announcements: state.announcements.filter((a) => a.id !== id),
    });
    res.json({ ok: true });
  });

  app.post('/api/cms/custom-pages', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const now = new Date().toISOString();
    const item = {
      id: makeCmsId('page'),
      slug: String(body.slug || '').trim().slice(0, 80),
      title: String(body.title || '').trim().slice(0, 140),
      seoTitle: String(body.seoTitle || '').trim().slice(0, 140),
      seoDescription: String(body.seoDescription || '').trim().slice(0, 320),
      ogImageUrl: String(body.ogImageUrl || '').trim().slice(0, 500),
      backgroundColor: String(body.backgroundColor || '#030712').trim().slice(0, 40),
      sections: Array.isArray(body.sections) ? (body.sections as any[]).slice(0, 30) : [],
      isPublished: Boolean(body.isPublished),
      authorUid: req.adminUser?.uid || 'admin',
      createdAt: now,
      updatedAt: now,
    };
    saveSiteCmsState({ ...state, customPages: [item, ...state.customPages] });
    res.json({ ok: true, item });
  });

  app.patch('/api/cms/custom-pages/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const idx = state.customPages.findIndex((p) => p.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Custom page not found.' });
      return;
    }
    const next = [...state.customPages];
    next[idx] = {
      ...next[idx],
      ...(body.slug !== undefined ? { slug: String(body.slug).trim().slice(0, 80) } : {}),
      ...(body.title !== undefined ? { title: String(body.title).trim().slice(0, 140) } : {}),
      ...(body.seoTitle !== undefined ? { seoTitle: String(body.seoTitle).trim().slice(0, 140) } : {}),
      ...(body.seoDescription !== undefined ? { seoDescription: String(body.seoDescription).trim().slice(0, 320) } : {}),
      ...(body.ogImageUrl !== undefined ? { ogImageUrl: String(body.ogImageUrl).trim().slice(0, 500) } : {}),
      ...(body.backgroundColor !== undefined ? { backgroundColor: String(body.backgroundColor).trim().slice(0, 40) } : {}),
      ...(Array.isArray(body.sections) ? { sections: (body.sections as any[]).slice(0, 30) } : {}),
      ...(body.isPublished !== undefined ? { isPublished: Boolean(body.isPublished) } : {}),
      updatedAt: new Date().toISOString(),
    };
    saveSiteCmsState({ ...state, customPages: next });
    res.json({ ok: true, item: next[idx] });
  });

  app.delete('/api/cms/custom-pages/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadSiteCmsState();
    saveSiteCmsState({
      ...state,
      customPages: state.customPages.filter((p) => p.id !== id),
    });
    res.json({ ok: true });
  });

  app.post('/api/cms/media', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const item = {
      id: makeCmsId('media'),
      name: String(body.name || 'asset').slice(0, 160),
      url: String(body.url || '').slice(0, 500),
      filename: String(body.filename || '').slice(0, 200),
      mediaType: (body.mediaType as any) || 'image',
      folder: String(body.folder || 'general').slice(0, 60),
      size: typeof body.size === 'number' ? body.size : 0,
      uploadedBy: req.adminUser?.uid || 'admin',
      createdAt: new Date().toISOString(),
    };
    saveSiteCmsState({ ...state, mediaAssets: [item, ...state.mediaAssets].slice(0, 300) });
    res.json({ ok: true, item });
  });

  app.patch('/api/cms/media/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as Record<string, unknown>;
    const state = loadSiteCmsState();
    const idx = state.mediaAssets.findIndex((m) => m.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const next = [...state.mediaAssets];
    next[idx] = {
      ...next[idx],
      ...(body.name !== undefined ? { name: String(body.name).trim().slice(0, 160) } : {}),
      ...(body.folder !== undefined ? { folder: String(body.folder).trim().slice(0, 60) } : {}),
    };
    saveSiteCmsState({ ...state, mediaAssets: next });
    res.json({ ok: true, item: next[idx] });
  });

  app.delete('/api/cms/media/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadSiteCmsState();
    saveSiteCmsState({
      ...state,
      mediaAssets: state.mediaAssets.filter((m) => m.id !== id),
    });
    res.json({ ok: true });
  });

  app.patch('/api/cms/contact/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as { status?: string };
    const status = body.status === 'reviewed' || body.status === 'archived' ? body.status : 'new';
    const state = loadSiteCmsState();
    const idx = state.contactMessages.findIndex((m) => m.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    const next = [...state.contactMessages];
    next[idx] = { ...next[idx], status };
    saveSiteCmsState({ ...state, contactMessages: next });
    res.json({ ok: true, item: next[idx] });
  });

  app.delete('/api/cms/contact/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id || '');
    const state = loadSiteCmsState();
    saveSiteCmsState({
      ...state,
      contactMessages: state.contactMessages.filter((m) => m.id !== id),
    });
    res.json({ ok: true });
  });

  // Admin-protected SEO & App Metadata Sync for Crawler Social Previews
  app.post('/api/seo/sync', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Partial<SeoSnapshot>;
    const current = loadSeoSnapshotFromDisk();
    const next: SeoSnapshot = {
      brandName: body.brandName || current.brandName,
      defaultTitle: body.defaultTitle || current.defaultTitle,
      defaultDescription: body.defaultDescription || current.defaultDescription,
      defaultImage: body.defaultImage || current.defaultImage,
      routes: { ...current.routes, ...(body.routes || {}) },
      apps: body.apps || current.apps,
      customSlugs: Array.isArray(body.customSlugs) ? body.customSlugs : current.customSlugs,
      updatedAt: Date.now(),
    };
    saveSeoSnapshotToDisk(next);
    res.json({ ok: true });
  });

  // Backend persistent Hero Videos & Rotation Settings store
  app.get('/api/hero-videos', (_req, res) => {
    try {
      if (fs.existsSync(HERO_VIDEOS_CONFIG_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(HERO_VIDEOS_CONFIG_PATH, 'utf8'));
        res.json({ ok: true, persisted: true, ...parsed });
        return;
      }
    } catch {
      // fall through
    }
    res.json({ ok: true, persisted: false });
  });

  app.post('/api/hero-videos', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as {
      heroVideos?: unknown[];
      heroVideoSettings?: Record<string, unknown>;
    };
    const payload = {
      heroVideos: Array.isArray(body.heroVideos) ? body.heroVideos.slice(0, 30) : [],
      heroVideoSettings: body.heroVideoSettings || {},
      updatedAt: new Date().toISOString(),
      updatedBy: req.adminUser?.email || 'admin',
    };
    try {
      fs.writeFileSync(HERO_VIDEOS_CONFIG_PATH, JSON.stringify(payload, null, 2), 'utf8');
      res.json({ ok: true, savedAt: payload.updatedAt });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save hero videos to backend.',
      });
    }
  });

  // Backend persistent Homepage Background Music config store
  app.get('/api/background-music', (_req, res) => {
    try {
      if (fs.existsSync(BACKGROUND_MUSIC_CONFIG_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(BACKGROUND_MUSIC_CONFIG_PATH, 'utf8'));
        res.json({ ok: true, persisted: true, ...parsed });
        return;
      }
    } catch {
      // fall through
    }
    res.json({ ok: true, persisted: false });
  });

  app.post('/api/background-music', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as {
      backgroundMusic?: Record<string, unknown>;
    };
    const raw =
      body.backgroundMusic && typeof body.backgroundMusic === 'object'
        ? body.backgroundMusic
        : (req.body as Record<string, unknown>) || {};

    const rawUrl = typeof raw.audioUrl === 'string' ? raw.audioUrl.trim().slice(0, 500) : '';
    const isSafeAudioUrl =
      rawUrl === '' ||
      rawUrl.startsWith('/audio/') ||
      rawUrl.startsWith('/uploads/') ||
      rawUrl.startsWith('https://');
    if (!isSafeAudioUrl) {
      res.status(400).json({ error: 'Audio URL must be a local /audio/, /uploads/, or HTTPS URL.' });
      return;
    }

    const num = (val: unknown, fallback: number, min: number, max: number) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : fallback;

    const backgroundMusic = {
      enabled: raw.enabled !== false,
      audioUrl: rawUrl || '/audio/futuristic-ambient.mp3',
      trackTitle:
        typeof raw.trackTitle === 'string' && raw.trackTitle.trim()
          ? raw.trackTitle.trim().slice(0, 140)
          : 'Quantum Horizon (Ambient)',
      defaultVolume: num(raw.defaultVolume, 0.22, 0, 1),
      defaultEnabled: raw.defaultEnabled !== false,
      fadeInMs: Math.round(num(raw.fadeInMs, 1400, 0, 10000)),
      fadeOutMs: Math.round(num(raw.fadeOutMs, 800, 0, 10000)),
    };

    const payload = {
      backgroundMusic,
      updatedAt: new Date().toISOString(),
      updatedBy: req.adminUser?.email || 'admin',
    };
    try {
      fs.writeFileSync(BACKGROUND_MUSIC_CONFIG_PATH, JSON.stringify(payload, null, 2), 'utf8');
      res.json({ ok: true, backgroundMusic, savedAt: payload.updatedAt });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Failed to save background music settings to backend.',
      });
    }
  });

  // Backend persistent WhatsApp Support Settings store
  app.get('/api/whatsapp-support', (_req, res) => {
    try {
      if (fs.existsSync(WHATSAPP_SUPPORT_CONFIG_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(WHATSAPP_SUPPORT_CONFIG_PATH, 'utf8'));
        res.json({ ok: true, persisted: true, ...parsed });
        return;
      }
    } catch {
      // fall through
    }
    res.json({ ok: true, persisted: false });
  });

  app.post('/api/whatsapp-support', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as {
      whatsappSupport?: Record<string, unknown>;
    };
    const raw =
      body.whatsappSupport && typeof body.whatsappSupport === 'object'
        ? body.whatsappSupport
        : (req.body as Record<string, unknown>) || {};

    const enabled = raw.enabled !== false;
    const countryCode =
      typeof raw.countryCode === 'string' && raw.countryCode.trim()
        ? raw.countryCode.trim().slice(0, 8)
        : '+92';
    const phoneNumber =
      typeof raw.phoneNumber === 'string' ? raw.phoneNumber.trim().slice(0, 24) : '';
    const welcomeMessage =
      typeof raw.welcomeMessage === 'string' && raw.welcomeMessage.trim()
        ? raw.welcomeMessage.trim().slice(0, 500)
        : DEFAULT_WHATSAPP_WELCOME_MESSAGE;

    if (phoneNumber.length > 0) {
      const validation = validateAndBuildWhatsApp({
        enabled,
        countryCode,
        phoneNumber,
        welcomeMessage,
      });
      if (!validation.valid) {
        res.status(400).json({ error: validation.error || 'Invalid WhatsApp phone number.' });
        return;
      }
    }

    const whatsappSupport = {
      enabled,
      countryCode,
      phoneNumber,
      welcomeMessage,
    };

    const payload = {
      whatsappSupport,
      updatedAt: new Date().toISOString(),
      updatedBy: req.adminUser?.email || 'admin',
    };

    try {
      fs.writeFileSync(WHATSAPP_SUPPORT_CONFIG_PATH, JSON.stringify(payload, null, 2), 'utf8');
      res.json({ ok: true, whatsappSupport, savedAt: payload.updatedAt });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Failed to save WhatsApp support settings to backend.',
      });
    }
  });

  // ============================================================================
  // Dynamic Theme Engine — Owner Global Catalog & Authorized Media Uploads
  // ============================================================================
  function readThemeCatalogFromDisk() {
    try {
      if (fs.existsSync(THEME_CATALOG_CONFIG_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(THEME_CATALOG_CONFIG_PATH, 'utf8'));
        return {
          persisted: true,
          catalog: sanitizeOwnerThemeCatalog(parsed.catalog || parsed),
        };
      }
    } catch {
      // fall back to default catalog
    }
    return {
      persisted: false,
      catalog: createDefaultOwnerThemeCatalog(),
    };
  }

  app.get('/api/theme/catalog-public', (_req, res) => {
    const { persisted, catalog } = readThemeCatalogFromDisk();
    res.json({ ok: true, persisted, catalog });
  });

  app.post('/api/theme/admin/catalog', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body || {}) as { catalog?: Record<string, unknown> };
    const raw =
      body.catalog && typeof body.catalog === 'object'
        ? body.catalog
        : (req.body as Record<string, unknown>) || {};
    const sanitized = sanitizeOwnerThemeCatalog({
      ...raw,
      updatedAt: new Date().toISOString(),
      updatedBy: req.adminUser?.uid || req.adminUser?.email || 'admin',
    });

    try {
      fs.writeFileSync(
        THEME_CATALOG_CONFIG_PATH,
        JSON.stringify({ catalog: sanitized }, null, 2),
        'utf8',
      );
      res.json({ ok: true, catalog: sanitized });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to save theme catalog settings.',
      });
    }
  });

  // ============================================================================
  // Website Settings -> Website Themes (Original View vs Animated Pro View)
  // Server-persisted approval workflow & active public theme selection
  // ============================================================================
  function readWebsiteThemeStateFromDisk() {
    try {
      if (fs.existsSync(WEBSITE_THEMES_CONFIG_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(WEBSITE_THEMES_CONFIG_PATH, 'utf8'));
        return sanitizeWebsiteThemeState(parsed?.state || parsed);
      }
    } catch {
      // fall back to safe defaults (Original View active, Animated Pro View pending approval)
    }
    return createDefaultWebsiteThemeState();
  }

  function writeWebsiteThemeStateToDisk(state: WebsiteThemeRegistryState) {
    const tmpPath = `${WEBSITE_THEMES_CONFIG_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify({ state }, null, 2), 'utf8');
    fs.renameSync(tmpPath, WEBSITE_THEMES_CONFIG_PATH);
  }

  app.get('/api/website-themes/public', (_req, res) => {
    const state = readWebsiteThemeStateFromDisk();
    res.setHeader('Cache-Control', 'no-store');
    const publicThemes = Object.fromEntries(
      WEBSITE_THEME_IDS.map((id) => [
        id,
        {
          ...state.themes[id],
          approvedBy: null,
        },
      ]),
    );
    res.json({
      ok: true,
      state: {
        activeThemeId: state.activeThemeId,
        activePageThemes: state.activePageThemes,
        themes: publicThemes,
        updatedAt: state.updatedAt,
        updatedBy: 'owner',
      },
    });
  });

  app.get('/api/website-themes/admin', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const state = readWebsiteThemeStateFromDisk();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, state });
  });

  app.post(
    '/api/website-themes/admin/action',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as { action?: unknown; themeId?: unknown };
      if (!isValidWebsiteThemeAction(body.action)) {
        res.status(400).json({ error: 'Invalid website theme action.' });
        return;
      }
      const themeId = isValidWebsiteThemeId(body.themeId) ? body.themeId : 'original-view';
      const actor = req.adminUser?.email || req.adminUser?.uid || 'owner';
      const current = readWebsiteThemeStateFromDisk();
      const result = applyWebsiteThemeAction(current, body.action, themeId, actor);

      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }

      try {
        writeWebsiteThemeStateToDisk(result.state);
        res.json({ ok: true, state: result.state });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Failed to persist website theme configuration.',
        });
      }
    },
  );

  // ============================================================================
  // 3D Experience Manager (Owner Admin -> Website Settings -> 3D Experience Manager)
  // ============================================================================
  function readExperience3DConfigFromDisk(): Experience3DConfigState {
    const defaults = createDefaultExperience3DConfig();
    try {
      if (fs.existsSync(EXPERIENCE_3D_CONFIG_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(EXPERIENCE_3D_CONFIG_PATH, 'utf8'));
        const sanitized = sanitizeExperience3DConfig(parsed?.config || parsed);
        const home = sanitized.pages['/'];
        const tradingBot = sanitized.pages['/app/trading-bot'];
        const isStaleDisabledHome =
          (!home || !home.enabled || home.designIds.length === 0) &&
          (!sanitized.updatedAt || sanitized.updatedAt < '2026-12-25T00:00:00.000Z');
        const isStaleDisabledBot =
          (!tradingBot ||
            !tradingBot.enabled ||
            tradingBot.designIds.length === 0 ||
            !tradingBot.designIds.includes('rose-bot-vault-3d')) &&
          (!sanitized.updatedAt || sanitized.updatedAt < '2026-12-25T09:22:00.000Z');
        if (isStaleDisabledHome || isStaleDisabledBot) {
          return {
            ...sanitized,
            pages: {
              ...sanitized.pages,
              ...(isStaleDisabledHome ? { '/': defaults.pages['/'] } : {}),
              ...(isStaleDisabledBot ? { '/app/trading-bot': defaults.pages['/app/trading-bot'] } : {}),
            },
          };
        }
        return sanitized;
      }
    } catch {
      // fall back to live desktop defaults
    }
    return defaults;
  }

  function writeExperience3DConfigToDisk(config: Experience3DConfigState) {
    const tmpPath = `${EXPERIENCE_3D_CONFIG_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify({ config }, null, 2), 'utf8');
    fs.renameSync(tmpPath, EXPERIENCE_3D_CONFIG_PATH);
  }

  app.get('/api/experience-3d/public', (_req, res) => {
    const config = readExperience3DConfigFromDisk();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      config: {
        defaultRotationIntervalSec: config.defaultRotationIntervalSec,
        pages: config.pages,
        updatedAt: config.updatedAt,
        updatedBy: 'owner',
      },
    });
  });

  app.get('/api/experience-3d/admin', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const config = readExperience3DConfigFromDisk();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, config });
  });

  app.post(
    '/api/experience-3d/admin/save',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as { config?: unknown };
      if (!body.config || typeof body.config !== 'object') {
        res.status(400).json({ error: 'Invalid 3D Experience Manager configuration payload.' });
        return;
      }
      const actor = req.adminUser?.email || req.adminUser?.uid || 'owner';
      const sanitized = sanitizeExperience3DConfig({
        ...(body.config as Record<string, unknown>),
        updatedAt: new Date().toISOString(),
        updatedBy: actor,
      });

      try {
        writeExperience3DConfigToDisk(sanitized);
        res.json({ ok: true, config: sanitized });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Failed to save 3D Experience Manager configuration.',
        });
      }
    },
  );

  // Owner-only background image/video upload for Theme Studio (enforces strict Owner permissions & MIME/size limits)
  app.post('/api/theme/upload', requireAdmin, (req: any, res: Response) => {

    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Theme media upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No media file attached.' });
        return;
      }
      const isImage = ALLOWED_IMAGE_MIMES.has(req.file.mimetype);
      const isVideo = ALLOWED_VIDEO_MIMES.has(req.file.mimetype);
      if (!isImage && !isVideo) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {
          // ignore cleanup
        }
        res.status(400).json({
          error: 'Only JPG, PNG, WEBP, GIF images and MP4/WEBM videos are allowed for theme backgrounds.',
        });
        return;
      }
      const maxSize = isVideo ? 45 * 1024 * 1024 : 12 * 1024 * 1024;
      if (req.file.size > maxSize) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {
          // ignore cleanup
        }
        res.status(400).json({
          error: isVideo
            ? 'Background video must be 45 MB or smaller.'
            : 'Background image must be 12 MB or smaller.',
        });
        return;
      }
      res.json({
        ok: true,
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mediaType: isVideo ? 'video' : 'image',
      });
    });
  });

  // ============================================================================
  // Independent DATA INTELLIGENCE PLATFORM API Router
  // ============================================================================
  getMarketStorage();
  app.use(createDataPlatformRouter());
  app.use(createOwnerPanelRouter());

  // Public APK Download Status Endpoint (reports whether permanent external HTTPS URL is configured + real click count)
  app.get('/api/download/apk/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const snapshot = getEffectiveSeoSnapshot();
    const cmsState = loadSiteCmsState();
    const apkEnv = {
      ...process.env,
      ANDROID_APK_URL: process.env.ANDROID_APK_URL || DEFAULT_ANDROID_APK_URL,
      SIGNALS_APK_URL: process.env.SIGNALS_APK_URL || DEFAULT_ANDROID_APK_URL,
      ACADEMY_APK_URL: process.env.ACADEMY_APK_URL || DEFAULT_ANDROID_APK_URL,
    };
    const appsStatus = Object.fromEntries(
      VALID_APK_APP_IDS.map((id) => {
        const target = resolveApkDownloadTarget(id, { env: apkEnv, snapshotApps: snapshot.apps });
        const statsKey = id === 'android' ? 'signals' : id;
        const clickCount = cmsState.appDownloadStats?.[statsKey]?.clicks || 0;
        return [
          id,
          {
            configured: target.configured,
            ready: target.ready,
            endpoint: `/api/download/apk/${id}`,
            filename: target.filename,
            fileSize: target.fileSize || null,
            version: target.version,
            source: target.source,
            downloadClicks: clickCount,
          },
        ];
      }),
    );
    const androidStatus = appsStatus.android;
    res.json({
      configured: androidStatus.configured,
      ready: androidStatus.ready,
      endpoint: '/api/download/apk/android',
      filename: androidStatus.filename,
      fileSize: androidStatus.fileSize,
      version: androidStatus.version,
      downloadClicks: androidStatus.downloadClicks,
      apps: appsStatus,
    });
  });

  // Public Dynamic App Catalog API (real app records + real download stats)
  app.get('/api/apps', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const snapshot = getEffectiveSeoSnapshot();
    const effectiveConfig = buildEffectiveAppCatalogConfig(snapshot);
    const cmsState = loadSiteCmsState();
    const baseUrl = getBaseUrl(req);
    const apps = getAllCatalogApps(effectiveConfig).map((appEntry) => ({
      ...appEntry,
      shareUrl: buildAppShareUrl(baseUrl, appEntry.sharePath),
      downloadClicks: cmsState.appDownloadStats?.[appEntry.id]?.clicks || 0,
    }));
    res.json({ apps });
  });

  app.get('/api/apps/:slug', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const snapshot = getEffectiveSeoSnapshot();
    const effectiveConfig = buildEffectiveAppCatalogConfig(snapshot);
    const appEntry = resolveAppFromConfig(effectiveConfig, slug);
    if (!appEntry) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const cmsState = loadSiteCmsState();
    const baseUrl = getBaseUrl(req);
    res.json({
      app: {
        ...appEntry,
        shareUrl: buildAppShareUrl(baseUrl, appEntry.sharePath),
        downloadClicks: cmsState.appDownloadStats?.[appEntry.id]?.clicks || 0,
      },
    });
  });

  // Public Official APK Download Endpoint (strictly permanent external HTTPS URLs; no temporary Cloud Run local storage)
  app.get('/api/download/apk/:appId', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const appId = String(req.params.appId || '').trim().toLowerCase();
    if (!isValidApkAppId(appId)) {
      res.status(404).json({ error: 'Unknown application.' });
      return;
    }
    const snapshot = getEffectiveSeoSnapshot();
    const apkEnv = {
      ...process.env,
      ANDROID_APK_URL: process.env.ANDROID_APK_URL || DEFAULT_ANDROID_APK_URL,
      SIGNALS_APK_URL: process.env.SIGNALS_APK_URL || DEFAULT_ANDROID_APK_URL,
      ACADEMY_APK_URL: process.env.ACADEMY_APK_URL || DEFAULT_ANDROID_APK_URL,
    };
    const target = resolveApkDownloadTarget(appId, { env: apkEnv, snapshotApps: snapshot.apps });
    if (!target.ready || !target.url) {
      res.status(503).json({
        configured: false,
        ready: false,
        appId,
        error:
          target.error ||
          'Android APK download is not configured yet. Upload app-release.apk to permanent external HTTPS hosting and configure ANDROID_APK_URL.',
      });
      return;
    }
    res.redirect(302, target.url);
  });

  // Admin-protected File Upload Endpoint (Images, Videos, Audio; APKs must use permanent external HTTPS hosting)
  app.post('/api/upload', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'File upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No file attached.' });
        return;
      }
      if (isApkUpload(req.file)) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {
          // ignore cleanup failure
        }
        res.status(400).json({
          error:
            'Local temporary Cloud Run APK storage is disabled. Upload app-release.apk to permanent external HTTPS hosting (GitHub Releases, Google Cloud Storage, or Cloudflare R2) and configure its HTTPS URL via ANDROID_APK_URL or Owner Admin.',
        });
        return;
      }
      const audioFile = isAudioUpload(req.file);
      if (audioFile && req.file.size > 30 * 1024 * 1024) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {
          // ignore cleanup failure
        }
        res.status(400).json({ error: 'Audio file must be 30 MB or smaller.' });
        return;
      }
      const mediaType: 'image' | 'video' | 'apk' | 'audio' = audioFile
          ? 'audio'
          : ALLOWED_VIDEO_MIMES.has(req.file.mimetype)
            ? 'video'
            : 'image';
      res.json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mediaType,
      });
    });
  });

  // Admin-protected Uploaded Media Listing
  app.get('/api/uploads', requireAdmin, (_req, res) => {
    try {
      const files = fs
        .readdirSync(UPLOADS_DIR)
        .filter(
          (f) =>
            f !== 'seo-snapshot.json' &&
            f !== 'site-cms-state.json' &&
            f !== 'hero-videos-config.json' &&
            f !== 'background-music-config.json' &&
            f !== 'whatsapp-support-config.json' &&
            f !== 'theme-catalog-config.json' &&
            f !== 'data-view-config.json' &&
            f !== 'data-view-user-prefs.json' &&
            !f.startsWith('data-platform.sqlite'),
        )
        .map((filename) => {
          const stat = fs.statSync(path.join(UPLOADS_DIR, filename));
          const ext = path.extname(filename).toLowerCase();
          return {
            filename,
            url: `/uploads/${filename}`,
            size: stat.size,
            mediaType:
              ext === '.apk'
                ? 'apk'
                : ext === '.mp3' || ext === '.wav' || ext === '.ogg' || ext === '.m4a' || ext === '.aac'
                  ? 'audio'
                  : ext === '.mp4' || ext === '.webm'
                    ? 'video'
                    : 'image',
            createdAt: stat.birthtime.toISOString(),
          };
        });
      files.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      res.json({ files });
    } catch {
      res.json({ files: [] });
    }
  });

  // Admin-protected File Deletion
  app.delete('/api/uploads/:filename', requireAdmin, (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (
      !filename ||
      filename.includes('..') ||
      filename === 'seo-snapshot.json' ||
      filename === 'site-cms-state.json' ||
      filename === 'hero-videos-config.json' ||
      filename === 'background-music-config.json' ||
      filename === 'whatsapp-support-config.json' ||
      filename === 'theme-catalog-config.json' ||
      filename === 'data-view-config.json' ||
      filename === 'data-view-user-prefs.json' ||
      filename.startsWith('data-platform.sqlite')
    ) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const target = path.join(UPLOADS_DIR, filename);
    if (!target.startsWith(UPLOADS_DIR) || !fs.existsSync(target)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    fs.unlinkSync(target);
    res.json({ ok: true });
  });

  // SEO Robots.txt & Dynamic Sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /owner-admin\nSitemap: ${baseUrl}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const snapshot = getEffectiveSeoSnapshot();
    const effectiveConfig = buildEffectiveAppCatalogConfig(snapshot);
    const catalogApps = getAllCatalogApps(effectiveConfig).filter((a) => a.visible);
    const appShareRoutes = catalogApps.map((a) => a.sharePath);
    const appLegacyRoutes = catalogApps.map((a) => a.legacyPath);
    const staticRoutes = [
      '/',
      '/deepmap',
      '/data-view',
      ...appShareRoutes,
      ...appLegacyRoutes,
      '/market',
      '/intelligence',
      '/videos',
      '/about',
      '/community',
      '/contact',
      '/legal',
    ];
    const uniqueRoutes = Array.from(new Set([...staticRoutes, ...snapshot.customSlugs.map((slug) => `/p/${slug}`)]));
    const urls = uniqueRoutes
      .map(
        (route) =>
          `  <url>\n    <loc>${baseUrl}${route}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${route === '/' ? '1.0' : route.startsWith('/app/') ? '0.9' : '0.8'}</priority>\n  </url>`,
      )
      .join('\n');
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`,
    );
  });

  if (!isProduction) {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-vite-hmr-client-ws',
          enforce: 'post',
          transform(code, id) {
            if (!id.replace(/\\/g, '/').endsWith('/vite/dist/client/client.mjs')) {
              return null;
            }
            const startMarker = 'const transport = normalizeModuleRunnerTransport((() => {';
            const startIdx = code.indexOf(startMarker);
            const endIdx = startIdx !== -1 ? code.indexOf('})());', startIdx) : -1;
            let nextCode = code;
            if (startIdx !== -1 && endIdx !== -1) {
              nextCode =
                nextCode.slice(0, startIdx) +
                'const transport = normalizeModuleRunnerTransport({ async connect() {}, async disconnect() {}, send() {} });' +
                nextCode.slice(endIdx + '})());'.length);
            }
            nextCode = nextCode.replace(
              'console.debug("[vite] connecting...");',
              'console.debug("[vite] HMR WebSocket disabled");',
            );
            return nextCode;
          },
        },
      ],
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (
        req.originalUrl.startsWith('/api/') ||
        req.originalUrl.startsWith('/uploads/') ||
        req.originalUrl.startsWith('/ws/')
      ) {
        next();
        return;
      }
      try {
        const cleanUrl = (req.originalUrl || '/').split('?')[0];
        const wantsDataHtml = cleanUrl === '/data.html';
        const wantsDeepMapHtml = cleanUrl === '/deepmap.html';
        const htmlFile = wantsDataHtml
          ? 'data.html'
          : wantsDeepMapHtml
            ? 'deepmap.html'
            : 'index.html';
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), htmlFile), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        if (wantsDataHtml || wantsDeepMapHtml) {
          res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
          return;
        }
        const snapshot = getEffectiveSeoSnapshot();
        const finalHtml = injectCrawlerMeta(transformed, req, snapshot);
        res
          .status(200)
          .set({
            'Content-Type': 'text/html',
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          })
          .end(finalHtml);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    app.use('/src/assets/images', express.static(path.join(DIST_DIR, 'assets', 'images'), { maxAge: '7d' }));
    if (fs.existsSync(DIST_DATA_DIR)) {
      app.use(express.static(DIST_DATA_DIR, { index: false }));
    }
    if (fs.existsSync(DIST_DEEPMAP_DIR)) {
      app.use(express.static(DIST_DEEPMAP_DIR, { index: false }));
    }
    app.use(express.static(DIST_DIR, { index: false }));
    app.get('*', async (req, res) => {
      const cleanUrl = (req.originalUrl || '/').split('?')[0];
      const dataHtmlPath = path.join(DIST_DATA_DIR, 'data.html');
      const deepmapHtmlPath = path.join(DIST_DEEPMAP_DIR, 'deepmap.html');
      if (cleanUrl === '/data.html' && fs.existsSync(dataHtmlPath)) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.status(200).sendFile(dataHtmlPath);
        return;
      }
      if (cleanUrl === '/deepmap.html' && fs.existsSync(deepmapHtmlPath)) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.status(200).sendFile(deepmapHtmlPath);
        return;
      }
      const rawHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
      const snapshot = getEffectiveSeoSnapshot();
      const finalHtml = injectCrawlerMeta(rawHtml, req, snapshot);
      res
        .status(200)
        .set({
          'Content-Type': 'text/html',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        })
        .end(finalHtml);
    });
  }

  setHubDynamicSymbolsProvider(async () => {
    await Promise.allSettled([
      getMarketTickers('futures', 'all'),
      getMarketTickers('spot', 'all'),
    ]);
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Trade With Rose server listening on http://0.0.0.0:${PORT}`);
    startLiveStreamHub();
    startLiquidationHub();
  });

  attachDataViewWebSocketServer(server, async (token, sessionId, feature) => {
    const result = await evaluateDataViewAccess(token, sessionId, feature);
    return {
      allowed: result.access.allowed,
      status: result.status,
      error: result.error,
      code: result.code,
      whaleThresholdUsd: result.access.whaleThresholdUsd,
      userEmail: result.user?.email || null,
    };
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    stopAllDataViewSessions();
    stopLiquidationHub();
    stopLiveStreamHub();
    closeMarketStorage();
    const forceTimer = setTimeout(() => process.exit(0), 1500);
    forceTimer.unref?.();
    server.close(() => process.exit(0));
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
