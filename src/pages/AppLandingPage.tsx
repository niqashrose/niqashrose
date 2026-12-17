import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { AppShowcase3D, type ShowcaseAppId } from '../components/three/AppShowcase3D';
import { ErrorBoundary } from '../components/ErrorBoundary';

export function AppLandingPage({ appId }: { appId: ShowcaseAppId }) {
  const { config, reducedMotion, navigate, trackAppDownloadClick } = useSite();
  const [copied, setCopied] = useState(false);

  const appData =
    appId === 'signals'
      ? {
          eyebrow: 'Official Mobile Signals Platform',
          title: config.signalsApp.title,
          subtitle: config.signalsApp.subtitle,
          description: config.signalsApp.description,
          apkUrl: config.signalsApp.androidApkUrl,
          iosUrl: config.signalsApp.iosAppUrl,
          webUrl: '',
          demoVideoUrl: config.signalsApp.demoVideoUrl,
          backgroundVideoUrl: config.signalsApp.backgroundVideoUrl,
          showcaseImageUrl: config.signalsApp.showcaseImageUrl,
          screenshots: config.signalsApp.screenshots,
          comingSoon: config.signalsApp.comingSoon,
          apkEnabled: config.signalsApp.apkEnabled,
          version: config.signalsApp.version,
          releaseDate: config.signalsApp.releaseDate,
          releaseNotes: config.signalsApp.releaseNotes,
          minAndroidVersion: config.signalsApp.minAndroidVersion,
          apkFilename: config.signalsApp.apkFilename,
          apkFileSize: config.signalsApp.apkFileSize,
          canonicalSlug: config.signalsApp.canonicalSlug || '/apps/signals',
          features: config.signalsApp.features,
          installSteps: config.signalsApp.installSteps,
          riskNotice: '',
          courses: [],
        }
      : appId === 'trading-bot'
        ? {
            eyebrow: 'Algorithmic Automation & Risk Guardrails',
            title: config.tradingBot.title,
            subtitle: config.tradingBot.subtitle,
            description: config.tradingBot.description,
            apkUrl: config.tradingBot.androidUrl,
            iosUrl: config.tradingBot.iosUrl,
            webUrl: config.tradingBot.webAppUrl,
            demoVideoUrl: config.tradingBot.demoVideoUrl,
            backgroundVideoUrl: config.tradingBot.backgroundVideoUrl,
            showcaseImageUrl: config.tradingBot.showcaseImageUrl,
            screenshots: config.tradingBot.screenshots,
            comingSoon: config.tradingBot.comingSoon,
            apkEnabled: config.tradingBot.apkEnabled,
            version: config.tradingBot.version,
            releaseDate: config.tradingBot.releaseDate,
            releaseNotes: config.tradingBot.releaseNotes,
            minAndroidVersion: config.tradingBot.minAndroidVersion,
            apkFilename: config.tradingBot.apkFilename,
            apkFileSize: config.tradingBot.apkFileSize,
            canonicalSlug: config.tradingBot.canonicalSlug || '/apps/trading-bot',
            features: config.tradingBot.capabilities,
            installSteps: config.tradingBot.installSteps,
            riskNotice: config.tradingBot.riskNotice,
            courses: [],
          }
        : {
            eyebrow: 'Structured Cryptocurrency Education Suite',
            title: config.academy.title,
            subtitle: config.academy.subtitle,
            description: config.academy.description,
            apkUrl: config.academy.androidApkUrl || config.academy.appUrl,
            iosUrl: config.academy.iosAppUrl,
            webUrl: config.academy.platformUrl,
            demoVideoUrl: config.academy.demoVideoUrl,
            backgroundVideoUrl: config.academy.backgroundVideoUrl,
            showcaseImageUrl: config.academy.showcaseImageUrl,
            screenshots: config.academy.screenshots,
            comingSoon: config.academy.comingSoon,
            apkEnabled: config.academy.apkEnabled,
            version: config.academy.version,
            releaseDate: config.academy.releaseDate,
            releaseNotes: config.academy.releaseNotes,
            minAndroidVersion: config.academy.minAndroidVersion,
            apkFilename: config.academy.apkFilename,
            apkFileSize: config.academy.apkFileSize,
            canonicalSlug: config.academy.canonicalSlug || '/apps/academy',
            features: config.academy.features,
            installSteps: config.academy.installSteps,
            riskNotice: '',
            courses: config.academy.courses,
          };

  const rawApkUrl = (appData.apkUrl || '').trim();
  const isExternalApkUrl = /^https?:\/\//i.test(rawApkUrl);
  const isLocalApkUrl = rawApkUrl.startsWith('/uploads/');
  const canDownloadApk = Boolean(
    !appData.comingSoon && appData.apkEnabled && (isExternalApkUrl || isLocalApkUrl),
  );
  const officialDownloadHref = `/api/download/apk/${appId}`;
  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${appData.canonicalSlug}` : appData.canonicalSlug;
  const shareText = `${appData.title} — ${appData.subtitle}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="min-h-screen">
      {/* FULL-SCREEN CINEMATIC LANDING HERO */}
      <section className="relative overflow-hidden border-b border-slate-800/80 py-14 sm:py-20">
        {appData.backgroundVideoUrl ? (
          <div className="absolute inset-0">
            <video
              src={appData.backgroundVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              poster={appData.showcaseImageUrl}
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#030712]/80 via-[#030712]/70 to-[#030712]" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-futuristic-mesh opacity-95" aria-hidden="true" />
        )}

        <div className="relative z-10 w-full px-3 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            {/* Left Copy & Official Downloads */}
            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-3 text-sm font-mono-tabular">
                <span className="font-semibold uppercase tracking-widest text-cyan-300">
                  {appData.eyebrow}
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-300">v{appData.version || '1.0.0'}</span>
                {appData.apkFileSize && (
                  <>
                    <span className="text-slate-600">•</span>
                    <span className="text-slate-300">{appData.apkFileSize}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                {appData.title}
              </h1>

              <p className="text-lg sm:text-xl font-medium text-cyan-200">{appData.subtitle}</p>
              <p className="text-base sm:text-lg leading-relaxed text-slate-300">
                {appData.description}
              </p>

              {/* Primary Download Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {canDownloadApk ? (
                  <a
                    href={officialDownloadHref}
                    target={isExternalApkUrl ? '_blank' : undefined}
                    rel={isExternalApkUrl ? 'noopener noreferrer' : undefined}
                    onClick={() => trackAppDownloadClick(appId)}
                    className="twr-btn-primary inline-flex min-h-[48px] items-center gap-2.5 px-6 py-3 text-sm sm:text-base font-semibold text-white shadow-lg cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Android APK</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="twr-radius inline-flex min-h-[48px] items-center gap-2.5 border border-slate-700 bg-slate-900/90 px-6 py-3 text-sm sm:text-base font-semibold text-slate-300 cursor-not-allowed"
                  >
                    <Smartphone className="h-4 w-4 text-cyan-300" />
                    <span>
                      {appData.comingSoon
                        ? 'Android APK · Coming Soon'
                        : !appData.apkEnabled
                          ? 'APK Downloads Paused'
                          : 'Android APK Pending Release'}
                    </span>
                  </button>
                )}

                {appData.iosUrl ? (
                  <a
                    href={appData.iosUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackAppDownloadClick(appId)}
                    className="twr-radius inline-flex min-h-[48px] items-center gap-2 border border-slate-700 bg-[#0A1328] px-5 py-3 text-sm sm:text-base font-semibold text-white hover:border-cyan-400/60"
                  >
                    <span>iOS App Store</span>
                    <ExternalLink className="h-4 w-4 text-cyan-300" />
                  </a>
                ) : (
                  <span className="twr-radius inline-flex min-h-[48px] items-center gap-2 border border-slate-800 bg-[#070E20] px-5 py-3 text-sm sm:text-base font-medium text-slate-400">
                    iOS App Store · Coming Soon
                  </span>
                )}

                {appData.webUrl && (
                  <a
                    href={appData.webUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackAppDownloadClick(appId)}
                    className="twr-radius inline-flex min-h-[48px] items-center gap-2 border border-blue-500/40 bg-blue-600/15 px-5 py-3 text-sm sm:text-base font-semibold text-cyan-200 hover:bg-blue-600/25"
                  >
                    <span>Open Web Portal</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>

              {/* Android Official-Source Verification Notice */}
              <div className="twr-radius border border-slate-800 bg-[#081024]/85 p-4 text-sm leading-relaxed text-slate-300 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white">Official Source Verification:</span> Only install Trade
                  With Rose APK packages directly from this official verified domain ({appData.canonicalSlug}). Minimum{' '}
                  <span className="text-cyan-200 font-medium">{appData.minAndroidVersion}</span>.
                </div>
              </div>

              {/* Social Sharing Bar */}
              <div className="pt-2 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
                  <Share2 className="h-4 w-4 text-cyan-300" />
                  <span>Share Official App Page</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="twr-radius border border-slate-800 bg-[#0A1328] px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-cyan-400/50"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="twr-radius border border-slate-800 bg-[#0A1328] px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-cyan-400/50"
                  >
                    Telegram
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="twr-radius border border-slate-800 bg-[#0A1328] px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-cyan-400/50"
                  >
                    X / Twitter
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="twr-radius border border-slate-800 bg-[#0A1328] px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-cyan-400/50"
                  >
                    Facebook
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="twr-radius inline-flex items-center gap-1.5 border border-slate-800 bg-[#0A1328] px-3.5 py-2 text-sm font-medium text-cyan-300 hover:border-cyan-400/50 cursor-pointer"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? 'Link Copied' : 'Copy Official URL'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Interactive 3D Smartphone Showcase */}
            <div className="lg:col-span-6">
              <ErrorBoundary
                silentFallback={
                  <div className="relative h-[420px] sm:h-[480px] overflow-hidden rounded-3xl border border-slate-800 bg-[#071124]">
                    <img
                      src={appData.showcaseImageUrl}
                      alt={`Trade With Rose ${appId} preview`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                }
              >
                <AppShowcase3D
                  appId={appId}
                  version={appData.version}
                  fallbackImageUrl={appData.showcaseImageUrl}
                  reducedMotion={reducedMotion}
                />
              </ErrorBoundary>
            </div>
          </div>
        </div>
      </section>

      {/* RISK NOTICE BANNER (TRADING BOT) */}
      {appData.riskNotice && (
        <section className="border-b border-slate-800/80 bg-[#060C1C]">
          <div className="w-full px-3 py-5 sm:px-6 lg:px-8 flex items-start gap-3 text-base text-amber-100/90">
            <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <span className="font-semibold text-white">Risk Disclosure: </span>
              {appData.riskNotice}
            </p>
          </div>
        </section>
      )}

      {/* VERSION INFO, CHANGELOG & INSTALLATION */}
      <section className="twr-section-spacing border-b border-slate-800/80 bg-[#040917]">
        <div className="w-full px-3 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12">
          {/* Core Features */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                Core Capabilities
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
                Engineered for Mobile & Institutional Clarity
              </h2>
            </div>

            <div className="grid gap-3.5">
              {appData.features.map((feat) => (
                <div
                  key={feat}
                  className="twr-card p-4 sm:p-5 flex items-start gap-3"
                >
                  <CheckCircle2 className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5" />
                  <p className="text-base leading-relaxed text-slate-200">{feat}</p>
                </div>
              ))}
            </div>

            {/* Installation Instructions */}
            <div className="pt-4 space-y-4">
              <h3 className="font-display text-2xl font-bold text-white">
                Android Installation Guide
              </h3>
              <ol className="space-y-3">
                {appData.installSteps.map((step, index) => (
                  <li key={step} className="twr-card p-4 sm:p-5 flex items-start gap-3.5">
                    <span className="font-mono-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 border border-blue-500/30 text-sm font-bold text-cyan-300">
                      0{index + 1}
                    </span>
                    <span className="text-base leading-relaxed text-slate-300">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Release Info & Changelog Card */}
          <div className="lg:col-span-5 space-y-6">
            <div className="twr-card p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wider text-cyan-300">
                    Release Metadata
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    Version {appData.version || '1.0.0'}
                  </h3>
                </div>
                <Calendar className="h-5 w-5 text-cyan-300" />
              </div>

              <dl className="grid grid-cols-2 gap-4 text-base">
                <div>
                  <dt className="text-sm text-slate-400">Release Date</dt>
                  <dd className="mt-1 font-mono-tabular font-medium text-white">
                    {appData.releaseDate || 'Scheduled'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-400">Min Android</dt>
                  <dd className="mt-1 font-medium text-white">
                    {appData.minAndroidVersion}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-400">APK Package</dt>
                  <dd className="mt-1 font-mono-tabular text-sm text-cyan-300 truncate">
                    {appData.apkFilename || `${appId}.apk`}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-400">Package Size</dt>
                  <dd className="mt-1 font-mono-tabular font-medium text-white">
                    {appData.apkFileSize || (canDownloadApk ? 'Verified Build' : 'Pending Upload')}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-slate-800 pt-4 space-y-2">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Update Release Notes
                </h4>
                <p className="text-base leading-relaxed text-slate-300 whitespace-pre-line">
                  {appData.releaseNotes || 'Initial Trade With Rose architecture release.'}
                </p>
              </div>
            </div>

            {/* Optional Demo Video */}
            {appData.demoVideoUrl && (
              <div className="twr-card overflow-hidden">
                <div className="border-b border-slate-800 px-5 py-3 text-sm font-semibold uppercase tracking-wider text-cyan-300">
                  Official App Walkthrough
                </div>
                <video
                  src={appData.demoVideoUrl}
                  controls
                  playsInline
                  poster={appData.showcaseImageUrl}
                  className="w-full aspect-video bg-black"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SCREENSHOTS GALLERY */}
      {appData.screenshots && appData.screenshots.length > 0 && (
        <section className="twr-section-spacing border-b border-slate-800/80 bg-[#030712]">
          <div className="w-full px-3 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                  Interface Gallery
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
                  Application Visual Showcase
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/market')}
                className="inline-flex items-center gap-2 text-base font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <span>Open Live Crypto Market</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {appData.screenshots.map((shotUrl, idx) => (
                <div key={`${shotUrl}-${idx}`} className="twr-card overflow-hidden">
                  <img
                    src={shotUrl}
                    alt={`${appData.title} screenshot ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-64 w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ACADEMY CURRICULUM TRACKS (WHEN ACADEMY APP) */}
      {appId === 'academy' && appData.courses.length > 0 && (
        <section className="twr-section-spacing bg-[#050B18]">
          <div className="w-full px-3 sm:px-6 lg:px-8 space-y-8">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">
                Structured Curriculum
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
                Academy Learning Tracks
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {appData.courses.map((course) => (
                <div key={course.id} className="twr-card p-6 space-y-4">
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
                      <Layers className="h-4 w-4" />
                      {course.level}
                    </span>
                    <span className="font-mono-tabular">{course.duration}</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">{course.title}</h3>
                  <p className="text-base leading-relaxed text-slate-300">{course.summary}</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {course.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md border border-slate-800 bg-[#060D1E] px-3 py-1.5 text-sm text-slate-300"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
