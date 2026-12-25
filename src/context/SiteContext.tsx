import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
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
import {
  DEFAULT_DATA_VIEW_CONFIG,
  DEFAULT_SITE_CONFIG,
  DEFAULT_VIDEOS,
  type AnnouncementItem,
  type CustomPageItem,
  type SiteConfig,
  type VideoItem,
} from '../types/cms';
import { resolveHeroVideoPack } from './heroVideoPack';
import {
  buildAppShareUrl,
  extractAppSlugFromPath,
  resolveAppFromConfig,
} from '../utils/appCatalog';

export const OWNER_EMAILS: readonly string[] = [
  'niqashrose@gmail.com',
  'niqashrose12@gmail.com',
];

export function isOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return OWNER_EMAILS.includes(email.trim().toLowerCase());
}

interface SiteContextValue {
  route: string;
  navigate: (to: string) => void;
  config: SiteConfig;
  draftConfig: SiteConfig | null;
  previewDraft: boolean;
  setPreviewDraft: (v: boolean) => void;
  overridePreviewConfig: SiteConfig | null;
  setOverridePreviewConfig: (cfg: SiteConfig | null) => void;
  configLoaded: boolean;
  videos: VideoItem[];
  announcements: AnnouncementItem[];
  customPages: CustomPageItem[];
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  sessionId: string | null;
  sessionNotice: string | null;
  authError: string | null;
  authBusy: boolean;
  authModalOpen: boolean;
  authModalMode: 'login' | 'signup';
  openAuthModal: (mode?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
  clearAuthFeedback: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  trackAppDownloadClick: (
    appId: 'signals' | 'trading-bot' | 'academy' | 'rose-ai-studio' | 'rose-ai-business',
  ) => Promise<void>;
  isChartFullscreen: boolean;
  setIsChartFullscreen: (v: boolean) => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

function normalizeRoute(pathname: string): string {
  if (!pathname || pathname === '') return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export function mergeSiteConfig(partial: Partial<SiteConfig> | undefined): SiteConfig {
  if (!partial) return DEFAULT_SITE_CONFIG;
  const defaultSections = DEFAULT_SITE_CONFIG.homepageLayout.sections;
  const incomingSections =
    Array.isArray(partial.homepageLayout?.sections) && partial.homepageLayout.sections.length > 0
      ? partial.homepageLayout.sections
      : defaultSections;
  const mergedSections = [
    ...incomingSections,
    ...defaultSections.filter((def) => !incomingSections.some((inc) => inc.id === def.id)),
  ];

  const defThemes = DEFAULT_SITE_CONFIG.designTheme.sectionThemes;
  const incThemes = partial.designTheme?.sectionThemes;

  const { heroVideos: finalHeroVideos, heroVideoSettings: finalHeroVideoSettings } =
    resolveHeroVideoPack(partial);

  return {
    ...DEFAULT_SITE_CONFIG,
    ...partial,
    heroVideos: finalHeroVideos,
    heroVideoSettings: finalHeroVideoSettings,
    designTheme: {
      ...DEFAULT_SITE_CONFIG.designTheme,
      ...(partial.designTheme || {}),
      backgroundMode:
        partial.designTheme?.backgroundMode === 'original' ||
        partial.designTheme?.backgroundMode === 'dark' ||
        partial.designTheme?.backgroundMode === 'multicolor' ||
        partial.designTheme?.backgroundMode === 'video' ||
        partial.designTheme?.backgroundMode === 'real'
          ? partial.designTheme.backgroundMode
          : 'real',
      animations: {
        ...DEFAULT_SITE_CONFIG.designTheme.animations,
        ...(partial.designTheme?.animations || {}),
      },
      sectionThemes: {
        hero: { ...defThemes.hero, ...(incThemes?.hero || {}) },
        ecosystem: { ...defThemes.ecosystem, ...(incThemes?.ecosystem || {}) },
        'live-market': { ...defThemes['live-market'], ...(incThemes?.['live-market'] || {}) },
        intelligence: { ...defThemes.intelligence, ...(incThemes?.intelligence || {}) },
        videos: { ...defThemes.videos, ...(incThemes?.videos || {}) },
        social: { ...defThemes.social, ...(incThemes?.social || {}) },
        footer: { ...defThemes.footer, ...(incThemes?.footer || {}) },
      },
      socialConfig: {
        ...DEFAULT_SITE_CONFIG.designTheme.socialConfig,
        ...(partial.designTheme?.socialConfig || {}),
      },
    },
    homepageLayout: {
      sections: mergedSections,
    },
    navigation: (() => {
      const baseItems =
        Array.isArray(partial.navigation?.items) && partial.navigation.items.length > 0
          ? [...partial.navigation.items]
          : [...DEFAULT_SITE_CONFIG.navigation.items];
      const homeIdx = baseItems.findIndex((it) => it.id === 'home' || it.path === '/');
      const insertAfterHome = homeIdx >= 0 ? homeIdx + 1 : 0;
      const hasDeepMap = baseItems.some(
        (it) => it.id === 'deepmap' || it.path === '/deepmap',
      );
      if (!hasDeepMap) {
        baseItems.splice(insertAfterHome, 0, {
          id: 'deepmap',
          label: 'DeepMap',
          path: '/deepmap',
          visible: true,
        });
      }
      const hasDataView = baseItems.some(
        (it) => it.id === 'data-view' || it.path === '/data-view',
      );
      if (!hasDataView) {
        const deepMapIdx = baseItems.findIndex((it) => it.id === 'deepmap' || it.path === '/deepmap');
        const dvPos = deepMapIdx >= 0 ? deepMapIdx + 1 : insertAfterHome;
        baseItems.splice(dvPos, 0, {
          id: 'data-view',
          label: 'DATA VIEW',
          path: '/data-view',
          visible: true,
        });
      }
      return {
        ...DEFAULT_SITE_CONFIG.navigation,
        ...(partial.navigation || {}),
        items: baseItems,
      };
    })(),
    footer: { ...DEFAULT_SITE_CONFIG.footer, ...(partial.footer || {}) },
    signalsApp: { ...DEFAULT_SITE_CONFIG.signalsApp, ...(partial.signalsApp || {}) },
    tradingBot: { ...DEFAULT_SITE_CONFIG.tradingBot, ...(partial.tradingBot || {}) },
    academy: {
      ...DEFAULT_SITE_CONFIG.academy,
      ...(partial.academy || {}),
      courses:
        Array.isArray(partial.academy?.courses) && partial.academy.courses.length > 0
          ? partial.academy.courses
          : DEFAULT_SITE_CONFIG.academy.courses,
    },
    roseAiStudio: {
      ...DEFAULT_SITE_CONFIG.roseAiStudio,
      ...(partial.roseAiStudio || {}),
      features:
        Array.isArray(partial.roseAiStudio?.features) && partial.roseAiStudio.features.length > 0
          ? partial.roseAiStudio.features
          : DEFAULT_SITE_CONFIG.roseAiStudio.features,
      installSteps:
        Array.isArray(partial.roseAiStudio?.installSteps) &&
        partial.roseAiStudio.installSteps.length > 0
          ? partial.roseAiStudio.installSteps
          : DEFAULT_SITE_CONFIG.roseAiStudio.installSteps,
    },
    roseAiBusiness: {
      ...DEFAULT_SITE_CONFIG.roseAiBusiness,
      ...(partial.roseAiBusiness || {}),
      features:
        Array.isArray(partial.roseAiBusiness?.features) && partial.roseAiBusiness.features.length > 0
          ? partial.roseAiBusiness.features
          : DEFAULT_SITE_CONFIG.roseAiBusiness.features,
      installSteps:
        Array.isArray(partial.roseAiBusiness?.installSteps) &&
        partial.roseAiBusiness.installSteps.length > 0
          ? partial.roseAiBusiness.installSteps
          : DEFAULT_SITE_CONFIG.roseAiBusiness.installSteps,
    },
    liveMarket: {
      ...DEFAULT_SITE_CONFIG.liveMarket,
      ...(partial.liveMarket || {}),
      chartHeightPx:
        typeof partial.liveMarket?.chartHeightPx === 'number' &&
        partial.liveMarket.chartHeightPx >= 1200
          ? partial.liveMarket.chartHeightPx
          : DEFAULT_SITE_CONFIG.liveMarket.chartHeightPx,
      cryptoBubblesCount:
        typeof partial.liveMarket?.cryptoBubblesCount === 'number' &&
        partial.liveMarket.cryptoBubblesCount >= 60
          ? partial.liveMarket.cryptoBubblesCount
          : DEFAULT_SITE_CONFIG.liveMarket.cryptoBubblesCount,
      featuredCoins:
        Array.isArray(partial.liveMarket?.featuredCoins) && partial.liveMarket.featuredCoins.length > 0
          ? partial.liveMarket.featuredCoins
          : DEFAULT_SITE_CONFIG.liveMarket.featuredCoins,
      defaultInterval:
        (partial.liveMarket?.defaultInterval as string) === '2h'
          ? '1h'
          : (partial.liveMarket?.defaultInterval as string) === '6h'
            ? '4h'
            : partial.liveMarket?.defaultInterval || DEFAULT_SITE_CONFIG.liveMarket.defaultInterval,
      defaultIndicators: Array.isArray(partial.liveMarket?.defaultIndicators)
        ? partial.liveMarket.defaultIndicators.includes('fvg')
          ? ['fvg']
          : []
        : DEFAULT_SITE_CONFIG.liveMarket.defaultIndicators,
      rsiAvailableTimeframes:
        Array.isArray(partial.liveMarket?.rsiAvailableTimeframes) &&
        partial.liveMarket.rsiAvailableTimeframes.length > 0
          ? (Array.from(
              new Set([
                '5m',
                ...partial.liveMarket.rsiAvailableTimeframes.filter(
                  (tf) => (tf as string) !== '2h' && (tf as string) !== '6h',
                ),
              ]),
            ) as typeof DEFAULT_SITE_CONFIG.liveMarket.rsiAvailableTimeframes)
          : DEFAULT_SITE_CONFIG.liveMarket.rsiAvailableTimeframes,
    },
    aiTech: { ...DEFAULT_SITE_CONFIG.aiTech, ...(partial.aiTech || {}) },
    about: { ...DEFAULT_SITE_CONFIG.about, ...(partial.about || {}) },
    socialLinks: { ...DEFAULT_SITE_CONFIG.socialLinks, ...(partial.socialLinks || {}) },
    seo: { ...DEFAULT_SITE_CONFIG.seo, ...(partial.seo || {}) },
    contact: { ...DEFAULT_SITE_CONFIG.contact, ...(partial.contact || {}) },
    legal: { ...DEFAULT_SITE_CONFIG.legal, ...(partial.legal || {}) },
    publishSettings: { ...DEFAULT_SITE_CONFIG.publishSettings, ...(partial.publishSettings || {}) },
    roseAi: {
      ...DEFAULT_SITE_CONFIG.roseAi!,
      ...(partial.roseAi || {}),
      faqs: Array.isArray(partial.roseAi?.faqs)
        ? partial.roseAi.faqs
        : DEFAULT_SITE_CONFIG.roseAi!.faqs,
    },
    backgroundMusic: {
      ...DEFAULT_SITE_CONFIG.backgroundMusic!,
      ...(partial.backgroundMusic || {}),
      audioUrl:
        typeof partial.backgroundMusic?.audioUrl === 'string' && partial.backgroundMusic.audioUrl.trim()
          ? partial.backgroundMusic.audioUrl.trim()
          : DEFAULT_SITE_CONFIG.backgroundMusic!.audioUrl,
      trackTitle:
        typeof partial.backgroundMusic?.trackTitle === 'string' && partial.backgroundMusic.trackTitle.trim()
          ? partial.backgroundMusic.trackTitle.trim()
          : DEFAULT_SITE_CONFIG.backgroundMusic!.trackTitle,
      defaultVolume:
        typeof partial.backgroundMusic?.defaultVolume === 'number' &&
        Number.isFinite(partial.backgroundMusic.defaultVolume)
          ? Math.min(1, Math.max(0, partial.backgroundMusic.defaultVolume))
          : DEFAULT_SITE_CONFIG.backgroundMusic!.defaultVolume,
      fadeInMs:
        typeof partial.backgroundMusic?.fadeInMs === 'number' &&
        Number.isFinite(partial.backgroundMusic.fadeInMs)
          ? Math.min(10000, Math.max(0, partial.backgroundMusic.fadeInMs))
          : DEFAULT_SITE_CONFIG.backgroundMusic!.fadeInMs,
      fadeOutMs:
        typeof partial.backgroundMusic?.fadeOutMs === 'number' &&
        Number.isFinite(partial.backgroundMusic.fadeOutMs)
          ? Math.min(10000, Math.max(0, partial.backgroundMusic.fadeOutMs))
          : DEFAULT_SITE_CONFIG.backgroundMusic!.fadeOutMs,
    },
    whatsappSupport: {
      ...DEFAULT_SITE_CONFIG.whatsappSupport!,
      ...(partial.whatsappSupport || {}),
      countryCode:
        typeof partial.whatsappSupport?.countryCode === 'string' &&
        partial.whatsappSupport.countryCode.trim()
          ? partial.whatsappSupport.countryCode.trim().slice(0, 8)
          : DEFAULT_SITE_CONFIG.whatsappSupport!.countryCode,
      phoneNumber:
        typeof partial.whatsappSupport?.phoneNumber === 'string'
          ? partial.whatsappSupport.phoneNumber.trim().slice(0, 24)
          : DEFAULT_SITE_CONFIG.whatsappSupport!.phoneNumber,
      welcomeMessage:
        typeof partial.whatsappSupport?.welcomeMessage === 'string' &&
        partial.whatsappSupport.welcomeMessage.trim()
          ? partial.whatsappSupport.welcomeMessage.trim().slice(0, 500)
          : DEFAULT_SITE_CONFIG.whatsappSupport!.welcomeMessage,
    },
    dataView: {
      ...DEFAULT_DATA_VIEW_CONFIG,
      ...(partial.dataView || {}),
      allowedEmails: Array.isArray(partial.dataView?.allowedEmails)
        ? Array.from(
            new Set(
              partial.dataView.allowedEmails
                .filter((e): e is string => typeof e === 'string')
                .map((e) => e.trim().toLowerCase())
                .filter(Boolean),
            ),
          ).slice(0, 200)
        : DEFAULT_DATA_VIEW_CONFIG.allowedEmails,
      modules: {
        ...DEFAULT_DATA_VIEW_CONFIG.modules,
        ...(partial.dataView?.modules || {}),
      },
      whaleThresholdUsd:
        typeof partial.dataView?.whaleThresholdUsd === 'number' &&
        Number.isFinite(partial.dataView.whaleThresholdUsd)
          ? Math.max(5000, Math.min(10_000_000, partial.dataView.whaleThresholdUsd))
          : DEFAULT_DATA_VIEW_CONFIG.whaleThresholdUsd,
    },
  };
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => normalizeRoute(window.location.pathname));
  const [publishedConfig, setPublishedConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [draftConfig, setDraftConfig] = useState<SiteConfig | null>(null);
  const [previewDraft, setPreviewDraft] = useState(false);
  const [overridePreviewConfig, setOverridePreviewConfig] = useState<SiteConfig | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [videos, setVideos] = useState<VideoItem[]>(() =>
    DEFAULT_VIDEOS.map((v, idx) => ({ ...v, id: `default-${idx}` })),
  );
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [customPages, setCustomPages] = useState<CustomPageItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(() => getLastSessionNotice());
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('twr_reduced_motion');
    if (saved !== null) return saved === 'true';
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  const [isChartFullscreen, setIsChartFullscreen] = useState(false);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      localStorage.setItem('twr_reduced_motion', String(next));
      return next;
    });
  }, []);

  const navigate = useCallback((to: string) => {
    const next = normalizeRoute(to);
    if (next !== window.location.pathname) {
      window.history.pushState({}, '', next);
      window.dispatchEvent(new Event('twr:locationchange'));
    }
    setIsChartFullscreen(false);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setIsChartFullscreen(false);
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
        setSessionNotice(getLastSessionNotice());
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

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified || !sessionId) return false;
    return isOwnerEmail(user.email);
  }, [user, sessionId]);

  const refreshPublicCms = useCallback(async () => {
    try {
      const resp = await fetch('/api/cms/public');
      const data = resp.ok
        ? ((await resp.json()) as {
            config?: Partial<SiteConfig> | null;
            videos?: VideoItem[];
            announcements?: AnnouncementItem[];
            customPages?: CustomPageItem[];
          })
        : null;

      if (data?.config) {
        setPublishedConfig(mergeSiteConfig(data.config));
      } else {
        const [heroBackend, musicBackend, whatsappBackend, dataViewBackend] = await Promise.all([
          fetch('/api/hero-videos')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch('/api/background-music')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch('/api/whatsapp-support')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch('/api/data-view/config-public')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);
        const patch: Partial<SiteConfig> = {};
        if (heroBackend?.persisted && Array.isArray(heroBackend.heroVideos)) {
          patch.heroVideos = heroBackend.heroVideos;
          patch.heroVideoSettings = heroBackend.heroVideoSettings;
        }
        if (musicBackend?.persisted && musicBackend.backgroundMusic) {
          patch.backgroundMusic = musicBackend.backgroundMusic;
        }
        if (whatsappBackend?.persisted && whatsappBackend.whatsappSupport) {
          patch.whatsappSupport = whatsappBackend.whatsappSupport;
        }
        if (dataViewBackend?.persisted && dataViewBackend.dataView) {
          patch.dataView = dataViewBackend.dataView;
        }
        setPublishedConfig(Object.keys(patch).length > 0 ? mergeSiteConfig(patch) : DEFAULT_SITE_CONFIG);
      }

      if (Array.isArray(data?.videos) && data.videos.length > 0) {
        setVideos(data.videos);
      } else {
        setVideos(DEFAULT_VIDEOS.map((v, idx) => ({ ...v, id: `default-${idx}` })));
      }
      setAnnouncements(Array.isArray(data?.announcements) ? data.announcements : []);
      setCustomPages(Array.isArray(data?.customPages) ? data.customPages : []);
    } catch {
      // Keep default fallback configuration if API is temporarily unreachable
    } finally {
      setConfigLoaded(true);
    }
  }, []);

  const refreshAdminCms = useCallback(async () => {
    if (!authReady || !isAdmin || !user) {
      setDraftConfig(null);
      return;
    }
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/cms/admin', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        setDraftConfig(null);
        return;
      }
      const data = (await resp.json()) as {
        draftConfig?: Partial<SiteConfig> | null;
        videos?: VideoItem[];
        announcements?: AnnouncementItem[];
        customPages?: CustomPageItem[];
      };
      setDraftConfig(data.draftConfig ? mergeSiteConfig(data.draftConfig) : null);
      if (Array.isArray(data.videos) && data.videos.length > 0) {
        setVideos(data.videos);
      } else {
        setVideos(DEFAULT_VIDEOS.map((v, idx) => ({ ...v, id: `default-${idx}` })));
      }
      if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
      if (Array.isArray(data.customPages)) setCustomPages(data.customPages);
    } catch {
      setDraftConfig(null);
    }
  }, [authReady, isAdmin, user]);

  useEffect(() => {
    void refreshPublicCms();
    const onCmsUpdated = () => {
      void refreshPublicCms();
      void refreshAdminCms();
    };
    window.addEventListener('twr:cms-updated', onCmsUpdated);
    return () => window.removeEventListener('twr:cms-updated', onCmsUpdated);
  }, [refreshPublicCms, refreshAdminCms]);

  useEffect(() => {
    void refreshAdminCms();
  }, [refreshAdminCms]);

  const activeConfig = useMemo(() => {
    if (overridePreviewConfig) return overridePreviewConfig;
    if (previewDraft && isAdmin && draftConfig) return draftConfig;
    return publishedConfig;
  }, [overridePreviewConfig, previewDraft, isAdmin, draftConfig, publishedConfig]);

  // Apply dynamic CSS theme variables (colors, fonts, font scale, animation speeds) globally
  useEffect(() => {
    const dt = activeConfig.designTheme;
    const root = document.documentElement;
    const bgMode = dt.backgroundMode || 'real';
    const effectiveBg =
      bgMode === 'original'
        ? DEFAULT_SITE_CONFIG.designTheme.backgroundColor
        : bgMode === 'dark'
          ? '#000000'
          : bgMode === 'multicolor'
            ? '#05040d'
            : bgMode === 'video'
              ? '#02040a'
              : dt.backgroundColor;

    root.setAttribute('data-bg-mode', bgMode);

    const activeDynamicTheme = root.getAttribute('data-twr-theme');
    const hasCustomDynamicColors = root.getAttribute('data-twr-custom-colors') === 'true';
    const hasCustomDynamicFont = root.getAttribute('data-twr-custom-font') === 'true';
    const dynamicThemeTakesPrecedence =
      (activeDynamicTheme && activeDynamicTheme !== 'original') || hasCustomDynamicColors;

    if (!hasCustomDynamicFont && (!activeDynamicTheme || activeDynamicTheme === 'original')) {
      root.style.setProperty('--font-display', `"${dt.displayFont}", system-ui, sans-serif`);
      root.style.setProperty(
        '--font-sans',
        '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      );
      root.style.fontSize =
        dt.fontSizeScale === 'compact' ? '16.5px' : dt.fontSizeScale === 'large' ? '18.5px' : '17.5px';
    }

    if (!dynamicThemeTakesPrecedence) {
      root.style.setProperty('--twr-primary', dt.primaryColor);
      root.style.setProperty('--twr-accent', dt.accentColor);
      root.style.setProperty('--twr-sky', dt.skyBlueColor || '#38BDF8');
      root.style.setProperty('--twr-purple', dt.secondaryGlowColor || '#7C3AED');
      root.style.setProperty('--twr-bg', effectiveBg);
      root.style.setProperty('--twr-surface', dt.surfaceColor);
      root.style.setProperty('--twr-text', dt.textColor);
      document.body.style.backgroundColor = effectiveBg;
      document.body.style.color = dt.textColor;
    }

    root.style.setProperty(
      '--twr-anim-duration',
      dt.animations.speed === 'dynamic' ? '6s' : dt.animations.speed === 'slow' ? '16s' : '10s',
    );
    root.style.setProperty(
      '--twr-radius',
      dt.borderRadius === 'sharp' ? '0.25rem' : dt.borderRadius === 'pill' ? '9999px' : '0.85rem',
    );
    root.style.setProperty(
      '--twr-section-py',
      dt.sectionSpacing === 'compact' ? '3.5rem' : dt.sectionSpacing === 'airy' ? '7rem' : '5rem',
    );
    const animActive = Boolean(dt.animations?.enabled) && !reducedMotion;
    document.body.classList.toggle('twr-hover-lift', animActive && Boolean(dt.animations?.hoverLift));
    if (!dynamicThemeTakesPrecedence) {
      document.body.classList.toggle('twr-animations-off', !animActive);
    }
  }, [activeConfig.designTheme, reducedMotion]);

  // Sync SEO meta tags, Open Graph, Twitter Cards, canonical, and GA4 dynamically on route/config change
  useEffect(() => {
    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      let tag = document.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    const upsertCanonical = (href: string) => {
      if (!href) return;
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    };

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const appSlug = extractAppSlugFromPath(route);
    const matchedApp = appSlug ? resolveAppFromConfig(activeConfig, appSlug) : null;

    let title = activeConfig.seo.siteTitle;
    let desc = activeConfig.seo.metaDescription;
    let img = activeConfig.seo.ogImageUrl || '';
    let canonical = origin ? `${origin}${route === '/' ? '' : route}` : route;

    if (matchedApp) {
      title = matchedApp.socialTitle || `${matchedApp.title} — Trade With Rose`;
      desc = matchedApp.socialDescription || matchedApp.shortDescription || matchedApp.description;
      img = matchedApp.socialImageUrl || matchedApp.coverImage;
      canonical = origin ? buildAppShareUrl(origin, matchedApp.sharePath) : matchedApp.sharePath;
    }

    const absImg = img
      ? /^https?:\/\//i.test(img)
        ? img
        : origin
          ? `${origin}${img.startsWith('/') ? '' : '/'}${img}`
          : img
      : '';

    if (title) document.title = title;
    upsertMeta('name', 'description', desc);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'Trade With Rose');
    upsertMeta('property', 'og:url', canonical);
    if (absImg) upsertMeta('property', 'og:image', absImg);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', desc);
    if (absImg) upsertMeta('name', 'twitter:image', absImg);
    upsertCanonical(canonical);

    const gaId = activeConfig.seo.googleAnalyticsId?.trim();
    if (gaId && /^G-[A-Z0-9]+$/i.test(gaId)) {
      const existingScript = document.getElementById('twr-ga-script');
      if (!existingScript) {
        const s = document.createElement('script');
        s.id = 'twr-ga-script';
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
        document.head.appendChild(s);

        const inline = document.createElement('script');
        inline.id = 'twr-ga-inline';
        inline.textContent = `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`;
        document.head.appendChild(inline);
      }
    }
  }, [activeConfig, route]);

  // Record aggregate pageview via backend API (never writes to blocked Firestore analytics collection)
  useEffect(() => {
    if (route.startsWith('/admin') || route.startsWith('/owner-admin')) return;
    const dateKey = new Date().toISOString().slice(0, 10);
    const safeRouteKey = route === '/' ? 'home' : route.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'home';

    try {
      const sessionKey = `twr_pv_${dateKey}_${safeRouteKey}`;
      if (window.sessionStorage.getItem(sessionKey)) return;
      window.sessionStorage.setItem(sessionKey, '1');
    } catch {
      // Ignore storage restriction
    }

    fetch('/api/analytics/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ routeKey: safeRouteKey }),
      keepalive: true,
    }).catch(() => {});
  }, [route]);

  const trackAppDownloadClick = useCallback(
    async (
      appId: 'signals' | 'trading-bot' | 'academy' | 'rose-ai-studio' | 'rose-ai-business',
    ) => {
      try {
        await fetch('/api/analytics/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appId }),
          keepalive: true,
        });
      } catch {
        // Non-blocking telemetry
      }
    },
    [],
  );

  const openAuthModal = useCallback((mode: 'login' | 'signup' = 'login') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthError(null);
  }, []);

  const clearAuthFeedback = useCallback(() => {
    setAuthError(null);
    clearLastSessionNotice();
    setSessionNotice(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await loginWithGoogleAndClaimSession();
      setUser(res.user);
      setSessionId(res.sessionId);
      setSessionNotice(null);
      setAuthModalOpen(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      setAuthError(message);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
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

  const value = useMemo<SiteContextValue>(
    () => ({
      route,
      navigate,
      config: activeConfig,
      draftConfig,
      previewDraft,
      setPreviewDraft,
      overridePreviewConfig,
      setOverridePreviewConfig,
      configLoaded,
      videos,
      announcements,
      customPages,
      user,
      authReady,
      isAdmin,
      sessionId,
      sessionNotice,
      authError,
      authBusy,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      clearAuthFeedback,
      signInWithGoogle,
      signOutAdmin,
      reducedMotion,
      toggleReducedMotion,
      trackAppDownloadClick,
      isChartFullscreen,
      setIsChartFullscreen,
    }),
    [
      route,
      navigate,
      activeConfig,
      draftConfig,
      previewDraft,
      overridePreviewConfig,
      configLoaded,
      videos,
      announcements,
      customPages,
      user,
      authReady,
      isAdmin,
      sessionId,
      sessionNotice,
      authError,
      authBusy,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      clearAuthFeedback,
      signInWithGoogle,
      signOutAdmin,
      reducedMotion,
      toggleReducedMotion,
      trackAppDownloadClick,
      isChartFullscreen,
    ],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error('useSite must be used inside SiteProvider');
  }
  return ctx;
}

export function useOptionalSite(): SiteContextValue | null {
  return useContext(SiteContext);
}
