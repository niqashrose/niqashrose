import { motion } from 'motion/react';
import { Download, ExternalLink, Loader2, Smartphone } from 'lucide-react';
import type { AppThemePreset } from './appThemeLogic';

interface AnimatedDownloadCtaProps {
  preset: AppThemePreset;
  canDownload: boolean;
  apkEnabled: boolean;
  downloadState: 'idle' | 'checking' | 'error';
  effectiveApkSize?: string;
  iosUrl?: string;
  webUrl?: string;
  reducedMotion?: boolean;
  onPrimaryDownload: () => void;
  onSecondaryTrack?: () => void;
}

export function AnimatedDownloadCta({
  preset,
  canDownload,
  apkEnabled,
  downloadState,
  effectiveApkSize,
  iosUrl,
  webUrl,
  reducedMotion = false,
  onPrimaryDownload,
  onSecondaryTrack,
}: AnimatedDownloadCtaProps) {
  const { ctaAnimation, ctaGradient, ctaGlow, accentPrimary, accentSecondary, accentTextOnFill, borderHex } =
    preset;

  const isSonar = ctaAnimation === 'sonar-pulse';
  const isMetallic = ctaAnimation === 'metallic-sweep';
  const isRibbon = ctaAnimation === 'gold-foil-ribbon';
  const isPrism = ctaAnimation === 'prismatic-aura';
  const isDualBeam = ctaAnimation === 'dual-beam-flow';

  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      {canDownload ? (
        <div className="relative w-full sm:w-auto">
          {/* Ambient Animated Outer Halo */}
          {!reducedMotion && (isSonar || isPrism || isDualBeam) && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-2xl"
              style={{
                background: isPrism
                  ? `linear-gradient(120deg, ${accentPrimary}66, ${accentSecondary}55, ${accentPrimary}66)`
                  : isSonar
                    ? `radial-gradient(circle, ${accentPrimary}55 0%, transparent 72%)`
                    : `linear-gradient(90deg, ${accentPrimary}55, ${accentSecondary}55)`,
                filter: 'blur(8px)',
              }}
              animate={{
                opacity: [0.35, 0.8, 0.35],
                scale: [0.98, 1.03, 0.98],
              }}
              transition={{
                duration: isSonar ? 2.1 : 2.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          )}

          <motion.button
            type="button"
            onClick={onPrimaryDownload}
            disabled={downloadState === 'checking'}
            data-testid="hero-download-now-btn"
            whileHover={reducedMotion ? undefined : { scale: 1.025, y: -1.5 }}
            whileTap={reducedMotion ? undefined : { scale: 0.975 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{
              background: ctaGradient,
              color: accentTextOnFill,
              boxShadow: ctaGlow,
            }}
            className="group relative inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2.5 overflow-hidden whitespace-nowrap rounded-xl px-7 py-3.5 text-base font-extrabold tracking-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer disabled:opacity-75"
          >
            {/* GPU Specular Shimmer Sweep */}
            {!reducedMotion && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12"
                style={{
                  background: isDualBeam
                    ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.52), transparent)'
                    : isRibbon
                      ? 'linear-gradient(90deg, transparent, rgba(255,248,220,0.55), transparent)'
                      : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
                }}
                animate={{ x: ['-140%', '280%'] }}
                transition={{
                  duration: isMetallic ? 1.25 : 1.45,
                  repeat: Infinity,
                  repeatDelay: isRibbon ? 2.4 : 1.8,
                  ease: 'easeInOut',
                }}
              />
            )}

            {/* Second Counter-Beam for Dual Beam Style */}
            {!reducedMotion && isDualBeam && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-white/75"
                animate={{ scaleX: [0.15, 1, 0.15], opacity: [0.4, 0.95, 0.4] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            {/* Precision Corner Brackets for Metallic Sweep Style */}
            {isMetallic && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l-2 border-t-2 border-black/45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-1.5 bottom-1.5 h-2.5 w-2.5 border-r-2 border-b-2 border-black/45 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </>
            )}

            {downloadState === 'checking' ? (
              <>
                <Loader2 className="relative z-10 h-5 w-5 animate-spin" />
                <span className="relative z-10">Preparing…</span>
              </>
            ) : (
              <>
                <motion.span
                  className="relative z-10 flex items-center justify-center"
                  animate={reducedMotion ? undefined : { y: [0, 2.5, 0] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <Download className="h-5 w-5 stroke-[2.4]" />
                </motion.span>
                <span className="relative z-10">Download Now</span>
                {effectiveApkSize && (
                  <span className="relative z-10 font-mono-tabular text-sm font-bold opacity-80">
                    · {effectiveApkSize}
                  </span>
                )}
              </>
            )}
          </motion.button>
        </div>
      ) : (
        <motion.button
          type="button"
          onClick={onPrimaryDownload}
          data-testid="hero-download-unavailable-btn"
          whileHover={reducedMotion ? undefined : { scale: 1.015 }}
          style={{
            borderColor: borderHex,
            backgroundColor: preset.surfaceBg,
          }}
          className="relative inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2.5 overflow-hidden whitespace-nowrap rounded-xl border px-7 py-3.5 text-sm sm:text-base font-semibold text-white/85 transition hover:text-white cursor-not-allowed"
        >
          {!reducedMotion && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 opacity-20"
              style={{
                background: `linear-gradient(90deg, transparent, ${accentPrimary}, transparent)`,
              }}
              animate={{ x: ['-150%', '360%'] }}
              transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 2.4, ease: 'easeInOut' }}
            />
          )}
          <Smartphone className="relative z-10 h-4 w-4" style={{ color: accentPrimary }} />
          <span className="relative z-10">
            {!apkEnabled ? 'Downloads Paused' : 'Coming Soon'}
          </span>
        </motion.button>
      )}

      {iosUrl && (
        <motion.a
          href={iosUrl}
          target="_blank"
          rel="noopener noreferrer"
          whileHover={reducedMotion ? undefined : { y: -1.5 }}
          onClick={onSecondaryTrack}
          style={{
            borderColor: borderHex,
            backgroundColor: preset.surfaceBg,
          }}
          className="inline-flex min-h-[54px] flex-1 sm:flex-initial items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-5 py-3 text-sm font-semibold text-white transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <span>iOS App</span>
          <ExternalLink className="h-4 w-4" style={{ color: accentPrimary }} />
        </motion.a>
      )}

      {webUrl && (
        <motion.a
          href={webUrl}
          target="_blank"
          rel="noopener noreferrer"
          whileHover={reducedMotion ? undefined : { y: -1.5 }}
          onClick={onSecondaryTrack}
          style={{
            borderColor: borderHex,
            backgroundColor: preset.surfaceBg,
          }}
          className="inline-flex min-h-[54px] flex-1 sm:flex-initial items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-5 py-3 text-sm font-semibold text-white transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <span>Web App</span>
          <ExternalLink className="h-4 w-4" style={{ color: accentSecondary }} />
        </motion.a>
      )}
    </div>
  );
}
