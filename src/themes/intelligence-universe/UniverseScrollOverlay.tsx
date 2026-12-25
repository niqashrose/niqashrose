import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Download,
  Eye,
  EyeOff,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Play,
  Plus,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { getAllCatalogApps } from '../../utils/appCatalog';
import { useAndroidApkStatus } from '../../components/AndroidAppDownloadButton';
import { DEFAULT_HERO_VIDEOS, DEFAULT_WHATSAPP_SUPPORT } from '../../types/cms';
import { formatHeroVideoAssetUrl } from '../../utils/themeVideoScope';
import { validateAndBuildWhatsApp } from '../../lib/whatsapp';
import { ANIMATED_PRO_FAQS, ANIMATED_PRO_WHY_ITEMS } from '../animated-pro-view/themeConfig';
import { MagneticButton, ScrollReveal } from '../animated-pro-view/ProMotionPrimitives';
import { SOCIAL_PLATFORMS, SocialBrandSvg } from '../../components/SocialBrandIcons';
import {
  UNIVERSE_WORLDS,
  type UniverseWorldId,
} from './universeMath';
import type { LiveUniverseMarketSnapshot } from './useLiveUniverseMarket';

const HERO_TYPEWRITER_WORDS = [
  'Signals & Strategies',
  'Trading Automation',
  'Live Market Liquidity',
  'Web 3.0 & Academy',
];

const EXCELLENCE_PILLARS = [
  {
    id: 'signals',
    label: 'Crypto Signals',
    subtitle: 'Verified multi-target mobile setups & institutional liquidity sweeps.',
    path: '/app/signals',
  },
  {
    id: 'web3',
    label: 'Blockchain & Web 3.0',
    subtitle: 'Smart contracts, dApps, DeFi architecture & decentralized intelligence.',
    path: '/web3',
  },
  {
    id: 'bots',
    label: 'Trading Automation',
    subtitle: 'Non-custodial configuration workflows with daily risk circuit breakers.',
    path: '/app/trading-bot',
  },
  {
    id: 'liquidity',
    label: 'DeepMap & Order Flow',
    subtitle: 'Multi-exchange L2 orderbooks, whale liquidation maps & funding feeds.',
    path: '/market',
  },
  {
    id: 'academy',
    label: 'AI Studios & Academy',
    subtitle: 'Structured price-action training paired with Rose AI automation tools.',
    path: '/intelligence',
  },
];

const ECOSYSTEM_STRIP_BADGES = [
  'BINANCE PERPETUALS',
  'BYBIT ORDERBOOK',
  'OKX DERIVATIVES',
  'NON-CUSTODIAL API',
  'WEB 3.0 SMART CONTRACTS',
  'ANDROID APK RELEASES',
  'ROSE AI STUDIO',
  'DEEPMAP LIQUIDITY',
];

function AnimatedCounter({
  target,
  suffix = '',
  reducedMotion = false,
}: {
  target: number;
  suffix?: string;
  reducedMotion?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [val, setVal] = useState(reducedMotion ? target : 0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setVal(target);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVal(target);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const duration = 900;
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(Math.round(eased * target));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, reducedMotion]);

  return (
    <span ref={ref} className="font-mono tabular-nums">
      {val}
      {suffix}
    </span>
  );
}

function SafeCardImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#1C1E26] via-[#12141B] to-[#231F12] p-5 text-center ${className}`}
      >
        <span className="font-display text-sm font-bold text-[#FFDE1A]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function useHeroTypewriter(words: string[], reducedMotion: boolean) {
  const [wordIndex, setWordIndex] = useState(0);
  const [charCount, setCharCount] = useState(words[0]?.length ?? 0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reducedMotion || words.length === 0) return;
    const current = words[wordIndex % words.length];
    let delay = deleting ? 42 : 76;

    if (!deleting && charCount === current.length) {
      delay = 1850;
    } else if (deleting && charCount === 0) {
      delay = 260;
    }

    const timer = window.setTimeout(() => {
      if (!deleting && charCount < current.length) {
        setCharCount((c) => c + 1);
      } else if (!deleting && charCount === current.length) {
        setDeleting(true);
      } else if (deleting && charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setDeleting(false);
        setWordIndex((w) => (w + 1) % words.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charCount, deleting, wordIndex, words, reducedMotion]);

  if (reducedMotion) return words[0] ?? '';
  const current = words[wordIndex % words.length] ?? '';
  return current.slice(0, charCount);
}

function formatUsdPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '—';
  if (price >= 1000) return `$${price.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (price >= 1) return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return `$${price.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

export interface UniverseScrollOverlayProps {
  activeWorldId: UniverseWorldId;
  scrollProgress: number;
  market: LiveUniverseMarketSnapshot;
  webglUnavailable: boolean;
  onJumpToWorld: (worldId: UniverseWorldId) => void;
  onOpenEnquiry: (topic?: string) => void;
}

export function UniverseScrollOverlay({
  activeWorldId,
  scrollProgress,
  market,
  webglUnavailable,
  onJumpToWorld,
  onOpenEnquiry,
}: UniverseScrollOverlayProps) {
  const { config, videos, announcements, reducedMotion, navigate, trackAppDownloadClick } = useSite();
  const apkStatus = useAndroidApkStatus();
  const [activeExcellenceIdx, setActiveExcellenceIdx] = useState<number>(0);
  const [activeProductIdx, setActiveProductIdx] = useState<number>(0);
  const [expandedService, setExpandedService] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(ANIMATED_PRO_FAQS[0].id);
  const [featuredVideoMuted, setFeaturedVideoMuted] = useState(true);
  const featuredVideoRef = useRef<HTMLVideoElement>(null);

  // HUD visibility toggle (single collapsible bottom dock + H keyboard shortcut)
  const [hudHidden, setHudHidden] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(true);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setHudHidden((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Mobile-only hero cycling video showcase
  const mobileHeroPlaylist = useMemo(() => {
    const configured = (config.heroVideos || []).filter(
      (v) => v && v.enabled !== false && v.sourceType === 'video' && Boolean(v.videoUrl?.trim()),
    );
    return configured.length > 0 ? configured : DEFAULT_HERO_VIDEOS;
  }, [config.heroVideos]);
  const [failedMobileVideoIds, setFailedMobileVideoIds] = useState<string[]>([]);
  const usableMobileHeroVideos = useMemo(() => {
    const active = mobileHeroPlaylist.filter((v) => !failedMobileVideoIds.includes(v.id));
    return active.length > 0 ? active : DEFAULT_HERO_VIDEOS;
  }, [mobileHeroPlaylist, failedMobileVideoIds]);
  const [mobileHeroVideoIdx, setMobileHeroVideoIdx] = useState(0);
  const [mobileVideoReady, setMobileVideoReady] = useState(false);
  const mobileHeroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setFailedMobileVideoIds([]);
    const pinnedId = config.heroVideoSettings?.selectedVideoId;
    if (pinnedId && !config.heroVideoSettings?.randomizeOnVisit) {
      const idx = mobileHeroPlaylist.findIndex((v) => v.id === pinnedId);
      if (idx >= 0) setMobileHeroVideoIdx(idx);
    }
  }, [
    mobileHeroPlaylist,
    config.heroVideoSettings?.selectedVideoId,
    config.heroVideoSettings?.randomizeOnVisit,
  ]);

  const activeMobileVideo =
    usableMobileHeroVideos[mobileHeroVideoIdx % Math.max(1, usableMobileHeroVideos.length)] ||
    DEFAULT_HERO_VIDEOS[0];

  const mobileVideoSrc = formatHeroVideoAssetUrl(activeMobileVideo?.videoUrl || '');
  const mobilePosterSrc =
    formatHeroVideoAssetUrl(activeMobileVideo?.posterUrl || '') || config.heroBannerUrl;

  useEffect(() => {
    setMobileVideoReady(false);
    const vid = mobileHeroVideoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    if (vid.readyState >= 2) {
      setMobileVideoReady(true);
    }
    if (!reducedMotion) {
      void vid.play().catch(() => {});
    }
  }, [mobileVideoSrc, reducedMotion]);

  const advanceMobileVideo = (step = 1) => {
    setMobileHeroVideoIdx((idx) => {
      const len = Math.max(1, usableMobileHeroVideos.length);
      return (idx + step + len) % len;
    });
  };

  const typedKeyword = useHeroTypewriter(HERO_TYPEWRITER_WORDS, reducedMotion);

  // Inline bottom contact form state (real POST /api/contact)
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formBusy, setFormBusy] = useState(false);
  const [formSent, setFormSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const catalogApps = useMemo(
    () => getAllCatalogApps(config).filter((a) => a.visible),
    [config],
  );

  const publishedVideos = useMemo(
    () => videos.filter((v) => v.isPublished !== false).slice(0, 6),
    [videos],
  );

  const whatsappValidation = useMemo(
    () =>
      validateAndBuildWhatsApp({
        ...DEFAULT_WHATSAPP_SUPPORT,
        ...(config.whatsappSupport || {}),
      }),
    [config.whatsappSupport],
  );

  const signalsApkReady = Boolean(
    apkStatus.apps.signals?.ready ||
      (!config.signalsApp?.comingSoon &&
        config.signalsApp?.apkEnabled !== false &&
        /^https:\/\//i.test(String(config.signalsApp?.androidApkUrl || '').trim())),
  );

  const activeProduct = catalogApps[activeProductIdx % Math.max(1, catalogApps.length)];
  const activeWorldMeta =
    UNIVERSE_WORLDS.find((w) => w.id === activeWorldId) || UNIVERSE_WORLDS[0];

  const handleInlineContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (formName.trim().length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (formMessage.trim().length < 5) {
      setFormError('Please enter a message of at least 5 characters.');
      return;
    }

    setFormBusy(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName.trim().slice(0, 100),
          email: formEmail.trim().slice(0, 160),
          subject: (formSubject.trim() || 'Website Inquiry').slice(0, 160),
          message: formMessage.trim().slice(0, 3000),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setFormError(data.error || 'Unable to send message right now.');
        return;
      }
      setFormSent(true);
      setFormName('');
      setFormEmail('');
      setFormSubject('');
      setFormMessage('');
    } catch {
      setFormError('Unable to reach server. Please try again shortly.');
    } finally {
      setFormBusy(false);
    }
  };

  const serviceCards = useMemo(() => {
    const imgs = catalogApps.map((c) => c.coverImage).filter(Boolean);
    return [
      {
        id: 'signals-app',
        title: 'Crypto Signals App',
        eyebrow: 'Mobile Intelligence',
        desc: 'Structured entries, multi-targets, and instant mobile alerts.',
        image: imgs[0] || config.heroBannerUrl,
        path: '/app/signals',
      },
      {
        id: 'trading-bot',
        title: 'Automated Trading Bot Architecture',
        eyebrow: 'Non-Custodial Workflows',
        desc: 'Configurable automation blueprints with strict daily drawdown guardrails.',
        image: imgs[1] || imgs[0] || config.heroBannerUrl,
        path: '/app/trading-bot',
      },
      {
        id: 'web3-engineering',
        title: 'Web 3.0 & Blockchain',
        eyebrow: 'Decentralized Stack',
        desc: 'Smart contracts, DeFi apps, wallets & on-chain infrastructure.',
        image: imgs[2] || imgs[0] || config.heroBannerUrl,
        path: '/web3',
      },
      {
        id: 'market-terminal',
        title: 'Live Market & DeepMap',
        eyebrow: 'Order Flow & Analytics',
        desc: 'Real-time candles, L2 orderbooks, liquidations & AI structure tools.',
        image: imgs[3] || imgs[0] || config.heroBannerUrl,
        path: '/market',
      },
    ];
  }, [catalogApps, config.heroBannerUrl]);

  const detailedServices = [
    {
      id: 'signals-engine',
      title: 'Crypto Signals & Strategies Engine',
      lead: 'Actionable market analysis setups with clear entry zones, invalidation levels, and structured multi-target R-multiple risk guidance delivered directly to mobile.',
      more: 'Built for traders who want clarity over noise. Every signal aligns higher-timeframe market structure with liquidity sweeps, accompanied by direct Android notifications and live chart verification inside Trade With Rose.',
      path: '/app/signals',
    },
    {
      id: 'trading-automation',
      title: 'Non-Custodial Trading Bot Architecture',
      lead: 'Design disciplined rule-based automation workflows and risk parameters while retaining full sovereignty over your accounts — zero custody or withdrawal permissions.',
      more: 'Configure max position sizing, automated circuit breakers, and strategy templates tailored to volatile crypto markets with transparent monitoring tools.',
      path: '/app/trading-bot',
    },
    {
      id: 'data-deepmap',
      title: 'Live Market Terminal, Data View & DeepMap',
      lead: 'Institutional-grade crypto analytics combining real-time WebSocket candles, whale trade monitoring, liquidations, and resting liquidity heatmaps.',
      more: 'Monitor Binance, Bybit, and OKX derivatives positioning in real time. Analyze Volume Profile, funding rate anomalies, and liquidation clusters from desktop or mobile.',
      path: '/market',
    },
    {
      id: 'academy-ai',
      title: 'Crypto Academy & Rose AI Productivity Suite',
      lead: 'Master technical structure through structured courses and scale your digital presence with Rose AI Studio and Rose AI Business Manager.',
      more: 'Whether you are learning institutional price action or automating multi-channel business replies and creative media generation, Trade With Rose unites education and AI tooling in one ecosystem.',
      path: '/app/academy',
    },
  ];

  const counters = [
    { value: Math.max(catalogApps.length, 5), suffix: '+', label: 'Official Ecosystem Apps' },
    { value: Math.max(config.academy.courses.length, 4), suffix: '+', label: 'Structured Learning Tracks' },
    { value: 24, suffix: '/7', label: 'Live Market Data Streams' },
    { value: 100, suffix: '%', label: 'Non-Custodial Security' },
  ];

  const highlightInsights = [
    {
      title: 'Live Market Terminal & Multi-Exchange DeepMap',
      tag: 'Real-Time Analytics',
      image: catalogApps[0]?.coverImage || config.heroBannerUrl,
      path: '/market',
    },
    {
      title: 'Web 3.0 Smart Contracts, DeFi & dApp Engineering',
      tag: 'Web 3.0 Suite',
      image: catalogApps[1]?.coverImage || config.heroBannerUrl,
      path: '/web3',
    },
    {
      title: 'Non-Custodial Automated Trading Bot Architecture',
      tag: 'Automation',
      image: catalogApps[2]?.coverImage || config.heroBannerUrl,
      path: '/app/trading-bot',
    },
    {
      title: 'Rose AI Intelligence & Chart Structure Scanner',
      tag: 'AI Intelligence',
      image: catalogApps[3]?.coverImage || config.heroBannerUrl,
      path: '/intelligence',
    },
    {
      title: 'Trade With Rose Official Crypto Trading Academy',
      tag: 'Education',
      image: catalogApps[4]?.coverImage || config.heroBannerUrl,
      path: '/app/academy',
    },
    {
      title: 'Data View Order Flow, Funding & Open Interest',
      tag: 'Derivatives Desk',
      image: catalogApps[0]?.coverImage || config.heroBannerUrl,
      path: '/data-view',
    },
  ];

  const feedStatusColor =
    market.status === 'live'
      ? 'bg-emerald-400'
      : market.status === 'cached'
        ? 'bg-amber-400'
        : market.status === 'loading'
          ? 'bg-sky-400'
          : 'bg-rose-400';

  const feedStatusLabel =
    market.status === 'live'
      ? 'Live Feed'
      : market.status === 'cached'
        ? 'Cached Feed'
        : market.status === 'loading'
          ? 'Connecting'
          : 'Unavailable';

  const visibleCoins = market.coins.slice(0, 6);

  return (
    <div
      className="relative z-10 w-full overflow-x-clip text-white pointer-events-none"
      style={{ fontFamily: '"Montserrat", "Plus Jakarta Sans", sans-serif' }}
    >
      {/* Graceful WebGL fallback notice (only shown if browser loses/disables WebGL) */}
      {webglUnavailable && (
        <div className="pointer-events-auto mx-3 mt-3 sm:mx-7 lg:mx-10 xl:mx-12 rounded-xl border border-amber-400/40 bg-[#1A1608]/95 px-4 py-2.5 text-xs sm:text-sm text-amber-100">
          3D WebGL view is unavailable on this browser — displaying the full interactive Intelligence Universe interface over our atmospheric obsidian stage.
        </div>
      )}

      {/* =====================================================================
          WORLD 1: AI INTELLIGENCE & NEURAL SYSTEMS (Z = 0)
      ===================================================================== */}
      <section
        id="universe-world-ai-core"
        data-world-id="ai-core"
        data-testid="intelligence-universe-hero"
        className="relative w-full"
      >
        {/* Subtle directional legibility scrim behind editorial hero text only */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block lg:absolute lg:inset-x-0 lg:top-0 lg:h-[92svh] bg-[radial-gradient(ellipse_48%_78%_at_18%_48%,rgba(4,5,10,0.82)_0%,rgba(4,5,10,0.38)_54%,transparent_88%)]"
        />

        {/* Hero Viewport Band — 3D AI Core sits cleanly right-of-center on desktop */}
        <div className="relative flex w-full flex-col justify-start lg:min-h-[calc(100svh-4.5rem)] lg:justify-center px-3 pt-4 pb-10 sm:px-7 sm:pt-8 lg:px-10 xl:px-12 lg:py-16">
          <div className="flex flex-col gap-5 lg:block">
            {/* Mobile-Only Live Cycling Hero Video Stage */}
            <div className="pointer-events-auto lg:hidden w-full overflow-hidden rounded-2xl border border-[#FFDE1A]/40 bg-[#05060B]/95 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.85)]">
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                {mobilePosterSrc && (
                  <img
                    src={mobilePosterSrc}
                    alt={activeMobileVideo?.title || 'Trade With Rose Live Showcase'}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                      mobileVideoReady ? 'opacity-0' : 'opacity-95'
                    }`}
                  />
                )}
                <video
                  ref={mobileHeroVideoRef}
                  data-testid="mobile-home-hero-video"
                  key={mobileVideoSrc}
                  src={mobileVideoSrc}
                  poster={mobilePosterSrc}
                  autoPlay={!reducedMotion}
                  loop={usableMobileHeroVideos.length <= 1}
                  muted
                  playsInline
                  disablePictureInPicture
                  preload="auto"
                  onLoadedData={() => setMobileVideoReady(true)}
                  onCanPlay={(e) => {
                    setMobileVideoReady(true);
                    e.currentTarget.muted = true;
                    if (!reducedMotion) {
                      e.currentTarget.play().catch(() => {});
                    }
                  }}
                  onPlaying={() => setMobileVideoReady(true)}
                  onEnded={() => {
                    if (usableMobileHeroVideos.length > 1) {
                      advanceMobileVideo(1);
                    }
                  }}
                  onError={() => {
                    if (activeMobileVideo && usableMobileHeroVideos.length > 1) {
                      setFailedMobileVideoIds((prev) =>
                        prev.includes(activeMobileVideo.id)
                          ? prev
                          : [...prev, activeMobileVideo.id],
                      );
                    }
                  }}
                  className={`relative z-[1] h-full w-full object-cover contrast-[1.06] saturate-[1.08] transition-opacity duration-300 ${
                    mobileVideoReady ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/80 via-transparent to-black/15" />
                <div className="absolute inset-x-0 bottom-0 z-[3] flex items-center justify-between gap-2 px-3 py-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span className="truncate text-[11px] font-bold tracking-wide text-white">
                      {activeMobileVideo?.title || 'AI Trading Showcase'}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md border border-[#FFDE1A]/40 bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFDE1A]">
                    {(mobileHeroVideoIdx % Math.max(1, usableMobileHeroVideos.length)) + 1}/
                    {usableMobileHeroVideos.length}
                  </span>
                </div>
              </div>

              {usableMobileHeroVideos.length > 1 && (
                <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#0D0E12]/95 px-2.5 py-1.5">
                  <button
                    type="button"
                    aria-label="Previous hero video"
                    onClick={() => advanceMobileVideo(-1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#FFDE1A]/60 hover:text-[#FFDE1A] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {usableMobileHeroVideos.map((vid, idx) => {
                      const isCur =
                        idx === mobileHeroVideoIdx % Math.max(1, usableMobileHeroVideos.length);
                      return (
                        <button
                          key={vid.id}
                          type="button"
                          aria-label={`Play hero video ${idx + 1}: ${vid.title}`}
                          onClick={() => setMobileHeroVideoIdx(idx)}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            isCur ? 'w-5 bg-[#FFDE1A]' : 'w-2 bg-white/25 hover:bg-white/50'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    aria-label="Next hero video"
                    onClick={() => advanceMobileVideo(1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-[#FFDE1A]/60 hover:text-[#FFDE1A] cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto w-full lg:max-w-[520px] xl:max-w-[570px] space-y-4 sm:space-y-5 min-w-0"
            >
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#FFDE1A]">
                World 01 · The Intelligence Universe
              </p>

              <h1
                style={{ textWrap: 'balance' }}
                className="font-display text-[1.75rem] min-[390px]:text-[2rem] sm:text-[2.85rem] lg:text-[3.1rem] xl:text-[3.55rem] font-extrabold tracking-tight leading-[1.06] drop-shadow-[0_6px_28px_rgba(0,0,0,0.92)]"
              >
                <span className="block text-white">
                  {config.brandName}
                </span>
                <span className="block text-[#FFDE1A] min-h-[1.15em] whitespace-nowrap">
                  {typedKeyword}
                  <span
                    aria-hidden="true"
                    className="inline-block w-[3px] h-[0.86em] align-middle ml-1 bg-[#FFDE1A]"
                  />
                </span>
              </h1>

              <p className="max-w-lg text-[13.5px] sm:text-[16px] leading-relaxed text-slate-200/95 drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)]">
                {config.heroSubtitle ||
                  config.tagline ||
                  'Ideation, automation, verified mobile trading apps, and real-time institutional market tools brought to life.'}
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                <MagneticButton
                  type="button"
                  reducedMotion={reducedMotion}
                  onClick={() => onOpenEnquiry('Consultation & Ecosystem Access')}
                  className="dr-outline-pill inline-flex min-h-[46px] sm:min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 px-4 sm:px-7 py-2.5 sm:py-3 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <span>Talk to Expert</span>
                  <ArrowUpRight className="h-4 w-4 text-[#FFDE1A] shrink-0" />
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => navigate('/market')}
                  className="inline-flex min-h-[46px] sm:min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/25 bg-[#0A0C12]/88 px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-white transition hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer whitespace-nowrap"
                >
                  <span>Live Market</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>

                {signalsApkReady && (
                  <a
                    href="/api/download/apk/signals"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="hero-android-app-btn"
                    onClick={() => trackAppDownloadClick('signals')}
                    className="twr-android-app-animated col-span-2 sm:col-span-1 inline-flex min-h-[46px] sm:min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-full px-5 py-2.5 sm:py-3 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap"
                  >
                    <Download className="twr-dl-icon-anim relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10">Android App</span>
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-[11px] sm:text-xs font-medium text-slate-300">
                <span>AI Neural Systems</span>
                <span aria-hidden="true" className="text-[#FFDE1A]">·</span>
                <span>Live Multi-Exchange Feeds</span>
                <span aria-hidden="true" className="text-[#FFDE1A]">·</span>
                <span>Verified Android APKs</span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onJumpToWorld('live-trading')}
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-300 hover:text-[#FFDE1A] transition cursor-pointer"
                >
                  <span>Scroll to Enter the Universe</span>
                  <ChevronDown className="h-4 w-4 text-[#FFDE1A]" />
                </button>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Ecosystem Strip */}
        <div className="pointer-events-auto relative w-full border-y border-white/15 bg-[#0A0C12]/90">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-y lg:divide-y-0 divide-white/12">
            {ECOSYSTEM_STRIP_BADGES.map((label) => (
              <div
                key={label}
                className="flex min-h-[48px] sm:min-h-[60px] items-center justify-center px-2 py-2.5 text-center transition hover:bg-white/[0.04]"
              >
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.15em] text-slate-200">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Announcement Ribbon */}
        {announcements.length > 0 && (
          <div className="pointer-events-auto w-full border-b border-[#FFDE1A]/25 bg-[#12141C]/92 px-3 py-2.5 sm:px-7 sm:py-3 lg:px-10 xl:px-12">
            <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <p className="text-slate-100">
                <span className="font-extrabold text-[#FFDE1A] uppercase tracking-wider mr-2">
                  {announcements[0].category}:
                </span>
                {announcements[0].title}
              </p>
              <button
                type="button"
                onClick={() => navigate('/community')}
                className="font-bold text-[#FFDE1A] hover:underline cursor-pointer whitespace-nowrap"
              >
                View Updates →
              </button>
            </div>
          </div>
        )}

        {/* World 1 Core Capabilities Grid */}
        <div className="w-full px-3 py-14 sm:px-7 sm:py-24 lg:px-10 xl:px-12 space-y-8 sm:space-y-12">
          <ScrollReveal direction="up" reducedMotion={reducedMotion}>
            <div className="max-w-3xl space-y-2 drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                Our Services · Neural Ecosystem
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white"
              >
                Transform Your Trading <span className="text-[#FFDE1A]">Intelligence</span>
              </h2>
            </div>
          </ScrollReveal>

          <div className="pointer-events-auto grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {serviceCards.map((card, idx) => (
              <ScrollReveal
                key={card.id}
                direction="up"
                delay={idx * 0.05}
                reducedMotion={reducedMotion}
              >
                <button
                  type="button"
                  onClick={() => navigate(card.path)}
                  className="group relative flex h-[230px] sm:h-[360px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#12141C]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-left transition duration-300 hover:-translate-y-1.5 hover:border-[#FFDE1A]/70 cursor-pointer"
                >
                  <div className="absolute inset-0">
                    <SafeCardImage
                      src={card.image}
                      alt={card.title}
                      fallbackTitle={card.title}
                      className="h-full w-full object-cover opacity-65 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0E1017]/82 via-[#101219]/30 to-[#0B0D13]/95" />
                  </div>

                  <div className="relative z-10 p-5 sm:p-6 space-y-1">
                    <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFDE1A]">
                      {card.eyebrow}
                    </span>
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white group-hover:text-[#FFDE1A] transition-colors">
                      {card.title}
                    </h3>
                  </div>

                  <div className="relative z-10 p-5 sm:p-6 space-y-2.5">
                    <p className="text-xs sm:text-sm leading-relaxed text-slate-200 line-clamp-2">
                      {card.desc}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFDE1A]">
                      <span>Explore</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </button>
              </ScrollReveal>
            ))}
          </div>

          <div className="pointer-events-auto flex justify-center pt-1">
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="dr-outline-pill inline-flex min-h-[46px] sm:min-h-[48px] items-center justify-center gap-2 px-7 sm:px-8 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              <span>View More Services</span>
              <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          WORLD 2: LIVE TRADING TECHNOLOGY & MARKET INTELLIGENCE (Z = -34)
      ===================================================================== */}
      <section
        id="universe-world-live-trading"
        data-world-id="live-trading"
        className="relative w-full pt-16 sm:pt-28 pb-16 sm:pb-28"
      >
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-12 sm:space-y-20">
          {/* Open spatial breathing window revealing the 3D live candlestick chamber */}
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <ScrollReveal direction="up" reducedMotion={reducedMotion} className="lg:col-span-5 space-y-3 drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-emerald-400">
                World 02 · Live Trading Intelligence
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-[1.08]"
              >
                Real Exchange Depth &amp; <span className="text-[#FFDE1A]">Market Telemetry</span>
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-200 max-w-md">
                The 3D candlestick columns and bid/ask walls ahead update directly from Trade With Rose&apos;s authorized live market endpoints — zero fabricated prices or simulated execution.
              </p>
            </ScrollReveal>

            {/* Real-Time Live Market Pulse Panel */}
            <ScrollReveal direction="up" delay={0.08} reducedMotion={reducedMotion} className="pointer-events-auto lg:col-span-7">
              <div
                data-testid="universe-live-market-panel"
                className="rounded-2xl border border-emerald-400/30 bg-[#080C12]/90 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 px-4 py-3 sm:px-6 bg-[#0D131C]/92">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Activity className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span className="text-xs sm:text-sm font-bold text-white truncate">
                      Live Market Pulse
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                      <span className={`h-2 w-2 rounded-full ${feedStatusColor}`} />
                      <span>{feedStatusLabel}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="hidden sm:inline truncate max-w-[180px]">{market.source}</span>
                    <button
                      type="button"
                      onClick={() => navigate('/market')}
                      className="font-bold uppercase tracking-wider text-emerald-300 hover:text-[#FFDE1A] cursor-pointer whitespace-nowrap"
                    >
                      Terminal →
                    </button>
                  </div>
                </div>

                {visibleCoins.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-white/10">
                    {visibleCoins.map((coin) => {
                      const up = coin.change24h >= 0;
                      return (
                        <button
                          key={coin.symbol}
                          type="button"
                          onClick={() => navigate(`/market/${coin.symbol}`)}
                          className="flex flex-col items-start gap-1 p-3.5 sm:p-4 text-left transition hover:bg-white/[0.04] cursor-pointer"
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="font-display text-xs sm:text-sm font-extrabold text-white">
                              {coin.symbol}
                            </span>
                            <span
                              className={`font-mono tabular-nums text-[11px] font-bold ${
                                up ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {up ? '+' : ''}
                              {coin.change24h.toFixed(2)}%
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-sm sm:text-base font-bold text-[#FFDE1A]">
                            {formatUsdPrice(coin.price)}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate max-w-full">
                            {coin.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-5 py-8 text-center text-xs sm:text-sm text-slate-300">
                    {market.status === 'loading'
                      ? 'Fetching real-time prices, candles, and orderbook depth from authorized feeds…'
                      : 'Live market feed is temporarily unavailable. Open the Live Market Terminal to check exchange status.'}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A0F17]/94 px-4 py-2.5 sm:px-6 text-[11px] font-semibold">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300">
                    <button
                      type="button"
                      onClick={() => navigate('/market')}
                      className="hover:text-[#FFDE1A] cursor-pointer"
                    >
                      Live Terminal
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/data-view')}
                      className="hover:text-[#FFDE1A] cursor-pointer"
                    >
                      Data View
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/deepmap')}
                      className="hover:text-[#FFDE1A] cursor-pointer"
                    >
                      DeepMap Liquidity
                    </button>
                  </div>
                  <span className="font-mono tabular-nums text-slate-400">
                    {market.updatedAt
                      ? `Updated ${new Date(market.updatedAt).toLocaleTimeString()}`
                      : 'Spot & Futures Feeds'}
                  </span>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* Signals App Showcase Split */}
          <div className="grid gap-6 sm:gap-10 lg:grid-cols-12 lg:items-center">
            <ScrollReveal direction="left" reducedMotion={reducedMotion} className="pointer-events-auto lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#11131B]/92 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.88)]">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E1016]">
                  <video
                    ref={featuredVideoRef}
                    src="/assets/rose-signals-app-showcase.mp4?v=2"
                    poster="/assets/rose-signals-app-poster.jpg?v=2"
                    autoPlay={!reducedMotion}
                    loop
                    muted={featuredVideoMuted}
                    playsInline
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/12 bg-[#161822]/95 px-4 py-3 sm:px-5 sm:py-3.5">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FFDE1A]">
                      Official Mobile Showcase
                    </span>
                    <span className="block text-xs sm:text-sm font-extrabold text-white truncate">
                      {config.signalsApp.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={featuredVideoMuted ? 'Unmute video audio' : 'Mute video audio'}
                      onClick={() => {
                        const next = !featuredVideoMuted;
                        setFeaturedVideoMuted(next);
                        if (featuredVideoRef.current) {
                          featuredVideoRef.current.muted = next;
                        }
                      }}
                      className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/20 bg-[#232530] text-slate-200 hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer"
                    >
                      {featuredVideoMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/app/signals')}
                      className="dr-outline-pill min-h-[38px] px-4 text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                    >
                      View App →
                    </button>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal
              direction="right"
              reducedMotion={reducedMotion}
              className="pointer-events-auto lg:col-span-6 space-y-4 sm:space-y-5 rounded-2xl border border-white/12 bg-[#0B0D14]/82 p-6 sm:p-8"
            >
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                Institutional Crypto Technology
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.12]"
              >
                We Build Precision Tools for Modern Digital Markets
              </h2>
              <div className="h-[2px] w-16 bg-[#FFDE1A]" />
              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                Artificial intelligence, real-time order-flow analytics, non-custodial automation,
                and mobile signal delivery come together inside {config.brandName}. Everything is
                engineered so traders and businesses move faster with verifiable clarity.
              </p>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry('Book Consultation')}
                  className="dr-outline-pill inline-flex min-h-[46px] items-center justify-center gap-2 px-5 sm:px-7 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <span>Book Consultation</span>
                  <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/20 bg-[#151822]/90 px-5 sm:px-6 text-xs sm:text-sm font-bold uppercase tracking-wider text-white transition hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer whitespace-nowrap"
                >
                  <span>About Us</span>
                </button>
              </div>
            </ScrollReveal>
          </div>

          {/* Animated Ecosystem Counters */}
          <div className="pointer-events-auto space-y-4">
            <p className="text-center text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
              Expertise Backed by Numbers
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/15 rounded-2xl bg-[#0B0D14]/88 divide-x divide-y lg:divide-y-0 divide-white/12">
              {counters.map((c) => (
                <div key={c.label} className="p-5 sm:p-9 text-center space-y-1.5">
                  <div className="font-display text-2xl sm:text-5xl font-extrabold text-[#FFDE1A]">
                    <AnimatedCounter
                      target={c.value}
                      suffix={c.suffix}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                  <p className="text-[11px] sm:text-sm font-semibold text-slate-300">{c.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          WORLD 3: ROBOTICS & ADVANCED ENGINEERING (Z = -68)
      ===================================================================== */}
      <section
        id="universe-world-robotics"
        data-world-id="robotics"
        className="relative w-full pt-16 sm:pt-28 pb-16 sm:pb-28"
      >
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-12 sm:space-y-20">
          {/* Interactive 5-Pillar Areas of Excellence Switcher */}
          <div className="space-y-6 sm:space-y-10">
            <ScrollReveal direction="up" reducedMotion={reducedMotion}>
              <div className="space-y-2 max-w-2xl drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-amber-400">
                  World 03 · Robotics &amp; Engineering Systems
                </p>
                <h2 className="font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold text-white">
                  Areas of <span className="text-[#FFDE1A]">Excellence</span>
                </h2>
              </div>
            </ScrollReveal>

            {/* Mobile Interactive Tab Strip + Active Spotlight Card (< lg) */}
            <div className="pointer-events-auto lg:hidden space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {EXCELLENCE_PILLARS.map((item, idx) => {
                  const isActive = activeExcellenceIdx === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveExcellenceIdx(idx)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        isActive
                          ? 'border-[#FFDE1A] bg-[#241E0A]/92 text-[#FFDE1A]'
                          : 'border-white/15 bg-[#12141B]/90 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <span className="font-mono text-[10px] opacity-80">0{idx + 1}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const activePillar = EXCELLENCE_PILLARS[activeExcellenceIdx] || EXCELLENCE_PILLARS[0];
                return (
                  <div className="rounded-2xl border border-[#FFDE1A]/45 bg-[#12110E]/92 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#FFDE1A]" />
                        <span>Pillar 0{activeExcellenceIdx + 1}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(activePillar.path)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#FFDE1A]/60 bg-black/60 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FFDE1A] cursor-pointer"
                      >
                        <span>Open Solution</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h3 className="font-display text-xl font-extrabold text-white">
                      {activePillar.label}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-200">{activePillar.subtitle}</p>
                  </div>
                );
              })()}
            </div>

            {/* Desktop 5-Column Architectural Grid */}
            <div className="pointer-events-auto hidden lg:grid grid-cols-5 border border-white/15 rounded-2xl overflow-hidden bg-[#0E1016]/88 divide-x divide-white/12">
              {EXCELLENCE_PILLARS.map((item, idx) => {
                const isActive = activeExcellenceIdx === idx;
                return (
                  <div
                    key={item.id}
                    onMouseEnter={() => setActiveExcellenceIdx(idx)}
                    onClick={() => setActiveExcellenceIdx(idx)}
                    className={`relative flex flex-col justify-between min-h-[320px] p-6 xl:p-7 transition-colors duration-300 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-b from-[#2A2411]/94 via-[#171614]/92 to-[#0E1015]/94'
                        : 'bg-transparent hover:bg-[#191B23]/88'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`h-3.5 w-3.5 rounded-full border transition-all duration-300 ${
                          isActive ? 'border-[#FFDE1A] bg-[#FFDE1A]' : 'border-white/45 bg-transparent'
                        }`}
                      />
                      <span className="font-mono text-xs text-slate-400">0{idx + 1}</span>
                    </div>

                    <div className="space-y-3 pt-10">
                      <h3
                        className={`font-display text-xl font-extrabold leading-tight transition-colors ${
                          isActive ? 'text-[#FFDE1A]' : 'text-white'
                        }`}
                      >
                        {item.label}
                      </h3>
                      <p className={`text-xs xl:text-sm leading-relaxed ${isActive ? 'text-slate-100' : 'text-slate-400'}`}>
                        {item.subtitle}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(item.path);
                        }}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer ${
                          isActive ? 'text-[#FFDE1A] hover:underline' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <span>Open Solution</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Official Suite & White-Label Products Slider */}
          {activeProduct && (
            <div className="pointer-events-auto space-y-6">
              <ScrollReveal direction="up" reducedMotion={reducedMotion}>
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-[0.26em] text-white/80">
                    Our Top-Rated
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-[#FFDE1A]">
                    Official Suite &amp; White-Label Products
                  </h2>
                </div>
              </ScrollReveal>

              <div className="grid gap-6 lg:grid-cols-12 lg:items-center rounded-3xl border border-white/15 bg-[#0F1118]/90 p-5 sm:p-9">
                <div className="lg:col-span-6">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#17181C]">
                    <SafeCardImage
                      src={activeProduct.coverImage}
                      alt={activeProduct.title}
                      fallbackTitle={activeProduct.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0F16]/65 via-transparent to-transparent" />
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FFDE1A]">
                    {activeProduct.category}
                  </p>
                  <h3 className="font-display text-xl sm:text-3xl xl:text-4xl font-extrabold text-white">
                    {activeProduct.title}
                  </h3>
                  <p className="text-xs sm:text-base leading-relaxed text-slate-300">
                    {activeProduct.shortDescription || activeProduct.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => navigate(activeProduct.sharePath)}
                        className="dr-outline-pill inline-flex min-h-[44px] items-center gap-2 px-6 py-2 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                      >
                        <span>Learn More</span>
                        <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
                      </button>

                      {!activeProduct.comingSoon &&
                        activeProduct.apkEnabled !== false &&
                        activeProduct.downloadEndpoint && (
                          <a
                            href={activeProduct.downloadEndpoint}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="suite-download-app-btn"
                            onClick={() => {
                              if (activeProduct.builtinShowcaseId) {
                                void trackAppDownloadClick(activeProduct.builtinShowcaseId);
                              }
                            }}
                            className="twr-android-app-animated inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap"
                          >
                            <Download className="twr-dl-icon-anim relative z-10 h-4 w-4 shrink-0" />
                            <span className="relative z-10">Download App</span>
                          </a>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous product"
                        onClick={() =>
                          setActiveProductIdx(
                            (idx) => (idx - 1 + catalogApps.length) % Math.max(1, catalogApps.length),
                          )
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#1C1E26] text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next product"
                        onClick={() =>
                          setActiveProductIdx((idx) => (idx + 1) % Math.max(1, catalogApps.length))
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#1C1E26] text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          WORLD 4: AUTONOMOUS AI AGENTS & AUTOMATION (Z = -102)
      ===================================================================== */}
      <section
        id="universe-world-automation"
        data-world-id="automation"
        className="relative w-full pt-16 sm:pt-28 pb-16 sm:pb-28"
      >
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-14 sm:space-y-24">
          {/* Expandable 4-Card Deep Dive Solutions */}
          <div className="space-y-8">
            <ScrollReveal direction="up" reducedMotion={reducedMotion}>
              <div className="max-w-3xl space-y-2 drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-purple-300">
                  World 04 · Autonomous Agents &amp; Automation
                </p>
                <h2 className="font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold text-white">
                  Deep Dive Into Every <span className="text-[#FFDE1A]">Trade With Rose</span> Platform
                </h2>
              </div>
            </ScrollReveal>

            <div className="pointer-events-auto grid gap-4 sm:gap-5 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
              {detailedServices.map((srv) => {
                const isOpen = expandedService === srv.id;
                return (
                  <div
                    key={srv.id}
                    className="flex h-full flex-col justify-between rounded-2xl border border-white/15 bg-[#101119]/90 p-5 sm:p-7 transition hover:border-purple-400/55 space-y-4"
                  >
                    <div className="space-y-3">
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
                        {srv.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-300">{srv.lead}</p>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.24 }}
                            className="overflow-hidden text-sm leading-relaxed text-slate-200 border-t border-white/10 pt-3"
                          >
                            {srv.more}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setExpandedService(isOpen ? null : srv.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-[#FFDE1A] hover:text-white transition cursor-pointer"
                      >
                        <span>{isOpen ? 'Show less' : 'Read more'}</span>
                        {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate(srv.path)}
                        className="inline-flex min-h-[40px] items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-[#FFDE1A] cursor-pointer"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Why Choose Us */}
          <div className="space-y-8">
            <ScrollReveal direction="up" reducedMotion={reducedMotion}>
              <div className="max-w-3xl space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                  Why Choose {config.brandName}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-white">
                  Engineered for Reliability, Transparency &amp; Control
                </h2>
              </div>
            </ScrollReveal>

            <div className="pointer-events-auto grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {ANIMATED_PRO_WHY_ITEMS.map((item) => (
                <div
                  key={item.number}
                  className="rounded-2xl border border-white/15 bg-[#101119]/90 p-5 sm:p-7 space-y-3 transition hover:border-[#FFDE1A]/50"
                >
                  <span className="font-mono tabular-nums text-xl sm:text-2xl font-extrabold text-[#FFDE1A]">
                    {item.number}
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-300">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Sharing Insights Bento Grid */}
          <div className="pointer-events-auto space-y-8">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                Sharing Insights
              </p>
              <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-white">
                Explore Platform Intelligence &amp; Briefings
              </h2>
            </div>

            <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {highlightInsights.map((insight, idx) => (
                <button
                  key={insight.title}
                  type="button"
                  onClick={() => navigate(insight.path)}
                  className={`group relative flex flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-[#11131C]/90 text-left transition hover:border-[#FFDE1A]/65 cursor-pointer ${
                    idx === 0 ? 'min-h-[210px] sm:min-h-[270px]' : 'min-h-[190px] sm:min-h-[240px]'
                  }`}
                >
                  <SafeCardImage
                    src={insight.image}
                    alt={insight.title}
                    fallbackTitle={insight.title}
                    className="absolute inset-0 h-full w-full object-cover opacity-65 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0C0D14]/96 via-[#10121B]/50 to-transparent" />
                  <div className="relative z-10 p-5 sm:p-6 space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFDE1A]">
                      {insight.tag}
                    </span>
                    <h3 className="font-display text-base sm:text-xl font-extrabold text-white group-hover:text-[#FFDE1A] transition-colors">
                      {insight.title}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/90 group-hover:text-[#FFDE1A]">
                      <span>Learn More</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Latest Video Briefings */}
          {publishedVideos.length > 0 && (
            <div className="pointer-events-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                  Latest Video Briefings
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/videos')}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FFDE1A] hover:underline cursor-pointer"
                >
                  <span>View All Videos</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {publishedVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => navigate('/videos')}
                    className="group overflow-hidden rounded-2xl border border-white/15 bg-[#10121B]/90 text-left transition hover:border-[#FFDE1A]/60 cursor-pointer"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#141620]">
                      <SafeCardImage
                        src={vid.thumbnailUrl || config.heroBannerUrl}
                        alt={vid.title}
                        fallbackTitle={vid.title}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-[#0C0E16]/45">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#FFDE1A] bg-[#141620]/92 text-[#FFDE1A]">
                          <Play className="h-5 w-5 fill-current ml-0.5" />
                        </span>
                      </div>
                    </div>
                    <div className="p-4 sm:p-5 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFDE1A]">
                        {vid.category}
                      </p>
                      <h4 className="font-display text-sm sm:text-lg font-extrabold text-white truncate">
                        {vid.title}
                      </h4>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          WORLD 5: UNIFIED INTELLIGENCE UNIVERSE FINALE
      ===================================================================== */}
      <section
        id="universe-world-ecosystem"
        data-world-id="ecosystem"
        className="relative w-full pt-16 sm:pt-24 pb-28 sm:pb-36"
      >
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-16 sm:space-y-24">
          {/* Panoramic Vision Callout Bar */}
          <ScrollReveal direction="zoom" reducedMotion={reducedMotion} className="pointer-events-auto">
            <div className="flex flex-col gap-5 rounded-3xl sm:rounded-full border border-[#FFDE1A]/65 bg-[#121319]/92 px-6 py-6 sm:px-10 sm:py-6 shadow-[0_0_28px_-10px_rgba(255,222,26,0.3)] lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1 text-center lg:text-left">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#FFDE1A]">
                  World 05 · Unified Intelligence Universe
                </p>
                <h2 className="font-display text-xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Let&apos;s Discuss Your <span className="text-[#FFDE1A]">Vision.</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  Explore automated trading architecture, custom Web 3.0 builds, or verified mobile signal apps.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry('Schedule a Call')}
                  className="dr-outline-pill inline-flex min-h-[46px] items-center justify-center gap-2 px-7 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <span>Schedule a Call Now</span>
                  <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
                </button>

                {whatsappValidation.valid && whatsappValidation.clickToChatUrl && (
                  <a
                    href={whatsappValidation.clickToChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on Official WhatsApp"
                    title="Chat on Official WhatsApp"
                    className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:opacity-85"
                  >
                    <MessageCircle className="h-5 w-5" />
                  </a>
                )}
              </div>
            </div>
          </ScrollReveal>

          {/* FAQ Accordion */}
          <div className="pointer-events-auto grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                Frequently Asked Questions
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                Clear Answers Before You Start
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Have a question that isn&apos;t answered here? Reach our team directly.
              </p>
              <button
                type="button"
                onClick={() => onOpenEnquiry('General Question')}
                className="dr-outline-pill inline-flex min-h-[46px] items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
              >
                <span>Contact Us</span>
                <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
              </button>
            </div>

            <div className="lg:col-span-8 space-y-3">
              {ANIMATED_PRO_FAQS.map((faq) => {
                const open = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-2xl border transition-colors ${
                      open
                        ? 'border-[#FFDE1A]/65 bg-[#191A22]/94'
                        : 'border-white/15 bg-[#10121A]/90 hover:border-white/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(open ? '' : faq.id)}
                      aria-expanded={open}
                      className="flex min-h-[54px] w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                    >
                      <span className="font-display text-sm sm:text-lg font-bold text-white">
                        {faq.question}
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 text-[#FFDE1A]">
                        {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.24 }}
                          className="overflow-hidden"
                        >
                          <p className="border-t border-white/10 px-5 py-4 text-sm sm:text-base leading-relaxed text-slate-300">
                            {faq.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inline Real POST /api/contact Form */}
          <div className="pointer-events-auto grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                  Direct Contact
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-[1.08]"
                >
                  Let&apos;s Build Something <span className="text-[#FFDE1A]">Great</span> Together
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                  Reach out for app onboarding, trading automation questions, Web 3.0 architecture,
                  or business partnerships with {config.brandName}.
                </p>
              </div>

              <div className="space-y-4 rounded-2xl border border-white/15 bg-[#10121A]/92 p-5 sm:p-6 text-sm">
                {config.contact.supportEmail && (
                  <a
                    href={`mailto:${config.contact.supportEmail}`}
                    className="flex items-start gap-3 text-white hover:text-[#FFDE1A] transition"
                  >
                    <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#FFDE1A]" />
                    <div className="min-w-0">
                      <div className="font-extrabold">Support</div>
                      <div className="text-slate-300 break-all">{config.contact.supportEmail}</div>
                    </div>
                  </a>
                )}

                {config.contact.businessEmail && (
                  <a
                    href={`mailto:${config.contact.businessEmail}`}
                    className="flex items-start gap-3 text-white hover:text-[#FFDE1A] transition"
                  >
                    <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#FFDE1A]" />
                    <div className="min-w-0">
                      <div className="font-extrabold">Partnerships</div>
                      <div className="text-slate-300 break-all">{config.contact.businessEmail}</div>
                    </div>
                  </a>
                )}

                {config.contact.regionLabel && (
                  <div className="flex items-start gap-3 text-white">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#FFDE1A]" />
                    <div>
                      <div className="font-extrabold">Operations</div>
                      <div className="text-slate-300">
                        {config.contact.regionLabel}
                        {config.contact.responseTime ? ` · ${config.contact.responseTime}` : ''}
                      </div>
                    </div>
                  </div>
                )}

                {whatsappValidation.valid && whatsappValidation.clickToChatUrl && (
                  <a
                    href={whatsappValidation.clickToChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white hover:opacity-90 transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Chat on Official WhatsApp</span>
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              {formSent ? (
                <div className="rounded-3xl border border-emerald-400/40 bg-[#10121A]/94 p-6 sm:p-10 space-y-4">
                  <div className="flex items-center gap-2 text-xl font-extrabold text-emerald-300">
                    <CheckCircle2 className="h-6 w-6" />
                    <span>Message Received</span>
                  </div>
                  <p className="text-base text-slate-200 leading-relaxed">
                    Thank you for reaching out to {config.brandName}. Your inquiry has been stored
                    securely in our official inbox.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormSent(false)}
                    className="dr-outline-pill min-h-[46px] px-6 py-2.5 text-sm font-bold cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleInlineContactSubmit}
                  className="rounded-3xl border border-white/15 bg-[#10121A]/92 p-5 sm:p-9 text-white space-y-4 sm:space-y-5"
                >
                  {formError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-3.5 text-sm text-rose-200">
                      {formError}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="univ-name" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        Your Name
                      </label>
                      <input
                        id="univ-name"
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Enter your name"
                        className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/20 bg-[#191C26] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="univ-email" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        Email Address
                      </label>
                      <input
                        id="univ-email"
                        type="email"
                        required
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/20 bg-[#191C26] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="univ-subject" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Subject
                    </label>
                    <input
                      id="univ-subject"
                      type="text"
                      required
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      placeholder="Signals App, Trading Bot, Web 3.0, or Partnership"
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-white/20 bg-[#191C26] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="univ-message" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Message
                    </label>
                    <textarea
                      id="univ-message"
                      rows={4}
                      required
                      value={formMessage}
                      onChange={(e) => setFormMessage(e.target.value)}
                      placeholder="Write your message here..."
                      className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#191C26] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={formBusy}
                    className="dr-outline-pill inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-8 py-3 text-sm font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="h-4 w-4 text-[#FFDE1A]" />
                    <span>{formBusy ? 'Sending…' : 'Send Inquiry'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* 8-Card Official Social Media Channels */}
          <div data-testid="home-social-media-section" className="pointer-events-auto space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                  Global Community &amp; Social Media
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white"
                >
                  Follow {config.brandName} Across <span className="text-[#FFDE1A]">Social Channels</span>
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {config.about.communitySummary ||
                    'Connect directly across Telegram, Discord, YouTube, Instagram, Facebook, TikTok, WhatsApp, and X for verified updates.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/community')}
                className="dr-outline-pill inline-flex min-h-[46px] items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <span>All Community Hubs</span>
                <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {SOCIAL_PLATFORMS.map((platform) => {
                const rawUrl = (config.socialLinks[platform.key] || '').trim();
                const hasLink = /^https?:\/\//i.test(rawUrl);
                const cardContent = (
                  <div className="group relative flex h-full flex-col justify-between gap-3 rounded-2xl border border-white/15 bg-[#10121A]/92 p-4 sm:p-5 transition duration-300 hover:-translate-y-1 hover:border-[#FFDE1A]/65">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${platform.badgeGradient} text-white shadow-md transition-transform duration-300 group-hover:scale-105`}
                        >
                          <SocialBrandSvg platform={platform.key} className="h-4 w-4 sm:h-5 sm:w-5" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm sm:text-base font-bold text-white group-hover:text-[#FFDE1A] transition-colors truncate">
                            {platform.name}
                          </h3>
                          <p className="text-[10px] sm:text-xs font-medium text-slate-400 truncate">
                            {hasLink ? 'Official Verified' : 'Community Hub'}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#FFDE1A]" />
                    </div>
                    <p className="text-[11px] sm:text-sm text-slate-300 leading-relaxed line-clamp-2 sm:line-clamp-none">
                      {platform.desc}
                    </p>
                  </div>
                );

                return hasLink ? (
                  <a
                    key={platform.key}
                    href={rawUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${platform.name} official channel`}
                    className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDE1A]"
                  >
                    {cardContent}
                  </a>
                ) : (
                  <button
                    key={platform.key}
                    type="button"
                    onClick={() => navigate('/community')}
                    aria-label={`Explore ${platform.name} on ${config.brandName} Community`}
                    className="block w-full text-left rounded-2xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDE1A]"
                  >
                    {cardContent}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ecosystem Quick Command Strip */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/12 pt-8 text-xs font-bold uppercase tracking-[0.18em] text-slate-300">
            <button type="button" onClick={() => navigate('/market')} className="hover:text-[#FFDE1A] cursor-pointer">
              Live Market
            </button>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <button type="button" onClick={() => navigate('/data-view')} className="hover:text-[#FFDE1A] cursor-pointer">
              Data View
            </button>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <button type="button" onClick={() => navigate('/deepmap')} className="hover:text-[#FFDE1A] cursor-pointer">
              DeepMap
            </button>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <button type="button" onClick={() => navigate('/intelligence')} className="hover:text-[#FFDE1A] cursor-pointer">
              AI Intelligence
            </button>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <button type="button" onClick={() => navigate('/web3')} className="hover:text-[#FFDE1A] cursor-pointer">
              Web 3.0
            </button>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <button type="button" onClick={() => navigate('/app/signals')} className="hover:text-[#FFDE1A] cursor-pointer">
              Signals App
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SINGLE COLLAPSIBLE BOTTOM WORLD NAVIGATION DOCK (H shortcut)
          (Zero backdrop-blur over WebGL — crisp solid translucent surface)
      ===================================================================== */}
      <div
        data-testid="universe-world-dock"
        className="pointer-events-auto fixed bottom-4 left-1/2 z-[75] -translate-x-1/2 max-w-[calc(100vw-1.5rem)]"
      >
        {hudHidden ? (
          <button
            type="button"
            onClick={() => setHudHidden(false)}
            aria-label="Show Universe Navigation (H)"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FFDE1A]/45 bg-[#090B11]/92 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#FFDE1A] shadow-xl hover:border-[#FFDE1A] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Show HUD</span>
          </button>
        ) : (
          <div className="rounded-2xl border border-white/15 bg-[#090B11]/92 shadow-[0_18px_48px_-12px_rgba(0,0,0,0.9)] overflow-hidden">
            {/* Continuous scroll progress rail */}
            <div className="h-[2px] w-full bg-white/10">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${Math.round(Math.max(0, Math.min(1, scrollProgress)) * 100)}%`,
                  backgroundColor: activeWorldMeta.accentHex,
                }}
              />
            </div>

            <div className="flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-2">
              <button
                type="button"
                onClick={() => setDockExpanded((prev) => !prev)}
                aria-label={dockExpanded ? 'Collapse world selector' : 'Expand world selector'}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFDE1A] hover:bg-white/5 cursor-pointer whitespace-nowrap"
              >
                <Compass className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{activeWorldMeta.shortLabel}</span>
                {dockExpanded ? (
                  <ChevronDown className="h-3 w-3 opacity-80" />
                ) : (
                  <ChevronUp className="h-3 w-3 opacity-80" />
                )}
              </button>

              {dockExpanded && (
                <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar">
                  {UNIVERSE_WORLDS.map((w) => {
                    const active = w.id === activeWorldId;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onJumpToWorld(w.id)}
                        className={`rounded-lg px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide transition cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#FFDE1A] text-black'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {w.shortLabel}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setHudHidden(true)}
                aria-label="Hide HUD (H)"
                title="Hide HUD (Shortcut: H)"
                className="ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
