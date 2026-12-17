/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Suspense, lazy, useEffect, useState } from 'react';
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
import { GlobalThemeBackdrop } from './components/theme/GlobalThemeBackdrop';
import { ThemeStudio } from './components/theme/ThemeStudio';
import { ThemeFloatingStatus } from './components/theme/ThemePreview';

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

  const isOwnerRoute = route === '/owner-admin' || route === '/admin';
  const isProtectedTradingRoute =
    route === '/market' ||
    route.startsWith('/market/') ||
    route === '/intelligence';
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

    switch (route) {
      case '/':
        return <HomePage />;
      case '/apps/signals':
        return <AppLandingPage appId="signals" />;
      case '/apps/trading-bot':
      case '/apps/bot':
        return <AppLandingPage appId="trading-bot" />;
      case '/apps/academy':
      case '/academy':
        return <AppLandingPage appId="academy" />;
      case '/market':
        return <LiveMarketPage />;
      case '/intelligence':
        return <IntelligencePage />;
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
      default:
        return <HomePage />;
    }
  };

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div
        className="relative min-h-screen flex flex-col w-full overflow-x-clip"
        style={{ backgroundColor: 'var(--twr-bg)', color: 'var(--twr-text)' }}
      >
        {!isOwnerRoute && !isChartFullscreen && (
          <>
            <GlobalThemeBackdrop />
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
              <CinematicSectionBackdrop variant="global" />
            </div>
          </>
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
            <Navbar />
          </div>
        )}
        <main className={isChartFullscreen ? 'hidden' : 'relative z-10 flex-1 w-full'}>
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <ErrorBoundary key={route} fallbackTitle="Unable to display page">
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
        {!isOwnerRoute && !isChartFullscreen && <Footer />}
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
  const { openStudio } = useThemeEngine();
  return (
    <button
      type="button"
      data-testid="theme-studio-trigger"
      onClick={() => openStudio('themes')}
      aria-label="Open Theme Studio"
      title="Open Theme Studio"
      className="fixed bottom-4 left-4 z-[80] inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-[#081228]/90 px-3 py-2 text-xs font-bold text-cyan-200 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-cyan-300 hover:text-white cursor-pointer"
    >
      <Palette className="h-4 w-4 text-cyan-300" />
      <span className="hidden sm:inline">Theme Studio</span>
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
        <ThemeProvider>
          <GlobalThemeBackdrop />
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center bg-[#020612]">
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
        </ThemeProvider>
      </ErrorBoundary>
    );
  }

  if (isDataPlatform) {
    return (
      <ErrorBoundary fallbackTitle="Data Intelligence Workspace Error">
        <ThemeProvider>
          <GlobalThemeBackdrop />
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center bg-[#020612]">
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
        </ThemeProvider>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary fallbackTitle="Application Error">
      <SiteProvider>
        <ThemeProvider>
          <AppShell />
        </ThemeProvider>
      </SiteProvider>
    </ErrorBoundary>
  );
}
