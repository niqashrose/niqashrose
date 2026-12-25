export type BuiltinAppId =
  | 'signals'
  | 'trading-bot'
  | 'academy'
  | 'rose-ai-studio'
  | 'rose-ai-business';

export type AppCatalogId = BuiltinAppId | (string & {});

export interface DynamicCustomApp {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category?: string;
  developer?: string;
  androidApkUrl?: string;
  iosAppUrl?: string;
  webAppUrl?: string;
  demoVideoUrl?: string;
  backgroundVideoUrl?: string;
  showcaseImageUrl?: string;
  iconImageUrl?: string;
  screenshots?: string[];
  comingSoon?: boolean;
  apkEnabled?: boolean;
  version?: string;
  releaseDate?: string;
  releaseNotes?: string;
  minAndroidVersion?: string;
  apkFilename?: string;
  apkFileSize?: string;
  socialTitle?: string;
  socialDescription?: string;
  socialImageUrl?: string;
  features?: string[];
  installSteps?: string[];
  riskNotice?: string;
  rating?: number;
  downloadsLabel?: string;
  isPublished?: boolean;
}

export interface AcademyCourseSummary {
  id: string;
  title: string;
  level: string;
  duration: string;
  summary: string;
  topics: string[];
}

export interface AppCatalogEntry {
  id: AppCatalogId;
  slug: string;
  sharePath: string;
  legacyPath: string;
  aliases: string[];
  isBuiltin: boolean;
  builtinShowcaseId: BuiltinAppId | null;
  eyebrow: string;
  category: string;
  developer: string;
  title: string;
  subtitle: string;
  description: string;
  shortDescription: string;
  coverImage: string;
  iconImage: string;
  screenshots: string[];
  demoVideoUrl: string;
  backgroundVideoUrl: string;
  apkUrl: string;
  iosUrl: string;
  webUrl: string;
  apkFilename: string;
  apkFileSize: string;
  version: string;
  releaseDate: string;
  releaseNotes: string;
  minAndroidVersion: string;
  comingSoon: boolean;
  apkEnabled: boolean;
  features: string[];
  installSteps: string[];
  riskNotice: string;
  courses: AcademyCourseSummary[];
  rating: number | null;
  downloadsLabel: string;
  socialTitle: string;
  socialDescription: string;
  socialImageUrl: string;
  downloadEndpoint: string;
  visible: boolean;
}

export const APP_ASSET_REPLACEMENTS: Record<string, string> = {
  '/assets/images/rose_ai_studio_robot_1797608974044.jpg':
    '/assets/images/rose_ai_studio_cover_1798043761404.jpg',
  '/assets/images/rose_ai_business_robot_1797608976576.jpg':
    '/assets/images/rose_ai_business_cover_1798043764873.jpg',
};

export const REAL_APP_COVERS: Record<BuiltinAppId, string> = {
  signals: '/assets/images/signals_app_showcase_1794703795157.jpg',
  'trading-bot': '/assets/images/trading_bot_core_1794703796115.jpg',
  academy: '/assets/images/academy_mastery_hub_1794703796094.jpg',
  'rose-ai-studio': '/assets/images/rose_ai_studio_cover_1798043761404.jpg',
  'rose-ai-business': '/assets/images/rose_ai_business_cover_1798043764873.jpg',
};

const DEFAULT_HERO_COVER = '/assets/images/animated_pro_og_preview.jpg';

export function normalizeAppImageUrl(rawUrl: string | undefined | null, fallback: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return fallback;
  if (APP_ASSET_REPLACEMENTS[trimmed]) {
    return APP_ASSET_REPLACEMENTS[trimmed];
  }
  return trimmed;
}

export function sanitizeAppSlug(input: string): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function truncateDescription(text: string, maxLen = 160): string {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function cleanStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || '').trim()).filter(Boolean);
}

function normalizeScreenshots(
  rawList: unknown,
  primaryCover: string,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (url: string) => {
    const normalized = normalizeAppImageUrl(url, '');
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    out.push(normalized);
  };
  if (Array.isArray(rawList)) {
    rawList.forEach((item) => push(String(item || '')));
  }
  if (out.length === 0 && primaryCover) {
    push(primaryCover);
  }
  return out;
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' ? (value as Record<string, any>) : {};
}

export function getAllCatalogApps(rawConfig: unknown): AppCatalogEntry[] {
  const cfg = asRecord(rawConfig);
  const publish = asRecord(cfg.publishSettings);
  const brandDeveloper = String(cfg.brandName || 'Trade With Rose').trim() || 'Trade With Rose';
  const developerName =
    brandDeveloper === 'TRADE WITH ROSE' ? 'Trade With Rose' : brandDeveloper;

  const signals = asRecord(cfg.signalsApp);
  const bot = asRecord(cfg.tradingBot);
  const academy = asRecord(cfg.academy);
  const studio = asRecord(cfg.roseAiStudio);
  const business = asRecord(cfg.roseAiBusiness);

  const signalsCover = normalizeAppImageUrl(
    signals.showcaseImageUrl,
    REAL_APP_COVERS.signals,
  );
  const botCover = normalizeAppImageUrl(
    bot.showcaseImageUrl,
    REAL_APP_COVERS['trading-bot'],
  );
  const academyCover = normalizeAppImageUrl(
    academy.showcaseImageUrl,
    REAL_APP_COVERS.academy,
  );
  const studioCover = normalizeAppImageUrl(
    studio.showcaseImageUrl,
    REAL_APP_COVERS['rose-ai-studio'],
  );
  const businessCover = normalizeAppImageUrl(
    business.showcaseImageUrl,
    REAL_APP_COVERS['rose-ai-business'],
  );

  const builtins: AppCatalogEntry[] = [
    {
      id: 'signals',
      slug: 'signals',
      sharePath: '/app/signals',
      legacyPath: '/apps/signals',
      aliases: ['signals', 'signals-app', 'rose-signals', 'trade-with-rose-signals'],
      isBuiltin: true,
      builtinShowcaseId: 'signals',
      eyebrow: 'Official Mobile Signals Platform',
      category: 'Finance & Crypto Signals',
      developer: developerName,
      title: String(signals.title || 'Trade With Rose Signals App'),
      subtitle: String(signals.subtitle || 'Structured Market Setups Delivered in Real Time'),
      description: String(
        signals.description ||
          'Receive clearly framed cryptocurrency trade setups with entry zones, invalidation stop-loss levels, multi-target take-profit zones, and market structure rationale directly on your mobile device.',
      ),
      shortDescription: truncateDescription(
        String(
          signals.socialDescription ||
            signals.description ||
            'Structured cryptocurrency trade setups with entry zones, stop-loss invalidation, and take-profit targets.',
        ),
      ),
      coverImage: signalsCover,
      iconImage: signalsCover,
      screenshots: normalizeScreenshots(signals.screenshots, signalsCover),
      demoVideoUrl: String(signals.demoVideoUrl || '').trim(),
      backgroundVideoUrl: String(signals.backgroundVideoUrl || '').trim(),
      apkUrl: String(signals.androidApkUrl || '').trim(),
      iosUrl: String(signals.iosAppUrl || '').trim(),
      webUrl: '',
      apkFilename: String(signals.apkFilename || 'app-release.apk').trim(),
      apkFileSize: String(signals.apkFileSize || '').trim(),
      version: String(signals.version || '1.0.0').trim(),
      releaseDate: String(signals.releaseDate || '').trim(),
      releaseNotes: String(signals.releaseNotes || '').trim(),
      minAndroidVersion: String(signals.minAndroidVersion || 'Android 9.0 (API 28)+').trim(),
      comingSoon: Boolean(signals.comingSoon),
      apkEnabled: signals.apkEnabled !== false,
      features: cleanStringArray(signals.features),
      installSteps: cleanStringArray(signals.installSteps),
      riskNotice: '',
      courses: [],
      rating: null,
      downloadsLabel: '',
      socialTitle: String(
        signals.socialTitle ||
          `${String(signals.title || 'Trade With Rose Signals App')} — Official Download`,
      ),
      socialDescription: truncateDescription(
        String(signals.socialDescription || signals.description || ''),
      ),
      socialImageUrl: normalizeAppImageUrl(signals.socialImageUrl, signalsCover),
      downloadEndpoint: '/api/download/apk/signals',
      visible: publish.showSignalsApp !== false,
    },
    {
      id: 'trading-bot',
      slug: 'trading-bot',
      sharePath: '/app/trading-bot',
      legacyPath: '/apps/trading-bot',
      aliases: ['trading-bot', 'bot', 'trade-with-rose-bot', 'auto-bot'],
      isBuiltin: true,
      builtinShowcaseId: 'trading-bot',
      eyebrow: 'Algorithmic Automation & Risk Guardrails',
      category: 'Trading Automation',
      developer: developerName,
      title: String(bot.title || 'Trade With Rose Trading Bot'),
      subtitle: String(bot.subtitle || 'Rule-Based Execution Architecture with Strict Risk Controls'),
      description: String(
        bot.description ||
          'Designed to remove emotional hesitation through transparent, user-configured execution rules, exchange API key scoping without withdrawal rights, and automated position-sizing guardrails.',
      ),
      shortDescription: truncateDescription(
        String(
          bot.socialDescription ||
            bot.description ||
            'Rule-based cryptocurrency trading automation with non-custodial exchange API keys and drawdown guardrails.',
        ),
      ),
      coverImage: botCover,
      iconImage: botCover,
      screenshots: normalizeScreenshots(bot.screenshots, botCover),
      demoVideoUrl: String(bot.demoVideoUrl || '').trim(),
      backgroundVideoUrl: String(bot.backgroundVideoUrl || '').trim(),
      apkUrl: String(bot.androidUrl || '').trim(),
      iosUrl: String(bot.iosUrl || '').trim(),
      webUrl: String(bot.webAppUrl || '').trim(),
      apkFilename: String(bot.apkFilename || 'trade-with-rose-bot.apk').trim(),
      apkFileSize: String(bot.apkFileSize || '').trim(),
      version: String(bot.version || '1.0.0').trim(),
      releaseDate: String(bot.releaseDate || '').trim(),
      releaseNotes: String(bot.releaseNotes || '').trim(),
      minAndroidVersion: String(bot.minAndroidVersion || 'Android 10.0 (API 29)+').trim(),
      comingSoon: Boolean(bot.comingSoon),
      apkEnabled: bot.apkEnabled !== false,
      features: cleanStringArray(bot.capabilities),
      installSteps: cleanStringArray(bot.installSteps),
      riskNotice: String(bot.riskNotice || '').trim(),
      courses: [],
      rating: null,
      downloadsLabel: '',
      socialTitle: String(
        bot.socialTitle ||
          `${String(bot.title || 'Trade With Rose Trading Bot')} — Official Download`,
      ),
      socialDescription: truncateDescription(String(bot.socialDescription || bot.description || '')),
      socialImageUrl: normalizeAppImageUrl(bot.socialImageUrl, botCover),
      downloadEndpoint: '/api/download/apk/trading-bot',
      visible: publish.showTradingBot !== false,
    },
    {
      id: 'academy',
      slug: 'academy',
      sharePath: '/app/academy',
      legacyPath: '/apps/academy',
      aliases: ['academy', 'academy-app', 'rose-academy', 'trade-with-rose-academy'],
      isBuiltin: true,
      builtinShowcaseId: 'academy',
      eyebrow: 'Structured Cryptocurrency Education Suite',
      category: 'Education & Learning',
      developer: developerName,
      title: String(academy.title || 'Trade With Rose Academy'),
      subtitle: String(academy.subtitle || 'Understand the Market Before You Risk Capital'),
      description: String(
        academy.description ||
          'A structured curriculum built for aspiring and intermediate cryptocurrency traders seeking clarity on price delivery, institutional liquidity, order flow concepts, and disciplined risk management.',
      ),
      shortDescription: truncateDescription(
        String(
          academy.socialDescription ||
            academy.description ||
            'Learn crypto market structure, liquidity analysis, Fair Value Gaps, Order Blocks, and disciplined risk management.',
        ),
      ),
      coverImage: academyCover,
      iconImage: academyCover,
      screenshots: normalizeScreenshots(academy.screenshots, academyCover),
      demoVideoUrl: String(academy.demoVideoUrl || '').trim(),
      backgroundVideoUrl: String(academy.backgroundVideoUrl || '').trim(),
      apkUrl: String(academy.androidApkUrl || academy.appUrl || '').trim(),
      iosUrl: String(academy.iosAppUrl || '').trim(),
      webUrl: String(academy.platformUrl || '').trim(),
      apkFilename: String(academy.apkFilename || 'app-release.apk').trim(),
      apkFileSize: String(academy.apkFileSize || '').trim(),
      version: String(academy.version || '1.0.0').trim(),
      releaseDate: String(academy.releaseDate || '').trim(),
      releaseNotes: String(academy.releaseNotes || '').trim(),
      minAndroidVersion: String(academy.minAndroidVersion || 'Android 9.0 (API 28)+').trim(),
      comingSoon: Boolean(academy.comingSoon),
      apkEnabled: academy.apkEnabled !== false,
      features: cleanStringArray(academy.features),
      installSteps: cleanStringArray(academy.installSteps),
      riskNotice: '',
      courses: Array.isArray(academy.courses) ? (academy.courses as AcademyCourseSummary[]) : [],
      rating: null,
      downloadsLabel: '',
      socialTitle: String(
        academy.socialTitle ||
          `${String(academy.title || 'Trade With Rose Academy')} — Official Download`,
      ),
      socialDescription: truncateDescription(
        String(academy.socialDescription || academy.description || ''),
      ),
      socialImageUrl: normalizeAppImageUrl(academy.socialImageUrl, academyCover),
      downloadEndpoint: '/api/download/apk/academy',
      visible: publish.showAcademy !== false,
    },
    {
      id: 'rose-ai-studio',
      slug: 'rose-ai-studio',
      sharePath: '/app/rose-ai-studio',
      legacyPath: '/apps/rose-ai-studio',
      aliases: ['rose-ai-studio', 'ai-studio', 'studio'],
      isBuiltin: true,
      builtinShowcaseId: 'rose-ai-studio',
      eyebrow: 'All-in-One AI Creation & Model Studio',
      category: 'AI Creative Suite',
      developer: developerName,
      title: String(studio.title || 'Rose AI Studio'),
      subtitle: String(studio.subtitle || 'Your All-in-One AI Creation & Model Studio'),
      description: String(
        studio.description ||
          'Generate cinema-grade AI videos, photorealistic visuals, custom voice and music tracks, and animated digital characters inside a unified studio workspace where you train, save, and reuse your own AI models.',
      ),
      shortDescription: truncateDescription(
        String(
          studio.socialDescription ||
            studio.description ||
            'Create AI video, images, voice and music, train character & animation models, and reuse saved AI models.',
        ),
      ),
      coverImage: studioCover,
      iconImage: studioCover,
      screenshots: normalizeScreenshots(studio.screenshots, studioCover),
      demoVideoUrl: String(studio.demoVideoUrl || '').trim(),
      backgroundVideoUrl: String(studio.backgroundVideoUrl || '').trim(),
      apkUrl: String(studio.androidApkUrl || '').trim(),
      iosUrl: String(studio.iosAppUrl || '').trim(),
      webUrl: String(studio.webAppUrl || '').trim(),
      apkFilename: String(studio.apkFilename || 'rose-ai-studio.apk').trim(),
      apkFileSize: String(studio.apkFileSize || '').trim(),
      version: String(studio.version || '1.0.0').trim(),
      releaseDate: String(studio.releaseDate || '').trim(),
      releaseNotes: String(studio.releaseNotes || '').trim(),
      minAndroidVersion: String(studio.minAndroidVersion || 'Android 10.0 (API 29)+').trim(),
      comingSoon: studio.comingSoon !== undefined ? Boolean(studio.comingSoon) : true,
      apkEnabled: studio.apkEnabled !== false,
      features: cleanStringArray(studio.features),
      installSteps: cleanStringArray(studio.installSteps),
      riskNotice: '',
      courses: [],
      rating: null,
      downloadsLabel: '',
      socialTitle: String(
        studio.socialTitle ||
          `${String(studio.title || 'Rose AI Studio')} — Official Download`,
      ),
      socialDescription: truncateDescription(
        String(studio.socialDescription || studio.description || ''),
      ),
      socialImageUrl: normalizeAppImageUrl(studio.socialImageUrl, studioCover),
      downloadEndpoint: '/api/download/apk/rose-ai-studio',
      visible: publish.showRoseAiStudio !== false,
    },
    {
      id: 'rose-ai-business',
      slug: 'rose-ai-business',
      sharePath: '/app/rose-ai-business',
      legacyPath: '/apps/rose-ai-business',
      aliases: [
        'rose-ai-business',
        'rose-ai-business-manager',
        'business-manager',
        'ai-business',
        'business',
      ],
      isBuiltin: true,
      builtinShowcaseId: 'rose-ai-business',
      eyebrow: 'Intelligent AI Business Assistant',
      category: 'AI Business & Messaging',
      developer: developerName,
      title: String(business.title || 'Rose AI Business Manager'),
      subtitle: String(business.subtitle || 'Your Intelligent AI Business Assistant'),
      description: String(
        business.description ||
          'Unify Facebook, Instagram, WhatsApp Business, TikTok, and Discord inside a single AI operations command center with intelligent customer support, automated post creation, live analytics, and owner approval controls.',
      ),
      shortDescription: truncateDescription(
        String(
          business.socialDescription ||
            business.description ||
            'Manage Facebook, Instagram, WhatsApp Business, TikTok & Discord with AI replies, analytics, and approval controls.',
        ),
      ),
      coverImage: businessCover,
      iconImage: businessCover,
      screenshots: normalizeScreenshots(business.screenshots, businessCover),
      demoVideoUrl: String(business.demoVideoUrl || '').trim(),
      backgroundVideoUrl: String(business.backgroundVideoUrl || '').trim(),
      apkUrl: String(business.androidApkUrl || '').trim(),
      iosUrl: String(business.iosAppUrl || '').trim(),
      webUrl: String(business.webAppUrl || '').trim(),
      apkFilename: String(business.apkFilename || 'rose-ai-business-manager.apk').trim(),
      apkFileSize: String(business.apkFileSize || '').trim(),
      version: String(business.version || '1.0.0').trim(),
      releaseDate: String(business.releaseDate || '').trim(),
      releaseNotes: String(business.releaseNotes || '').trim(),
      minAndroidVersion: String(business.minAndroidVersion || 'Android 10.0 (API 29)+').trim(),
      comingSoon: business.comingSoon !== undefined ? Boolean(business.comingSoon) : true,
      apkEnabled: business.apkEnabled !== false,
      features: cleanStringArray(business.features),
      installSteps: cleanStringArray(business.installSteps),
      riskNotice: '',
      courses: [],
      rating: null,
      downloadsLabel: '',
      socialTitle: String(
        business.socialTitle ||
          `${String(business.title || 'Rose AI Business Manager')} — Official Download`,
      ),
      socialDescription: truncateDescription(
        String(business.socialDescription || business.description || ''),
      ),
      socialImageUrl: normalizeAppImageUrl(business.socialImageUrl, businessCover),
      downloadEndpoint: '/api/download/apk/rose-ai-business',
      visible: publish.showRoseAiBusiness !== false,
    },
  ];

  // Dynamic future apps automatically gain /app/:slug pages & server OG previews
  const customRaw = Array.isArray(cfg.customApps) ? (cfg.customApps as DynamicCustomApp[]) : [];
  const customEntries: AppCatalogEntry[] = customRaw
    .filter((item) => item && item.isPublished !== false && (item.slug || item.id || item.title))
    .map((item) => {
      const slug = sanitizeAppSlug(item.slug || item.id || item.title);
      const cover = normalizeAppImageUrl(item.showcaseImageUrl, DEFAULT_HERO_COVER);
      const directApk = String(item.androidApkUrl || '').trim();
      const rating =
        typeof item.rating === 'number' && item.rating > 0 && item.rating <= 5
          ? item.rating
          : null;
      return {
        id: slug,
        slug,
        sharePath: `/app/${slug}`,
        legacyPath: `/apps/${slug}`,
        aliases: [slug, sanitizeAppSlug(item.id || '')].filter(Boolean),
        isBuiltin: false,
        builtinShowcaseId: null,
        eyebrow: String(item.category || 'Official Application'),
        category: String(item.category || 'Software Application'),
        developer: String(item.developer || developerName),
        title: String(item.title || slug),
        subtitle: String(item.subtitle || ''),
        description: String(item.description || ''),
        shortDescription: truncateDescription(
          String(item.socialDescription || item.description || item.subtitle || ''),
        ),
        coverImage: cover,
        iconImage: normalizeAppImageUrl(item.iconImageUrl, cover),
        screenshots: normalizeScreenshots(item.screenshots, cover),
        demoVideoUrl: String(item.demoVideoUrl || '').trim(),
        backgroundVideoUrl: String(item.backgroundVideoUrl || '').trim(),
        apkUrl: directApk,
        iosUrl: String(item.iosAppUrl || '').trim(),
        webUrl: String(item.webAppUrl || '').trim(),
        apkFilename: String(item.apkFilename || `${slug}.apk`).trim(),
        apkFileSize: String(item.apkFileSize || '').trim(),
        version: String(item.version || '').trim(),
        releaseDate: String(item.releaseDate || '').trim(),
        releaseNotes: String(item.releaseNotes || '').trim(),
        minAndroidVersion: String(item.minAndroidVersion || '').trim(),
        comingSoon: Boolean(item.comingSoon),
        apkEnabled: item.apkEnabled !== false,
        features: cleanStringArray(item.features),
        installSteps: cleanStringArray(item.installSteps),
        riskNotice: String(item.riskNotice || '').trim(),
        courses: [],
        rating,
        downloadsLabel: String(item.downloadsLabel || '').trim(),
        socialTitle: String(item.socialTitle || `${String(item.title || slug)} — ${developerName}`),
        socialDescription: truncateDescription(
          String(item.socialDescription || item.description || item.subtitle || ''),
        ),
        socialImageUrl: normalizeAppImageUrl(item.socialImageUrl, cover),
        downloadEndpoint: directApk,
        visible: true,
      };
    })
    .filter((entry) => !builtins.some((b) => b.slug === entry.slug));

  return [...builtins, ...customEntries];
}

export function extractAppSlugFromPath(rawPathname: string): string | null {
  const clean = String(rawPathname || '')
    .split('?')[0]
    .replace(/\/+$/, '')
    .toLowerCase();
  if (clean === '/academy') return 'academy';
  if (clean.startsWith('/app/')) {
    const slug = sanitizeAppSlug(clean.slice('/app/'.length).split('/')[0] || '');
    return slug || null;
  }
  if (clean.startsWith('/apps/')) {
    const slug = sanitizeAppSlug(clean.slice('/apps/'.length).split('/')[0] || '');
    return slug || null;
  }
  return null;
}

export function resolveAppFromConfig(
  rawConfig: unknown,
  rawSlugOrPath: string,
): AppCatalogEntry | null {
  const maybeExtracted =
    rawSlugOrPath.startsWith('/app/') ||
    rawSlugOrPath.startsWith('/apps/') ||
    rawSlugOrPath === '/academy'
      ? extractAppSlugFromPath(rawSlugOrPath)
      : sanitizeAppSlug(rawSlugOrPath);
  if (!maybeExtracted) return null;

  const apps = getAllCatalogApps(rawConfig);
  return (
    apps.find(
      (app) =>
        app.slug === maybeExtracted ||
        app.id === maybeExtracted ||
        app.aliases.includes(maybeExtracted),
    ) || null
  );
}

export function buildAppShareUrl(origin: string, sharePath: string): string {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  const cleanPath = sharePath.startsWith('/') ? sharePath : `/${sharePath}`;
  return `${cleanOrigin}${cleanPath}`;
}
