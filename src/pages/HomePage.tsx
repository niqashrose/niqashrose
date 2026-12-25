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
import { useOptionalThemeEngine } from '../context/ThemeProvider';
import { useLiveMarket } from '../hooks/useLiveMarket';
import { HeroCryptoScene } from '../components/three/HeroCryptoScene';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { TradingStudio } from '../components/TradingStudio';
import { AIIntelligenceStudio } from '../components/AIIntelligenceStudio';
import { CinematicSectionBackdrop, ScrollReveal } from '../components/CinematicSectionBackdrop';
import { EcosystemPillarsSection } from '../components/EcosystemPillarsSection';
import { VideoGalleryShowcase } from '../components/VideoGalleryShowcase';
import { SocialChannelGrid } from '../components/SocialBrandIcons';
import {
  AndroidAppDownloadButton,
  useAndroidApkStatus,
} from '../components/AndroidAppDownloadButton';
import type { HeroVideoItem, HomepageSectionId } from '../types/cms';
import {
  formatHeroVideoAssetUrl,
  isHomeHeroFullBleedVideo,
  isThemeVideoViewActive,
  resolveHomeHeroVideoPlan,
  resolveHomeSectionVideoMap,
  shouldPlayThemeVideoOnSurface,
} from '../utils/themeVideoScope';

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
  const themeEngine = useOptionalThemeEngine();
  const market = useLiveMarket(30000);
  const androidApkStatus = useAndroidApkStatus();

  const dt = config.designTheme;
  const animOn = dt.animations.enabled && !reducedMotion;

  const isThemeVideoActive = isThemeVideoViewActive({
    designThemeBackgroundMode: dt.backgroundMode,
    activeThemeId: themeEngine?.activeThemeId,
    themeBackgroundMode: themeEngine?.activePrefs.background.mode,
  });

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
  const heroVideoRef = useRef<HTMLVideoElement>(null);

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

  const activeHeroVisual: HeroVideoItem | null = useMemo(() => {
    if (!selectedHeroId) return null;
    return playableHeroVideos.find((v) => v.id === selectedHeroId) || null;
  }, [playableHeroVideos, selectedHeroId]);

  const catalogVideoOverrideUrl =
    themeEngine?.catalog.themeOverrides.video?.videoUrl ||
    (themeEngine?.activeThemeId
      ? themeEngine.catalog.themeOverrides[themeEngine.activeThemeId]?.videoUrl
      : '');

  const heroVideoPlan = useMemo(
    () =>
      resolveHomeHeroVideoPlan({
        activeHeroVisual,
        themeVideoActive: isThemeVideoActive,
        themeBackgroundMode: themeEngine?.activePrefs.background.mode,
        themeCustomVideoUrl: themeEngine?.activePrefs.background.videoUrl,
        themeFallbackPosterUrl: themeEngine?.activePrefs.background.fallbackImageUrl,
        catalogVideoOverrideUrl,
        defaultHeroBannerUrl: config.heroBannerUrl,
      }),
    [
      activeHeroVisual,
      isThemeVideoActive,
      themeEngine?.activePrefs.background.mode,
      themeEngine?.activePrefs.background.videoUrl,
      themeEngine?.activePrefs.background.fallbackImageUrl,
      catalogVideoOverrideUrl,
      config.heroBannerUrl,
    ],
  );

  useEffect(() => {
    setVideoReady(false);
  }, [selectedHeroId, heroVideoPlan.videoUrl]);

  useEffect(() => {
    if (!heroVideoPlan.shouldPlayVideo) return;
    const vid = heroVideoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;
    if (vid.readyState >= 2) {
      setVideoReady(true);
    }
    void vid.play().catch(() => {});
  }, [heroVideoPlan.shouldPlayVideo, heroVideoPlan.videoUrl]);

  // If the active hero item is an interactive WebGL scene during rotation mode, advance smoothly after 14s
  useEffect(() => {
    if (
      !configLoaded ||
      isThemeVideoActive ||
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
    isThemeVideoActive,
    activeHeroVisual?.id,
    activeHeroVisual?.sourceType,
    config.heroVideoSettings.randomizeOnVisit,
    playableHeroVideos.length,
  ]);

  const shouldLoopSingle =
    !heroVideoPlan.usesPlaylistCycle ||
    !config.heroVideoSettings.randomizeOnVisit ||
    playableHeroVideos.length <= 1;

  const homeSectionVideos = useMemo(() => {
    if (!isThemeVideoActive) return null;
    return resolveHomeSectionVideoMap({
      heroVideoUrl: heroVideoPlan.videoUrl,
      availableHeroVideos: playableHeroVideos,
    });
  }, [isThemeVideoActive, heroVideoPlan.videoUrl, playableHeroVideos]);

  const renderSection = (sectionId: HomepageSectionId) => {
    switch (sectionId) {
      case 'hero': {
        const useFullBleedHeroVideo = isHomeHeroFullBleedVideo(
          'home-hero',
          heroVideoPlan.shouldPlayVideo,
        );
        return (
          <section
            key="hero"
            data-testid="home-hero-section"
            data-theme-video-active={isThemeVideoActive ? 'true' : 'false'}
            className={`relative ${
              useFullBleedHeroVideo
                ? 'min-h-0 justify-start md:min-h-[88vh]'
                : 'min-h-[58vh] sm:min-h-[76vh] md:min-h-[88vh] justify-center'
            } flex flex-col md:flex-row md:items-center overflow-hidden border-b border-cyan-500/20`}
            style={{
              background: isThemeVideoActive
                ? '#02040a'
                : `linear-gradient(170deg, ${dt.sectionThemes.hero.backgroundColor} 0%, ${dt.sectionThemes.hero.gradientTo} 100%)`,
            }}
          >
            {!configLoaded && !isThemeVideoActive ? (
              <div className="absolute inset-0 bg-[#02050E]">
                <img
                  src={config.heroBannerUrl}
                  alt="Trade With Rose futuristic crypto vault"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#02040A]/75 via-[#030712]/55 to-[#02050E]/85 md:bg-gradient-to-r md:from-[#02040A]/80 md:via-[#030712]/35 md:to-transparent" />
              </div>
            ) : useFullBleedHeroVideo && shouldPlayThemeVideoOnSurface('home-hero') ? (
              <div className="relative w-full aspect-video shrink-0 overflow-hidden bg-[#02050E] md:absolute md:inset-0 md:h-full md:aspect-auto">
                <img
                  src={formatHeroVideoAssetUrl(heroVideoPlan.posterUrl) || config.heroBannerUrl}
                  alt={heroVideoPlan.title || 'Trade With Rose 3D Video Showcase'}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-contain object-top md:object-cover md:object-center transition-opacity duration-500 ${
                    videoReady ? 'opacity-0' : 'opacity-95'
                  }`}
                />
                <video
                  ref={heroVideoRef}
                  data-testid="home-hero-video"
                  key={`${heroVideoPlan.videoUrl}:${isThemeVideoActive ? 'theme-vid' : 'hero-vid'}`}
                  src={formatHeroVideoAssetUrl(heroVideoPlan.videoUrl)}
                  autoPlay
                  loop={shouldLoopSingle}
                  muted
                  playsInline
                  disablePictureInPicture
                  preload="auto"
                  poster={formatHeroVideoAssetUrl(heroVideoPlan.posterUrl) || config.heroBannerUrl}
                  onLoadedData={() => setVideoReady(true)}
                  onCanPlay={(e) => {
                    setVideoReady(true);
                    e.currentTarget.muted = true;
                    e.currentTarget.play().catch(() => {});
                  }}
                  onPlaying={() => setVideoReady(true)}
                  onEnded={() => {
                    if (heroVideoPlan.usesPlaylistCycle) {
                      advanceHeroVideo();
                    }
                  }}
                  onError={() => {
                    if (heroVideoPlan.usesPlaylistCycle && activeHeroVisual) {
                      const failedId = activeHeroVisual.id;
                      setFailedVideoIds((prev) =>
                        prev.includes(failedId) ? prev : [...prev, failedId],
                      );
                    }
                  }}
                  className={`absolute inset-0 h-full w-full object-contain object-top md:object-cover md:object-center contrast-[1.05] saturate-[1.08] transition-opacity duration-500 ${
                    videoReady ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                {/* Mobile: gentle bottom fade only so the top video stays crisp & unzoomed; Desktop: original left readability scrim */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#02050E] md:from-[#02040A]/45 md:via-[#02040A]/14 md:to-transparent md:bg-gradient-to-r" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 md:h-20 bg-gradient-to-t from-[#02050E] md:from-[#02050E]/75 to-transparent" />
              </div>
            ) : activeHeroVisual?.sourceType === 'webgl-scene' ? (
              <div className="absolute inset-0 md:static">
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
            ) : (
              <div className="absolute inset-0 bg-[#02050E]">
                <img
                  src={activeHeroVisual?.posterUrl || config.heroBannerUrl}
                  alt="Trade With Rose futuristic crypto vault"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-45"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#02040A]/75 via-[#030712]/55 to-[#02050E]/85 md:bg-gradient-to-r md:from-[#02040A]/80 md:via-[#030712]/35 md:to-transparent" />
              </div>
            )}

            <div
              className={`relative z-10 w-full px-3.5 sm:px-6 lg:px-8 ${
                useFullBleedHeroVideo ? 'pt-3 pb-6 sm:pt-5 sm:pb-10 md:py-24' : 'py-6 sm:py-14 lg:py-24'
              }`}
            >
              <motion.div
                initial={animOn ? { opacity: 0, y: 18 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-4xl"
              >
                <h1 className="font-display text-[1.85rem] font-bold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08] twr-hero-heading-blur-border">
                  <span className="twr-text-gradient inline-block">{config.tagline}</span>
                </h1>
                <p className="mt-3 sm:mt-6 max-w-3xl text-sm leading-relaxed text-slate-100 sm:text-xl twr-hero-subheading-blur-border">
                  {config.heroSubtitle}
                </p>

                <div className="mt-4 sm:mt-9 flex flex-wrap items-center gap-2 sm:gap-4">
                  <button
                    type="button"
                    onClick={scrollToEcosystem}
                    className={`twr-radius twr-multicolor-animated-btn inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-base font-bold text-white cursor-pointer max-w-full sm:whitespace-nowrap transition-all hover:scale-105`}
                  >
                    <span>{config.primaryCtaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/market')}
                    className="twr-radius inline-flex items-center justify-center gap-1.5 sm:gap-2 border border-sky-400/35 bg-[#071129]/85 px-4 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-base font-semibold text-slate-100 transition-all hover:border-cyan-300 hover:bg-[#0B1B3D] hover:text-white cursor-pointer max-w-full sm:whitespace-nowrap"
                  >
                    <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-sky-300 shrink-0" />
                    <span>{config.secondaryCtaLabel}</span>
                  </button>
                  <AndroidAppDownloadButton status={androidApkStatus} />
                </div>

                {activeHeroVisual && (
                  <div className="mt-3 sm:mt-4 inline-flex flex-wrap items-center gap-1.5 sm:gap-2 rounded-lg border border-cyan-500/25 bg-[#040B1A]/90 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-sm text-slate-300">
                    <span className="font-semibold text-cyan-300">{activeHeroVisual.title}</span>
                    <span className="text-slate-500 hidden sm:inline">·</span>
                    <span className="text-slate-400 hidden sm:inline">Simulated Educational Chart Visual</span>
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
      }

      case 'announcements': {
        if (!config.publishSettings.showAnnouncements || announcements.length === 0) return null;
        const annBgMode = dt.backgroundMode || 'real';
        const annBgClass = isThemeVideoActive || annBgMode === 'video'
          ? 'bg-black/55 backdrop-blur-sm'
          : annBgMode === 'dark'
            ? 'bg-[#000000]'
            : annBgMode === 'multicolor'
              ? 'bg-transparent'
              : 'bg-gradient-to-r from-[#03091B] via-[#071636] to-[#03091B]';
        return (
          <section
            key="announcements"
            className={`relative overflow-hidden border-b border-cyan-500/20 ${annBgClass}`}
          >
            <div className="w-full px-3.5 py-2.5 sm:px-6 sm:py-4 lg:px-8">
              <div className="flex flex-col gap-1.5 sm:gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs sm:text-base text-slate-200 leading-snug">
                  <span className="font-semibold text-sky-300">{announcements[0].category}:</span>{' '}
                  <span className="font-medium text-white">{announcements[0].title}</span>{' '}
                  <span className="text-slate-300 hidden sm:inline">— {announcements[0].body}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/community')}
                  className="text-xs sm:text-sm font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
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
            <CinematicSectionBackdrop
              variant="ecosystem"
              homeSectionVideo={homeSectionVideos?.ecosystem}
            />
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
            <CinematicSectionBackdrop
              variant="live-market"
              homeSectionVideo={homeSectionVideos?.['live-market']}
            />
            <div className="relative z-10 w-full px-3.5 sm:px-6 lg:px-8">
              <ScrollReveal>
                <div className="flex flex-col gap-3 sm:gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold tracking-widest text-cyan-300 uppercase">
                      Live Market Data · {market.source}
                    </p>
                    <h2 className="mt-1 sm:mt-2 font-display text-2xl font-bold sm:text-4xl lg:text-[2.65rem] leading-tight">
                      <span className="twr-text-gradient">{config.liveMarket.heading}</span>
                    </h2>
                    <p className="mt-1.5 sm:mt-2 max-w-4xl text-sm sm:text-lg text-slate-300">
                      {config.liveMarket.subheading}
                    </p>
                  </div>

                  {/* Animated BTC / ETH Orbit Visual & Full Terminal Link */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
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
                      className="twr-btn-gradient inline-flex items-center gap-2 px-3.5 py-2 sm:px-5 sm:py-3 text-xs sm:text-base font-semibold text-white cursor-pointer"
                    >
                      <span>Open Full Market & Charts</span>
                      <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </button>
                  </div>
                </div>
              </ScrollReveal>

              <div
                data-testid="home-live-market-grid"
                className="mt-4 sm:mt-8 grid grid-cols-2 gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
              >
                {market.status === 'loading' &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="twr-card h-24 sm:h-36 animate-pulse" />
                  ))}

                {market.status === 'unavailable' && (
                  <div className="twr-card col-span-2 lg:col-span-4 p-4 sm:p-6 text-sm sm:text-base text-slate-300">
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

                {market.coins.slice(0, 6).map((coin, idx) => {
                  const up = coin.change24h >= 0;
                  return (
                    <ScrollReveal
                      key={coin.id}
                      delay={idx * 0.04}
                      className={idx >= 4 ? 'sm:hidden' : ''}
                    >
                      <motion.button
                        type="button"
                        onClick={() => navigate(`/market/${coin.symbol}`)}
                        whileHover={animOn && dt.animations.hoverLift ? { y: -4, scale: 1.01 } : undefined}
                        className={`group relative w-full overflow-hidden rounded-xl sm:rounded-2xl border p-2.5 sm:p-5 text-left transition-colors duration-300 cursor-pointer bg-[#061028]/90 ${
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

                        <div className="flex items-start sm:items-center justify-between gap-1">
                          <div className="min-w-0">
                            <div className="font-display text-sm sm:text-xl font-bold text-white group-hover:text-cyan-200 transition-colors truncate">
                              {coin.symbol}
                            </div>
                            <div className="text-[11px] sm:text-sm text-slate-400 truncate">{coin.name}</div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-0.5 sm:gap-1 text-[11px] sm:text-sm font-mono-tabular font-semibold shrink-0 ${
                              up ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {up ? (
                              <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" />
                            ) : (
                              <TrendingDown className="h-3 w-3 sm:h-4 sm:w-4" />
                            )}
                            <span>
                              {up ? '+' : ''}
                              {coin.change24h.toFixed(2)}%
                            </span>
                          </span>
                        </div>

                        <div className="mt-1.5 sm:mt-4 font-mono-tabular text-base sm:text-3xl font-bold text-white truncate">
                          ${coin.price.toLocaleString(undefined, { maximumFractionDigits: coin.price < 10 ? 4 : 2 })}
                        </div>
                        <div className="mt-1 sm:mt-2 flex items-center justify-between text-[11px] sm:text-sm font-mono-tabular text-slate-400">
                          <span className="truncate">
                            <span className="hidden sm:inline">24h </span>Vol: ${(coin.volume24h / 1e9).toFixed(2)}B
                          </span>
                          <span className="hidden sm:inline text-sky-300/80 opacity-0 transition-opacity group-hover:opacity-100">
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
            <CinematicSectionBackdrop
              variant="intelligence"
              homeSectionVideo={homeSectionVideos?.intelligence}
            />
            <div className="relative z-10 w-full px-3.5 sm:px-6 lg:px-8 space-y-6 sm:space-y-12">
              <ScrollReveal>
                <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold tracking-widest text-violet-300 uppercase">
                      Trading Intelligence Studio
                    </p>
                    <h2 className="mt-1 sm:mt-2 font-display text-2xl font-bold sm:text-4xl lg:text-[2.65rem] leading-tight">
                      <span className="twr-text-gradient-purple">
                        Interactive Market Mechanics & AI Structure Analysis
                      </span>
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/intelligence')}
                    className="twr-radius inline-flex items-center gap-2 border border-violet-400/40 bg-[#100D2B]/80 px-3.5 py-2 sm:px-4.5 sm:py-2.5 text-xs sm:text-base font-medium text-sky-200 hover:border-cyan-400 hover:text-white cursor-pointer self-start sm:self-auto"
                  >
                    <Brain className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-violet-300" />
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
            <CinematicSectionBackdrop
              variant="videos"
              homeSectionVideo={homeSectionVideos?.videos}
            />
            <div className="relative z-10 w-full px-3.5 sm:px-6 lg:px-8">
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
            <CinematicSectionBackdrop
              variant="social"
              homeSectionVideo={homeSectionVideos?.social}
            />
            <div className="relative z-10 w-full px-3.5 sm:px-6 lg:px-8 text-center">
              <ScrollReveal>
                <p className="text-xs sm:text-sm font-semibold tracking-widest text-sky-300 uppercase">
                  Global Community
                </p>
                <h2 className="mt-1 sm:mt-2 font-display text-2xl font-bold sm:text-4xl lg:text-[2.65rem] leading-tight">
                  <span className="twr-text-gradient">
                    Connect Across Our Verified International Channels
                  </span>
                </h2>
                <p className="mx-auto mt-2 sm:mt-3 max-w-4xl text-sm text-slate-300 sm:text-lg">
                  {config.about.communitySummary}
                </p>
              </ScrollReveal>

              <div className="mt-5 sm:mt-10">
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
