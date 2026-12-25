/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { SiteProvider, useSite } from './context/SiteContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CinematicSectionBackdrop } from './components/CinematicSectionBackdrop';
import { TradeWithRoseLoader } from './components/TradeWithRoseLoader';
import { RoseAiChatWidget } from './components/RoseAiChatWidget';
import { HomepageMusicPlayer } from './components/HomepageMusicPlayer';
import { WhatsAppSupportWidget } from './components/WhatsAppSupportWidget';
import { AlertTriangle, Palette, X } from 'lucide-react';
import { AuthCard, AuthModal } from './components/AuthModal';
import { ScreenProtectionLayer } from './components/ScreenProtectionLayer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeProvider, useThemeEngine } from './context/ThemeProvider';
import { WebsiteThemeProvider, useWebsiteTheme } from './context/WebsiteThemeContext';
import { Experience3DProvider, useExperience3D } from './context/Experience3DContext';
import { GlobalThemeBackdrop } from './components/theme/GlobalThemeBackdrop';
import { ThemeStudio } from './components/theme/ThemeStudio';
import { ThemeFloatingStatus } from './components/theme/ThemePreview';
import { OwnerThemePreviewBanner } from './themes/animated-pro-view/OwnerThemePreviewBanner';
import { AnimatedProNavbar } from './themes/animated-pro-view/AnimatedProNavbar';
import { AnimatedProFooter } from './themes/animated-pro-view/AnimatedProFooter';
import { AnimatedProEnquiryModal } from './themes/animated-pro-view/AnimatedProEnquiryModal';
import { InteractiveFluidCanvas } from './themes/animated-pro-view/InteractiveFluidCanvas';

import { isGalleryWorldDesignId } from './themes/gallery-worlds/worldCatalog';
import {
  DEFAULT_ROTATION_INTERVAL_SEC,
  type Experience3DDesignId,
  type Page3DAssignment,
} from './types/experience3d';

const AnimatedProHomePage = lazy(() =>
  import('./themes/animated-pro-view/AnimatedProHomePage').then((m) => ({
    default: m.AnimatedProHomePage,
  })),
);

const IntelligenceUniverseHomePage = lazy(() =>
  import('./themes/intelligence-universe/IntelligenceUniverseHomePage').then((m) => ({
    default: m.IntelligenceUniverseHomePage,
  })),
);

const GalleryWorldHomePage = lazy(() =>
  import('./themes/gallery-worlds/GalleryWorldHomePage').then((m) => ({
    default: m.GalleryWorldHomePage,
  })),
);

const RoseLivingWorldsHomePage = lazy(() =>
  import('./themes/living-worlds/RoseLivingWorldsHomePage').then((m) => ({
    default: m.RoseLivingWorldsHomePage,
  })),
);

const Universal3DStage = lazy(() =>
  import('./themes/experience-3d/Universal3DStage').then((m) => ({
    default: m.Universal3DStage,
  })),
);

const ServicesUniversePage = lazy(() =>
  import('./themes/page-worlds/ServicesUniversePage').then((m) => ({
    default: m.ServicesUniversePage,
  })),
);

const Web3DimensionPage = lazy(() =>
  import('./themes/page-worlds/Web3DimensionPage').then((m) => ({
    default: m.Web3DimensionPage,
  })),
);

const AiIntelligenceLabPage = lazy(() =>
  import('./themes/page-worlds/AiIntelligenceLabPage').then((m) => ({
    default: m.AiIntelligenceLabPage,
  })),
);

const AppLandingPage = lazy(() =>
  import('./pages/AppLandingPage').then((m) => ({ default: m.AppLandingPage })),
);
const CustomPage = lazy(() =>
  import('./pages/CustomPage').then((m) => ({ default: m.CustomPage })),
);
const LiveMarketPage = lazy(() =>
  import('./pages/LiveMarketPage').then((m) => ({ default: m.LiveMarketPage })),
);
const DataPlatformApp = lazy(() =>
  import('./data-platform/DataPlatformApp').then((m) => ({ default: m.DataPlatformApp })),
);
const DeepMapApp = lazy(() =>
  import('./deepmap/DeepMapApp').then((m) => ({ default: m.DeepMapApp })),
);
const IntelligencePage = lazy(() =>
  import('./pages/IntelligencePage').then((m) => ({ default: m.IntelligencePage })),
);
const ServicesPage = lazy(() =>
  import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage })),
);
const Web3Page = lazy(() =>
  import('./pages/Web3Page').then((m) => ({ default: m.Web3Page })),
);
const VideosPage = lazy(() =>
  import('./pages/VideosPage').then((m) => ({ default: m.VideosPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const CommunityPage = lazy(() =>
  import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })),
);
const OwnerAdminPage = lazy(() =>
  import('./pages/OwnerAdminPage').then((m) => ({ default: m.OwnerAdminPage })),
);
const MemberAccountPage = lazy(() =>
  import('./pages/MemberAccountPage').then((m) => ({ default: m.MemberAccountPage })),
);

function AppShell() {
  const {
    route,
    config,
    isAdmin,
    user,
    authReady,
    sessionId,
    sessionNotice,
    authError,
    authBusy,
    authModalOpen,
    authModalMode,
    closeAuthModal,
    clearAuthFeedback,
    signInWithGoogle,
    previewDraft,
    setPreviewDraft,
    reducedMotion,
    navigate,
    isChartFullscreen,
  } = useSite();

  const { effectiveThemeId, getEffectivePageTheme, canPreview, previewThemeId, previewViewport } =
    useWebsiteTheme();
  const [proEnquiryOpen, setProEnquiryOpen] = useState(false);
  const [proEnquiryTopic, setProEnquiryTopic] = useState('');

  const isOwnerRoute = route === '/owner-admin' || route === '/admin';
  const isAnimatedProTheme = effectiveThemeId === 'animated-pro-view';
  const isUniverseTheme = effectiveThemeId === 'intelligence-universe';
  const isGalleryWorldTheme = isGalleryWorldDesignId(effectiveThemeId);
  const isLivingWorldsTheme =
    effectiveThemeId === 'world-03-robotic-trading-floor' ||
    effectiveThemeId === 'world-04-future-trading-city' ||
    effectiveThemeId === 'world-05-crypto-trading-mining' ||
    effectiveThemeId === 'world-06-crypto-data-trading' ||
    effectiveThemeId === 'world-07-crypto-ai-robot-nexus' ||
    effectiveThemeId === 'world-08-btc-eth-forex-trading' ||
    effectiveThemeId === 'world-09-all-crypto-tokens-trading' ||
    effectiveThemeId === 'world-10-btc-crypto-ai-robot-trading' ||
    effectiveThemeId === 'world-11-live-btc-robot-exchange';
  const isDarkObsidianTheme =
    isAnimatedProTheme || isUniverseTheme || isGalleryWorldTheme || isLivingWorldsTheme;
  const isAnimatedProActive = !isOwnerRoute && isDarkObsidianTheme;
  const isHomeRoute = route === '/' || route === '' || route === '/index.html';
  const isServicesRoute = route === '/services';
  const isWeb3Route = route === '/web3';
  const isIntelligenceRoute = route === '/intelligence';

  const servicesPageTheme = getEffectivePageTheme('services');
  const web3PageTheme = getEffectivePageTheme('web3');
  const intelligencePageTheme = getEffectivePageTheme('intelligence');

  const { getEffectiveAssignmentForRoute, previewOverride: experience3DPreview } = useExperience3D();
  const isKnownNonHomeRoute =
    isOwnerRoute ||
    route === '/services' ||
    route === '/web3' ||
    route === '/academy' ||
    route === '/market' ||
    route === '/intelligence' ||
    route === '/videos' ||
    route === '/about' ||
    route === '/community' ||
    route === '/contact' ||
    route === '/legal' ||
    route === '/account' ||
    route === '/settings' ||
    route === '/login' ||
    route === '/signup' ||
    route.startsWith('/p/') ||
    route.startsWith('/market/') ||
    route.startsWith('/app/') ||
    route.startsWith('/apps/');
  const isTradingBotRoute =
    route === '/app/trading-bot' ||
    route === '/apps/trading-bot' ||
    route === '/app/bot' ||
    route === '/apps/bot' ||
    route === '/app/trade-with-rose-bot' ||
    route === '/apps/trade-with-rose-bot' ||
    route === '/app/auto-bot' ||
    route === '/apps/auto-bot';
  const effective3DLookupRoute = isKnownNonHomeRoute
    ? isTradingBotRoute
      ? '/app/trading-bot'
      : route
    : '/';
  const page3DExperience = !isOwnerRoute ? getEffectiveAssignmentForRoute(effective3DLookupRoute) : null;
  const isExperience3DActive = Boolean(page3DExperience);

  const isServicesUniverseActive = !isOwnerRoute && isServicesRoute && servicesPageTheme === 'services-universe';
  const isWeb3DimensionActive = !isOwnerRoute && isWeb3Route && web3PageTheme === 'web3-dimension';
  const isAiLabActive = !isOwnerRoute && isIntelligenceRoute && intelligencePageTheme === 'ai-intelligence-lab';
  const is3DHomeActive =
    !isOwnerRoute && isHomeRoute && (isUniverseTheme || isGalleryWorldTheme || isLivingWorldsTheme || isExperience3DActive);
  const isAny3DSceneActive =
    is3DHomeActive || isExperience3DActive || isServicesUniverseActive || isWeb3DimensionActive || isAiLabActive;

  // Single website-wide persistent 3D assignment unifying 3D Experience Manager playlists
  // AND single-world Gallery/Page 3D designs so ONE WebGLRenderer seamlessly morphs across
  // every intra-page rotation, preview switch, and cross-page transition with zero black screens.
  const unified3DAssignment = useMemo<Page3DAssignment | null>(() => {
    if (isOwnerRoute || isChartFullscreen) return null;
    if (isExperience3DActive && page3DExperience) {
      return page3DExperience.assignment;
    }
    if (isHomeRoute && (isLivingWorldsTheme || isGalleryWorldTheme || isUniverseTheme)) {
      return {
        enabled: true,
        designIds: [effectiveThemeId as Experience3DDesignId],
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
      };
    }
    if (isServicesUniverseActive) {
      return {
        enabled: true,
        designIds: ['services-universe'],
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
      };
    }
    if (isWeb3DimensionActive) {
      return {
        enabled: true,
        designIds: ['web3-dimension'],
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
      };
    }
    if (isAiLabActive) {
      return {
        enabled: true,
        designIds: ['ai-intelligence-lab'],
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
      };
    }
    return null;
  }, [
    effectiveThemeId,
    isAiLabActive,
    isChartFullscreen,
    isExperience3DActive,
    isGalleryWorldTheme,
    isHomeRoute,
    isLivingWorldsTheme,
    isOwnerRoute,
    isServicesUniverseActive,
    isUniverseTheme,
    isWeb3DimensionActive,
    page3DExperience,
  ]);

  const hasUnified3DStage = Boolean(unified3DAssignment);

  const isMobilePreviewBox =
    canPreview &&
    Boolean(previewThemeId || experience3DPreview) &&
    previewViewport === 'mobile' &&
    !isOwnerRoute &&
    !isChartFullscreen;
  const openProEnquiry = (topic?: string) => {
    setProEnquiryTopic(topic || '');
    setProEnquiryOpen(true);
  };
  // Allow private Owner/dev visual preview of Rose AI Intelligence Lab while keeping public /intelligence Gmail-protected
  const isAiLabPrivatePreview = canPreview && previewThemeId === 'ai-intelligence-lab';
  const isProtectedTradingRoute = route === '/intelligence' && !isAiLabPrivatePreview;
  const isAuthRoute = route === '/login' || route === '/signup';
  const hasValidSession = Boolean(user && sessionId);

  const renderPage = () => {
    if (isOwnerRoute) {
      return <OwnerAdminPage />;
    }

    if (isAuthRoute) {
      return (
        <div className="mx-auto flex min-h-[72vh] max-w-xl items-center justify-center px-4 py-16">
          <AuthCard
            initialMode={route === '/signup' ? 'signup' : 'login'}
            error={authError}
            sessionNotice={sessionNotice}
            busy={authBusy}
            onGoogleAuth={signInWithGoogle}
            onBack={() => navigate('/')}
          />
        </div>
      );
    }

    if (isProtectedTradingRoute) {
      if (!authReady) {
        return (
          <div className="flex min-h-[55vh] items-center justify-center py-16">
            <TradeWithRoseLoader size="md" message="Verifying Gmail session..." />
          </div>
        );
      }
      if (!hasValidSession) {
        return (
          <div className="mx-auto flex min-h-[72vh] max-w-xl items-center justify-center px-4 py-16">
            <AuthCard
              initialMode="login"
              title="Member Sign-In Required"
              subtitle="Sign in or create an account with your Gmail to unlock real-time crypto charts, market scanners, and AI intelligence."
              error={authError}
              sessionNotice={sessionNotice}
              busy={authBusy}
              onGoogleAuth={signInWithGoogle}
              onBack={() => navigate('/')}
            />
          </div>
        );
      }
    }

    if (!config.publishSettings.sitePublished && !isAdmin) {
      return (
        <div className="mx-auto max-w-xl px-4 py-28 text-center space-y-5">
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">{config.brandName}</h1>
          <p className="text-base text-slate-300 leading-relaxed">
            The public website is currently undergoing scheduled maintenance. Please check back shortly.
          </p>
          <button
            type="button"
            onClick={() => navigate('/owner-admin')}
            className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            Owner Admin Sign In
          </button>
        </div>
      );
    }

    if (route.startsWith('/p/')) {
      const slug = route.slice(3).trim();
      return <CustomPage slug={slug} />;
    }

    if (route.startsWith('/market/')) {
      const sym = route.slice(8).trim();
      return <LiveMarketPage initialSymbol={sym} />;
    }

    if (route.startsWith('/app/')) {
      const appSlug = route.slice(5).split('/')[0].trim();
      return (
        <AppLandingPage
          slug={appSlug}
          external3DStageActive={isExperience3DActive && hasUnified3DStage}
        />
      );
    }

    if (route.startsWith('/apps/')) {
      const appSlug = route.slice(6).split('/')[0].trim();
      return (
        <AppLandingPage
          slug={appSlug}
          external3DStageActive={isExperience3DActive && hasUnified3DStage}
        />
      );
    }

    switch (route) {
      case '/':
        return isExperience3DActive ? (
          <AnimatedProHomePage
            onOpenEnquiry={openProEnquiry}
            livingWorldsStageMode
            forceMobileStagePreview={isMobilePreviewBox}
          />
        ) : isLivingWorldsTheme ? (
          <RoseLivingWorldsHomePage
            worldKey={effectiveThemeId}
            onOpenEnquiry={openProEnquiry}
            external3DStageActive={hasUnified3DStage}
          />
        ) : isUniverseTheme ? (
          <IntelligenceUniverseHomePage
            onOpenEnquiry={openProEnquiry}
            external3DStageActive={hasUnified3DStage}
          />
        ) : isGalleryWorldTheme ? (
          <GalleryWorldHomePage
            designId={effectiveThemeId}
            onOpenEnquiry={openProEnquiry}
            external3DStageActive={hasUnified3DStage}
          />
        ) : isAnimatedProActive ? (
          <AnimatedProHomePage onOpenEnquiry={openProEnquiry} />
        ) : (
          <HomePage />
        );
      case '/services':
        return isServicesUniverseActive ? (
          <ServicesUniversePage
            onOpenEnquiry={isAnimatedProActive ? openProEnquiry : undefined}
            external3DStageActive={hasUnified3DStage}
          />
        ) : (
          <ServicesPage
            onOpenEnquiry={isAnimatedProActive ? openProEnquiry : undefined}
            external3DStageActive={isExperience3DActive && hasUnified3DStage}
          />
        );
      case '/web3':
        return isWeb3DimensionActive ? (
          <Web3DimensionPage
            onOpenEnquiry={isAnimatedProActive ? openProEnquiry : undefined}
            external3DStageActive={hasUnified3DStage}
          />
        ) : (
          <Web3Page onOpenEnquiry={isAnimatedProActive ? openProEnquiry : undefined} />
        );
      case '/academy':
        return <AppLandingPage slug="academy" />;
      case '/market':
        return <LiveMarketPage />;
      case '/intelligence':
        return isAiLabActive ? (
          <AiIntelligenceLabPage external3DStageActive={hasUnified3DStage} />
        ) : (
          <IntelligencePage />
        );
      case '/videos':
        return <VideosPage />;
      case '/about':
        return <AboutPage />;
      case '/community':
        return <CommunityPage />;
      case '/contact':
        return <ContactPage />;
      case '/legal':
        return <LegalPage />;
      case '/account':
        return <MemberAccountPage initialTab="overview" />;
      case '/settings':
        return <MemberAccountPage initialTab="settings" />;
      default:
        return isExperience3DActive ? (
          <AnimatedProHomePage
            onOpenEnquiry={openProEnquiry}
            livingWorldsStageMode
            forceMobileStagePreview={isMobilePreviewBox}
          />
        ) : isLivingWorldsTheme ? (
          <RoseLivingWorldsHomePage
            worldKey={effectiveThemeId}
            onOpenEnquiry={openProEnquiry}
            external3DStageActive={hasUnified3DStage}
          />
        ) : isUniverseTheme ? (
          <IntelligenceUniverseHomePage
            onOpenEnquiry={openProEnquiry}
            external3DStageActive={hasUnified3DStage}
          />
        ) : isGalleryWorldTheme ? (
          <GalleryWorldHomePage
            designId={effectiveThemeId}
            onOpenEnquiry={openProEnquiry}
            external3DStageActive={hasUnified3DStage}
          />
        ) : isAnimatedProActive ? (
          <AnimatedProHomePage onOpenEnquiry={openProEnquiry} />
        ) : (
          <HomePage />
        );
    }
  };

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div
        className="relative min-h-screen flex flex-col w-full overflow-x-clip"
        style={{
          backgroundColor: isDarkObsidianTheme
            ? isAny3DSceneActive
              ? '#04050A'
              : isWeb3Route
                ? '#1E1F22'
                : '#000000'
            : 'var(--twr-bg)',
          color: isDarkObsidianTheme ? '#FFFFFF' : 'var(--twr-text)',
        }}
      >
        {!isOwnerRoute && !isChartFullscreen && <OwnerThemePreviewBanner />}
        {isDarkObsidianTheme && !isChartFullscreen && !isServicesRoute && !isAny3DSceneActive && (
          <div
            className={`pointer-events-none fixed inset-0 z-[1] overflow-hidden${isWeb3Route ? ' mix-blend-screen' : ''}`}
            aria-hidden="true"
          >
            <InteractiveFluidCanvas variant="hero" global reducedMotion={reducedMotion} />
          </div>
        )}
        {!isOwnerRoute && !isChartFullscreen && !isDarkObsidianTheme && !isAny3DSceneActive && (
          <>
            <GlobalThemeBackdrop />
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
              <CinematicSectionBackdrop variant="global" />
            </div>
          </>
        )}
        <div
          className={
            isMobilePreviewBox
              ? 'relative z-10 mx-auto my-4 flex w-full max-w-[412px] flex-1 flex-col overflow-hidden rounded-[32px] border-2 border-[#FFDE1A]/45 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.9)] [transform:translateZ(0)]'
              : 'relative z-10 flex flex-1 flex-col w-full'
          }
        >
        {unified3DAssignment && !isChartFullscreen && (
          <Suspense fallback={null}>
            <Universal3DStage
              assignment={unified3DAssignment}
              forceMobileFraming={isMobilePreviewBox}
              reportToContext={isExperience3DActive}
            />
          </Suspense>
        )}
        {previewDraft && isAdmin && !isOwnerRoute && !isChartFullscreen && (
          <div className="relative z-20 border-b border-amber-500/40 bg-amber-950/70 px-4 py-2.5 text-sm text-amber-200 flex flex-wrap items-center justify-center gap-3">
            <span>
              Viewing Unpublished Draft Preview — Public visitors still see the published site.
            </span>
            <button
              type="button"
              onClick={() => setPreviewDraft(false)}
              className="rounded border border-amber-400/50 px-3 py-1 text-xs sm:text-sm font-semibold hover:bg-amber-900/50 cursor-pointer"
            >
              Exit Draft Preview
            </button>
            <button
              type="button"
              onClick={() => navigate('/owner-admin')}
              className="rounded bg-amber-500 px-3 py-1 text-xs sm:text-sm font-semibold text-slate-950 cursor-pointer"
            >
              Back to Owner Admin
            </button>
          </div>
        )}
        {!isOwnerRoute && (
          <div className={isChartFullscreen ? 'hidden' : 'relative z-[210]'}>
            {isAnimatedProActive ? (
              <AnimatedProNavbar onOpenEnquiry={() => openProEnquiry()} />
            ) : (
              <Navbar />
            )}
          </div>
        )}
        <main
          className={
            isChartFullscreen
              ? 'hidden'
              : `relative z-10 flex-1 w-full${isDarkObsidianTheme && !isHomeRoute ? ' ap-page-scope' : ''}`
          }
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`${effectiveThemeId}:${route}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <ErrorBoundary key={`${effectiveThemeId}:${route}`} fallbackTitle="Unable to display page">
                <Suspense
                  fallback={
                    <div className="flex min-h-[50vh] items-center justify-center py-16">
                      <TradeWithRoseLoader size="md" message="Loading workspace..." />
                    </div>
                  }
                >
                  {renderPage()}
                </Suspense>
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        {!isOwnerRoute && !isChartFullscreen &&
          (isAnimatedProActive ? (
            <AnimatedProFooter onOpenEnquiry={() => openProEnquiry()} />
          ) : (
            <Footer />
          ))}
        </div>
        {isAnimatedProActive && (
          <AnimatedProEnquiryModal
            open={proEnquiryOpen}
            initialTopic={proEnquiryTopic}
            onClose={() => setProEnquiryOpen(false)}
          />
        )}
        {sessionNotice && !hasValidSession && !isProtectedTradingRoute && !isAuthRoute && !authModalOpen && (
          <div className="fixed bottom-4 right-4 z-[260] max-w-sm rounded-xl border border-amber-400/50 bg-[#0A1328]/95 px-4 py-3 text-xs text-amber-100 shadow-2xl backdrop-blur-xl flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="flex-1 space-y-1">
              <div className="font-bold text-amber-200">Session Logged Out</div>
              <p className="text-slate-200 leading-relaxed">{sessionNotice}</p>
            </div>
            <button
              type="button"
              onClick={clearAuthFeedback}
              aria-label="Dismiss notice"
              className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <AuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          error={authError}
          sessionNotice={sessionNotice}
          busy={authBusy}
          onClose={closeAuthModal}
          onGoogleAuth={signInWithGoogle}
        />
        <ScreenProtectionLayer
          sensitiveView={hasValidSession && (isProtectedTradingRoute || isOwnerRoute)}
          userEmail={user?.email}
          sessionId={sessionId}
          authBusy={authBusy}
        />
        <HomepageMusicPlayer />
        <WhatsAppSupportWidget />
        <RoseAiChatWidget />
        <ThemeStudio />
        <ThemeFloatingStatus />
      </div>
    </MotionConfig>
  );
}

function WorkspaceThemeTrigger() {
  const { isAdmin, openStudio } = useThemeEngine();
  if (!isAdmin) return null;
  return (
    <button
      type="button"
      data-testid="theme-studio-trigger"
      onClick={() => openStudio('themes')}
      aria-label="Open Owner Theme Control"
      title="Open Owner Theme Control"
      className="fixed bottom-4 left-4 z-[80] inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-[#081228]/90 px-3 py-2 text-xs font-bold text-cyan-200 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-cyan-300 hover:text-white cursor-pointer"
    >
      <Palette className="h-4 w-4 text-cyan-300" />
      <span className="hidden sm:inline">Theme</span>
    </button>
  );
}

function checkIsDataPlatformMode(): boolean {
  if (import.meta.env.VITE_STANDALONE_DATA_PLATFORM === 'true') return true;
  if (typeof window === 'undefined') return false;
  if (window.location.hostname.startsWith('data.')) return true;
  const p = window.location.pathname.replace(/\/+$/, '') || '/';
  return p === '/data-view' || p.startsWith('/data-view/');
}

function checkIsDeepMapMode(): boolean {
  if (import.meta.env.VITE_STANDALONE_DEEPMAP === 'true') return true;
  if (typeof window === 'undefined') return false;
  if (window.location.hostname.startsWith('deepmap.')) return true;
  const p = window.location.pathname.replace(/\/+$/, '') || '/';
  return p === '/deepmap' || p.startsWith('/deepmap/');
}

function StandaloneWorkspaceShell({ children }: { children: React.ReactNode }) {
  const { effectiveThemeId } = useWebsiteTheme();
  const { reducedMotion } = useSite();
  const isAnimatedPro = effectiveThemeId !== 'original-view';

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-clip${isAnimatedPro ? ' ap-page-scope' : ''}`}
      style={isAnimatedPro ? { backgroundColor: '#000000', color: '#FFFFFF' } : undefined}
    >
      {isAnimatedPro ? (
        <div
          className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
          aria-hidden="true"
        >
          <InteractiveFluidCanvas variant="hero" global reducedMotion={reducedMotion} />
        </div>
      ) : (
        <GlobalThemeBackdrop />
      )}
      <div className="relative z-10 min-h-screen">{children}</div>
    </div>
  );
}

export default function App() {
  const [isDataPlatform, setIsDataPlatform] = useState<boolean>(checkIsDataPlatformMode);
  const [isDeepMap, setIsDeepMap] = useState<boolean>(checkIsDeepMapMode);

  useEffect(() => {
    const sync = () => {
      setIsDataPlatform(checkIsDataPlatformMode());
      setIsDeepMap(checkIsDeepMapMode());
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('twr:locationchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('twr:locationchange', sync);
    };
  }, []);

  if (isDeepMap) {
    return (
      <ErrorBoundary fallbackTitle="DeepMap Workspace Error">
        <SiteProvider>
          <WebsiteThemeProvider>
            <ThemeProvider>
              <StandaloneWorkspaceShell>
                <Suspense
                  fallback={
                    <div className="flex min-h-screen items-center justify-center bg-black/70">
                      <TradeWithRoseLoader
                        size="md"
                        message="Loading Trade With Rose DeepMap Workspace..."
                      />
                    </div>
                  }
                >
                  <DeepMapApp
                    onBackToMainSite={() => {
                      window.history.pushState({}, '', '/');
                      window.dispatchEvent(new Event('twr:locationchange'));
                    }}
                  />
                </Suspense>
                <WorkspaceThemeTrigger />
                <ThemeStudio />
                <ThemeFloatingStatus />
              </StandaloneWorkspaceShell>
            </ThemeProvider>
          </WebsiteThemeProvider>
        </SiteProvider>
      </ErrorBoundary>
    );
  }

  if (isDataPlatform) {
    return (
      <ErrorBoundary fallbackTitle="Data Intelligence Workspace Error">
        <SiteProvider>
          <WebsiteThemeProvider>
            <ThemeProvider>
              <StandaloneWorkspaceShell>
                <Suspense
                  fallback={
                    <div className="flex min-h-screen items-center justify-center bg-black/70">
                      <TradeWithRoseLoader
                        size="md"
                        message="Loading Trade With Rose Data Intelligence Platform..."
                      />
                    </div>
                  }
                >
                  <DataPlatformApp
                    onBackToMainSite={() => {
                      window.history.pushState({}, '', '/');
                      window.dispatchEvent(new Event('twr:locationchange'));
                    }}
                  />
                </Suspense>
                <WorkspaceThemeTrigger />
                <ThemeStudio />
                <ThemeFloatingStatus />
              </StandaloneWorkspaceShell>
            </ThemeProvider>
          </WebsiteThemeProvider>
        </SiteProvider>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary fallbackTitle="Application Error">
      <SiteProvider>
        <WebsiteThemeProvider>
          <Experience3DProvider>
            <ThemeProvider>
              <AppShell />
            </ThemeProvider>
          </Experience3DProvider>
        </WebsiteThemeProvider>
      </SiteProvider>
    </ErrorBoundary>
  );
}
