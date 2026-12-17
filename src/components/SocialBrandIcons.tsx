import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export type SocialPlatformKey =
  | 'telegram'
  | 'discord'
  | 'youtube'
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'whatsapp'
  | 'twitter';

export interface SocialPlatformMeta {
  key: SocialPlatformKey;
  name: string;
  desc: string;
  accentHex: string;
  secondaryHex: string;
  glowRgba: string;
  badgeGradient: string;
}

export const SOCIAL_PLATFORMS: SocialPlatformMeta[] = [
  {
    key: 'telegram',
    name: 'Telegram',
    desc: 'Instant market setups & briefings',
    accentHex: '#26A5E4',
    secondaryHex: '#38BDF8',
    glowRgba: 'rgba(38, 165, 228, 0.35)',
    badgeGradient: 'from-[#26A5E4] to-[#0284C7]',
  },
  {
    key: 'discord',
    name: 'Discord',
    desc: 'Trading rooms & live chart reviews',
    accentHex: '#5865F2',
    secondaryHex: '#818CF8',
    glowRgba: 'rgba(88, 101, 242, 0.35)',
    badgeGradient: 'from-[#5865F2] to-[#7C3AED]',
  },
  {
    key: 'youtube',
    name: 'YouTube',
    desc: 'Full video breakdowns & tutorials',
    accentHex: '#FF2038',
    secondaryHex: '#FB7185',
    glowRgba: 'rgba(255, 32, 56, 0.32)',
    badgeGradient: 'from-[#FF0000] to-[#DC2626]',
  },
  {
    key: 'instagram',
    name: 'Instagram',
    desc: 'Visual recaps & daily insights',
    accentHex: '#E4405F',
    secondaryHex: '#F59E0B',
    glowRgba: 'rgba(228, 64, 95, 0.32)',
    badgeGradient: 'from-[#833AB4] via-[#E4405F] to-[#F77737]',
  },
  {
    key: 'facebook',
    name: 'Facebook',
    desc: 'International community announcements',
    accentHex: '#1877F2',
    secondaryHex: '#60A5FA',
    glowRgba: 'rgba(24, 119, 242, 0.35)',
    badgeGradient: 'from-[#1877F2] to-[#2563EB]',
  },
  {
    key: 'tiktok',
    name: 'TikTok',
    desc: 'Short-form crypto concept reels',
    accentHex: '#00F2EA',
    secondaryHex: '#FF0050',
    glowRgba: 'rgba(0, 242, 234, 0.32)',
    badgeGradient: 'from-[#00F2EA] via-[#2563EB] to-[#FF0050]',
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp',
    desc: 'Direct verified broadcast updates',
    accentHex: '#25D366',
    secondaryHex: '#34D399',
    glowRgba: 'rgba(37, 211, 102, 0.32)',
    badgeGradient: 'from-[#25D366] to-[#059669]',
  },
  {
    key: 'twitter',
    name: 'X / Twitter',
    desc: 'Real-time ecosystem commentary',
    accentHex: '#E2E8F0',
    secondaryHex: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.3)',
    badgeGradient: 'from-[#1E293B] to-[#0F172A]',
  },
];

export function SocialBrandSvg({
  platform,
  className = 'h-6 w-6',
}: {
  platform: SocialPlatformKey;
  className?: string;
}) {
  switch (platform) {
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21.93 3.27a1.2 1.2 0 0 0-1.28-.2L2.5 10.1a1.15 1.15 0 0 0 .06 2.16l4.66 1.54 1.8 5.65c.14.43.67.57 1.02.27l2.58-2.25 4.86 3.58c.58.43 1.41.12 1.57-.58L22.25 4.4a1.2 1.2 0 0 0-.32-1.13ZM9.66 14.37l-.38 3.25-.98-3.13 9.75-6.64-8.39 6.52Z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19.54 5.27A16.5 16.5 0 0 0 15.46 4a11.3 11.3 0 0 0-.52 1.07 15.2 15.2 0 0 0-5.88 0A11.3 11.3 0 0 0 8.54 4a16.5 16.5 0 0 0-4.08 1.27C1.88 9.13 1.18 12.9 1.53 16.62A16.7 16.7 0 0 0 6.54 19.15a12.4 12.4 0 0 0 1.07-1.74 10.7 10.7 0 0 1-1.69-.81c.14-.1.28-.21.41-.32a11.8 11.8 0 0 0 11.34 0c.13.11.27.22.41.32-.54.32-1.11.59-1.69.81.3.61.66 1.2 1.07 1.74a16.7 16.7 0 0 0 5.01-2.53c.41-4.31-.7-8.04-2.93-11.35ZM8.68 14.33c-.98 0-1.78-.9-1.78-2 0-1.1.78-2 1.78-2s1.8.9 1.78 2c0 1.1-.79 2-1.78 2Zm6.64 0c-.98 0-1.78-.9-1.78-2 0-1.1.78-2 1.78-2s1.8.9 1.78 2c0 1.1-.78 2-1.78 2Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58ZM9.75 15.02V8.98L15.5 12l-5.75 3.02Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.6 21v-8.2h2.76l.41-3.2H13.6V7.55c0-.93.26-1.56 1.59-1.56H17V3.13A24 24 0 0 0 14.37 3c-2.6 0-4.37 1.58-4.37 4.49v2.11H7.1v3.2H10V21h3.6Z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3 15.28 6.34 6.34 0 0 0 9.34 21.6a6.34 6.34 0 0 0 6.34-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-.87-.07Z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.04 2a9.9 9.9 0 0 0-8.57 14.84L2.2 21.5l4.79-1.25A9.9 9.9 0 1 0 12.04 2Zm5.78 13.97c-.24.69-1.42 1.32-1.97 1.4-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.98-1.28-4.92-4.29-5.07-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.52.24.59.84 2.05.91 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.52-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.47.12.64-.08.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.08.12.08.72-.16 1.41Z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.24 2.25h3.3l-7.22 8.26L22.8 21.75h-6.65l-5.2-6.81-5.96 6.81H1.68l7.73-8.84L1.25 2.25H8.08l4.7 6.22 5.46-6.22Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
        </svg>
      );
  }
}

export function SocialChannelGrid({ showDescription = false }: { showDescription?: boolean }) {
  const { config, reducedMotion } = useSite();
  const dt = config.designTheme;
  const sc = dt.socialConfig;
  const animEnabled = dt.animations.enabled && dt.animations.socialFloat && !reducedMotion;
  const speedMultiplier =
    dt.animations.speed === 'dynamic' ? 0.72 : dt.animations.speed === 'slow' ? 1.45 : 1;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-4 lg:gap-4">
      {SOCIAL_PLATFORMS.map((platform, idx) => {
        const rawUrl = config.socialLinks[platform.key];
        const configured = Boolean(rawUrl && rawUrl.trim() !== '');

        const cardStyleClass =
          sc.cardStyle === 'glass-minimal'
            ? 'border-white/10 bg-[#071127]/70 backdrop-blur-md'
            : sc.cardStyle === 'bordered-tile'
              ? 'border-slate-700/80 bg-[#050B1A]'
              : 'border-slate-800/90 bg-[#08122B]/85 backdrop-blur-md';

        const cardInner = (
          <motion.div
            initial={dt.animations.scrollReveals && !reducedMotion ? { opacity: 0, y: 18 } : false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
            animate={
              animEnabled
                ? {
                    y: [0, idx % 2 === 0 ? -4 : 4, 0],
                  }
                : undefined
            }
            whileHover={
              animEnabled
                ? {
                    y: -6,
                    scale: 1.02,
                  }
                : undefined
            }
            style={{
              boxShadow:
                sc.cardStyle === 'multicolor-glow'
                  ? `0 12px 32px -18px ${platform.glowRgba}`
                  : undefined,
            }}
            className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-xl lg:rounded-2xl border p-2.5 sm:p-3 lg:p-5 transition-colors duration-300 ${cardStyleClass} ${
              configured ? 'hover:border-white/30' : 'opacity-80'
            }`}
          >
            {/* Dynamic top multicolor sheen */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-75 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background: `linear-gradient(90deg, transparent, ${platform.accentHex}, ${platform.secondaryHex}, transparent)`,
              }}
            />

            {/* Subtle hover aurora inside card */}
            {sc.cardStyle === 'multicolor-glow' && (
              <div
                className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-15 blur-2xl transition-opacity duration-300 group-hover:opacity-45"
                style={{ backgroundColor: platform.accentHex }}
              />
            )}

            <div className="relative flex items-center justify-between gap-1.5 sm:gap-2 lg:gap-3">
              <div className="flex items-center gap-2 sm:gap-2.5 lg:gap-3.5 min-w-0">
                {/* Independently animated official platform icon */}
                <motion.div
                  animate={
                    animEnabled && sc.animateIcons
                      ? {
                          y: [0, -3, 0],
                          rotate: [0, idx % 2 === 0 ? 3 : -3, 0],
                        }
                      : undefined
                  }
                  transition={
                    animEnabled && sc.animateIcons
                      ? {
                          duration: 3.4 * speedMultiplier,
                          repeat: Infinity,
                          delay: idx * 0.25,
                          ease: 'easeInOut',
                        }
                      : undefined
                  }
                  whileHover={
                    animEnabled && sc.animateIcons
                      ? { scale: 1.18, rotate: 6 }
                      : undefined
                  }
                  className={`flex h-7 w-7 sm:h-8 sm:w-8 lg:h-12 lg:w-12 shrink-0 items-center justify-center rounded-lg lg:rounded-xl bg-gradient-to-br ${platform.badgeGradient} text-white shadow-lg`}
                  style={{
                    boxShadow: `0 8px 20px -6px ${platform.glowRgba}`,
                  }}
                >
                  <SocialBrandSvg platform={platform.key} className="h-3.5 w-3.5 sm:h-4 sm:w-4 lg:h-6 lg:w-6" />
                </motion.div>

                {sc.showLabels && (
                  <div className="min-w-0 text-left">
                    <motion.div
                      animate={
                        animEnabled && sc.animateNames
                          ? {
                              backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                            }
                          : undefined
                      }
                      transition={
                        animEnabled && sc.animateNames
                          ? {
                              duration: 5 * speedMultiplier,
                              repeat: Infinity,
                              ease: 'linear',
                            }
                          : undefined
                      }
                      style={{
                        backgroundImage: `linear-gradient(110deg, #ffffff 0%, ${platform.secondaryHex} 50%, #ffffff 100%)`,
                        backgroundSize: '220% 220%',
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                      }}
                      className="font-display text-xs sm:text-sm lg:text-lg font-bold tracking-tight text-transparent truncate"
                    >
                      {platform.name}
                    </motion.div>
                    <div className="text-[10px] sm:text-xs lg:text-sm font-medium text-slate-300">
                      {configured ? 'Official Verified' : 'Coming Soon'}
                    </div>
                  </div>
                )}
              </div>

              {configured ? (
                <ArrowUpRight
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4 lg:h-5 lg:w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  style={{ color: platform.secondaryHex }}
                />
              ) : (
                <span className="text-[10px] sm:text-xs font-medium text-slate-400 shrink-0">Pending</span>
              )}
            </div>

            {showDescription && (
              <p className="relative mt-2 lg:mt-4 text-left text-xs lg:text-sm leading-relaxed text-slate-300">
                {platform.desc}
              </p>
            )}
          </motion.div>
        );

        return configured ? (
          <a
            key={platform.key}
            href={rawUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-2xl"
          >
            {cardInner}
          </a>
        ) : (
          <div key={platform.key}>{cardInner}</div>
        );
      })}
    </div>
  );
}

export function FooterSocialRow() {
  const { config, reducedMotion } = useSite();
  const dt = config.designTheme;
  const animEnabled = dt.animations.enabled && dt.animations.socialFloat && !reducedMotion;

  const activePlatforms = SOCIAL_PLATFORMS.filter((p) => {
    const val = config.socialLinks[p.key];
    return Boolean(val && val.trim() !== '');
  });

  if (activePlatforms.length === 0) {
    return (
      <div className="space-y-1.5 lg:space-y-2">
        <p className="text-xs lg:text-sm text-slate-400">
          Official Trade With Rose community channels:
        </p>
        <div className="flex flex-wrap gap-2 lg:gap-3">
          {SOCIAL_PLATFORMS.map((platform) => (
            <span
              key={platform.key}
              className="inline-flex items-center gap-1 lg:gap-1.5 text-xs lg:text-sm text-slate-400"
            >
              <span style={{ color: platform.accentHex }}>
                <SocialBrandSvg platform={platform.key} className="h-3 w-3 lg:h-4 lg:w-4" />
              </span>
              <span>{platform.name}</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5 lg:gap-2.5">
      {activePlatforms.map((platform, idx) => {
        const url = config.socialLinks[platform.key];
        return (
          <motion.a
            key={platform.key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={animEnabled ? { y: -2, scale: 1.04 } : undefined}
            className="group inline-flex items-center gap-1.5 lg:gap-2 rounded-lg border border-slate-800/90 bg-[#08132B]/80 px-2.5 py-1.5 lg:px-3.5 lg:py-2 text-xs lg:text-sm font-medium text-white transition-colors hover:border-cyan-400/50"
          >
            <motion.span
              animate={
                animEnabled && dt.socialConfig.animateIcons
                  ? { rotate: [0, idx % 2 === 0 ? 5 : -5, 0] }
                  : undefined
              }
              transition={{ duration: 3, repeat: Infinity, delay: idx * 0.2 }}
              style={{ color: platform.secondaryHex }}
            >
              <SocialBrandSvg platform={platform.key} className="h-3 w-3 lg:h-4 lg:w-4" />
            </motion.span>
            <span className="transition-colors group-hover:text-cyan-200">{platform.name}</span>
          </motion.a>
        );
      })}
    </div>
  );
}
