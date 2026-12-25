import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Bot,
  BriefcaseBusiness,
  Check,
  GraduationCap,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { ScrollReveal } from './CinematicSectionBackdrop';
import {
  AppCardDownloadButton,
  Wave3DActionButton,
  useAndroidApkStatus,
} from './AndroidAppDownloadButton';
import { GENERATED_ASSETS } from '../types/cms';

export function EcosystemPillarsSection() {
  const { config, navigate, reducedMotion } = useSite();
  const dt = config.designTheme;
  const animOn = dt.animations.enabled && !reducedMotion;
  const apkStatus = useAndroidApkStatus();

  const studioFeatures = config.roseAiStudio?.features?.length
    ? config.roseAiStudio.features
    : [
        'AI Video Generation',
        'AI Image Generation',
        'AI Voice and Music Studio',
        'AI Voice Models',
        'Character and Animation Models',
        'AI Model Training and Management',
        'Save and Reuse AI Models',
      ];

  const businessFeatures = config.roseAiBusiness?.features?.length
    ? config.roseAiBusiness.features
    : [
        'Facebook and Instagram Management',
        'WhatsApp Business',
        'TikTok and Discord Integration',
        'Unified Inbox',
        'AI Customer Support and Replies',
        'Comments and Message Management',
        'AI Content and Post Creation',
        'Business Analytics',
        'Owner Approval and Automation Controls',
      ];

  const showStudio = config.publishSettings.showRoseAiStudio !== false;
  const showBusiness = config.publishSettings.showRoseAiBusiness !== false;

  return (
    <div className="w-full px-3.5 sm:px-6 lg:px-8">
      <ScrollReveal>
        <div className="max-w-4xl">
          <p className="text-xs sm:text-sm font-semibold tracking-widest text-sky-300 uppercase">
            Digital Ecosystem · Our Apps
          </p>
          <h2 className="mt-1 sm:mt-2 font-display text-2xl font-bold tracking-tight sm:text-4xl lg:text-[2.65rem] leading-tight">
            <span className="twr-text-gradient">
              Integrated Applications Built for Disciplined Crypto &amp; AI Creators
            </span>
          </h2>
          <p className="mt-2 sm:mt-3 text-sm sm:text-lg text-slate-300">
            Explore dedicated mobile intelligence, algorithmic automation, market education, and next-generation Rose AI creative and business apps.
          </p>
        </div>
      </ScrollReveal>

      <div className="mt-5 sm:mt-12 grid grid-cols-1 gap-3.5 sm:gap-6 lg:grid-cols-12 items-stretch">
        {/* A. TRADE WITH ROSE SIGNALS APP — Glowing Electric Blue */}
        {config.publishSettings.showSignalsApp && (
          <ScrollReveal className="lg:col-span-7 flex min-w-0 w-full" delay={0.05}>
            <div className="flex w-full min-w-0 flex-col gap-2.5 sm:gap-3">
              <motion.div
                whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
                className="group relative flex flex-1 w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-blue-500/35 bg-gradient-to-br from-[#06112B] via-[#081A45] to-[#04091B] shadow-[0_22px_50px_-24px_rgba(37,99,235,0.55)]"
              >
                {/* Animated Electric Blue Top Glow Strip */}
                <div className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#06B6D4]" />

                <div className="relative z-10 p-3.5 sm:p-8 space-y-2.5 sm:space-y-4">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-sky-200/90">
                    <span className="inline-flex items-center gap-1.5 sm:gap-2 font-semibold text-sky-300">
                      <Smartphone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-400" />
                      01 · Mobile Signals Platform
                    </span>
                    <span className="font-mono-tabular">
                      {config.signalsApp.comingSoon ? 'Coming Soon' : `v${config.signalsApp.version}`}
                    </span>
                  </div>

                  <h3 className="font-display text-xl sm:text-3xl font-bold text-white">
                    {config.signalsApp.title}
                  </h3>
                  <p className="text-sm sm:text-base leading-relaxed text-slate-200/90 max-w-2xl">
                    {config.signalsApp.description}
                  </p>

                  <Wave3DActionButton
                    label="Explore Android Application"
                    testId="ecosystem-explore-signals-btn"
                    onClick={() => navigate('/apps/signals')}
                  />
                </div>

                {/* Trade With Rose Signals & Strategies App Showcase Video */}
                <div className="relative mt-1 sm:mt-2 overflow-hidden border-t border-blue-500/25 bg-[#03091B] p-2.5 sm:p-6">
                  <div className="relative overflow-hidden rounded-lg sm:rounded-xl border border-sky-400/35 bg-[#020714] shadow-[0_18px_42px_-16px_rgba(37,99,235,0.65)]">
                    <div className="relative aspect-[16/9] max-h-44 sm:max-h-none w-full overflow-hidden">
                      <video
                        src="/assets/rose-signals-app-showcase.mp4?v=2"
                        poster="/assets/rose-signals-app-poster.jpg?v=2"
                        autoPlay
                        loop
                        muted
                        playsInline
                        disablePictureInPicture
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03091B]/85 via-transparent to-[#03091B]/20" />
                      {animOn && (
                        <motion.div
                          aria-hidden="true"
                          animate={{ y: ['-100%', '240%'] }}
                          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-sky-400/15 to-transparent"
                        />
                      )}
                      <div className="pointer-events-none absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3 flex items-center justify-between gap-2 rounded-lg border border-sky-400/30 bg-[#040B1E]/85 px-2.5 py-1.5 sm:px-3 sm:py-2 backdrop-blur-md">
                        <span className="font-display text-xs sm:text-sm font-bold tracking-wide text-white truncate">
                          Trade With Rose Signals &amp; Strategies App
                        </span>
                        <span className="shrink-0 font-mono-tabular text-[10px] sm:text-[11px] font-semibold text-cyan-300">
                          Live App Preview
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              <AppCardDownloadButton
                appId="signals"
                appName={config.signalsApp.title}
                apkUrl={config.signalsApp.androidApkUrl}
                comingSoon={config.signalsApp.comingSoon}
                apkEnabled={config.signalsApp.apkEnabled}
                fileSize={config.signalsApp.apkFileSize}
                apkStatus={apkStatus}
              />
            </div>
          </ScrollReveal>
        )}

        <div className="lg:col-span-5 flex min-w-0 w-full flex-col gap-3.5 sm:gap-6">
          {/* B. TRADE WITH ROSE TRADING BOT — Dark Blue + Neon Cyan */}
          {config.publishSettings.showTradingBot && (
            <ScrollReveal className="flex-1 flex min-w-0 w-full" delay={0.12}>
              <div className="flex w-full min-w-0 flex-col gap-2.5 sm:gap-3">
                <motion.div
                  whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
                  className="group relative flex flex-1 w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-[#030A1C] via-[#061830] to-[#020612] p-3.5 sm:p-6 shadow-[0_20px_45px_-22px_rgba(6,182,212,0.45)]"
                >
                  <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#06B6D4] via-[#38BDF8] to-[#2563EB]" />

                  <div className="space-y-2 sm:space-y-3">
                    <div className="flex items-center justify-between text-xs sm:text-sm text-cyan-200/90">
                      <span className="inline-flex items-center gap-1.5 sm:gap-2 font-semibold text-cyan-300">
                        <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        02 · Automation Engine
                      </span>
                      <span className="font-mono-tabular">
                        {config.tradingBot.comingSoon ? 'Coming Soon' : `v${config.tradingBot.version}`}
                      </span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                      {config.tradingBot.title}
                    </h3>
                    <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                      {config.tradingBot.description}
                    </p>
                  </div>

                  {/* Animated AI Bot PNG / Video Picture Showcase */}
                  <div className="relative my-2.5 sm:my-4 overflow-hidden rounded-xl border border-cyan-400/30 bg-[#020817] shadow-[0_12px_32px_-14px_rgba(6,182,212,0.55)]">
                    <div className="relative h-32 sm:h-48 w-full overflow-hidden">
                      <video
                        src="/assets/rose-bot-showcase.mp4"
                        poster="/assets/rose-bot-stage.jpg"
                        autoPlay
                        loop
                        muted
                        playsInline
                        disablePictureInPicture
                        className="h-full w-full object-cover"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030A1C] via-transparent to-[#030A1C]/25" />
                      {animOn && (
                        <motion.div
                          aria-hidden="true"
                          animate={{ y: ['-100%', '220%'] }}
                          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-cyan-400/15 to-transparent"
                        />
                      )}
                    </div>
                  </div>

                  {/* Animated Glowing Digital Automation Connections */}
                  <div className="mb-4 rounded-xl border border-cyan-500/20 bg-[#030C1E]/90 p-3.5">
                    <div className="flex items-center justify-between text-xs font-mono-tabular text-cyan-200">
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
                        Non-Custodial API
                      </span>
                      <span className="text-sky-300">Drawdown Guardrail</span>
                    </div>
                    <div className="mt-3 relative flex items-center justify-between">
                      <div className="h-px flex-1 bg-cyan-500/30 relative overflow-hidden">
                        {animOn && (
                          <motion.div
                            animate={{ x: ['-100%', '200%'] }}
                            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
                            className="h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-300 to-transparent"
                          />
                        )}
                      </div>
                      <span className="mx-2 font-mono-tabular text-xs text-cyan-300">
                        Rule Engine
                      </span>
                      <div className="h-px flex-1 bg-sky-500/30 relative overflow-hidden">
                        {animOn && (
                          <motion.div
                            animate={{ x: ['-100%', '200%'] }}
                            transition={{ duration: 2.2, repeat: Infinity, delay: 0.9, ease: 'linear' }}
                            className="h-full w-1/3 bg-gradient-to-r from-transparent via-sky-300 to-transparent"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-cyan-500/20 pt-3.5">
                    <span className="text-sm text-slate-400 min-w-0 truncate">Zero Withdrawal Keys · Kill Switch</span>
                    <button
                      type="button"
                      onClick={() => navigate('/apps/trading-bot')}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-sm sm:text-base font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      <span>View Bot App</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" />
                    </button>
                  </div>
                </motion.div>

                <AppCardDownloadButton
                  appId="trading-bot"
                  appName={config.tradingBot.title}
                  apkUrl={config.tradingBot.androidUrl}
                  comingSoon={config.tradingBot.comingSoon}
                  apkEnabled={config.tradingBot.apkEnabled}
                  fileSize={config.tradingBot.apkFileSize}
                  apkStatus={apkStatus}
                />
              </div>
            </ScrollReveal>
          )}

          {/* C. TRADE WITH ROSE ACADEMY — Deep Navy + Light Blue + Subtle Violet */}
          {config.publishSettings.showAcademy && (
            <ScrollReveal className="flex-1 flex min-w-0 w-full" delay={0.18}>
              <div className="flex w-full min-w-0 flex-col gap-2.5 sm:gap-3">
                <motion.div
                  whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
                  className="group relative flex flex-1 w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-sky-400/35 bg-gradient-to-br from-[#07122D] via-[#0B1C47] to-[#110D2D] p-3.5 sm:p-6 shadow-[0_20px_45px_-22px_rgba(124,58,237,0.45)]"
                >
                  <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#2563EB] to-[#7C3AED]" />

                  <div className="space-y-2 sm:space-y-3">
                    <div className="flex items-center justify-between text-xs sm:text-sm text-sky-200/90">
                      <span className="inline-flex items-center gap-1.5 sm:gap-2 font-semibold text-sky-300">
                        <GraduationCap className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-violet-300" />
                        03 · Education Platform
                      </span>
                      <span className="font-mono-tabular">{config.academy.courses.length} Core Tracks</span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                      {config.academy.title}
                    </h3>
                    <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                      {config.academy.description}
                    </p>
                  </div>

                  {/* Animated Educational Curriculum Module Strip */}
                  <div className="my-2.5 sm:my-4 grid grid-cols-2 gap-1.5 sm:gap-2">
                    {config.academy.courses.slice(0, 4).map((course, idx) => (
                      <motion.div
                        key={course.id}
                        animate={
                          animOn
                            ? { opacity: [0.8, 1, 0.8] }
                            : undefined
                        }
                        transition={{ duration: 4, repeat: Infinity, delay: idx * 0.45 }}
                        className="rounded-lg border border-sky-400/20 bg-[#050E26]/80 px-2.5 py-2 sm:px-3 sm:py-2.5"
                      >
                        <div className="text-xs font-medium text-sky-300 truncate">
                          {course.level}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-white truncate">
                          {course.title.replace(/^\d+\.\s*/, '')}
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-sky-400/20 pt-3.5">
                    <span className="text-sm text-slate-400 min-w-0 truncate">Liquidity · FVG · Order Blocks</span>
                    <button
                      type="button"
                      onClick={() => navigate('/apps/academy')}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-sm sm:text-base font-semibold text-sky-300 hover:text-cyan-200 cursor-pointer"
                    >
                      <span>Open Academy</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" />
                    </button>
                  </div>
                </motion.div>

                <AppCardDownloadButton
                  appId="academy"
                  appName={config.academy.title}
                  apkUrl={config.academy.androidApkUrl || config.academy.appUrl}
                  comingSoon={config.academy.comingSoon}
                  apkEnabled={config.academy.apkEnabled}
                  fileSize={config.academy.apkFileSize}
                  apkStatus={apkStatus}
                />
              </div>
            </ScrollReveal>
          )}
        </div>
      </div>

      {/* D & E. ROSE AI STUDIO & ROSE AI BUSINESS MANAGER */}
      {(showStudio || showBusiness) && (
        <div className="mt-4 sm:mt-8 grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2 items-stretch">
          {/* 04. ROSE AI STUDIO — Obsidian Indigo + Rose Magenta / Gold */}
          {showStudio && (
            <ScrollReveal className="flex min-w-0 w-full" delay={0.22}>
              <div
                data-testid="app-card-rose-ai-studio"
                className="flex w-full min-w-0 flex-col gap-2.5 sm:gap-3"
              >
                <motion.div
                  whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
                  className="group relative flex flex-1 w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-rose-400/35 bg-gradient-to-br from-[#120722] via-[#1C0B36] to-[#080614] shadow-[0_22px_50px_-24px_rgba(236,72,153,0.48)]"
                >
                  <div className="h-[2px] w-full bg-gradient-to-r from-[#EC4899] via-[#F59E0B] to-[#8B5CF6]" />

                  <div className="relative z-10 p-3.5 sm:p-7 space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm text-rose-200/90">
                      <span className="inline-flex items-center gap-1.5 sm:gap-2 font-semibold text-rose-300">
                        <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-300 shrink-0" />
                        <span>04 · AI Creative Suite</span>
                      </span>
                      <span className="font-mono-tabular text-rose-200/80">
                        {config.roseAiStudio.comingSoon
                          ? 'Coming Soon'
                          : `v${config.roseAiStudio.version}`}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-display text-xl sm:text-2xl lg:text-[1.75rem] font-bold text-white">
                        {config.roseAiStudio.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold tracking-wide text-amber-300">
                        {config.roseAiStudio.subtitle}
                      </p>
                    </div>

                    {/* 3D AI Robot Creative Studio Showcase */}
                    <div className="relative overflow-hidden rounded-lg sm:rounded-xl border border-rose-400/30 bg-[#0A0516] shadow-[0_14px_34px_-16px_rgba(236,72,153,0.55)]">
                      <div className="relative h-40 sm:h-56 w-full overflow-hidden bg-gradient-to-br from-[#19092D] via-[#260D3D] to-[#0B0617]">
                        <img
                          src={config.roseAiStudio.showcaseImageUrl || GENERATED_ASSETS.roseAiStudioRobot}
                          alt="Rose AI Studio 3D Robot Character & Multimodal Creation Suite"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120722]/90 via-transparent to-[#120722]/20" />
                        {animOn && (
                          <motion.div
                            aria-hidden="true"
                            animate={{ y: ['-100%', '230%'] }}
                            transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut' }}
                            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-rose-400/15 to-transparent"
                          />
                        )}
                        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 rounded-lg border border-rose-400/25 bg-[#120722]/85 px-2.5 py-1.5 backdrop-blur-md">
                          <span className="text-[11px] sm:text-xs font-semibold text-white truncate">
                            Multimodal Video · Voice · Model Lab
                          </span>
                          <span className="shrink-0 font-mono-tabular text-[10px] sm:text-[11px] font-semibold text-amber-300">
                            Model Studio
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                      {config.roseAiStudio.description}
                    </p>

                    {/* Compact Capabilities Matrix */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                      {studioFeatures.map((feature) => (
                        <div
                          key={feature}
                          className="flex items-center gap-2 rounded-lg border border-rose-400/20 bg-[#17092B]/80 px-2.5 py-1.5 sm:py-2"
                        >
                          <Check className="h-3.5 w-3.5 text-rose-300 shrink-0" />
                          <span className="text-xs sm:text-[13px] font-medium text-slate-100 leading-snug">
                            {feature}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2 border-t border-rose-400/20 bg-[#0D051A]/65 px-3.5 py-3 sm:px-7 sm:py-3.5">
                    <span className="text-xs sm:text-sm text-slate-400 min-w-0 truncate">
                      Video · Voice · Reusable Models
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/apps/rose-ai-studio')}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-xs sm:text-sm font-semibold text-rose-300 hover:text-amber-300 cursor-pointer"
                    >
                      <span>Explore Studio App</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" />
                    </button>
                  </div>
                </motion.div>

                <AppCardDownloadButton
                  appId="rose-ai-studio"
                  appName={config.roseAiStudio.title}
                  apkUrl={config.roseAiStudio.androidApkUrl}
                  comingSoon={config.roseAiStudio.comingSoon}
                  apkEnabled={config.roseAiStudio.apkEnabled}
                  fileSize={config.roseAiStudio.apkFileSize}
                  apkStatus={apkStatus}
                />
              </div>
            </ScrollReveal>
          )}

          {/* 05. ROSE AI BUSINESS MANAGER — Obsidian Slate + Emerald / Gold */}
          {showBusiness && (
            <ScrollReveal className="flex min-w-0 w-full" delay={0.28}>
              <div
                data-testid="app-card-rose-ai-business"
                className="flex w-full min-w-0 flex-col gap-2.5 sm:gap-3"
              >
                <motion.div
                  whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
                  className="group relative flex flex-1 w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#03131A] via-[#06222B] to-[#020912] shadow-[0_22px_50px_-24px_rgba(16,185,129,0.45)]"
                >
                  <div className="h-[2px] w-full bg-gradient-to-r from-[#10B981] via-[#06B6D4] to-[#F59E0B]" />

                  <div className="relative z-10 p-3.5 sm:p-7 space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm text-emerald-200/90">
                      <span className="inline-flex items-center gap-1.5 sm:gap-2 font-semibold text-emerald-300">
                        <BriefcaseBusiness className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-300 shrink-0" />
                        <span>05 · AI Business Suite</span>
                      </span>
                      <span className="font-mono-tabular text-emerald-200/80">
                        {config.roseAiBusiness.comingSoon
                          ? 'Coming Soon'
                          : `v${config.roseAiBusiness.version}`}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-display text-xl sm:text-2xl lg:text-[1.75rem] font-bold text-white">
                        {config.roseAiBusiness.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold tracking-wide text-emerald-300">
                        {config.roseAiBusiness.subtitle}
                      </p>
                    </div>

                    {/* 3D AI Business Executive Robot Showcase */}
                    <div className="relative overflow-hidden rounded-lg sm:rounded-xl border border-emerald-400/30 bg-[#031017] shadow-[0_14px_34px_-16px_rgba(16,185,129,0.5)]">
                      <div className="relative h-40 sm:h-56 w-full overflow-hidden bg-gradient-to-br from-[#041820] via-[#072B36] to-[#020A12]">
                        <img
                          src={config.roseAiBusiness.showcaseImageUrl || GENERATED_ASSETS.roseAiBusinessRobot}
                          alt="Rose AI Business Manager 3D Executive Robot & Omnichannel Inbox"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03131A]/90 via-transparent to-[#03131A]/20" />
                        {animOn && (
                          <motion.div
                            aria-hidden="true"
                            animate={{ y: ['-100%', '230%'] }}
                            transition={{ duration: 5.2, repeat: Infinity, delay: 0.6, ease: 'easeInOut' }}
                            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-emerald-400/15 to-transparent"
                          />
                        )}
                        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 rounded-lg border border-emerald-400/25 bg-[#03131A]/85 px-2.5 py-1.5 backdrop-blur-md">
                          <span className="text-[11px] sm:text-xs font-semibold text-white truncate">
                            Meta · WhatsApp · TikTok · Discord
                          </span>
                          <span className="shrink-0 font-mono-tabular text-[10px] sm:text-[11px] font-semibold text-emerald-300">
                            Unified Inbox
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                      {config.roseAiBusiness.description}
                    </p>

                    {/* Compact Capabilities Matrix */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                      {businessFeatures.map((feature) => (
                        <div
                          key={feature}
                          className="flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-[#051B24]/85 px-2.5 py-1.5 sm:py-2"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                          <span className="text-xs sm:text-[13px] font-medium text-slate-100 leading-snug">
                            {feature}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2 border-t border-emerald-400/20 bg-[#020D14]/70 px-3.5 py-3 sm:px-7 sm:py-3.5">
                    <span className="text-xs sm:text-sm text-slate-400 min-w-0 truncate">
                      AI Replies · Analytics · Owner Approval
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/apps/rose-ai-business')}
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-300 hover:text-cyan-200 cursor-pointer"
                    >
                      <span>Explore Business App</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" />
                    </button>
                  </div>
                </motion.div>

                <AppCardDownloadButton
                  appId="rose-ai-business"
                  appName={config.roseAiBusiness.title}
                  apkUrl={config.roseAiBusiness.androidApkUrl}
                  comingSoon={config.roseAiBusiness.comingSoon}
                  apkEnabled={config.roseAiBusiness.apkEnabled}
                  fileSize={config.roseAiBusiness.apkFileSize}
                  apkStatus={apkStatus}
                />
              </div>
            </ScrollReveal>
          )}
        </div>
      )}
    </div>
  );
}
