import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Expand } from 'lucide-react';
import type { AppCatalogEntry } from '../../utils/appCatalog';
import type { AppThemePreset } from './appThemeLogic';

interface AppInteractiveShowcaseProps {
  app: AppCatalogEntry;
  preset: AppThemePreset;
  studioImage: string;
  reducedMotion?: boolean;
  onExpandImage?: (url: string) => void;
  external3DStageActive?: boolean;
}

export function AppInteractiveShowcase({
  app,
  preset,
  studioImage,
  reducedMotion = false,
  onExpandImage,
  external3DStageActive = false,
}: AppInteractiveShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setImgFailed(false);
  }, [app.id, studioImage]);

  const modules = preset.modules;
  const activeModule = modules[activeIndex] || modules[0];

  const isEditorial = preset.variant === 'academy-atelier';
  const isCommand = preset.variant === 'business-command';
  const isBot = preset.variant === 'bot-engine';

  const headingFontStyle = isEditorial
    ? { fontFamily: '"Playfair Display", Georgia, serif' }
    : undefined;

  return (
    <section
      aria-label={`${app.title} architecture and studio showcase`}
      style={{
        backgroundColor: external3DStageActive ? 'rgba(6, 10, 19, 0.54)' : preset.surfaceAltBg,
        borderColor: preset.borderHex,
      }}
      className="w-full border-b py-10 sm:py-14"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Quantitative Proof Strip */}
        <div
          style={{
            borderColor: preset.borderHex,
            backgroundColor: external3DStageActive ? 'rgba(9, 14, 26, 0.78)' : preset.surfaceBg,
          }}
          className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 rounded-2xl border overflow-hidden"
        >
          {preset.proofMetrics.map((metric) => (
            <div
              key={metric.label}
              style={{ borderColor: preset.borderHex }}
              className="px-5 py-4 sm:px-6 sm:py-5"
            >
              <div className={`text-xs font-medium uppercase tracking-wider ${preset.mutedTextClass}`}>
                {metric.label}
              </div>
              <div
                style={{ color: preset.accentPrimary }}
                className="mt-1 font-display text-xl sm:text-2xl font-extrabold font-mono-tabular tracking-tight"
              >
                {metric.value}
              </div>
              <div className={`mt-0.5 text-xs sm:text-sm ${preset.bodyTextClass} opacity-85`}>
                {metric.detail}
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Module & Generated Studio Visual Showcase */}
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Interactive Controls & Detail Copy */}
          <div
            className={`lg:col-span-6 flex flex-col justify-between space-y-6 ${
              isBot || isCommand ? 'lg:order-2' : 'lg:order-1'
            }`}
          >
            <div className="space-y-3">
              <p
                style={{ color: preset.accentPrimary }}
                className="text-xs font-bold uppercase tracking-[0.22em]"
              >
                {preset.sectionKicker}
              </p>
              <h2
                style={{ ...headingFontStyle, textWrap: 'balance' }}
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
              >
                {preset.moduleSectionTitle}
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed ${preset.mutedTextClass}`}>
                {preset.moduleSectionSubtitle}
              </p>
            </div>

            {/* Interactive Segmented Tab Selector */}
            {modules.length > 1 && (
              <div
                role="tablist"
                aria-label={`${app.title} interactive capabilities`}
                style={{
                  borderColor: preset.borderHex,
                  backgroundColor: preset.surfaceBg,
                }}
                className="grid grid-cols-1 gap-1.5 rounded-xl border p-1.5 sm:grid-cols-3"
              >
                {modules.map((mod, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveIndex(idx)}
                      style={{
                        backgroundColor: active ? preset.accentPrimary : 'transparent',
                        color: active ? preset.accentTextOnFill : undefined,
                      }}
                      className={`flex min-h-[42px] items-center justify-center whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                        active ? 'shadow-sm' : `${preset.mutedTextClass} hover:text-white`
                      }`}
                    >
                      <span className="truncate">{mod.code}. {mod.tabLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Immediate Zero-Latency Active Module Detail Panel */}
            {activeModule && (
              <motion.div
                key={activeModule.id}
                initial={reducedMotion ? false : { opacity: 0.45, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  borderColor: preset.borderHex,
                  backgroundColor: preset.surfaceBg,
                }}
                className="rounded-2xl border p-5 sm:p-6 space-y-4"
              >
                <h3
                  style={headingFontStyle}
                  className="font-display text-xl sm:text-2xl font-bold text-white"
                >
                  {activeModule.headline}
                </h3>
                <p className={`text-sm sm:text-[15px] leading-relaxed ${preset.bodyTextClass}`}>
                  {activeModule.summary}
                </p>
                <ul className="space-y-2 pt-1">
                  {activeModule.highlights.map((item) => (
                    <li
                      key={item}
                      className={`flex items-start gap-2.5 text-sm ${preset.bodyTextClass}`}
                    >
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: preset.accentPrimary }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </div>

          {/* App-Related Bespoke Editorial Photography Visual */}
          <div
            className={`lg:col-span-6 flex ${
              isBot || isCommand ? 'lg:order-1' : 'lg:order-2'
            }`}
          >
            <motion.div
              whileHover={reducedMotion ? undefined : { y: -3 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={{
                borderColor: preset.borderHex,
                backgroundColor: preset.surfaceBg,
              }}
              className="group relative flex w-full flex-col overflow-hidden rounded-2xl border shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]"
            >
              <div className="relative flex-1 min-h-[260px] sm:min-h-[340px] lg:h-full w-full overflow-hidden">
                {!imgFailed && studioImage ? (
                  <img
                    src={studioImage}
                    alt={`${app.title} environment showcase`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <div
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${preset.accentPrimary}26, ${preset.surfaceBg} 75%)`,
                    }}
                    className="flex h-full min-h-[300px] w-full flex-col items-center justify-center p-8 text-center"
                  >
                    <div
                      style={{ color: preset.accentPrimary }}
                      className="font-display text-xl font-bold"
                    >
                      {app.title}
                    </div>
                    <p className={`mt-2 max-w-sm text-sm ${preset.mutedTextClass}`}>
                      {preset.visualBadgeDetail}
                    </p>
                  </div>
                )}

                {/* Measured Gradient Scrim for 4.5:1 Legibility */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
                  <div className="min-w-0 space-y-1">
                    <div
                      style={{ color: preset.accentPrimary }}
                      className="text-xs font-bold uppercase tracking-wider"
                    >
                      {preset.visualBadgeTitle}
                    </div>
                    <div className="text-sm sm:text-base font-semibold text-white truncate">
                      {activeModule?.visualCaption || preset.visualBadgeDetail}
                    </div>
                  </div>
                  {onExpandImage && !imgFailed && studioImage && (
                    <button
                      type="button"
                      onClick={() => onExpandImage(studioImage)}
                      aria-label={`Expand ${app.title} showcase visual`}
                      style={{ borderColor: preset.borderHex }}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-black/75 text-white transition hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <Expand className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Academy Dedicated Visible Syllabus Grid */}
        {app.id === 'academy' && app.courses.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3
                style={headingFontStyle}
                className="font-display text-xl sm:text-2xl font-bold text-white"
              >
                02. Curriculum Tracks &amp; Modules
              </h3>
              <span className={`text-xs sm:text-sm ${preset.mutedTextClass}`}>
                {app.courses.length} Structured Learning Tracks
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {app.courses.map((course, idx) => (
                <motion.div
                  key={course.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  style={{
                    borderColor: preset.borderHex,
                    backgroundColor: preset.surfaceBg,
                  }}
                  className="rounded-2xl border p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                    <span style={{ color: preset.accentPrimary }} className="font-semibold">
                      {course.level}
                    </span>
                    <span className={preset.mutedTextClass}>{course.duration}</span>
                  </div>
                  <h4 style={headingFontStyle} className="font-display text-base sm:text-lg font-bold text-white">
                    {course.title}
                  </h4>
                  <p className={`text-xs sm:text-sm leading-relaxed ${preset.mutedTextClass}`}>
                    {course.summary}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
