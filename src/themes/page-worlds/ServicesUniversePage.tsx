import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import {
  DIGITAL_FINE_TUNED_HEADER,
  FINE_TUNED_LETS_TALK,
  FINE_TUNED_SERVICES,
} from '../animated-pro-view/servicesShowcaseData';
import { PageWorldEngine3D } from './PageWorldEngine3D';
import {
  SERVICES_UNIVERSE_DESKTOP_FRAMES,
  SERVICES_UNIVERSE_MOBILE_FRAMES,
  buildServicesUniverse,
} from './buildServicesUniverse';

interface ServicesUniversePageProps {
  onOpenEnquiry?: (topic?: string) => void;
  external3DStageActive?: boolean;
}

const STATION_META = [
  { id: 'overview', label: 'Hub', accent: '#FFDE1A', start: 0.0 },
  { id: 'blockchain', label: 'Blockchain', accent: '#FFDE1A', start: 0.12 },
  { id: 'mobile-app', label: 'Mobile Apps', accent: '#22D3EE', start: 0.28 },
  { id: 'web-development', label: 'Web Dev', accent: '#38BDF8', start: 0.46 },
  { id: 'design', label: 'Design', accent: '#A855F7', start: 0.64 },
  { id: 'marketing', label: 'Marketing', accent: '#10B981', start: 0.80 },
  { id: 'lets-talk', label: "Let's Talk", accent: '#FFDE1A', start: 0.92 },
] as const;

export function ServicesUniversePage({
  onOpenEnquiry,
  external3DStageActive = false,
}: ServicesUniversePageProps) {
  const { reducedMotion, navigate } = useSite();
  const scrollProgressRef = useRef(0);
  const [activeStation, setActiveStation] = useState<string>('overview');
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  const handleEnquiry = (topic?: string) => {
    if (onOpenEnquiry) {
      onOpenEnquiry(topic);
      return;
    }
    navigate('/contact');
  };

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = p;

      let chosen: string = STATION_META[0].id;
      for (let i = STATION_META.length - 1; i >= 0; i--) {
        if (p >= STATION_META[i].start) {
          chosen = STATION_META[i].id;
          break;
        }
      }
      setActiveStation((prev) => (prev === chosen ? prev : chosen));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'h') setHudCollapsed((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const flyToStation = useCallback(
    (id: string) => {
      const el = document.getElementById(`services-station-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    },
    [reducedMotion],
  );

  return (
    <div
      data-testid="services-universe-page"
      className={`relative min-h-screen w-full ${external3DStageActive ? 'bg-transparent' : 'bg-[#05070E]'} text-white`}
    >
      {/* Full-Viewport Sticky 3D Services Hub World (suppressed when website-wide stage is active) */}
      {!external3DStageActive && (
        <div className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden">
          {webglLost ? (
            <div className="flex h-full w-full items-center justify-center bg-[#05070E] p-6">
              <p className="text-sm text-slate-300">
                Rose Services Universe 3D canvas paused — all services remain fully interactive below.
              </p>
            </div>
          ) : (
            <PageWorldEngine3D
              worldKey="services-universe"
              accentHex="#FFDE1A"
              desktopKeyframes={SERVICES_UNIVERSE_DESKTOP_FRAMES}
              mobileKeyframes={SERVICES_UNIVERSE_MOBILE_FRAMES}
              buildWorld={buildServicesUniverse}
              scrollProgressRef={scrollProgressRef}
              reducedMotion={reducedMotion}
              onContextLost={() => setWebglLost(true)}
            />
          )}
        </div>
      )}

      {/* Scroll-Synchronized Service Station Overlay (No backdrop-blur over WebGL) */}
      <div
        className={`relative z-10 transition-opacity duration-300 ${
          zenMode ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {/* Opening Hub Arrival */}
        <section
          id="services-station-overview"
          className="min-h-[92vh] flex items-end lg:items-center py-12 sm:py-20 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 rounded-2xl border border-[#FFDE1A]/35 bg-[#070B14]/90 p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#FFDE1A]">
                Rose Services Universe · Our Services
              </p>
              <h1
                style={{ textWrap: 'balance' }}
                className="font-display text-3xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-white leading-[1.06]"
              >
                {DIGITAL_FINE_TUNED_HEADER.titleWords.map((word, idx) => (
                  <span key={word} className={idx > 0 ? 'ml-2.5 inline-block' : 'inline-block'}>
                    {idx === 2 ? <span className="text-[#FFDE1A]">{word}</span> : word}
                  </span>
                ))}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                {DIGITAL_FINE_TUNED_HEADER.subtitle}
              </p>

              {/* Interactive Station Jump Index */}
              <div className="flex flex-wrap gap-2 pt-1">
                {FINE_TUNED_SERVICES.map((svc, idx) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => flyToStation(svc.id)}
                    className="rounded-lg border border-white/15 bg-black/75 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer whitespace-nowrap"
                  >
                    0{idx + 1}. {svc.title}
                  </button>
                ))}
              </div>
            </motion.div>
            <div className="hidden lg:block lg:col-span-6" />
          </div>
        </section>

        {/* Five Dedicated 3D Service Stations (alternating left/right to showcase each 3D station opposite the copy) */}
        <div className="space-y-8">
          {FINE_TUNED_SERVICES.map((service, idx) => {
            const isLeftPanel = idx % 2 === 0;
            const meta = STATION_META[idx + 1];
            return (
              <section
                key={service.id}
                id={`services-station-${service.id}`}
                className="min-h-[88vh] flex items-center py-12 px-4 sm:px-8 lg:px-12"
              >
                <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-center">
                  {!isLeftPanel && <div className="hidden lg:block lg:col-span-6" />}

                  <motion.article
                    initial={reducedMotion ? false : { opacity: 0, y: 26 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.25 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className="lg:col-span-6 rounded-2xl border bg-[#070B14]/92 p-6 sm:p-8 space-y-5 shadow-2xl"
                    style={{ borderColor: `${meta.accent}55` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className="text-xs font-bold uppercase tracking-[0.2em]"
                        style={{ color: meta.accent }}
                      >
                        Station 0{idx + 1} · {meta.label}
                      </p>
                      <span className="text-xs font-mono text-slate-400">
                        0{idx + 1} / 0{FINE_TUNED_SERVICES.length}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.12]">
                      {service.title}
                    </h2>

                    <div className="space-y-3.5 text-sm sm:text-[15px] leading-[1.78] text-slate-200">
                      {service.paragraphs.map((text, pIdx) => {
                        const hasInlineLink = pIdx === 0 && service.inlineHighlightText;
                        return (
                          <p key={pIdx}>
                            {text}
                            {hasInlineLink && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleEnquiry(service.enquiryTopic)}
                                  className="inline font-semibold text-[#FFDE1A] underline underline-offset-4 decoration-[#FFDE1A]/75 hover:text-white transition cursor-pointer"
                                >
                                  {service.inlineHighlightText}
                                </button>
                                {service.inlineHighlightSuffix}
                              </>
                            )}
                          </p>
                        );
                      })}
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleEnquiry(service.enquiryTopic)}
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-lg px-6 py-2.5 text-xs sm:text-sm font-extrabold text-black transition hover:brightness-110 cursor-pointer whitespace-nowrap"
                        style={{ backgroundColor: meta.accent }}
                      >
                        <span>{service.ctaLabel || 'Explore This Service'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      {idx < FINE_TUNED_SERVICES.length - 1 && (
                        <button
                          type="button"
                          onClick={() => flyToStation(FINE_TUNED_SERVICES[idx + 1].id)}
                          className="inline-flex min-h-[46px] items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-white/50 hover:text-white cursor-pointer whitespace-nowrap"
                        >
                          <span>Next Station</span>
                        </button>
                      )}
                    </div>
                  </motion.article>

                  {isLeftPanel && <div className="hidden lg:block lg:col-span-6" />}
                </div>
              </section>
            );
          })}
        </div>

        {/* Grand Concourse Finale — Let's Talk */}
        <section
          id="services-station-lets-talk"
          className="min-h-[80vh] flex items-center justify-center py-16 pb-28 px-4 sm:px-8"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.3 }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-2xl rounded-2xl border border-[#FFDE1A]/45 bg-[#070B14]/92 p-7 sm:p-10 text-center space-y-5 shadow-2xl"
          >
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#FFDE1A]">
              Service Command Desk
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              {FINE_TUNED_LETS_TALK.heading}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-200">
              {FINE_TUNED_LETS_TALK.subtitle}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleEnquiry(FINE_TUNED_LETS_TALK.enquiryTopic)}
                className="inline-flex min-h-[50px] min-w-[210px] items-center justify-center gap-2 rounded-lg bg-[#FFDE1A] px-9 py-3 text-sm sm:text-base font-extrabold text-black transition hover:brightness-105 cursor-pointer whitespace-nowrap"
              >
                <span>{FINE_TUNED_LETS_TALK.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </section>
      </div>

      {/* Collapsible Bottom Service Station Navigator */}
      <div className="fixed bottom-4 left-1/2 z-[180] -translate-x-1/2 max-w-[94vw] flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#050811]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-[#FFDE1A] cursor-pointer whitespace-nowrap"
          >
            {hudCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{hudCollapsed ? 'Show Stations' : 'Hide Stations'}</span>
          </button>
          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#050811]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-[#FFDE1A] cursor-pointer whitespace-nowrap"
          >
            {zenMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{zenMode ? 'Show Panels' : '3D View'}</span>
          </button>
        </div>

        {!hudCollapsed && (
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#FFDE1A]/35 bg-[#050811]/95 px-2 py-1.5 shadow-2xl">
            <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-bold text-[#FFDE1A] whitespace-nowrap">
              <Compass className="h-3.5 w-3.5" />
              <span>Services Hub</span>
            </span>
            {STATION_META.map((st) => {
              const active = activeStation === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => flyToStation(st.id)}
                  className="rounded-lg px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  style={
                    active
                      ? { backgroundColor: st.accent, color: '#000000' }
                      : { color: '#CBD5E1' }
                  }
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
