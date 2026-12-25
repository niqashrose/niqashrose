import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { TradingStudio } from '../../components/TradingStudio';
import { AIIntelligenceStudio } from '../../components/AIIntelligenceStudio';
import { useSite } from '../../context/SiteContext';
import { useLiveUniverseMarket } from '../intelligence-universe/useLiveUniverseMarket';
import { PageWorldEngine3D } from './PageWorldEngine3D';
import {
  AI_LAB_DESKTOP_FRAMES,
  AI_LAB_MOBILE_FRAMES,
  buildAiIntelligenceLab,
} from './buildAiIntelligenceLab';

const LAB_CHAMBERS = [
  { id: 'overview', label: 'Agent Bays', accent: '#38BDF8', start: 0.0 },
  { id: 'trading-studio', label: 'Market Mechanics', accent: '#A855F7', start: 0.22 },
  { id: 'ai-studio', label: 'Deep Reasoning AI', accent: '#C084FC', start: 0.55 },
  { id: 'robotics-bay', label: 'Automation Bay', accent: '#FFDE1A', start: 0.82 },
] as const;

interface AiIntelligenceLabPageProps {
  external3DStageActive?: boolean;
}

export function AiIntelligenceLabPage({
  external3DStageActive = false,
}: AiIntelligenceLabPageProps = {}) {
  const { config, reducedMotion, navigate } = useSite();
  const market = useLiveUniverseMarket();
  const marketRef = useRef(market);
  marketRef.current = market;

  const scrollProgressRef = useRef(0);
  const [activeChamber, setActiveChamber] = useState<string>('overview');
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = p;

      let chosen: string = LAB_CHAMBERS[0].id;
      for (let i = LAB_CHAMBERS.length - 1; i >= 0; i--) {
        if (p >= LAB_CHAMBERS[i].start) {
          chosen = LAB_CHAMBERS[i].id;
          break;
        }
      }
      setActiveChamber((prev) => (prev === chosen ? prev : chosen));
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

  const flyToChamber = useCallback(
    (id: string) => {
      const el = document.getElementById(`ai-lab-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [reducedMotion],
  );

  return (
    <div
      data-testid="ai-intelligence-lab-page"
      className={`relative min-h-screen w-full ${external3DStageActive ? 'bg-transparent' : 'bg-[#05040F]'} text-white`}
    >
      {/* Full-Viewport Sticky 3D AI Research & Supercomputer Facility (suppressed when website-wide stage is active) */}
      {!external3DStageActive && (
        <div className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden">
          {webglLost ? (
            <div className="flex h-full w-full items-center justify-center bg-[#05040F] p-6">
              <p className="text-sm text-slate-300">
                Rose AI Intelligence Lab 3D canvas paused — all interactive AI tools remain active below.
              </p>
            </div>
          ) : (
            <PageWorldEngine3D
              worldKey="ai-intelligence-lab"
              accentHex="#A855F7"
              desktopKeyframes={AI_LAB_DESKTOP_FRAMES}
              mobileKeyframes={AI_LAB_MOBILE_FRAMES}
              buildWorld={buildAiIntelligenceLab}
              scrollProgressRef={scrollProgressRef}
              marketRef={marketRef}
              reducedMotion={reducedMotion}
              onContextLost={() => setWebglLost(true)}
            />
          )}
        </div>
      )}

      {/* Scroll-Driven Research Command Overlay (Zero backdrop-blur over WebGL) */}
      <div
        className={`relative z-10 transition-opacity duration-300 ${
          zenMode ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {/* CHAMBER 01: AI LAB ARRIVAL & AUTONOMOUS AGENT BAYS */}
        <section
          id="ai-lab-overview"
          className="min-h-[86vh] flex items-end lg:items-center py-12 sm:py-20 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 rounded-2xl border border-purple-400/40 bg-[#080617]/92 p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-violet-300">
                Rose AI Intelligence Lab · Trading Intelligence &amp; Visualization Studio
              </p>
              <h1
                style={{ textWrap: 'balance' }}
                className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]"
              >
                Interactive Market Mechanics &amp;{' '}
                <span className="text-violet-300">Deep-Reasoning AI</span>
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                Study how price interacts with resting liquidity, Fair Value Gaps, Order Blocks, and
                risk geometry through interactive simulations, paired with deep-reasoning AI concept
                analysis.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => flyToChamber('trading-studio')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-violet-500 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-violet-400 transition cursor-pointer whitespace-nowrap"
                >
                  <Cpu className="h-4 w-4" />
                  <span>Open Market Mechanics Lab</span>
                </button>
                {config.aiTech.enabled && (
                  <button
                    type="button"
                    onClick={() => flyToChamber('ai-studio')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#FFDE1A]/55 bg-black/75 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#FFDE1A] hover:bg-[#FFDE1A] hover:text-black transition cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Launch Deep-Reasoning AI</span>
                  </button>
                )}
              </div>
            </motion.div>
            <div className="hidden lg:block lg:col-span-6" />
          </div>
        </section>

        {/* CHAMBER 02: REAL INTERACTIVE TRADING STUDIO */}
        <section
          id="ai-lab-trading-studio"
          className="py-10 sm:py-16 px-2 sm:px-6 lg:px-10"
        >
          <div className="mx-auto w-full max-w-7xl rounded-2xl border border-cyan-400/30 bg-[#070816]/94 p-3 sm:p-6 shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 px-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">
                  Chamber 02 · Neural Market Simulation Bay
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                  Interactive Market Mechanics Studio
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/market')}
                className="rounded-lg border border-white/20 bg-black/70 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#FFDE1A] hover:text-[#FFDE1A] cursor-pointer"
              >
                Open Live Market
              </button>
            </div>

            <TradingStudio />
          </div>
        </section>

        {/* CHAMBER 03: REAL DEEP-REASONING AI INTELLIGENCE STUDIO */}
        {config.aiTech.enabled && (
          <section
            id="ai-lab-ai-studio"
            className="py-10 sm:py-16 px-2 sm:px-6 lg:px-10"
          >
            <div className="mx-auto w-full max-w-7xl rounded-2xl border border-purple-400/35 bg-[#080617]/94 p-3 sm:p-6 shadow-2xl space-y-4">
              <div className="border-b border-white/10 pb-3 px-2">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-300">
                  Chamber 03 · Supercomputer Reasoning Vault
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                  Rose Deep-Reasoning AI Studio
                </h2>
              </div>

              <AIIntelligenceStudio />
            </div>
          </section>
        )}

        {/* CHAMBER 04: ROBOTICS & AUTONOMOUS RESEARCH ARCHITECTURE */}
        <section
          id="ai-lab-robotics-bay"
          className="min-h-[75vh] flex items-center py-14 pb-28 px-4 sm:px-8 lg:px-12"
        >
          <div className="mx-auto w-full max-w-7xl grid lg:grid-cols-12 gap-8 items-center">
            <div className="hidden lg:block lg:col-span-6" />
            <div className="lg:col-span-6 rounded-2xl border border-[#FFDE1A]/35 bg-[#080617]/92 p-6 sm:p-8 space-y-4 shadow-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFDE1A]">
                Chamber 04 · Autonomous Robotics &amp; Compute Architecture
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                Coordinated AI Agents, Supercomputing &amp; Precision Automation
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Explore how multi-agent research bays, deep neural layers, supercomputer telemetry,
                and intelligent automation systems unite across the Trade With Rose ecosystem.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-[#FFDE1A] px-5 py-2 text-xs font-extrabold text-black cursor-pointer"
                >
                  Explore Technology Services
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/web3')}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-white/20 bg-black/75 px-5 py-2 text-xs font-bold text-white hover:border-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  Web 3.0 Infrastructure
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Collapsible Bottom AI Lab Chamber Navigator */}
      <div className="fixed bottom-4 left-1/2 z-[180] -translate-x-1/2 max-w-[94vw] flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#05040F]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-purple-400 cursor-pointer whitespace-nowrap"
          >
            {hudCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>{hudCollapsed ? 'Show Chambers' : 'Hide Chambers'}</span>
          </button>
          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#05040F]/95 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:border-purple-400 cursor-pointer whitespace-nowrap"
          >
            {zenMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{zenMode ? 'Show Tools' : '3D View'}</span>
          </button>
        </div>

        {!hudCollapsed && (
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-purple-400/35 bg-[#05040F]/95 px-2 py-1.5 shadow-2xl">
            <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-bold text-violet-300 whitespace-nowrap">
              <Compass className="h-3.5 w-3.5" />
              <span>AI Lab</span>
            </span>
            {LAB_CHAMBERS.map((ch) => {
              const active = activeChamber === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => flyToChamber(ch.id)}
                  className="rounded-lg px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  style={
                    active
                      ? { backgroundColor: ch.accent, color: '#000000' }
                      : { color: '#CBD5E1' }
                  }
                >
                  {ch.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
