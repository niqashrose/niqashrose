import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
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
import { ANIMATED_PRO_FAQS, ANIMATED_PRO_WHY_ITEMS } from './themeConfig';
import { MagneticButton, ScrollReveal } from './ProMotionPrimitives';
import { HeroAiBot3DScene } from './HeroAiBot3DScene';
import { SOCIAL_PLATFORMS, SocialBrandSvg } from '../../components/SocialBrandIcons';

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
    subtitle: 'Non-custodial API execution with automated daily risk circuit breakers.',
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
        className={`flex items-center justify-center bg-gradient-to-br from-[#232428] via-[#1B1C20] to-[#262214] p-5 text-center ${className}`}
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

interface AnimatedProHomePageProps {
  onOpenEnquiry: (topic?: string) => void;
  /** Optional: true ONLY when hosted inside the separate Rose 10 Living 3D Worlds gallery design */
  livingWorldsStageMode?: boolean;
  /** Optional: true when Owner is viewing the Mobile Preview frame on desktop */
  forceMobileStagePreview?: boolean;
}

export function AnimatedProHomePage({
  onOpenEnquiry,
  livingWorldsStageMode = false,
  forceMobileStagePreview = false,
}: AnimatedProHomePageProps) {
  const { config, videos, announcements, reducedMotion, navigate, trackAppDownloadClick } = useSite();
  const apkStatus = useAndroidApkStatus();
  const [activeExcellenceIdx, setActiveExcellenceIdx] = useState<number>(0);
  const [activeProductIdx, setActiveProductIdx] = useState<number>(0);
  const [expandedService, setExpandedService] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(ANIMATED_PRO_FAQS[0].id);
  const [featuredVideoMuted, setFeaturedVideoMuted] = useState(true);
  const featuredVideoRef = useRef<HTMLVideoElement>(null);

  // Mobile-only hero cycling video showcase (replaces 3D heavy canvas on < lg viewports)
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

  // 4 Signature digitalroar.ae "Transform Your Business / Trading" Service Cards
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
        title: 'Automated Trading Bot',
        eyebrow: 'Non-Custodial Execution',
        desc: 'API-connected rule execution with strict daily drawdown guardrails.',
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

  // Expandable 4-column detailed capabilities section
  const detailedServices = [
    {
      id: 'signals-engine',
      title: 'Crypto Signals & Strategies Engine',
      lead: 'Actionable trade setups with clear entry zones, invalidation levels, and structured multi-target R-multiple risk guidance delivered directly to mobile.',
      more: 'Built for traders who want clarity over noise. Every signal aligns higher-timeframe market structure with liquidity sweeps, accompanied by direct Android notifications and live chart verification inside Trade With Rose.',
      path: '/app/signals',
    },
    {
      id: 'trading-automation',
      title: 'Non-Custodial Trading Bot Architecture',
      lead: 'Automate disciplined rule-based execution using your own exchange API keys without ever granting withdrawal permissions.',
      more: 'Configure max position sizing, automated circuit breakers, and strategy templates tailored to volatile crypto markets while retaining 100% control over your exchange capital.',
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

  return (
    <div
      className="relative w-full overflow-x-clip bg-transparent text-white"
      style={{ fontFamily: '"Montserrat", "Plus Jakarta Sans", sans-serif' }}
    >
      {/* =====================================================================
          SECTION 1: PURE BLACK + RAINBOW FLUID HERO + HARMONIZED 3D BOT
      ===================================================================== */}
      <section
        data-testid="animated-pro-hero"
        className="relative flex w-full flex-col justify-start lg:min-h-[calc(100svh-4.5rem)] lg:justify-center overflow-x-clip bg-transparent"
      >
        {/* Subtle feather readability scrim behind left editorial copy only */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block lg:absolute lg:inset-0 lg:z-[6] bg-[radial-gradient(ellipse_44%_78%_at_18%_48%,rgba(0,0,0,0.72)_0%,rgba(0,0,0,0.28)_54%,transparent_88%)]"
        />

        <div className="relative z-10 w-full px-3 pt-3 pb-7 sm:px-7 sm:pt-5 sm:pb-10 lg:px-10 xl:px-12 lg:pt-8 lg:pb-20 lg:pointer-events-none">
          <div className="flex flex-col gap-4 sm:gap-5 lg:block">
            {/* Mobile-Only Live Cycling Hero Video Stage (restores home video cinema on phones without altering lg: desktop) */}
            {!livingWorldsStageMode && (
            <div className="lg:hidden w-full overflow-hidden rounded-2xl border border-[#FFDE1A]/35 bg-[#050508] shadow-[0_18px_48px_-16px_rgba(255,222,26,0.3)]">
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
                <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/75 via-transparent to-black/15" />
                <div className="absolute inset-x-0 bottom-0 z-[3] flex items-center justify-between gap-2 px-3 py-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    <span className="truncate text-[11px] font-bold tracking-wide text-white drop-shadow">
                      {activeMobileVideo?.title || 'AI Trading Showcase'}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md border border-[#FFDE1A]/40 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFDE1A]">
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
                            isCur
                              ? 'w-5 bg-[#FFDE1A] shadow-[0_0_8px_rgba(255,222,26,0.7)]'
                              : 'w-2 bg-white/25 hover:bg-white/50'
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
            )}

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="w-full lg:max-w-[490px] xl:max-w-[540px] space-y-3 sm:space-y-5 min-w-0 lg:pointer-events-auto"
            >
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] sm:tracking-[0.26em] text-white/90">
                All-Inclusive Crypto, AI &amp; Web 3.0 Ecosystem
              </p>

              <h1
                style={{ textWrap: 'balance' }}
                className="font-display text-[1.48rem] min-[390px]:text-[1.62rem] sm:text-[2.6rem] lg:text-[2.75rem] xl:text-[3.2rem] font-extrabold tracking-tight leading-[1.1] drop-shadow-[0_6px_28px_rgba(0,0,0,0.92)]"
              >
                <span className="block text-white">{config.brandName}</span>
                <span className="block text-[#FFDE1A] min-h-[1.15em] break-words sm:whitespace-nowrap">
                  {typedKeyword}
                  <span
                    aria-hidden="true"
                    className="inline-block w-[2.5px] sm:w-[3px] h-[0.88em] align-middle ml-1 bg-[#FFDE1A]"
                  />
                </span>
              </h1>

              <p className="max-w-md text-[13px] sm:text-[16px] leading-relaxed text-slate-200/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)]">
                {config.heroSubtitle ||
                  config.tagline ||
                  'Ideation, automation, verified mobile trading apps, and real-time institutional market tools brought to life.'}
              </p>

              {/* digitalroar.ae Signature Gold-Bordered Glow Pills */}
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                <MagneticButton
                  type="button"
                  reducedMotion={reducedMotion}
                  onClick={() => onOpenEnquiry('Consultation & Ecosystem Access')}
                  className="dr-outline-pill inline-flex min-h-[44px] sm:min-h-[50px] w-full sm:w-auto items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-7 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <span>Talk to Expert</span>
                  <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#FFDE1A] shrink-0" />
                </MagneticButton>

                <button
                  type="button"
                  onClick={() => navigate('/market')}
                  className="inline-flex min-h-[44px] sm:min-h-[50px] w-full sm:w-auto items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-white/20 bg-black/55 px-3 sm:px-6 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold uppercase tracking-wider text-white transition hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer whitespace-nowrap"
                >
                  <span>Live Market</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                </button>

                {signalsApkReady && (
                  <a
                    href="/api/download/apk/signals"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="hero-android-app-btn"
                    onClick={() => trackAppDownloadClick('signals')}
                    className="twr-android-app-animated col-span-1 min-[360px]:col-span-2 sm:col-span-1 inline-flex min-h-[46px] sm:min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-full px-5 py-2.5 sm:py-3 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap"
                  >
                    <Download className="twr-dl-icon-anim relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10">Android App</span>
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11px] sm:text-xs font-medium text-slate-300">
                <span>Live Multi-Exchange Feeds</span>
                <span aria-hidden="true" className="text-[#FFDE1A]">·</span>
                <span>Verified Official Android APKs</span>
                <span aria-hidden="true" className="text-[#FFDE1A]">·</span>
                <span>Web 3.0 &amp; AI Trading Bot</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Full-Stage Harmonized 3D AI Trading Bot + Web3 Holographic Geodesic Ring (Mobile stacked below Hero, Desktop lg: full-bleed unchanged) */}
        {livingWorldsStageMode ? (
          <div
            data-testid="living-worlds-hero-viewport"
            aria-hidden="true"
            className={
              forceMobileStagePreview
                ? 'relative mx-3 mb-5 h-[310px] rounded-2xl border border-[#FFDE1A]/30 bg-transparent pointer-events-none'
                : 'relative mx-3 mb-5 h-[335px] sm:h-[420px] rounded-2xl border border-[#FFDE1A]/30 bg-transparent pointer-events-none lg:hidden'
            }
          />
        ) : (
          <div
            data-testid="hero-ai-bot-stage-wrapper"
            className="relative mx-3 mb-5 h-[335px] sm:h-[420px] rounded-2xl border border-[#FFDE1A]/35 bg-[#06070B]/95 overflow-hidden shadow-[0_20px_50px_-18px_rgba(255,222,26,0.28)] lg:mx-0 lg:mb-0 lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none lg:overflow-visible lg:absolute lg:inset-0 lg:z-[5] lg:h-full"
          >
            <HeroAiBot3DScene reducedMotion={reducedMotion} />

            {/* Mobile HUD Overlay Pill on the 3D AI Trading Bot Workstation (< lg only) */}
            <div className="lg:hidden pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFDE1A]/40 bg-black/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFDE1A] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                <span>AI Trading Bot · Drag 3D</span>
              </span>
              <button
                type="button"
                onClick={() => navigate('/app/trading-bot')}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] backdrop-blur-md cursor-pointer"
              >
                <span>Open Bot</span>
                <ArrowUpRight className="h-3 w-3 text-[#FFDE1A]" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          SECTION 2: DIGITALROAR PARTNER / INFRASTRUCTURE GRID STRIP
      ===================================================================== */}
      <section className="relative w-full border-y border-white/15 bg-[#1D1E22]/90 backdrop-blur-md">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-y lg:divide-y-0 divide-white/12">
          {ECOSYSTEM_STRIP_BADGES.map((label) => (
            <div
              key={label}
              className="flex min-h-[48px] sm:min-h-[64px] items-center justify-center px-2 py-2.5 sm:px-3 sm:py-4 text-center transition hover:bg-white/[0.04]"
            >
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-slate-200">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Live Announcement Ribbon (if Owner published announcements) */}
      {announcements.length > 0 && (
        <div className="w-full border-b border-[#FFDE1A]/25 bg-[#1E1F22]/92 px-3 py-2.5 sm:px-7 sm:py-3 lg:px-10 xl:px-12">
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

      {/* =====================================================================
          SECTION 3: "OUR SERVICES -> TRANSFORM YOUR TRADING" (4 CLEAN CARDS)
      ===================================================================== */}
      <section className="relative w-full py-10 sm:py-24 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-6 sm:space-y-12">
          <ScrollReveal direction="up" reducedMotion={reducedMotion}>
            <div className="max-w-3xl space-y-1.5 sm:space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                Our Services
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-[#FFDE1A]"
              >
                Transform Your Trading
              </h2>
            </div>
          </ScrollReveal>

          <div className="grid gap-3.5 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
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
                  className="group relative flex h-[220px] sm:h-[380px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#1E1F22]/94 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-left transition duration-300 hover:-translate-y-1.5 hover:border-[#FFDE1A]/65 hover:shadow-[0_20px_48px_-18px_rgba(255,222,26,0.28)] cursor-pointer"
                >
                  <div className="absolute inset-0">
                    <SafeCardImage
                      src={card.image}
                      alt={card.title}
                      fallbackTitle={card.title}
                      className="h-full w-full object-cover opacity-75 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#1A1B1F]/78 via-[#1B1C20]/25 to-[#16171B]/90" />
                  </div>

                  <div className="relative z-10 p-4 sm:p-6 space-y-1 sm:space-y-1.5">
                    <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFDE1A]">
                      {card.eyebrow}
                    </span>
                    <h3 className="font-display text-lg sm:text-xl font-extrabold text-white group-hover:text-[#FFDE1A] transition-colors">
                      {card.title}
                    </h3>
                  </div>

                  <div className="relative z-10 p-4 sm:p-6 space-y-2 sm:space-y-3">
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

          <div className="flex justify-center pt-1 sm:pt-2">
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="dr-outline-pill inline-flex min-h-[46px] sm:min-h-[48px] items-center justify-center gap-2 px-7 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              <span>View More Services</span>
              <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: DIGITALROAR "AREAS OF EXCELLENCE" INTERACTIVE 5-COL BENTO
      ===================================================================== */}
      <section className="relative w-full py-10 sm:py-24 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-6 sm:space-y-10">
          <ScrollReveal direction="up" reducedMotion={reducedMotion}>
            <div className="space-y-1 sm:space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-white/80">
                Our
              </p>
              <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-[#FFDE1A]">
                Areas of Excellence
              </h2>
            </div>
          </ScrollReveal>

          {/* Mobile Interactive Tab Strip + Active Spotlight Card (< lg only) */}
          <div className="lg:hidden space-y-3">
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
                        ? 'border-[#FFDE1A] bg-[#FFDE1A]/15 text-[#FFDE1A] shadow-[0_0_16px_-4px_rgba(255,222,26,0.5)]'
                        : 'border-white/15 bg-[#1D1E22]/90 text-slate-300 hover:border-white/30'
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
                <div className="rounded-2xl border border-[#FFDE1A]/45 bg-gradient-to-b from-[#2B2616]/95 via-[#222328]/96 to-[#1B1C20]/96 p-5 space-y-3 shadow-[0_14px_34px_-16px_rgba(255,222,26,0.3)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFDE1A] shadow-[0_0_10px_rgba(255,222,26,0.9)]" />
                      <span>Pillar 0{activeExcellenceIdx + 1}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(activePillar.path)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#FFDE1A]/60 bg-black/50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FFDE1A] cursor-pointer"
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

          <div className="hidden lg:grid grid-cols-1 lg:grid-cols-5 border border-white/15 rounded-2xl overflow-hidden bg-[#1D1E22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md divide-y lg:divide-y-0 lg:divide-x divide-white/12">
            {EXCELLENCE_PILLARS.map((item, idx) => {
              const isActive = activeExcellenceIdx === idx;
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setActiveExcellenceIdx(idx)}
                  onClick={() => setActiveExcellenceIdx(idx)}
                  className={`relative flex flex-col justify-between min-h-[240px] lg:min-h-[370px] p-6 sm:p-7 transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-b from-[#2B2616]/95 via-[#222328]/96 to-[#1B1C20]/96'
                      : 'bg-transparent hover:bg-[#24252A]/80'
                  }`}
                >
                  {/* Signature top-left circle indicator (hollow ○ -> filled gold ●) */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`h-3.5 w-3.5 rounded-full border transition-all duration-300 ${
                        isActive
                          ? 'border-[#FFDE1A] bg-[#FFDE1A] shadow-[0_0_12px_rgba(255,222,26,0.8)]'
                          : 'border-white/50 bg-transparent'
                      }`}
                    />
                    <span className="font-mono text-xs text-slate-400">0{idx + 1}</span>
                  </div>

                  <div className="space-y-3 pt-10">
                    <h3
                      className={`font-display text-xl sm:text-2xl font-extrabold leading-tight transition-colors ${
                        isActive ? 'text-[#FFDE1A]' : 'text-white'
                      }`}
                    >
                      {item.label}
                    </h3>

                    <p
                      className={`text-xs sm:text-sm leading-relaxed transition-opacity duration-300 ${
                        isActive ? 'text-slate-200 opacity-100' : 'text-slate-400 opacity-80'
                      }`}
                    >
                      {item.subtitle}
                    </p>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(item.path);
                        }}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                          isActive
                            ? 'text-[#FFDE1A] hover:underline'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>Open Solution</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: SHOWCASE SPLIT (CLEAN BLACK — NO PURPLE GRADIENT BOXES)
      ===================================================================== */}
      <section className="relative w-full py-10 sm:py-24 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12">
          <div className="grid gap-6 sm:gap-10 lg:grid-cols-12 lg:items-center">
            <ScrollReveal direction="left" reducedMotion={reducedMotion} className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#1E1F22]/94 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)]">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#17181C]">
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
                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-t border-white/12 bg-[#232428]/95 px-4 py-3 sm:px-5 sm:py-3.5">
                  <div className="min-w-0">
                    <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#FFDE1A]">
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
                      className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/20 bg-[#2B2C31] text-slate-200 hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer"
                    >
                      {featuredVideoMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/app/signals')}
                      className="dr-outline-pill min-h-[38px] sm:min-h-[40px] px-3.5 sm:px-4 text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                    >
                      View App →
                    </button>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right" reducedMotion={reducedMotion} className="lg:col-span-6 space-y-4 sm:space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                Institutional Crypto Technology
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-[1.12]"
              >
                We Build Precision Tools for Modern Digital Markets
              </h2>
              <div className="h-[2px] w-16 bg-[#FFDE1A]" />
              <p className="text-sm sm:text-lg leading-relaxed text-slate-300">
                Artificial intelligence, real-time order-flow analytics, non-custodial automation,
                and mobile signal delivery come together inside {config.brandName}. Everything is
                engineered so traders and businesses move faster with verifiable clarity.
              </p>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry('Book Consultation')}
                  className="dr-outline-pill inline-flex min-h-[44px] sm:min-h-[48px] w-full sm:w-auto items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-7 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <span>Book Consultation</span>
                  <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#FFDE1A] shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="inline-flex min-h-[44px] sm:min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/20 bg-[#1E1F22]/90 px-3 sm:px-6 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold uppercase tracking-wider text-white transition hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer whitespace-nowrap"
                >
                  <span>About Us</span>
                </button>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: COUNTERS + DIGITALROAR "LET'S DISCUSS YOUR VISION." BAR
      ===================================================================== */}
      <section className="relative w-full py-10 sm:py-20 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-8 sm:space-y-12">
          <div className="space-y-2 sm:space-y-3 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
              Expertise Backed by Numbers
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/15 rounded-2xl bg-[#1D1E22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md divide-x divide-y lg:divide-y-0 divide-white/12">
            {counters.map((c) => (
              <div key={c.label} className="p-4 sm:p-10 text-center space-y-1 sm:space-y-2">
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

          {/* Signature digitalroar.ae "Let's Discuss Your Vision." Gold-Bordered Rounded Banner */}
          <ScrollReveal direction="zoom" reducedMotion={reducedMotion}>
            <div className="flex flex-col gap-4 sm:gap-5 rounded-3xl sm:rounded-full border border-[#FFDE1A]/65 bg-[#1F2024]/95 px-4 py-5 sm:px-10 sm:py-5 backdrop-blur-md shadow-[0_0_28px_-10px_rgba(255,222,26,0.35),inset_0_1px_0_rgba(255,255,255,0.07)] lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1 text-center lg:text-left">
                <h2 className="font-display text-xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Let&apos;s Discuss Your <span className="text-[#FFDE1A]">Vision.</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  Launch automated trading bots, custom Web 3.0 builds, or verified mobile signal apps.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry('Schedule a Call')}
                  className="dr-outline-pill inline-flex min-h-[44px] sm:min-h-[46px] max-w-full items-center justify-center gap-2 px-5 sm:px-7 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer sm:whitespace-nowrap"
                >
                  <span>Schedule a Call Now</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#FFDE1A]" />
                </button>

                {whatsappValidation.valid && whatsappValidation.clickToChatUrl && (
                  <a
                    href={whatsappValidation.clickToChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on Official WhatsApp"
                    title="Chat on Official WhatsApp"
                    className="flex h-[44px] w-[44px] sm:h-[46px] sm:w-[46px] items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:opacity-85"
                  >
                    <MessageCircle className="h-5 w-5" />
                  </a>
                )}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* =====================================================================
          SECTION 7: INTERACTIVE SPLIT PRODUCT SLIDER ("WHITE LABEL / OFFICIAL SUITE")
      ===================================================================== */}
      {activeProduct && (
        <section className="relative w-full py-10 sm:py-24 bg-transparent">
          <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-6 sm:space-y-10">
            <ScrollReveal direction="up" reducedMotion={reducedMotion}>
              <div className="space-y-1 sm:space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-white/80">
                  Our Top-Rated
                </p>
                <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-[#FFDE1A]">
                  Official Suite &amp; White-Label Products
                </h2>
              </div>
            </ScrollReveal>

            <div className="grid gap-5 sm:gap-8 lg:grid-cols-12 lg:items-center rounded-3xl border border-white/15 bg-[#1E1F22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] p-4 sm:p-10 backdrop-blur-md">
              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#17181C]">
                  <SafeCardImage
                    src={activeProduct.coverImage}
                    alt={activeProduct.title}
                    fallbackTitle={activeProduct.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16171B]/65 via-transparent to-transparent" />
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3 sm:space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FFDE1A]">
                  {activeProduct.category}
                </p>
                <h3 className="font-display text-xl sm:text-4xl font-extrabold text-white">
                  {activeProduct.title}
                </h3>
                <p className="text-xs sm:text-base leading-relaxed text-slate-300">
                  {activeProduct.shortDescription || activeProduct.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pt-2 sm:pt-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate(activeProduct.sharePath)}
                      className="dr-outline-pill inline-flex min-h-[42px] sm:min-h-[44px] items-center gap-2 px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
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
                          className="twr-android-app-animated inline-flex min-h-[42px] sm:min-h-[44px] items-center gap-2 rounded-full px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap"
                        >
                          <Download className="twr-dl-icon-anim relative z-10 h-4 w-4 shrink-0" />
                          <span className="relative z-10">Download App</span>
                        </a>
                      )}
                  </div>

                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      aria-label="Previous product"
                      onClick={() =>
                        setActiveProductIdx(
                          (idx) => (idx - 1 + catalogApps.length) % Math.max(1, catalogApps.length),
                        )
                      }
                      className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 bg-[#27282D] text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next product"
                      onClick={() =>
                        setActiveProductIdx((idx) => (idx + 1) % Math.max(1, catalogApps.length))
                      }
                      className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 bg-[#27282D] text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          SECTION 8: EXPANDABLE "SOLUTIONS THAT MATTER" + WHY CHOOSE US
      ===================================================================== */}
      <section className="relative w-full py-10 sm:py-24 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-10 sm:space-y-16">
          <div className="space-y-6 sm:space-y-10">
            <ScrollReveal direction="up" reducedMotion={reducedMotion}>
              <div className="max-w-3xl space-y-1.5 sm:space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                  Solutions That Matter
                </p>
                <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-white">
                  Deep Dive Into Every Trade With Rose Platform
                </h2>
              </div>
            </ScrollReveal>

            <div className="grid gap-3.5 sm:gap-5 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
              {detailedServices.map((srv) => {
                const isOpen = expandedService === srv.id;
                return (
                  <div
                    key={srv.id}
                    className="flex h-full flex-col justify-between rounded-2xl border border-white/15 bg-[#1E1F22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] p-5 sm:p-7 transition hover:border-[#FFDE1A]/45 hover:bg-[#232428]/95 space-y-3 sm:space-y-4"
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

          {/* Why Choose Section — Clean 4-column Architectural Cards */}
          <div className="space-y-6 sm:space-y-10">
            <ScrollReveal direction="up" reducedMotion={reducedMotion}>
              <div className="max-w-3xl space-y-1.5 sm:space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                  Why Choose {config.brandName}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-white">
                  Engineered for Reliability, Transparency &amp; Control
                </h2>
              </div>
            </ScrollReveal>

            <div className="grid gap-3.5 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {ANIMATED_PRO_WHY_ITEMS.map((item) => (
                <div
                  key={item.number}
                  className="rounded-2xl border border-white/15 bg-[#1E1F22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] p-5 sm:p-7 space-y-2.5 sm:space-y-3 transition hover:border-[#FFDE1A]/50 hover:bg-[#232428]/95"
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
        </div>
      </section>

      {/* =====================================================================
          SECTION 9: SHARING INSIGHTS BENTO GRID + VIDEO BRIEFINGS
      ===================================================================== */}
      <section className="relative w-full border-t border-white/10 py-10 sm:py-24 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-8 sm:space-y-12">
          <div className="space-y-5 sm:space-y-8">
            <div className="space-y-1 sm:space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-[#FFDE1A]">
                Sharing Insights
              </p>
              <h2 className="font-display text-2xl sm:text-4xl xl:text-5xl font-extrabold text-white">
                Explore Platform Intelligence &amp; Briefings
              </h2>
            </div>

            <div className="grid gap-3.5 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {highlightInsights.map((insight, idx) => (
                <button
                  key={insight.title}
                  type="button"
                  onClick={() => navigate(insight.path)}
                  className={`group relative flex flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-[#1E1F22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-left transition hover:border-[#FFDE1A]/60 cursor-pointer ${
                    idx === 0 ? 'sm:row-span-1 min-h-[200px] sm:min-h-[280px]' : 'min-h-[185px] sm:min-h-[250px]'
                  }`}
                >
                  <SafeCardImage
                    src={insight.image}
                    alt={insight.title}
                    fallbackTitle={insight.title}
                    className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#16171B]/95 via-[#18191D]/48 to-transparent" />
                  <div className="relative z-10 p-4 sm:p-6 space-y-1.5 sm:space-y-2">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFDE1A]">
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

          {publishedVideos.length > 0 && (
            <div className="space-y-4 sm:space-y-6 pt-2 sm:pt-4">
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

              <div className="grid gap-3.5 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {publishedVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => navigate('/videos')}
                    className="group overflow-hidden rounded-2xl border border-white/15 bg-[#1E1F22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-left transition hover:border-[#FFDE1A]/55 hover:bg-[#232428]/95 cursor-pointer"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#17181C]">
                      <SafeCardImage
                        src={vid.thumbnailUrl || config.heroBannerUrl}
                        alt={vid.title}
                        fallbackTitle={vid.title}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-[#18191D]/40">
                        <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-[#FFDE1A] bg-[#1E1F22]/90 text-[#FFDE1A] shadow-[0_0_20px_rgba(255,222,26,0.4)]">
                          <Play className="h-5 w-5 fill-current ml-0.5" />
                        </span>
                      </div>
                    </div>
                    <div className="p-3.5 sm:p-5 space-y-1">
                      <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#FFDE1A]">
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
          SECTION 10: FAQ ACCORDION
      ===================================================================== */}
      <section className="relative w-full border-t border-white/10 py-10 sm:py-24 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12">
          <div className="grid gap-6 sm:gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4 space-y-3 sm:space-y-4">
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
                className="dr-outline-pill inline-flex min-h-[44px] sm:min-h-[46px] items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
              >
                <span>Contact Us</span>
                <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
              </button>
            </div>

            <div className="lg:col-span-8 space-y-2.5 sm:space-y-3">
              {ANIMATED_PRO_FAQS.map((faq) => {
                const open = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-2xl border backdrop-blur-md transition-colors ${
                      open
                        ? 'border-[#FFDE1A]/65 bg-[#232429]/95 shadow-[0_0_24px_-12px_rgba(255,222,26,0.4),inset_0_1px_0_rgba(255,255,255,0.06)]'
                        : 'border-white/15 bg-[#1D1E22]/90 hover:border-white/30 hover:bg-[#222328]/92'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(open ? '' : faq.id)}
                      aria-expanded={open}
                      className="flex min-h-[50px] sm:min-h-[56px] w-full items-center justify-between gap-3 sm:gap-4 px-4 py-3.5 sm:px-6 sm:py-4 text-left cursor-pointer"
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
                          <p className="border-t border-white/10 px-4 py-3.5 sm:px-6 sm:py-4 text-sm sm:text-base leading-relaxed text-slate-300">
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
        </div>
      </section>

      {/* =====================================================================
          SECTION 11: "LET'S BUILD SOMETHING GREAT TOGETHER" CONTACT FORM
      ===================================================================== */}
      <section className="relative w-full border-t border-white/10 py-10 sm:py-24 bg-transparent">
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12">
          <div className="grid gap-6 sm:gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-4 sm:space-y-6">
              <div className="space-y-2 sm:space-y-3">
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

              <div className="space-y-3.5 sm:space-y-4 rounded-2xl border border-white/15 bg-[#1E1F22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] p-4 sm:p-6 text-sm">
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
                    <div className="min-w-0">
                      <div className="font-extrabold">Operations</div>
                      <div className="text-slate-300 break-words">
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
                <div className="rounded-3xl border border-emerald-400/40 bg-[#1E1F22]/95 p-5 sm:p-10 space-y-4">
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
                  className="rounded-3xl border border-white/15 bg-[#1D1E22]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] p-4 sm:p-9 text-white backdrop-blur-md space-y-4 sm:space-y-5"
                >
                  {formError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-3.5 text-sm text-rose-200">
                      {formError}
                    </div>
                  )}

                  <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pro-name" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        Your Name
                      </label>
                      <input
                        id="pro-name"
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Enter your name"
                        className="mt-1.5 min-h-[46px] sm:min-h-[48px] w-full rounded-xl border border-white/20 bg-[#26272C]/92 px-3.5 sm:px-4 py-2.5 sm:py-3 text-base sm:text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="pro-email" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                        Email Address
                      </label>
                      <input
                        id="pro-email"
                        type="email"
                        required
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 min-h-[46px] sm:min-h-[48px] w-full rounded-xl border border-white/20 bg-[#26272C]/92 px-3.5 sm:px-4 py-2.5 sm:py-3 text-base sm:text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pro-subject" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Subject
                    </label>
                    <input
                      id="pro-subject"
                      type="text"
                      required
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      placeholder="Signals App, Trading Bot, Web 3.0, or Partnership"
                      className="mt-1.5 min-h-[46px] sm:min-h-[48px] w-full rounded-xl border border-white/20 bg-[#26272C]/92 px-3.5 sm:px-4 py-2.5 sm:py-3 text-base sm:text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="pro-message" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                      Message
                    </label>
                    <textarea
                      id="pro-message"
                      rows={4}
                      required
                      value={formMessage}
                      onChange={(e) => setFormMessage(e.target.value)}
                      placeholder="Write your message here..."
                      className="mt-1.5 w-full rounded-xl border border-white/20 bg-[#26272C]/92 px-3.5 sm:px-4 py-2.5 sm:py-3 text-base sm:text-sm text-white placeholder:text-slate-400 focus:border-[#FFDE1A] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={formBusy}
                    className="dr-outline-pill inline-flex min-h-[48px] sm:min-h-[50px] w-full items-center justify-center gap-2 px-8 py-3 text-sm font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="h-4 w-4 text-[#FFDE1A]" />
                    <span>{formBusy ? 'Sending…' : 'Send Inquiry'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 12: OFFICIAL SOCIAL MEDIA CHANNELS (BOTTOM OF HOME PAGE)
      ===================================================================== */}
      <section
        data-testid="home-social-media-section"
        className="relative w-full border-t border-white/10 py-10 sm:py-20 bg-transparent"
      >
        <div className="w-full px-3 sm:px-7 lg:px-10 xl:px-12 space-y-6 sm:space-y-8">
          <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5 sm:space-y-2 max-w-2xl">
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
              className="dr-outline-pill inline-flex min-h-[44px] sm:min-h-[46px] items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <span>All Community Hubs</span>
              <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
            {SOCIAL_PLATFORMS.map((platform) => {
              const rawUrl = (config.socialLinks[platform.key] || '').trim();
              const hasLink = /^https?:\/\//i.test(rawUrl);
              const cardContent = (
                <div className="group relative flex h-full flex-col justify-between gap-2.5 sm:gap-4 rounded-2xl border border-white/15 bg-[#1E1F22]/94 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] p-3.5 sm:p-5 transition duration-300 hover:-translate-y-1 hover:border-[#FFDE1A]/60 hover:bg-[#24252A]/96 hover:shadow-[0_18px_40px_-18px_rgba(255,222,26,0.28)]">
                  <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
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
                    <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-slate-400 group-hover:text-[#FFDE1A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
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
      </section>
    </div>
  );
}
