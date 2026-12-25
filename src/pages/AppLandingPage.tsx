import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Bot,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Expand,
  GraduationCap,
  Loader2,
  Share2,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Star,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
type ShowcaseAppId =
  | 'signals'
  | 'trading-bot'
  | 'academy'
  | 'rose-ai-studio'
  | 'rose-ai-business';
import { useAndroidApkStatus } from '../components/AndroidAppDownloadButton';
import { AppScreenshotLightbox } from '../components/app-share/AppScreenshotLightbox';
import { AppShareSection, AppSocialSection } from '../components/app-share/AppShareHub';
import { IPhone17VideoShowcase } from '../components/app-share/IPhone17VideoShowcase';
import { AnimatedDownloadCta } from '../components/app-share/AnimatedDownloadCta';
import { AppHeroBackdropEffects } from '../components/app-share/AppHeroBackdropEffects';
import { AppInteractiveShowcase } from '../components/app-share/AppInteractiveShowcase';
import { RoseSignalsLuxury3DCommercial } from '../components/signals-cinematic/RoseSignalsLuxury3DCommercial';
import { resolveAppThemePreset } from '../components/app-share/appThemeLogic';
import {
  resolveBespokeAppStudioImage,
  resolveRichAppGallery,
} from '../components/app-share/appVisualAssets';
import {
  buildAppShareUrl,
  getAllCatalogApps,
  resolveAppFromConfig,
  type AppCatalogEntry,
} from '../utils/appCatalog';

function AppEmblemIcon({ id, className }: { id: string; className?: string }) {
  if (id === 'trading-bot') return <Bot className={className} />;
  if (id === 'academy') return <GraduationCap className={className} />;
  if (id === 'rose-ai-studio') return <Sparkles className={className} />;
  if (id === 'rose-ai-business') return <BriefcaseBusiness className={className} />;
  return <Smartphone className={className} />;
}

function SafeAppImage({
  src,
  alt,
  fallbackLabel,
  fallbackAppId,
  accentHex = '#F5D77F',
  className,
  loading = 'eager',
}: {
  src: string;
  alt: string;
  fallbackLabel: string;
  fallbackAppId: string;
  accentHex?: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        style={{ color: accentHex }}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#12100B] via-[#070709] to-[#15120C] ${className || ''}`}
      >
        <div
          style={{ borderColor: `${accentHex}55` }}
          className="flex h-11 w-11 items-center justify-center rounded-xl border bg-[#0E0D0A]"
        >
          <AppEmblemIcon id={fallbackAppId} className="h-5 w-5" />
        </div>
        <span className="px-3 text-center font-display text-xs font-semibold text-white/90">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={loading}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function AppLandingPage({
  appId,
  slug,
  external3DStageActive = false,
}: {
  appId?: ShowcaseAppId;
  slug?: string;
  external3DStageActive?: boolean;
}) {
  const { config, reducedMotion, navigate, trackAppDownloadClick } = useSite();
  const serverApkStatus = useAndroidApkStatus();
  const [remoteApp, setRemoteApp] = useState<AppCatalogEntry | null>(null);
  const [remoteChecked, setRemoteChecked] = useState(false);
  const [remoteClicks, setRemoteClicks] = useState<number>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [downloadState, setDownloadState] = useState<'idle' | 'checking' | 'error'>('idle');
  const [downloadError, setDownloadError] = useState<string>('');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [signalsIntroDone, setSignalsIntroDone] = useState(reducedMotion);

  const lookupKey = slug || appId || 'signals';

  const localApp = useMemo(
    () => resolveAppFromConfig(config, lookupKey),
    [config, lookupKey],
  );

  useEffect(() => {
    setDownloadState('idle');
    setDownloadError('');
    setLightboxIndex(null);
    setDetailsOpen(false);
    setSignalsIntroDone(reducedMotion);

    if (localApp) {
      setRemoteApp(null);
      setRemoteChecked(true);
      return;
    }
    let active = true;
    setRemoteChecked(false);
    fetch(`/api/apps/${encodeURIComponent(lookupKey)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.app) {
          setRemoteApp(data.app as AppCatalogEntry);
          setRemoteClicks(Number(data.app.downloadClicks || 0));
        } else {
          setRemoteApp(null);
        }
        setRemoteChecked(true);
      })
      .catch(() => {
        if (active) {
          setRemoteApp(null);
          setRemoteChecked(true);
        }
      });
    return () => {
      active = false;
    };
  }, [localApp, lookupKey]);

  const app = localApp || remoteApp;
  const allApps = useMemo(
    () => getAllCatalogApps(config).filter((entry) => entry.visible),
    [config],
  );

  if (!app && !remoteChecked) {
    return (
      <div className="flex min-h-[70vh] w-full flex-col items-center justify-center bg-[#050507] px-2 sm:px-6 py-16 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#F5D77F]" />
        <p className="mt-3 text-sm text-[#C9C2B0]">Loading app…</p>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="min-h-[75vh] w-full bg-[#050507] px-2 sm:px-6 py-20 text-center">
        <div className="mx-auto max-w-lg space-y-5 rounded-3xl border border-[#D4AF37]/25 bg-[#0D0B08]/95 p-7 sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF37]/35 bg-[#15110A] text-[#F5D77F]">
            <Smartphone className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            App Not Found
          </h1>
          <p className="text-sm sm:text-base text-[#C9C2B0]">
            Choose one of our official Trade With Rose apps below.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            {allApps.map((entry) => (
              <button
                key={entry.slug}
                type="button"
                onClick={() => navigate(entry.sharePath)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/30 bg-[#14100A] px-4 py-2 text-sm font-semibold text-[#F5D77F] transition hover:border-[#F5D77F] cursor-pointer"
              >
                <span>{entry.title}</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const preset = resolveAppThemePreset(app.id || app.slug);
  const isSignalsCinematic = app.id === 'signals';
  const signalsIntroActive = isSignalsCinematic && !signalsIntroDone && !reducedMotion;
  const isStage3D = external3DStageActive || isSignalsCinematic;
  const bespokeStudioImage = resolveBespokeAppStudioImage(app);
  const galleryImages = resolveRichAppGallery(app);

  const serverAppEntry = app.builtinShowcaseId
    ? serverApkStatus.apps[app.builtinShowcaseId]
    : undefined;
  const rawApkUrl = app.apkUrl.trim();
  const isExternalHttpsApk = /^https:\/\//i.test(rawApkUrl);
  const canDownloadApk = Boolean(
    serverAppEntry?.ready || (!app.comingSoon && app.apkEnabled && isExternalHttpsApk),
  );

  const effectiveVersion = app.version || serverAppEntry?.version || '';
  const effectiveApkSize = app.apkFileSize || serverAppEntry?.fileSize || '';
  const realDownloadClicks = Math.max(
    Number(serverAppEntry?.downloadClicks || 0),
    remoteClicks,
  );
  const downloadHref = app.isBuiltin
    ? `/api/download/apk/${app.id}`
    : isExternalHttpsApk
      ? rawApkUrl
      : '';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = origin ? buildAppShareUrl(origin, app.sharePath) : app.sharePath;
  const previewCover = app.socialImageUrl || bespokeStudioImage || app.coverImage;

  const handlePrimaryDownload = async () => {
    if (!canDownloadApk || !downloadHref) {
      setDownloadState('error');
      setDownloadError(
        !app.apkEnabled
          ? 'Downloads for this app are temporarily paused.'
          : 'This Android package is not published yet. Please check back soon.',
      );
      return;
    }

    setDownloadError('');
    setDownloadState('checking');

    try {
      if (app.isBuiltin) {
        const statusRes = await fetch('/api/download/apk/status', { cache: 'no-store' });
        if (statusRes.ok) {
          const payload = (await statusRes.json()) as {
            apps?: Record<string, { ready?: boolean }>;
          };
          const entry = payload?.apps?.[app.id];
          if (entry && entry.ready === false) {
            setDownloadState('error');
            setDownloadError('The download package is currently unavailable. Please try again.');
            return;
          }
        }
        void trackAppDownloadClick(app.id as ShowcaseAppId);
      }

      const anchor = document.createElement('a');
      anchor.href = downloadHref;
      anchor.rel = 'noopener noreferrer';
      anchor.target = '_blank';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setDownloadState('idle');
    } catch {
      setDownloadState('error');
      setDownloadError('Unable to reach the download server. Please check your connection.');
    }
  };

  const scrollToShare = () => {
    const el = document.getElementById('share-this-app');
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const openStudioImageInLightbox = (imgUrl: string) => {
    const idx = galleryImages.indexOf(imgUrl);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const specItems = [
    effectiveVersion ? { label: 'Version', value: `v${effectiveVersion}`, mono: true } : null,
    effectiveApkSize ? { label: 'Size', value: effectiveApkSize, mono: true } : null,
    app.category ? { label: 'Category', value: app.category, mono: false } : null,
    app.minAndroidVersion
      ? {
          label: 'Platform',
          value: [app.minAndroidVersion, app.iosUrl ? 'iOS' : '', app.webUrl ? 'Web' : '']
            .filter(Boolean)
            .join(' · '),
          mono: false,
        }
      : null,
    app.releaseDate ? { label: 'Released', value: app.releaseDate, mono: true } : null,
  ]
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 5);

  const hasExtraDetails = Boolean(
    app.installSteps.length > 0 ||
      app.releaseNotes ||
      (app.id === 'academy' && app.courses.length > 0) ||
      app.demoVideoUrl ||
      (app.description && app.description !== app.shortDescription),
  );

  const otherApps = allApps.filter((entry) => entry.slug !== app.slug);
  const heroSummary = app.shortDescription || app.description;

  const isEditorial = preset.displayFontStyle === 'editorial-serif';
  const headlineFont = isEditorial
    ? { fontFamily: '"Playfair Display", Georgia, serif', textWrap: 'balance' as const }
    : { textWrap: 'balance' as const };

  const isMonumental = preset.layoutMode === 'monumental-command';
  const isReversedAtelier = preset.layoutMode === 'creative-atelier';
  const isOmnichannel = preset.layoutMode === 'omnichannel-bento';
  const isEditorialBroadsheet = preset.layoutMode === 'editorial-broadsheet';

  const omnichannelPlatforms = [
    'WhatsApp Business',
    'Instagram DMs',
    'Facebook Pages',
    'TikTok Comments',
    'Discord Servers',
  ];

  const renderHeroIdentityBlock = (centered = false) => (
    <div className={`space-y-5 ${centered ? 'mx-auto max-w-3xl text-center' : ''}`}>
      <div className={`flex items-center gap-4 ${centered ? 'justify-center text-left' : ''}`}>
        <motion.div
          whileHover={reducedMotion ? undefined : { scale: 1.05, rotate: -2 }}
          transition={{ duration: 0.2 }}
          style={{
            borderColor: `${preset.accentPrimary}66`,
            backgroundColor: preset.surfaceBg,
            boxShadow: `0 12px 34px -12px ${preset.accentPrimary}66`,
          }}
          className="h-16 w-16 sm:h-[76px] sm:w-[76px] shrink-0 overflow-hidden rounded-2xl border"
        >
          <SafeAppImage
            src={app.iconImage}
            alt={`${app.title} icon`}
            fallbackLabel={app.title}
            fallbackAppId={app.id}
            accentHex={preset.accentPrimary}
            className="h-full w-full object-cover"
          />
        </motion.div>

        <div className="min-w-0">
          <p
            style={{ color: preset.accentPrimary }}
            className="text-xs font-bold uppercase tracking-[0.2em]"
          >
            {app.eyebrow}
          </p>
          <h1
            style={headlineFont}
            className="mt-1 font-display text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.12]"
          >
            {app.title}
          </h1>
          <div className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm ${preset.mutedTextClass}`}>
            <span>{app.developer}</span>
            <span aria-hidden="true">·</span>
            <span>{app.category}</span>
            {app.rating !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  style={{ color: preset.accentPrimary }}
                  className="inline-flex items-center gap-1 font-mono-tabular font-semibold"
                >
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {app.rating.toFixed(1)}
                </span>
              </>
            )}
            {realDownloadClicks > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {realDownloadClicks.toLocaleString()} downloads
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {app.subtitle && (
        <p
          style={{
            backgroundImage: `linear-gradient(90deg, #FFFFFF 0%, ${preset.accentPrimary} 52%, ${preset.accentSecondary} 100%)`,
          }}
          className="font-display text-base sm:text-xl font-bold bg-clip-text text-transparent"
        >
          {app.subtitle}
        </p>
      )}

      <p
        className={`text-sm sm:text-base leading-relaxed ${preset.bodyTextClass} ${
          centered ? 'mx-auto max-w-2xl' : 'max-w-xl'
        }`}
      >
        {heroSummary}
      </p>

      {/* Omnichannel Channel Indicator for Business Manager */}
      {isOmnichannel && (
        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium ${preset.mutedTextClass}`}>
          <span style={{ color: preset.accentPrimary }} className="font-bold uppercase tracking-wider">
            Connected Channels:
          </span>
          {omnichannelPlatforms.map((platform, idx) => (
            <span key={platform} className="inline-flex items-center gap-2">
              {idx > 0 && <span aria-hidden="true">/</span>}
              <span className="text-white/90">{platform}</span>
            </span>
          ))}
        </div>
      )}

      {/* Animated Download CTA Block */}
      <div className={centered ? 'flex justify-center' : ''}>
        <AnimatedDownloadCta
          preset={preset}
          canDownload={canDownloadApk}
          apkEnabled={app.apkEnabled}
          downloadState={downloadState}
          effectiveApkSize={effectiveApkSize}
          iosUrl={app.iosUrl}
          webUrl={app.webUrl}
          reducedMotion={reducedMotion}
          onPrimaryDownload={handlePrimaryDownload}
          onSecondaryTrack={() => {
            if (app.isBuiltin) void trackAppDownloadClick(app.id as ShowcaseAppId);
          }}
        />
      </div>

      {downloadState === 'error' && downloadError && (
        <div
          role="alert"
          className={`flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-[#1B1206]/95 p-3 text-sm text-amber-200 ${
            centered ? 'mx-auto max-w-lg text-left' : ''
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{downloadError}</span>
        </div>
      )}

      {app.riskNotice && (
        <p
          className={`flex items-start gap-2 text-xs leading-relaxed ${preset.mutedTextClass} ${
            centered ? 'mx-auto max-w-2xl justify-center' : ''
          }`}
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: preset.accentPrimary }} />
          <span>{app.riskNotice}</span>
        </p>
      )}
    </div>
  );

  const sectionGlassBg = isSignalsCinematic
    ? 'rgba(3, 7, 6, 0.54)'
    : external3DStageActive
      ? 'rgba(6, 10, 19, 0.56)'
      : preset.pageBg;
  const sectionAltGlassBg = isSignalsCinematic
    ? 'rgba(4, 10, 8, 0.64)'
    : external3DStageActive
      ? 'rgba(6, 10, 19, 0.64)'
      : preset.surfaceAltBg;
  const cardGlassBg = isSignalsCinematic
    ? 'rgba(6, 13, 10, 0.78)'
    : external3DStageActive
      ? 'rgba(9, 14, 26, 0.78)'
      : preset.surfaceBg;

  return (
    <div
      data-testid={`app-theme-${preset.variant}`}
      style={{ backgroundColor: isStage3D ? 'transparent' : preset.pageBg }}
      className={`min-h-screen w-full overflow-x-clip text-[#F7F3E8] ${isSignalsCinematic ? 'relative bg-[#030607]' : ''}`}
    >
      {isSignalsCinematic && (
        <RoseSignalsLuxury3DCommercial
          appTitle={app.title}
          reducedMotion={reducedMotion}
          introActive={signalsIntroActive}
          onIntroComplete={() => setSignalsIntroDone(true)}
          onSkipIntro={() => setSignalsIntroDone(true)}
        />
      )}

      <div
        className={
          isSignalsCinematic
            ? `relative z-10 transition-opacity duration-700 ease-out ${
                signalsIntroActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`
            : ''
        }
      >
      {/* 1. BESPOKE APP HERO (5 Distinct Architectures) */}
      <section
        style={{ borderColor: preset.borderHex }}
        className="relative w-full overflow-hidden border-b"
      >
        {/* App-Specific Atmospheric Cover + Animated SVG/Motion Backdrop */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {!isStage3D && (
            <SafeAppImage
              src={bespokeStudioImage}
              alt=""
              fallbackLabel={app.title}
              fallbackAppId={app.id}
              accentHex={preset.accentPrimary}
              className="h-full w-full object-cover opacity-20 scale-105"
            />
          )}
          <div
            style={{
              background: isSignalsCinematic
                ? 'linear-gradient(180deg, rgba(3,6,7,0.28) 0%, rgba(3,7,6,0.46) 65%, rgba(3,7,6,0.72) 100%)'
                : external3DStageActive
                  ? 'linear-gradient(180deg, rgba(4,7,14,0.34) 0%, rgba(4,7,14,0.48) 65%, rgba(6,10,19,0.72) 100%)'
                  : `linear-gradient(180deg, ${preset.pageBg}D9 0%, ${preset.pageBg}E6 65%, ${preset.pageBg} 100%)`,
            }}
            className="absolute inset-0"
          />
          {!isStage3D && (
            <>
              <div className="absolute inset-0" style={{ background: preset.spotlightGradient }} />
              <AppHeroBackdropEffects variant={preset.variant} reducedMotion={reducedMotion} />
            </>
          )}
        </div>

        <div className="relative z-10 w-full px-4 pt-5 pb-10 sm:px-6 sm:pt-8 sm:pb-14 lg:mx-auto lg:max-w-[1200px] lg:px-8">
          {/* Quiet Top Bar Row */}
          <div className="mb-6 sm:mb-8 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium transition hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-lg ${preset.mutedTextClass}`}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </button>

            <button
              type="button"
              onClick={scrollToShare}
              style={{
                borderColor: preset.borderHex,
                backgroundColor: preset.surfaceBg,
                color: preset.accentPrimary,
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold transition hover:brightness-125 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share App</span>
            </button>
          </div>

          {/* Layout A: MONUMENTAL COMMAND (Trading Bot) */}
          {isMonumental && (
            <div className="space-y-10">
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                {renderHeroIdentityBlock(true)}
              </motion.div>

              <div className="grid items-center gap-8 lg:grid-cols-12">
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.08 }}
                  style={{
                    borderColor: preset.borderHex,
                    backgroundColor: preset.surfaceBg,
                  }}
                  className="lg:col-span-7 group relative overflow-hidden rounded-2xl border shadow-[0_28px_70px_-24px_rgba(0,0,0,0.95)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={bespokeStudioImage}
                      alt={`${app.title} algorithmic execution core`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                      <p
                        style={{ color: preset.accentPrimary }}
                        className="text-xs font-bold uppercase tracking-wider"
                      >
                        Automated Risk Perimeter
                      </p>
                      <p className="mt-1 text-sm sm:text-base font-semibold text-white">
                        Non-custodial API routing with strict daily drawdown circuit breakers
                      </p>
                    </div>
                  </div>
                </motion.div>

                <div className="lg:col-span-5 flex items-center justify-center">
                  <IPhone17VideoShowcase
                    app={app}
                    version={effectiveVersion}
                    reducedMotion={reducedMotion}
                    canDownload={canDownloadApk}
                    onDownloadClick={handlePrimaryDownload}
                    accentColor={preset.accentPrimary}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Layout B: REVERSED CREATIVE ATELIER (Rose AI Studio) */}
          {isReversedAtelier && (
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
              <div className="lg:col-span-5 flex items-center justify-center lg:order-1 order-2">
                <IPhone17VideoShowcase
                  app={app}
                  version={effectiveVersion}
                  reducedMotion={reducedMotion}
                  canDownload={canDownloadApk}
                  onDownloadClick={handlePrimaryDownload}
                  accentColor={preset.accentPrimary}
                />
              </div>

              <motion.div
                initial={reducedMotion ? false : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 lg:order-2 order-1 space-y-6"
              >
                {renderHeroIdentityBlock(false)}

                <div
                  style={{
                    borderColor: preset.borderHex,
                    backgroundColor: preset.surfaceBg,
                  }}
                  className="overflow-hidden rounded-2xl border p-3 sm:p-4"
                >
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="aspect-[16/9] w-full sm:w-52 shrink-0 overflow-hidden rounded-xl border border-white/10">
                      <img
                        src={bespokeStudioImage}
                        alt="Rose AI Studio creative suite preview"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1 text-left">
                      <p
                        style={{ color: preset.accentPrimary }}
                        className="text-xs font-bold uppercase tracking-wider"
                      >
                        Multi-Modal AI Rendering
                      </p>
                      <p className="text-sm font-semibold text-white">
                        Video, Character Models, Voice Cloning &amp; Cinema Timelines
                      </p>
                      <p className={`text-xs ${preset.mutedTextClass}`}>
                        Switch modalities cleanly inside your portable creative workspace.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Layout C: EDITORIAL BROADSHEET (Academy) */}
          {isEditorialBroadsheet && (
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="lg:col-span-7 space-y-6"
              >
                {renderHeroIdentityBlock(false)}

                <div
                  style={{
                    borderColor: preset.borderHex,
                    backgroundColor: preset.surfaceBg,
                  }}
                  className="grid gap-4 rounded-2xl border p-4 sm:grid-cols-2"
                >
                  <div className="space-y-1">
                    <span
                      style={{ color: preset.accentPrimary }}
                      className="text-xs font-bold uppercase tracking-wider"
                    >
                      Syllabus Approach
                    </span>
                    <p className="text-sm font-semibold text-white">
                      Price Delivery &amp; Institutional Liquidity
                    </p>
                    <p className={`text-xs leading-relaxed ${preset.mutedTextClass}`}>
                      Step-by-step chart methodology designed for repeatable precision.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span
                      style={{ color: preset.accentPrimary }}
                      className="text-xs font-bold uppercase tracking-wider"
                    >
                      Disciplined Journaling
                    </span>
                    <p className="text-sm font-semibold text-white">
                      Structured Risk Before Capital Exposure
                    </p>
                    <p className={`text-xs leading-relaxed ${preset.mutedTextClass}`}>
                      Every concept anchors invalidation, position sizing, and session discipline.
                    </p>
                  </div>
                </div>
              </motion.div>

              <div className="lg:col-span-5 flex items-center justify-center">
                <IPhone17VideoShowcase
                  app={app}
                  version={effectiveVersion}
                  reducedMotion={reducedMotion}
                  canDownload={canDownloadApk}
                  onDownloadClick={handlePrimaryDownload}
                  accentColor={preset.accentPrimary}
                />
              </div>
            </div>
          )}

          {/* Layout D & E: SPLIT TELEMETRY (Signals / Business / Custom) */}
          {!isMonumental && !isReversedAtelier && (
            !isEditorialBroadsheet && (
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-7"
                >
                  {renderHeroIdentityBlock(false)}
                </motion.div>

                <div className="lg:col-span-5 flex items-center justify-center">
                  <IPhone17VideoShowcase
                    app={app}
                    version={effectiveVersion}
                    reducedMotion={reducedMotion}
                    canDownload={canDownloadApk}
                    onDownloadClick={handlePrimaryDownload}
                    accentColor={preset.accentPrimary}
                    cinematic3DReveal={isSignalsCinematic}
                    cinematic3DActive={isSignalsCinematic && !signalsIntroActive}
                  />
                </div>
              </div>
            )
          )}
        </div>
      </section>

      {/* 2. APP-SPECIFIC INTERACTIVE WORKFLOW & GENERATED STUDIO VISUAL SHOWCASE */}
      <AppInteractiveShowcase
        app={app}
        preset={preset}
        studioImage={bespokeStudioImage}
        reducedMotion={reducedMotion}
        onExpandImage={openStudioImageInLightbox}
        external3DStageActive={isStage3D}
      />

      {/* 3. COMPACT APP SPECS STRIP */}
      {specItems.length > 0 && (
        <section
          style={{
            backgroundColor: sectionGlassBg,
            borderColor: preset.borderHex,
          }}
          className="w-full border-b"
        >
          <div className="w-full px-4 py-4 sm:px-6 sm:py-5 lg:mx-auto lg:max-w-[1200px] lg:px-8">
            <dl
              style={{ borderColor: preset.borderHex }}
              className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:flex lg:items-center lg:justify-between lg:gap-0 lg:divide-x"
            >
              {specItems.map((item, idx) => (
                <div
                  key={item.label}
                  style={{ borderColor: preset.borderHex }}
                  className={idx === 0 ? 'lg:pr-6' : 'lg:px-6 lg:first:pl-0 lg:last:pr-0'}
                >
                  <dt className={`text-[11px] font-medium uppercase tracking-wider ${preset.mutedTextClass}`}>
                    {item.label}
                  </dt>
                  <dd
                    className={`mt-0.5 text-sm font-semibold text-white truncate ${
                      item.mono ? 'font-mono-tabular' : ''
                    }`}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* 4. CAPABILITIES + CURATED SCREENSHOT GALLERY */}
      {(app.features.length > 0 || galleryImages.length > 0) && (
        <section
          style={{ backgroundColor: sectionGlassBg }}
          className="w-full py-10 sm:py-14"
        >
          <div className="w-full px-4 sm:px-6 lg:mx-auto lg:max-w-[1200px] lg:px-8 space-y-10 sm:space-y-12">
            {app.features.length > 0 && (
              <div className="space-y-4">
                <h2
                  style={headlineFont}
                  className="font-display text-xl sm:text-2xl font-bold text-white"
                >
                  What&apos;s Inside
                </h2>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {app.features.slice(0, 6).map((feat, idx) => (
                    <motion.li
                      key={`${feat}-${idx}`}
                      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.3, delay: idx * 0.04 }}
                      style={{
                        borderColor: preset.borderHex,
                        backgroundColor: isSignalsCinematic ? cardGlassBg : preset.surfaceBg,
                      }}
                      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3.5 text-sm ${preset.bodyTextClass} ${
                        isSignalsCinematic
                          ? 'transition-all duration-300 hover:-translate-y-0.5 hover:border-[#34d399]/60 hover:shadow-[0_14px_34px_-14px_rgba(16,185,129,0.45)]'
                          : ''
                      }`}
                    >
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: preset.accentPrimary }}
                      />
                      <span className="leading-snug">{feat}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            {galleryImages.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h2
                    style={headlineFont}
                    className="font-display text-xl sm:text-2xl font-bold text-white"
                  >
                    Visual Previews
                  </h2>
                  <span className={`text-xs ${preset.mutedTextClass}`}>Tap to expand</span>
                </div>

                <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible sm:pb-0">
                  {galleryImages.slice(0, 6).map((shotUrl, idx) => (
                    <button
                      key={`${shotUrl}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`Open preview ${idx + 1}`}
                      style={{
                        borderColor: preset.borderHex,
                        backgroundColor: isSignalsCinematic ? cardGlassBg : preset.surfaceBg,
                      }}
                      className={`group relative w-[86vw] max-w-sm shrink-0 snap-center overflow-hidden rounded-xl border sm:w-auto sm:max-w-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        isSignalsCinematic
                          ? 'transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/65 hover:shadow-[0_18px_40px_-16px_rgba(16,185,129,0.5)]'
                          : ''
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden">
                        <SafeAppImage
                          src={shotUrl}
                          alt={`${app.title} preview ${idx + 1}`}
                          fallbackLabel={`${app.title} Preview ${idx + 1}`}
                          fallbackAppId={app.id}
                          accentHex={preset.accentPrimary}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span
                          style={{
                            borderColor: preset.borderHex,
                            color: preset.accentPrimary,
                          }}
                          className="pointer-events-none absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border bg-black/85"
                        >
                          <Expand className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasExtraDetails && (
              <div
                style={{
                  borderColor: preset.borderHex,
                  backgroundColor: preset.surfaceBg,
                }}
                className="rounded-2xl border"
              >
                <button
                  type="button"
                  onClick={() => setDetailsOpen((prev) => !prev)}
                  aria-expanded={detailsOpen}
                  style={{ color: preset.accentPrimary }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 text-left text-sm font-semibold hover:text-white transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-2xl"
                >
                  <span>
                    {app.installSteps.length > 0
                      ? 'More Details & Install Guide'
                      : 'More Details & Release Notes'}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                      detailsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {detailsOpen && (
                  <div
                    style={{ borderColor: preset.borderHex }}
                    className={`space-y-6 border-t px-4 py-5 sm:px-5 text-sm ${preset.bodyTextClass}`}
                  >
                    {app.description && app.description !== heroSummary && (
                      <p className="leading-relaxed">{app.description}</p>
                    )}

                    {app.releaseNotes && (
                      <div className="space-y-1.5">
                        <h3 className="font-display text-sm font-bold text-white">Release Notes</h3>
                        <p className={`whitespace-pre-line leading-relaxed ${preset.mutedTextClass}`}>
                          {app.releaseNotes}
                        </p>
                      </div>
                    )}

                    {app.installSteps.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="font-display text-sm font-bold text-white">
                          How to Install on Android
                        </h3>
                        <ol className="space-y-2">
                          {app.installSteps.map((step, index) => (
                            <li key={`${step}-${index}`} className="flex items-start gap-2.5">
                              <span
                                style={{ color: preset.accentPrimary }}
                                className="font-mono-tabular font-bold"
                              >
                                {index + 1}.
                              </span>
                              <span className="leading-relaxed">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {app.demoVideoUrl && (
                      <div
                        style={{ borderColor: preset.borderHex }}
                        className="overflow-hidden rounded-xl border bg-black"
                      >
                        <video
                          src={app.demoVideoUrl}
                          controls
                          playsInline
                          poster={bespokeStudioImage}
                          className="aspect-video w-full bg-black"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. SHARE BAR & SOCIAL CHANNELS */}
      <AppShareSection
        app={app}
        shareUrl={shareUrl}
        previewImageUrl={previewCover}
        reducedMotion={reducedMotion}
        accentColor={preset.accentPrimary}
        surfaceBg={cardGlassBg}
        borderHex={preset.borderHex}
      />

      <AppSocialSection
        socialLinks={config.socialLinks}
        reducedMotion={reducedMotion}
        pageBg={sectionGlassBg}
        surfaceBg={cardGlassBg}
        borderHex={preset.borderHex}
      />

      {/* 6. EXPLORE OTHER DISTINCT APPS */}
      {otherApps.length > 0 && (
        <section
          style={{
            backgroundColor: sectionAltGlassBg,
            borderColor: preset.borderHex,
          }}
          className="w-full border-t py-9 sm:py-11"
        >
          <div className="w-full px-4 sm:px-6 lg:mx-auto lg:max-w-[1200px] lg:px-8 space-y-4">
            <h2
              style={headlineFont}
              className="font-display text-base sm:text-lg font-bold text-white"
            >
              More Apps in the Suite
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {otherApps.map((entry) => {
                const entryPreset = resolveAppThemePreset(entry.id || entry.slug);
                return (
                  <button
                    key={entry.slug}
                    type="button"
                    onClick={() => navigate(entry.sharePath)}
                    style={{
                      borderColor: `${entryPreset.accentPrimary}38`,
                      backgroundColor: entryPreset.surfaceBg,
                    }}
                    className="group flex items-center gap-3 rounded-xl border p-3 text-left transition hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <div
                      style={{ borderColor: `${entryPreset.accentPrimary}44` }}
                      className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border"
                    >
                      <SafeAppImage
                        src={resolveBespokeAppStudioImage(entry) || entry.iconImage}
                        alt={entry.title}
                        fallbackLabel={entry.title}
                        fallbackAppId={entry.id}
                        accentHex={entryPreset.accentPrimary}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-bold text-white truncate">
                        {entry.title}
                      </div>
                      <div
                        style={{ color: entryPreset.accentPrimary }}
                        className="text-xs truncate opacity-90"
                      >
                        {entry.category}
                      </div>
                    </div>
                    <ArrowUpRight
                      style={{ color: entryPreset.accentPrimary }}
                      className="h-4 w-4 shrink-0 opacity-75 transition group-hover:opacity-100"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}
      </div>

      {/* Fullscreen Lightbox */}
      <AppScreenshotLightbox
        images={galleryImages}
        activeIndex={lightboxIndex}
        appTitle={app.title}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />
    </div>
  );
}
