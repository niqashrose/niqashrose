import { motion } from 'motion/react';
import { useSite } from '../context/SiteContext';
import { CinematicSectionBackdrop, ScrollReveal } from './CinematicSectionBackdrop';
import { FooterSocialRow } from './SocialBrandIcons';

export function Footer() {
  const { navigate, config, reducedMotion, toggleReducedMotion } = useSite();
  const animOn = config.designTheme.animations.enabled && !reducedMotion;

  return (
    <footer className="relative overflow-hidden border-t border-cyan-500/20 bg-[#010309]">
      <CinematicSectionBackdrop variant="footer" homeSectionVideo={null} />

      <div className="relative z-10 w-full px-4 pt-8 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-10 lg:px-8 lg:py-14">
        <ScrollReveal>
          <div className="grid gap-5 sm:gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="space-y-4 lg:col-span-4">
              <div className="flex items-center gap-2.5">
                {config.logoUrl ? (
                  <img
                    src={config.logoUrl}
                    alt={config.brandName}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded object-cover"
                  />
                ) : (
                  <motion.svg
                    viewBox="0 0 28 28"
                    className="h-7 w-7 shrink-0"
                    animate={animOn ? { rotate: [0, 360] } : undefined}
                    transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="twrFooterLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#38BDF8" />
                        <stop offset="50%" stopColor="#2563EB" />
                        <stop offset="100%" stopColor="#7C3AED" />
                      </linearGradient>
                    </defs>
                    <polygon
                      points="14,2 25,9 21,23 7,23 3,9"
                      fill="url(#twrFooterLogoGrad)"
                      fillOpacity="0.2"
                      stroke="url(#twrFooterLogoGrad)"
                      strokeWidth="1.8"
                    />
                    <polygon points="14,6 20,14 14,21 8,14" fill="url(#twrFooterLogoGrad)" />
                  </motion.svg>
                )}
                <span className="twr-text-gradient font-display text-2xl font-bold tracking-wider">
                  {config.brandName}
                </span>
              </div>
              <p className="text-base leading-relaxed text-slate-300">
                {config.footer.tagline}
              </p>
              <p className="text-sm text-slate-400">
                {config.contact.supportEmail} · {config.contact.regionLabel}
              </p>
            </div>

            {/* Applications Links */}
            <div className="space-y-3 lg:col-span-2">
              <h3 className="text-base font-semibold text-sky-300">Applications</h3>
              <ul className="space-y-2.5 text-base text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/signals')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Signals App
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/trading-bot')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Trading Bot App
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/academy')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Academy App
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/rose-ai-studio')}
                    className="hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    Rose AI Studio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/rose-ai-business')}
                    className="hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    Rose AI Business Manager
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/market')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Live Crypto Market
                  </button>
                </li>
              </ul>
            </div>

            {/* Academy & Navigation Links */}
            <div className="space-y-3 lg:col-span-3">
              <h3 className="text-base font-semibold text-sky-300">Academy & Navigation</h3>
              <ul className="space-y-2.5 text-base text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/apps/academy')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer text-left"
                  >
                    Market Structure & Liquidity Curriculum
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/intelligence')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer text-left"
                  >
                    Trading Intelligence & AI Analyzer
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/videos')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Cinematic Video Library
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/about')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    About {config.brandName}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Contact & Support
                  </button>
                </li>
              </ul>
            </div>

            {/* Global Social Media & Legal */}
            <div className="space-y-3 lg:col-span-3">
              <h3 className="text-base font-semibold text-sky-300">Global Channels & Legal</h3>
              <FooterSocialRow />
              <div className="flex flex-wrap gap-x-3 sm:gap-x-4 gap-y-1 pt-1.5 text-xs sm:text-sm text-slate-400">
                <button
                  type="button"
                  onClick={() => navigate('/legal')}
                  className="hover:text-white cursor-pointer"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/legal')}
                  className="hover:text-white cursor-pointer"
                >
                  Terms & Conditions
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/legal')}
                  className="hover:text-white cursor-pointer"
                >
                  Risk Disclaimer
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-10 border-t border-cyan-500/15 pt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-slate-400 max-w-5xl">
            Risk Disclosure: {config.legal.riskDisclaimer}
          </p>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
            {config.footer.showReducedMotionToggle && (
              <button
                type="button"
                onClick={toggleReducedMotion}
                className="rounded-lg border border-cyan-500/30 bg-[#061129]/80 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:border-cyan-400 hover:text-white whitespace-nowrap cursor-pointer"
              >
                Motion: {reducedMotion ? 'Reduced' : 'Standard'}
              </button>
            )}
            <span className="text-xs sm:text-sm text-slate-400 sm:whitespace-nowrap">
              © {new Date().getFullYear()} {config.footer.copyrightText || config.brandName}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
