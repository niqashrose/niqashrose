import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  GraduationCap,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { ScrollReveal } from './CinematicSectionBackdrop';

export function EcosystemPillarsSection() {
  const { config, navigate, reducedMotion } = useSite();
  const dt = config.designTheme;
  const animOn = dt.animations.enabled && !reducedMotion;

  const primaryBtnClass =
    dt.buttonStyle === 'gradient'
      ? 'twr-btn-gradient'
      : dt.buttonStyle === 'outline'
        ? 'twr-btn-outline'
        : 'twr-btn-primary';

  return (
    <div className="w-full px-3 sm:px-6 lg:px-8">
      <ScrollReveal>
        <div className="max-w-4xl">
          <p className="text-sm font-semibold tracking-widest text-sky-300 uppercase">
            Digital Ecosystem
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.65rem] leading-tight">
            <span className="twr-text-gradient">
              Three Integrated Pillars Built for Disciplined Crypto Traders
            </span>
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-300">
            Explore dedicated mobile intelligence, disciplined rule-based automation, and structured market education.
          </p>
        </div>
      </ScrollReveal>

      <div className="mt-12 grid gap-6 lg:grid-cols-12 items-stretch">
        {/* A. TRADE WITH ROSE SIGNALS APP — Glowing Electric Blue */}
        {config.publishSettings.showSignalsApp && (
          <ScrollReveal className="lg:col-span-7 flex" delay={0.05}>
            <motion.div
              whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
              className="group relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-blue-500/35 bg-gradient-to-br from-[#06112B] via-[#081A45] to-[#04091B] shadow-[0_22px_50px_-24px_rgba(37,99,235,0.55)]"
            >
              {/* Animated Electric Blue Top Glow Strip */}
              <div className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#06B6D4]" />

              <div className="relative z-10 p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between text-sm text-sky-200/90">
                  <span className="inline-flex items-center gap-2 font-semibold text-sky-300">
                    <Smartphone className="h-4 w-4 text-blue-400" />
                    01 · Mobile Signals Platform
                  </span>
                  <span className="font-mono-tabular">
                    {config.signalsApp.comingSoon ? 'Coming Soon' : `v${config.signalsApp.version}`}
                  </span>
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {config.signalsApp.title}
                </h3>
                <p className="text-base leading-relaxed text-slate-200/90 max-w-2xl">
                  {config.signalsApp.description}
                </p>

                <button
                  type="button"
                  onClick={() => navigate('/apps/signals')}
                  className={`${primaryBtnClass} inline-flex items-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold text-white cursor-pointer`}
                >
                  <span>Explore Signals App</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Trade With Rose Signals & Strategies App Showcase Video */}
              <div className="relative mt-2 overflow-hidden border-t border-blue-500/25 bg-[#03091B] p-4 sm:p-6">
                <div className="relative overflow-hidden rounded-xl border border-sky-400/35 bg-[#020714] shadow-[0_18px_42px_-16px_rgba(37,99,235,0.65)]">
                  <div className="relative aspect-[16/9] w-full overflow-hidden">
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
                    <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-lg border border-sky-400/30 bg-[#040B1E]/85 px-3 py-2 backdrop-blur-md">
                      <span className="font-display text-xs sm:text-sm font-bold tracking-wide text-white truncate">
                        Trade With Rose Signals &amp; Strategies App
                      </span>
                      <span className="shrink-0 font-mono-tabular text-[11px] font-semibold text-cyan-300">
                        Live App Preview
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </ScrollReveal>
        )}

        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* B. TRADE WITH ROSE TRADING BOT — Dark Blue + Neon Cyan */}
          {config.publishSettings.showTradingBot && (
            <ScrollReveal className="flex-1 flex" delay={0.12}>
              <motion.div
                whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
                className="group relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-[#030A1C] via-[#061830] to-[#020612] p-6 shadow-[0_20px_45px_-22px_rgba(6,182,212,0.45)]"
              >
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#06B6D4] via-[#38BDF8] to-[#2563EB]" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm text-cyan-200/90">
                    <span className="inline-flex items-center gap-2 font-semibold text-cyan-300">
                      <Bot className="h-4 w-4" />
                      02 · Automation Engine
                    </span>
                    <span className="font-mono-tabular">
                      {config.tradingBot.comingSoon ? 'Coming Soon' : `v${config.tradingBot.version}`}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {config.tradingBot.title}
                  </h3>
                  <p className="text-base leading-relaxed text-slate-300">
                    {config.tradingBot.description}
                  </p>
                </div>

                {/* Animated AI Bot PNG / Video Picture Showcase */}
                <div className="relative my-4 overflow-hidden rounded-xl border border-cyan-400/30 bg-[#020817] shadow-[0_12px_32px_-14px_rgba(6,182,212,0.55)]">
                  <div className="relative h-44 sm:h-48 w-full overflow-hidden">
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

                <div className="flex items-center justify-between border-t border-cyan-500/20 pt-3.5">
                  <span className="text-sm text-slate-400">Zero Withdrawal Keys · Kill Switch</span>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/trading-bot')}
                    className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    <span>View Bot App</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            </ScrollReveal>
          )}

          {/* C. TRADE WITH ROSE ACADEMY — Deep Navy + Light Blue + Subtle Violet */}
          {config.publishSettings.showAcademy && (
            <ScrollReveal className="flex-1 flex" delay={0.18}>
              <motion.div
                whileHover={animOn && dt.animations.hoverLift ? { y: -4 } : undefined}
                className="group relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-sky-400/35 bg-gradient-to-br from-[#07122D] via-[#0B1C47] to-[#110D2D] p-6 shadow-[0_20px_45px_-22px_rgba(124,58,237,0.45)]"
              >
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#2563EB] to-[#7C3AED]" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm text-sky-200/90">
                    <span className="inline-flex items-center gap-2 font-semibold text-sky-300">
                      <GraduationCap className="h-4 w-4 text-violet-300" />
                      03 · Education Platform
                    </span>
                    <span className="font-mono-tabular">{config.academy.courses.length} Core Tracks</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {config.academy.title}
                  </h3>
                  <p className="text-base leading-relaxed text-slate-300">
                    {config.academy.description}
                  </p>
                </div>

                {/* Animated Educational Curriculum Module Strip */}
                <div className="my-4 grid grid-cols-2 gap-2">
                  {config.academy.courses.slice(0, 4).map((course, idx) => (
                    <motion.div
                      key={course.id}
                      animate={
                        animOn
                          ? { opacity: [0.8, 1, 0.8] }
                          : undefined
                      }
                      transition={{ duration: 4, repeat: Infinity, delay: idx * 0.45 }}
                      className="rounded-lg border border-sky-400/20 bg-[#050E26]/80 px-3 py-2.5"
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

                <div className="flex items-center justify-between border-t border-sky-400/20 pt-3.5">
                  <span className="text-sm text-slate-400">Liquidity · FVG · Order Blocks</span>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/academy')}
                    className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-sky-300 hover:text-cyan-200 cursor-pointer"
                  >
                    <span>Open Academy</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            </ScrollReveal>
          )}
        </div>
      </div>
    </div>
  );
}
