import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Brain,
  ChevronDown,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useLiveMarket } from '../hooks/useLiveMarket';
import { HeroCryptoScene } from '../components/three/HeroCryptoScene';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { TradingStudio } from '../components/TradingStudio';
import { AIIntelligenceStudio } from '../components/AIIntelligenceStudio';
import { CinematicSectionBackdrop, ScrollReveal } from '../components/CinematicSectionBackdrop';
import { EcosystemPillarsSection } from '../components/EcosystemPillarsSection';
import { VideoGalleryShowcase } from '../components/VideoGalleryShowcase';
import { SocialChannelGrid } from '../components/SocialBrandIcons';
import type { HeroVideoItem, HomepageSectionId } from '../types/cms';

const LAST_HERO_VIDEO_STORAGE_KEY = 'twr_last_hero_video_id';

function buildShuffledIds(ids: string[], avoidFirstId?: string): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  if (avoidFirstId && copy.length > 1 && copy[0] === avoidFirstId) {
    const swapIdx = 1 + Math.floor(Math.random() * (copy.length - 1));
    const tmp = copy[0];
    copy[0] = copy[swapIdx];
    copy[swapIdx] = tmp;
  }
  return copy;
}

export function HomePage() {
  const { config, configLoaded, navigate, announcements, reducedMotion } = useSite();
  const market = useLiveMarket(30000);

  const dt = config.designTheme;
  const animOn = dt.animations.enabled && !reducedMotion;

  const scrollToEcosystem = () => {
    const el = document.getElementById('ecosystem');
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const primaryBtnClass =
    dt.buttonStyle === 'gradient'
      ? 'twr-btn-gradient'
      : dt.buttonStyle === 'outline'
        ? 'twr-btn-outline'
        : 'twr-btn-primary';

  const hero3dActive = animOn && dt.animations.hero3d;

  const activeHeroVideos = useMemo(() => {
    return (config.heroVideos || []).filter(
      (item) => item.enabled && (item.sourceType === 'webgl-scene' || Boolean(item.videoUrl?.trim())),
    );
  }, [config.heroVideos]);

  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [failedVideoIds, setFailedVideoIds] = useState<string[]>([]);
  const [videoReady, setVideoReady] = useState(false);
  const playlistQueueRef = useRef<string[]>([]);
  const playlistIdxRef = useRef(0);

  const playableHeroVideos = useMemo(() => {
    return activeHeroVideos.filter((v) => !failedVideoIds.includes(v.id));
  }, [activeHeroVideos, failedVideoIds]);

  // Reset failed flags if the admin updates the hero video URLs
  useEffect(() => {
    setFailedVideoIds([]);
  }, [config.heroVideos]);

  useEffect(() => {
    if (!configLoaded) return;

    if (playableHeroVideos.length === 0) {
      playlistQueueRef.current = [];
      playlistIdxRef.current = 0;
      setSelectedHeroId(null);
      return;
    }

    const { randomizeOnVisit, avoidImmediateRepeat, selectedVideoId } = config.heroVideoSettings;

    if (!randomizeOnVisit) {
      const pinned =
        playableHeroVideos.find((v) => v.id === selectedVideoId) || playableHeroVideos[0];
      playlistQueueRef.current = [pinned.id];
      playlistIdxRef.current = 0;
      setSelectedHeroId(pinned.id);
      return;
    }

    const playableIds = playableHeroVideos.map((v) => v.id);
    const stillValid = selectedHeroId && playableIds.includes(selectedHeroId);
    if (stillValid) {
      // Keep current queue aligned with playable items
      const filteredQueue = playlistQueueRef.current.filter((id) => playableIds.includes(id));
      const missing = playableIds.filter((id) => !filteredQueue.includes(id));
      playlistQueueRef.current = [...filteredQueue, ...missing];
      const foundIdx = playlistQueueRef.current.indexOf(selectedHeroId);
      playlistIdxRef.current = foundIdx >= 0 ? foundIdx : 0;
      return;
    }

    let lastId = '';
    try {
      lastId = window.localStorage.getItem(LAST_HERO_VIDEO_STORAGE_KEY) || '';
    } catch {
      lastId = '';
    }

    const avoidId = avoidImmediateRepeat ? selectedHeroId || lastId : undefined;
    const shuffled = buildShuffledIds(playableIds, avoidId);
    const chosenId = shuffled[0];

    playlistQueueRef.current = shuffled;
    playlistIdxRef.current = 0;

    try {
      window.localStorage.setItem(LAST_HERO_VIDEO_STORAGE_KEY, chosenId);
    } catch {
      // ignore storage errors
    }

    setSelectedHeroId(chosenId);
  }, [configLoaded, playableHeroVideos, config.heroVideoSettings, selectedHeroId]);

  const advanceHeroVideo = () => {
    const { randomizeOnVisit, avoidImmediateRepeat } = config.heroVideoSettings;
    if (!randomizeOnVisit || playableHeroVideos.length <= 1) return;

    const playableIds = playableHeroVideos.map((v) => v.id);
    let queue = playlistQueueRef.current.filter((id) => playableIds.includes(id));
    let nextIdx = playlistIdxRef.current + 1;

    if (queue.length === 0 || nextIdx >= queue.length) {
      const avoidId = avoidImmediateRepeat ? selectedHeroId || undefined : undefined;
      queue = buildShuffledIds(playableIds, avoidId);
      nextIdx = 0;
    }

    const nextId = queue[nextIdx] || playableIds[0];
    playlistQueueRef.current = queue;
    playlistIdxRef.current = nextIdx;

    try {
      window.localStorage.setItem(LAST_HERO_VIDEO_STORAGE_KEY, nextId);
    } catch {
      // ignore storage errors
    }

    setSelectedHeroId(nextId);
  };

  useEffect(() => {
    setVideoReady(false);
  }, [selectedHeroId]);

  const activeHeroVisual: HeroVideoItem | null = useMemo(() => {
    if (!selectedHeroId) return null;
    return playableHeroVideos.find((v) => v.id === selectedHeroId) || null;
  }, [playableHeroVideos, selectedHeroId]);

  // If the active hero item is an interactive WebGL scene during rotation mode, advance smoothly after 14s
  useEffect(() => {
    if (
      !configLoaded ||
      !activeHeroVisual ||
      activeHeroVisual.sourceType !== 'webgl-scene' ||
      !config.heroVideoSettings.randomizeOnVisit ||
      playableHeroVideos.length <= 1
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      advanceHeroVideo();
    }, 14000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    configLoaded,
    activeHeroVisual?.id,
    activeHeroVisual?.sourceType,
    config.heroVideoSettings.randomizeOnVisit,
    playableHeroVideos.length,
  ]);

  const shouldLoopSingle =
    !config.heroVideoSettings.randomizeOnVisit || playableHeroVideos.length <= 1;

  const renderSection = (sectionId: HomepageSectionId) => {
    switch (sectionId) {
      case 'hero':
        return (
          <section
            key="hero"
            className="relative min-h-[76vh] md:min-h-[88vh] flex flex-col md:flex-row md:items-center overflow-hidden border-b border-cyan-500/20"
            style={{
              background: `linear-gradient(170deg, ${dt.sectionThemes.hero.backgroundColor} 0%, ${dt.sectionThemes.hero.gradientTo} 100%)`,
            }}
          >
            {!configLoaded ? (
              <div className="relative aspect-video w-full md:aspect-auto md:absolute md:inset-0 bg-[#02050E]">
                <img
                  src={config.heroBannerUrl}
                  alt="Trade With Rose futuristic crypto vault"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-40"
                />
                <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#02040A]/80 via-[#030712]/35 to-transparent" />
              </div>
            ) : activeHeroVisual?.sourceType === 'webgl-scene' ? (
              <div className="relative aspect-video w-full md:aspect-auto md:static">
                <ErrorBoundary
                  silentFallback={
                    <img
                      src={activeHeroVisual.posterUrl || config.heroBannerUrl}
                      alt="Trade With Rose futuristic crypto vault"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover opacity-35"
                    />
                  }
                >
                  <HeroCryptoScene
                    fallbackImageUrl={activeHeroVisual.posterUrl || config.heroBannerUrl}
                    reducedMotion={!hero3dActive}
                    enableFloatingCoins={dt.animations.floatingCoins}
                    enableCandlesticks={dt.animations.candlestickWaves}
                    animationSpeed={dt.animations.speed}
                    animationIntensity={dt.animations.intensity}
                  />
                </ErrorBoundary>
              </div>
            ) : activeHeroVisual?.sourceType === 'video' && activeHeroVisual.videoUrl ? (
              <div className="relative aspect-video w-full shrink-0 md:aspect-auto md:absolute md:inset-0 bg-[#02050E] border-b border-cyan-500/20 md:border-b-0">
                <img
                  src={
                    activeHeroVisual.posterUrl
                      ? activeHeroVisual.posterUrl.startsWith('/videos/hero/')
                        ? `${activeHeroVisual.posterUrl}?v=3dhd2`
                        : activeHeroVisual.posterUrl
                      : config.heroBannerUrl
                  }
                  alt={activeHeroVisual.title}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover transition-opacity duration-500 ${
                    videoReady ? 'opacity-0' : 'opacity-95'
                  }`}
                />
                <video
                  key={activeHeroVisual.id + ':' + activeHeroVisual.videoUrl + ':3dhd2'}
                  src={
                    activeHeroVisual.videoUrl.startsWith('/videos/hero/')
                      ? `${activeHeroVisual.videoUrl}?v=3dhd2`
                      : activeHeroVisual.videoUrl
                  }
                  autoPlay
                  loop={shouldLoopSingle}
                  muted
                  playsInline
                  disablePictureInPicture
                  preload="auto"
                  poster={
                    activeHeroVisual.posterUrl
                      ? activeHeroVisual.posterUrl.startsWith('/videos/hero/')
                        ? `${activeHeroVisual.posterUrl}?v=3dhd2`
                        : activeHeroVisual.posterUrl
                      : config.heroBannerUrl
                  }
                  onLoadedData={() => setVideoReady(true)}
                  onCanPlay={(e) => {
                    setVideoReady(true);
                    e.currentTarget.play().catch(() => {});
                  }}
                  onEnded={advanceHeroVideo}
                  onError={() => {
                    const failedId = activeHeroVisual.id;
                    setFailedVideoIds((prev) =>
                      prev.includes(failedId) ? prev : [...prev, failedId],
                    );
                  }}
                  className={`absolute inset-0 h-full w-full object-contain md:object-cover contrast-[1.05] saturate-[1.08] transition-opacity duration-500 ${
                    videoReady ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                {/* Balanced left-side readability gradient on desktop — preserves full 1080p 3D HD video clarity */}
                <div className="hidden md:block pointer-events-none absolute inset-0 bg-gradient-to-r from-[#02040A]/45 via-[#02040A]/14 to-transparent" />
                <div className="hidden md:block pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#02050E]/75 to-transparent" />
              </div>
            ) : (
              <div className="relative aspect-video w-full md:aspect-auto md:absolute md:inset-0 bg-[#02050E]">
                <img
                  src={activeHeroVisual?.posterUrl || config.heroBannerUrl}
                  alt="Trade With Rose futuristic crypto vault"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-45"
                />
                <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#02040A]/80 via-[#030712]/35 to-transparent" />
              </div>
            )}

            <div className="relative z-10 w-full px-3 py-8 sm:px-6 sm:py-14 lg:px-8 lg:py-24">
              <motion.div
                initial={animOn ? { opacity: 0, y: 18 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-4xl"
              >
                <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl leading-[1.06] twr-hero-heading-blur-border">
                  <span className="twr-text-gradient inline-block">{config.tagline}</span>
                </h1>
                <p className="mt-4 sm:mt-6 max-w-3xl text-base leading-relaxed text-slate-100 sm:text-xl twr-hero-subheading-blur-border">
                  {config.heroSubtitle}
                </p>

                <div className="mt-6 sm:mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={scrollToEcosystem}
                    className={`twr-radius twr-multicolor-animated-btn inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 text-sm sm:text-base font-bold text-white cursor-pointer whitespace-nowrap transition-all hover:scale-105`}
                  >
                    <span>{config.primaryCtaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/market')}
                    className="twr-radius inline-flex items-center gap-2 border border-sky-400/35 bg-[#071129]/85 px-5 sm:px-6 py-3 sm:py-3.5 text-sm sm:text-base font-semibold text-slate-100 transition-all hover:border-cyan-300 hover:bg-[#0B1B3D] hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    <BarChart3 className="h-4 w-4 text-sky-300" />
                    <span>{config.secondaryCtaLabel}</span>
                  </button>
                </div>

                {activeHeroVisual && (
                  <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-lg border border-cyan-500/25 bg-[#040B1A]/90 px-3.5 py-2 text-xs sm:text-sm text-slate-300">
                    <span className="font-semibold text-cyan-300">{activeHeroVisual.title}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400">Simulated Educational Chart Visual</span>
                  </div>
                )}
              </motion.div>
            </div>

            {/* Smooth Scroll Indicator */}
            <button
              type="button"
              onClick={scrollToEcosystem}
              aria-label="Scroll to Ecosystem"
              className="hidden md:flex group absolute bottom-6 left-1/2 z-10 -translate-x-1/2 flex-col items-center gap-1 text-xs font-medium tracking-wider text-sky-300/85 hover:text-white cursor-pointer"
            >
              <span>Scroll to Explore</span>
              <motion.span
                animate={animOn ? { y: [0, 5, 0] } : undefined}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ChevronDown className="h-4 w-4 text-cyan-300" />
              </motion.span>
            </button>
          </section>
        );

      case 'announcements': {
        if (!config.publishSettings.showAnnouncements || announcements.length === 0) return null;
        const annBgMode = dt.backgroundMode || 'real';
        const annBgClass =
          annBgMode === 'dark'
            ? 'bg-[#000000]'
            : annBgMode === 'multicolor'
              ? 'bg-transparent'
              : annBgMode === 'video'
                ? 'bg-black/45 backdrop-blur-sm'
                : 'bg-gradient-to-r from-[#03091B] via-[#071636] to-[#03091B]';
        return (
          <section
            key="announcements"
            className={`relative overflow-hidden border-b border-cyan-500/20 ${annBgClass}`}
          >
            <div className="w-full px-3 py-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm sm:text-base text-slate-200">
                  <span className="font-semibold text-sky-300">{announcements[0].category}:</span>{' '}
                  <span className="font-medium text-white">{announcements[0].title}</span>{' '}
                  <span className="text-slate-300">— {announcements[0].body}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/community')}
                  className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Community Updates →
                </button>
              </div>
            </div>
          </section>
        );
      }

      case 'ecosystem':
        return (
          <section
            key="ecosystem"
            id="ecosystem"
            className="twr-section-spacing relative overflow-hidden border-b border-blue-500/20"
          >
            <CinematicSectionBackdrop variant="ecosystem" />
            <div className="relative z-10">
              <EcosystemPillarsSection />
            </div>
          </section>
        );

      case 'live-market':
        if (!config.publishSettings.showLiveMarket || !config.liveMarket.enabled) return null;
        return (
          <section
            key="live-market"
            className="twr-section-spacing relative overflow-hidden border-b border-cyan-500/20"
          >
            <CinematicSectionBackdrop variant="live-market" />
            <div className="relative z-10 w-full px-3 sm:px-6 lg:px-8">
              <ScrollReveal>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold tracking-widest text-cyan-300 uppercase">
                      Live Market Data · {market.source}
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl lg:text-[2.65rem] leading-tight">
                      <span className="twr-text-gradient">{config.liveMarket.heading}</span>
                    </h2>
                    <p className="mt-2 max-w-4xl text-base sm:text-lg text-slate-300">
                      {config.liveMarket.subheading}
                    </p>
                  </div>

                  {/* Animated BTC / ETH Orbit Visual & Full Terminal Link */}
                  <div className="flex flex-wrap items-center gap-3">
                    <motion.div
                      animate={animOn ? { y: [0, -4, 0] } : undefined}
                      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                      className="hidden md:flex items-center gap-2 rounded-xl border border-amber-400/25 bg-[#08122B]/80 px-3.5 py-2 text-sm font-mono-tabular text-amber-200"
                    >
                      <span className="font-bold text-amber-400">₿</span>
                      <span>BTC Spot & Perp</span>
                    </motion.div>
                    <motion.div
                      animate={animOn ? { y: [0, 4, 0] } : undefined}
                      transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                      className="hidden md:flex items-center gap-2 rounded-xl border border-sky-400/25 bg-[#08122B]/80 px-3.5 py-2 text-sm font-mono-tabular text-sky-200"
                    >
                      <span className="font-bold text-sky-300">Ξ</span>
                      <span>ETH Real-Time</span>
                    </motion.div>
                    <button
                      type="button"
                      onClick={() => navigate('/market')}
                      className="twr-btn-gradient inline-flex items-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold text-white cursor-pointer"
                    >
                      <span>Open Full Market & Charts</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </ScrollReveal>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {market.status === 'loading' &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="twr-card h-36 animate-pulse" />
                  ))}

                {market.status === 'unavailable' && (
                  <div className="twr-card sm:col-span-2 lg:col-span-4 p-6 text-base text-slate-300">
                    Live exchange market feed is temporarily unavailable ({market.error}). Open the{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/market')}
                      className="text-cyan-300 underline cursor-pointer"
                    >
                      Live Market Terminal
                    </button>{' '}
                    for interactive charts or retry shortly.
                  </div>
                )}

                {market.coins.slice(0, 4).map((coin, idx) => {
                  const up = coin.change24h >= 0;
                  return (
                    <ScrollReveal key={coin.id} delay={idx * 0.05}>
                      <motion.button
                        type="button"
                        onClick={() => navigate(`/market/${coin.symbol}`)}
                        whileHover={animOn && dt.animations.hoverLift ? { y: -4, scale: 1.01 } : undefined}
                        className={`group relative w-full overflow-hidden rounded-2xl border p-5 text-left transition-colors duration-300 cursor-pointer bg-[#061028]/90 ${
                          up
                            ? 'border-emerald-500/25 hover:border-emerald-400/60 hover:shadow-[0_14px_34px_-16px_rgba(16,185,129,0.4)]'
                            : 'border-rose-500/25 hover:border-rose-400/60 hover:shadow-[0_14px_34px_-16px_rgba(244,63,94,0.4)]'
                        }`}
                      >
                        <div
                          className={`absolute inset-x-0 top-0 h-[2px] ${
                            up
                              ? 'bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-400'
                              : 'bg-gradient-to-r from-rose-500 via-blue-500 to-rose-400'
                          }`}
                        />

                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-display text-xl font-bold text-white group-hover:text-cyan-200 transition-colors">
                              {coin.symbol}
                            </div>
                            <div className="text-sm text-slate-400">{coin.name}</div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 text-sm font-mono-tabular font-semibold ${
                              up ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {up ? (
                              <TrendingUp className="h-4 w-4" />
                            ) : (
                              <TrendingDown className="h-4 w-4" />
                            )}
                            <span>
                              {up ? '+' : ''}
                              {coin.change24h.toFixed(2)}%
                            </span>
                          </span>
                        </div>

                        <div className="mt-4 font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
                          ${coin.price.toLocaleString(undefined, { maximumFractionDigits: coin.price < 10 ? 4 : 2 })}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-sm font-mono-tabular text-slate-400">
                          <span>24h Vol: ${(coin.volume24h / 1e9).toFixed(2)}B</span>
                          <span className="text-sky-300/80 opacity-0 transition-opacity group-hover:opacity-100">
                            Inspect →
                          </span>
                        </div>
                      </motion.button>
                    </ScrollReveal>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'intelligence':
        if (!config.publishSettings.showIntelligence) return null;
        return (
          <section
            key="intelligence"
            className="twr-section-spacing relative overflow-hidden border-b border-violet-500/20"
          >
            <CinematicSectionBackdrop variant="intelligence" />
            <div className="relative z-10 w-full px-3 sm:px-6 lg:px-8 space-y-12">
              <ScrollReveal>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold tracking-widest text-violet-300 uppercase">
                      Trading Intelligence Studio
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl lg:text-[2.65rem] leading-tight">
                      <span className="twr-text-gradient-purple">
                        Interactive Market Mechanics & AI Structure Analysis
                      </span>
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/intelligence')}
                    className="twr-radius inline-flex items-center gap-2 border border-violet-400/40 bg-[#100D2B]/80 px-4.5 py-2.5 text-sm sm:text-base font-medium text-sky-200 hover:border-cyan-400 hover:text-white cursor-pointer self-start sm:self-auto"
                  >
                    <Brain className="h-4 w-4 text-violet-300" />
                    <span>Open Dedicated Studio</span>
                  </button>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={0.08}>
                <TradingStudio />
              </ScrollReveal>

              {config.aiTech.enabled && (
                <ScrollReveal delay={0.14}>
                  <AIIntelligenceStudio />
                </ScrollReveal>
              )}
            </div>
          </section>
        );

      case 'videos':
        if (!config.publishSettings.showVideos) return null;
        return (
          <section
            key="videos"
            className="twr-section-spacing relative overflow-hidden border-b border-sky-500/20"
          >
            <CinematicSectionBackdrop variant="videos" />
            <div className="relative z-10 w-full px-3 sm:px-6 lg:px-8">
              <ScrollReveal>
                <VideoGalleryShowcase isHomepage maxItems={6} />
              </ScrollReveal>
            </div>
          </section>
        );

      case 'social':
        return (
          <section
            key="social"
            className="twr-section-spacing relative overflow-hidden"
          >
            <CinematicSectionBackdrop variant="social" />
            <div className="relative z-10 w-full px-3 sm:px-6 lg:px-8 text-center">
              <ScrollReveal>
                <p className="text-sm font-semibold tracking-widest text-sky-300 uppercase">
                  Global Community
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl lg:text-[2.65rem] leading-tight">
                  <span className="twr-text-gradient">
                    Connect Across Our Verified International Channels
                  </span>
                </h2>
                <p className="mx-auto mt-3 max-w-4xl text-base text-slate-300 sm:text-lg">
                  {config.about.communitySummary}
                </p>
              </ScrollReveal>

              <div className="mt-10">
                <SocialChannelGrid />
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <div>
      {config.homepageLayout.sections
        .filter((s) => s.visible)
        .map((s) => renderSection(s.id))}
    </div>
  );
}
