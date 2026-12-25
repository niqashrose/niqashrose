import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, StepForward, ZoomIn, ZoomOut } from 'lucide-react';

type StudioTopic =
  | 'structure'
  | 'liquidity-grab'
  | 'heatmap'
  | 'fvg-ob'
  | 'position-rr'
  | 'support-volume';

interface TopicMeta {
  id: StudioTopic;
  label: string;
  title: string;
  summary: string;
  keyTakeaway: string;
}

const TOPICS: TopicMeta[] = [
  {
    id: 'structure',
    label: 'Market Structure',
    title: 'Bullish & Bearish Market Structure (BOS / CHoCH)',
    summary:
      'Price establishes directional bias through higher highs and higher lows (bullish), transitioning only when a prior structural swing is decisively broken (Change of Character).',
    keyTakeaway:
      'Wait for confirmed candle body closes beyond structural swing levels before shifting bias.',
  },
  {
    id: 'liquidity-grab',
    label: 'Liquidity Grabs',
    title: 'Liquidity Sweeps & Stop-Run Reversals',
    summary:
      'Clusters of stop orders rest above equal highs (buy-side liquidity) and below equal lows (sell-side liquidity). Price frequently sweeps these pools before reversing.',
    keyTakeaway:
      'A wick sweep followed by displacement back inside the prior range signals absorbed liquidity.',
  },
  {
    id: 'heatmap',
    label: 'Liquidity Heatmap',
    title: 'Resting Orderbook Liquidity Concentration',
    summary:
      'Liquidity heatmaps highlight price bands where limit orders and liquidation clusters accumulate, acting as magnetic zones during intraday volatility.',
    keyTakeaway:
      'High-intensity cyan/amber bands indicate dense resting orders likely to attract price interaction.',
  },
  {
    id: 'fvg-ob',
    label: 'FVG & Order Blocks',
    title: 'Fair Value Gaps & Institutional Order Blocks',
    summary:
      'Rapid displacement leaves a three-candle Fair Value Gap (FVG) imbalance adjacent to the originating opposing Order Block candle where institutional orders filled.',
    keyTakeaway:
      'Retracements into the FVG + Order Block overlap often offer defined invalidation levels.',
  },
  {
    id: 'position-rr',
    label: 'Long / Short & Risk',
    title: 'Long & Short Position Risk, Stop-Loss & Take-Profit',
    summary:
      'Adjust your simulated account size, risk percentage, stop-loss distance, and take-profit target to inspect how R-multiple expectancy governs portfolio durability.',
    keyTakeaway:
      'Consistent 1:2.5+ Risk-to-Reward allows long-term expectancy even with a 45% win rate.',
  },
  {
    id: 'support-volume',
    label: 'Support & Volume',
    title: 'Support, Resistance & Volume Volatility Expansion',
    summary:
      'Compression ranges build energy along horizontal support and resistance shelves; breakouts backed by expanding volume confirm genuine participation.',
    keyTakeaway:
      'Low-volume breakouts often fail back inside range, whereas high-volume expansion sustains trend.',
  },
];

interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  vol: number;
  label?: string;
}

const STRUCTURE_CANDLES: Candle[] = [
  { o: 28, h: 35, l: 25, c: 34, vol: 40 },
  { o: 34, h: 42, l: 32, c: 40, vol: 52 },
  { o: 40, h: 46, l: 37, c: 38, vol: 34, label: 'HL' },
  { o: 38, h: 56, l: 36, c: 54, vol: 78, label: 'BOS' },
  { o: 54, h: 61, l: 50, c: 52, vol: 38 },
  { o: 52, h: 55, l: 47, c: 49, vol: 32, label: 'HL' },
  { o: 49, h: 72, l: 48, c: 70, vol: 88, label: 'HH' },
  { o: 70, h: 74, l: 60, c: 63, vol: 45 },
  { o: 63, h: 65, l: 44, c: 46, vol: 82, label: 'CHoCH' },
  { o: 46, h: 53, l: 43, c: 51, vol: 41, label: 'LH' },
  { o: 51, h: 52, l: 32, c: 34, vol: 92, label: 'LL' },
  { o: 34, h: 38, l: 24, c: 26, vol: 76 },
];

const SWEEP_CANDLES: Candle[] = [
  { o: 40, h: 46, l: 38, c: 44, vol: 42 },
  { o: 44, h: 55, l: 43, c: 54, vol: 58, label: 'EQH 1' },
  { o: 54, h: 55, l: 47, c: 48, vol: 36 },
  { o: 48, h: 55, l: 46, c: 54, vol: 52, label: 'EQH 2' },
  { o: 54, h: 55, l: 48, c: 50, vol: 31 },
  { o: 50, h: 67, l: 49, c: 53, vol: 95, label: 'Sweep' },
  { o: 53, h: 54, l: 36, c: 38, vol: 88, label: 'Displacement' },
  { o: 38, h: 45, l: 35, c: 42, vol: 40 },
  { o: 42, h: 43, l: 27, c: 29, vol: 78 },
  { o: 29, h: 32, l: 21, c: 24, vol: 72 },
];

const FVG_CANDLES: Candle[] = [
  { o: 28, h: 34, l: 26, c: 30, vol: 35 },
  { o: 30, h: 32, l: 22, c: 24, vol: 62, label: 'Order Block' },
  { o: 24, h: 46, l: 24, c: 45, vol: 94, label: 'Impulse' },
  { o: 45, h: 62, l: 43, c: 60, vol: 84, label: 'FVG Gap' },
  { o: 60, h: 65, l: 55, c: 57, vol: 44 },
  { o: 57, h: 58, l: 44, c: 46, vol: 38 },
  { o: 46, h: 47, l: 31, c: 33, vol: 46, label: 'Mitigation' },
  { o: 33, h: 58, l: 32, c: 56, vol: 82 },
  { o: 56, h: 74, l: 54, c: 71, vol: 90, label: 'Expansion' },
];

const SUPPORT_CANDLES: Candle[] = [
  { o: 42, h: 48, l: 38, c: 40, vol: 30 },
  { o: 40, h: 46, l: 37, c: 45, vol: 28 },
  { o: 45, h: 49, l: 38, c: 39, vol: 32 },
  { o: 39, h: 47, l: 37, c: 46, vol: 34 },
  { o: 46, h: 49, l: 39, c: 44, vol: 29 },
  { o: 44, h: 58, l: 43, c: 56, vol: 86, label: 'Vol Breakout' },
  { o: 56, h: 64, l: 51, c: 53, vol: 52, label: 'Retest' },
  { o: 53, h: 73, l: 52, c: 71, vol: 94 },
  { o: 71, h: 78, l: 67, c: 76, vol: 81 },
];

export function TradingStudio() {
  const [topic, setTopic] = useState<StudioTopic>('structure');
  const [playing, setPlaying] = useState(true);
  const [step, setStep] = useState(12);
  const [direction, setDirection] = useState<'long' | 'short'>('long');
  const [accountSize, setAccountSize] = useState(10000);
  const [riskPct, setRiskPct] = useState(1.5);
  const [stopDistancePct, setStopDistancePct] = useState(2.0);
  const [rewardMultiple, setRewardMultiple] = useState(2.8);
  const [liquidityIntensity, setLiquidityIntensity] = useState(75);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewZoom, setViewZoom] = useState(1);
  const [viewPan, setViewPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const attachStageRef = useCallback((node: HTMLDivElement | null) => {
    stageWrapRef.current = node;
    setStageEl(node);
  }, []);
  const viewStateRef = useRef({ viewZoom, viewPan });
  viewStateRef.current = { viewZoom, viewPan };
  const panDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    pinchDist: number | null;
    pinchZoom: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    pinchDist: null,
    pinchZoom: 1,
  });

  const activeTopic = TOPICS.find((t) => t.id === topic) || TOPICS[0];

  const activeCandles =
    topic === 'structure'
      ? STRUCTURE_CANDLES
      : topic === 'liquidity-grab'
        ? SWEEP_CANDLES
        : topic === 'fvg-ob'
          ? FVG_CANDLES
          : SUPPORT_CANDLES;

  const resetStageView = useCallback(() => {
    setViewZoom(1);
    setViewPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    setStep(activeCandles.length);
    resetStageView();
  }, [topic, activeCandles.length, resetStageView]);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (!stageEl || topic === 'heatmap' || topic === 'position-rr') return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = stageEl.getBoundingClientRect();
      const { viewZoom: curZ, viewPan: curPan } = viewStateRef.current;

      if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
        const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        setViewPan({
          x: curPan.x - rawDelta * (640 / Math.max(120, rect.width)) * 0.5,
          y: curPan.y,
        });
        return;
      }

      const normDelta = Math.max(-180, Math.min(180, e.deltaY));
      const factor = Math.exp(-normDelta * 0.0022);
      const nextZoom = Math.max(0.5, Math.min(3.5, Number((curZ * factor).toFixed(3))));
      const svgX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 640;
      const svgY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 270;
      const ratio = nextZoom / curZ;
      setViewZoom(nextZoom);
      setViewPan({
        x: (svgX - 320) * (1 - ratio) + curPan.x * ratio,
        y: (svgY - 135) * (1 - ratio) + curPan.y * ratio,
      });
    };
    stageEl.addEventListener('wheel', onWheel, { passive: false });
    return () => stageEl.removeEventListener('wheel', onWheel);
  }, [stageEl, topic, isFullscreen]);

  useEffect(() => {
    const onWinMove = (e: MouseEvent) => {
      if (!panDragRef.current.active || !stageWrapRef.current) return;
      const rect = stageWrapRef.current.getBoundingClientRect();
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      setViewPan({
        x: panDragRef.current.startPanX + dx * (640 / Math.max(120, rect.width)),
        y: panDragRef.current.startPanY + dy * (270 / Math.max(120, rect.height)),
      });
    };
    const onWinUp = () => {
      panDragRef.current.active = false;
    };
    window.addEventListener('mousemove', onWinMove);
    window.addEventListener('mouseup', onWinUp);
    return () => {
      window.removeEventListener('mousemove', onWinMove);
      window.removeEventListener('mouseup', onWinUp);
    };
  }, []);

  useEffect(() => {
    if (!playing || topic === 'position-rr' || topic === 'heatmap') return;
    const timer = window.setInterval(() => {
      setStep((prev) => (prev >= activeCandles.length ? 3 : prev + 1));
    }, 900);
    return () => window.clearInterval(timer);
  }, [playing, topic, activeCandles.length]);

  const riskUsd = (accountSize * riskPct) / 100;
  const positionSizeUsd = riskUsd / (stopDistancePct / 100);
  const potentialProfitUsd = riskUsd * rewardMultiple;
  const breakEvenWinRate = (100 / (1 + rewardMultiple)).toFixed(1);

  return (
    <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-violet-500/30 bg-gradient-to-br from-[#071029]/95 via-[#091230]/90 to-[#0F0C29]/95 p-3 sm:p-7 shadow-[0_22px_52px_-26px_rgba(124,58,237,0.45)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#7C3AED]" />
      {/* Header & Topic Tabs */}
      <div className="flex flex-col gap-2.5 sm:gap-4 border-b border-slate-800/90 pb-3 sm:pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs sm:text-sm font-medium text-sky-300">
            Educational Simulation · Interactive Concept Model (Non-Live)
          </p>
          <h3 className="mt-0.5 sm:mt-1 font-display text-lg font-semibold text-white sm:text-3xl">
            {activeTopic.title}
          </h3>
        </div>
        <div className="flex flex-nowrap overflow-x-auto twr-tabs-scroll sm:flex-wrap sm:overflow-visible gap-1 sm:gap-1.5 rounded-xl bg-[#040918] p-1 border border-cyan-500/20">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                topic === t.id
                  ? 'bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#7C3AED] text-white shadow-md shadow-blue-950/60'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Sandbox */}
      <div className="mt-3 sm:mt-6 grid gap-3 sm:gap-6 lg:grid-cols-12">
        {/* Interactive Stage (Left 8 cols) */}
        <motion.div
          key={topic}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="lg:col-span-8 rounded-xl border border-cyan-500/25 bg-[#030714] p-2.5 sm:p-5"
        >
          {topic === 'heatmap' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-400">
                <span>Simulated Orderbook Liquidity Depth (Price Levels vs Resting Size)</span>
                <span className="font-mono-tabular text-cyan-300">Sensitivity: {liquidityIntensity}%</span>
              </div>
              <div className="grid gap-2">
                {[
                  { price: '$98,400', side: 'Ask Liquidity Pool', depth: 92, type: 'ask' },
                  { price: '$97,850', side: 'Minor Ask Shelf', depth: 44, type: 'ask' },
                  { price: '$97,200', side: 'Balanced Spread Zone', depth: 22, type: 'mid' },
                  { price: '$96,500', side: 'Current Spot Equilibrium', depth: 18, type: 'mid' },
                  { price: '$95,900', side: 'Bid Absorption Shelf', depth: 58, type: 'bid' },
                  { price: '$95,100', side: 'High-Density Bid Pool', depth: 95, type: 'bid' },
                ].map((band) => {
                  const scaled = Math.min(100, Math.round((band.depth * liquidityIntensity) / 80));
                  const barColor =
                    band.type === 'ask'
                      ? 'from-amber-500/80 to-rose-500/70'
                      : band.type === 'bid'
                        ? 'from-cyan-500/80 to-blue-600/80'
                        : 'from-slate-600/60 to-slate-500/40';
                  return (
                    <div key={band.price} className="grid grid-cols-12 items-center gap-3">
                      <span className="col-span-3 font-mono-tabular text-xs sm:text-sm text-slate-300">{band.price}</span>
                      <div className="col-span-6 h-7 overflow-hidden rounded bg-slate-900/90 border border-slate-800">
                        <div
                          className={`h-full bg-gradient-to-r ${barColor} transition-all duration-300`}
                          style={{ width: `${scaled}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right text-xs sm:text-sm text-slate-400 truncate">
                        {band.side}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : topic === 'position-rr' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm text-slate-400">Position Geometry Diagram ({direction.toUpperCase()})</span>
                <div className="flex rounded-lg border border-slate-800 bg-[#0A1328] p-0.5">
                  <button
                    type="button"
                    onClick={() => setDirection('long')}
                    className={`rounded-md px-3 py-1 text-xs sm:text-sm font-medium cursor-pointer ${
                      direction === 'long' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
                    }`}
                  >
                    Long Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('short')}
                    className={`rounded-md px-3 py-1 text-xs sm:text-sm font-medium cursor-pointer ${
                      direction === 'short' ? 'bg-rose-500/20 text-rose-300' : 'text-slate-400'
                    }`}
                  >
                    Short Setup
                  </button>
                </div>
              </div>

              <div className="relative h-56 w-full overflow-hidden rounded-lg border border-slate-800 bg-[#030712] p-4 flex flex-col justify-between">
                {direction === 'long' ? (
                  <>
                    <div className="flex-1 rounded-t bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-medium text-emerald-300">Take-Profit Target Zone (+{(stopDistancePct * rewardMultiple).toFixed(1)}%)</span>
                      <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-emerald-300">
                        +${potentialProfitUsd.toFixed(0)}
                      </span>
                    </div>
                    <div className="h-0.5 bg-cyan-400 relative my-1">
                      <span className="absolute right-2 -top-6 text-xs font-mono-tabular text-cyan-300">
                        Entry · Position ${positionSizeUsd.toFixed(0)}
                      </span>
                    </div>
                    <div className="h-16 rounded-b bg-rose-500/15 border border-rose-500/30 px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-medium text-rose-300">Stop-Loss Invalidation (-{stopDistancePct.toFixed(1)}%)</span>
                      <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-rose-300">
                        -${riskUsd.toFixed(0)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="h-16 rounded-t bg-rose-500/15 border border-rose-500/30 px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-medium text-rose-300">Stop-Loss Invalidation (+{stopDistancePct.toFixed(1)}%)</span>
                      <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-rose-300">
                        -${riskUsd.toFixed(0)}
                      </span>
                    </div>
                    <div className="h-0.5 bg-cyan-400 relative my-1">
                      <span className="absolute right-2 -top-6 text-xs font-mono-tabular text-cyan-300">
                        Short Entry · Position ${positionSizeUsd.toFixed(0)}
                      </span>
                    </div>
                    <div className="flex-1 rounded-b bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-medium text-emerald-300">Take-Profit Target Zone (-{(stopDistancePct * rewardMultiple).toFixed(1)}%)</span>
                      <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-emerald-300">
                        +${potentialProfitUsd.toFixed(0)}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg border border-slate-800 bg-[#0A1328] p-3">
                  <div className="text-xs sm:text-sm text-slate-400">Risk Amount</div>
                  <div className="mt-1 font-mono-tabular text-base font-semibold text-white">
                    ${riskUsd.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0A1328] p-3">
                  <div className="text-xs sm:text-sm text-slate-400">Reward Ratio</div>
                  <div className="mt-1 font-mono-tabular text-base font-semibold text-cyan-300">
                    1 : {rewardMultiple.toFixed(1)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0A1328] p-3">
                  <div className="text-xs sm:text-sm text-slate-400">Breakeven Win %</div>
                  <div className="mt-1 font-mono-tabular text-base font-semibold text-white">
                    {breakEvenWinRate}%
                  </div>
                </div>
              </div>
            </div>
          ) : (() => {
            const chartStage = (
              <div
                role={isFullscreen ? 'dialog' : undefined}
                aria-modal={isFullscreen ? true : undefined}
                className={
                  isFullscreen
                    ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#0b1220] p-4 sm:p-6'
                    : 'flex flex-col gap-2'
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="font-mono-tabular">
                    {activeTopic.title} ({Math.round(viewZoom * 100)}%)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewZoom((z) => Math.min(3.5, Number((z * 1.18).toFixed(3))))}
                      title="Zoom In"
                      className="rounded border border-slate-700 bg-[#050B18] p-1.5 text-slate-200 hover:border-cyan-400 cursor-pointer"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewZoom((z) => Math.max(0.5, Number((z / 1.18).toFixed(3))))}
                      title="Zoom Out"
                      className="rounded border border-slate-700 bg-[#050B18] p-1.5 text-slate-200 hover:border-cyan-400 cursor-pointer"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={resetStageView}
                      title="Auto-Fit View"
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#050B18] px-2 py-1 text-xs font-mono-tabular text-slate-200 hover:border-cyan-400 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Auto-Fit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFullscreen((f) => !f)}
                      title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Expand Fullscreen'}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-semibold cursor-pointer ${
                        isFullscreen
                          ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                          : 'border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400'
                      }`}
                    >
                      {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                      <span>{isFullscreen ? 'Exit (Esc)' : 'Expand'}</span>
                    </button>
                  </div>
                </div>
                <div
                  ref={attachStageRef}
                  onDoubleClick={resetStageView}
                  onMouseDown={(e) => {
                    if (e.button !== 0) return;
                    panDragRef.current = {
                      ...panDragRef.current,
                      active: true,
                      startX: e.clientX,
                      startY: e.clientY,
                      startPanX: viewPan.x,
                      startPanY: viewPan.y,
                    };
                  }}
                  onTouchStart={(e) => {
                    if (e.touches.length === 2) {
                      const dx = e.touches[0].clientX - e.touches[1].clientX;
                      const dy = e.touches[0].clientY - e.touches[1].clientY;
                      panDragRef.current.pinchDist = Math.max(10, Math.hypot(dx, dy));
                      panDragRef.current.pinchZoom = viewZoom;
                      panDragRef.current.active = false;
                      return;
                    }
                    if (e.touches[0]) {
                      panDragRef.current.active = true;
                      panDragRef.current.startX = e.touches[0].clientX;
                      panDragRef.current.startY = e.touches[0].clientY;
                      panDragRef.current.startPanX = viewPan.x;
                      panDragRef.current.startPanY = viewPan.y;
                      panDragRef.current.pinchDist = null;
                    }
                  }}
                  onTouchMove={(e) => {
                    if (e.touches.length === 2 && panDragRef.current.pinchDist) {
                      const dx = e.touches[0].clientX - e.touches[1].clientX;
                      const dy = e.touches[0].clientY - e.touches[1].clientY;
                      const dist = Math.max(10, Math.hypot(dx, dy));
                      const factor = dist / panDragRef.current.pinchDist;
                      setViewZoom(
                        Math.max(0.5, Math.min(3.5, Number((panDragRef.current.pinchZoom * factor).toFixed(3)))),
                      );
                      return;
                    }
                    if (e.touches[0] && panDragRef.current.active && stageWrapRef.current) {
                      const rect = stageWrapRef.current.getBoundingClientRect();
                      const dx = e.touches[0].clientX - panDragRef.current.startX;
                      const dy = e.touches[0].clientY - panDragRef.current.startY;
                      setViewPan({
                        x: panDragRef.current.startPanX + dx * (640 / Math.max(120, rect.width)),
                        y: panDragRef.current.startPanY + dy * (270 / Math.max(120, rect.height)),
                      });
                    }
                  }}
                  onTouchEnd={() => {
                    panDragRef.current.active = false;
                    panDragRef.current.pinchDist = null;
                  }}
                  className={`select-none touch-none overflow-hidden rounded-lg ${
                    isFullscreen ? 'flex-1 min-h-0 w-full cursor-grab active:cursor-grabbing' : 'cursor-grab active:cursor-grabbing'
                  }`}
                >
                  <svg
                    viewBox="0 0 640 270"
                    className={isFullscreen ? 'w-full h-full' : 'w-full h-64 sm:h-72'}
                  >
                    <g transform={`translate(${320 + viewPan.x}, ${135 + viewPan.y}) scale(${viewZoom}) translate(-320, -135)`}>
                      {/* Subtle Coordinate Grid */}
                      {[50, 100, 150, 200].map((y) => (
                        <line
                          key={y}
                          x1="20"
                          y1={y}
                          x2="620"
                          y2={y}
                          stroke="rgba(148,163,184,0.1)"
                          strokeDasharray="4 4"
                        />
                      ))}

                      {/* Topic-specific Structural Overlays */}
                      {topic === 'liquidity-grab' && (
                        <>
                          <line x1="60" y1="104" x2="580" y2="104" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="5 4" />
                          <text x="72" y="97" fill="#fbbf24" fontSize="12" fontFamily="JetBrains Mono">
                            Buy-Side Liquidity (Equal Highs)
                          </text>
                        </>
                      )}

                      {topic === 'fvg-ob' && (
                        <>
                          <rect x="110" y="160" width="460" height="24" fill="rgba(37,99,235,0.14)" stroke="rgba(59,130,246,0.45)" />
                          <text x="120" y="176" fill="#93c5fd" fontSize="12" fontFamily="JetBrains Mono">
                            Bullish Order Block Zone
                          </text>
                          <rect x="195" y="116" width="375" height="24" fill="rgba(16,185,129,0.16)" />
                          <text x="205" y="132" fill="#6ee7b7" fontSize="12" fontFamily="JetBrains Mono">
                            Fair Value Gap (Imbalance)
                          </text>
                        </>
                      )}

                      {topic === 'support-volume' && (
                        <>
                          <rect x="40" y="122" width="320" height="32" fill="rgba(148,163,184,0.08)" stroke="rgba(148,163,184,0.3)" />
                          <text x="48" y="116" fill="#cbd5e1" fontSize="12" fontFamily="JetBrains Mono">
                            Resistance Shelf · Compression Range
                          </text>
                        </>
                      )}

                      {topic === 'structure' && step >= 9 && (
                        <line x1="160" y1="138" x2="520" y2="138" stroke="#f43f5e" strokeWidth="1.2" strokeDasharray="4 4" />
                      )}

                      {/* Candlesticks + Volume Bars */}
                      {activeCandles.slice(0, step).map((c, idx) => {
                        const spacing = 560 / activeCandles.length;
                        const cx = 52 + idx * spacing;
                        const mapY = (val: number) => 210 - val * 2.1;
                        const yOpen = mapY(c.o);
                        const yClose = mapY(c.c);
                        const yHigh = mapY(c.h);
                        const yLow = mapY(c.l);
                        const bullish = c.c >= c.o;
                        const color = bullish ? '#06b6d4' : '#3b82f6';
                        const bodyTop = Math.min(yOpen, yClose);
                        const bodyH = Math.max(4, Math.abs(yOpen - yClose));
                        const volH = (c.vol / 100) * 34;

                        return (
                          <g key={idx}>
                            {/* Volume Bar */}
                            <rect
                              x={cx - 6}
                              y={255 - volH}
                              width={12}
                              height={volH}
                              fill={bullish ? 'rgba(6,182,212,0.28)' : 'rgba(59,130,246,0.28)'}
                              rx="2"
                            />
                            {/* Wick */}
                            <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.8" />
                            {/* Body */}
                            <rect
                              x={cx - 8}
                              y={bodyTop}
                              width={16}
                              height={bodyH}
                              fill={color}
                              rx="2"
                            />
                            {c.label && (
                              <text
                                x={cx}
                                y={yHigh - 7}
                                textAnchor="middle"
                                fill="#e2e8f0"
                                fontSize="11.5"
                                fontFamily="JetBrains Mono"
                              >
                                {c.label}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </g>
                  </svg>
                </div>
              </div>
            );
            return isFullscreen && typeof document !== 'undefined'
              ? createPortal(chartStage, document.body)
              : chartStage;
          })()}
          </motion.div>

        {/* Control & Concept Deck (Right 4 cols) */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-3 sm:gap-5 rounded-xl border border-slate-800/90 bg-[#050B18] p-3 sm:p-5">
          <div className="space-y-2.5 sm:space-y-4">
            <p className="text-sm sm:text-base leading-relaxed text-slate-300">{activeTopic.summary}</p>
            <div className="rounded-lg border border-slate-800 bg-[#0A1328] p-3 sm:p-4">
              <div className="text-xs sm:text-sm font-semibold text-cyan-300">Key Principle</div>
              <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-300">{activeTopic.keyTakeaway}</p>
            </div>

            {topic === 'heatmap' && (
              <div className="space-y-2 pt-1">
                <div className="flex justify-between text-sm text-slate-300">
                  <label htmlFor="liq-slider">Orderbook Sensitivity</label>
                  <span className="font-mono-tabular">{liquidityIntensity}%</span>
                </div>
                <input
                  id="liq-slider"
                  type="range"
                  min={30}
                  max={100}
                  value={liquidityIntensity}
                  onChange={(e) => setLiquidityIntensity(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            )}

            {topic === 'position-rr' && (
              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex justify-between text-sm text-slate-300">
                    <label htmlFor="acct-slider">Account Capital</label>
                    <span className="font-mono-tabular">${accountSize.toLocaleString()}</span>
                  </div>
                  <input
                    id="acct-slider"
                    type="range"
                    min={1000}
                    max={100000}
                    step={1000}
                    value={accountSize}
                    onChange={(e) => setAccountSize(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm text-slate-300">
                    <label htmlFor="risk-slider">Risk per Trade</label>
                    <span className="font-mono-tabular">{riskPct.toFixed(1)}%</span>
                  </div>
                  <input
                    id="risk-slider"
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.5}
                    value={riskPct}
                    onChange={(e) => setRiskPct(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm text-slate-300">
                    <label htmlFor="sl-slider">Stop-Loss Distance</label>
                    <span className="font-mono-tabular">{stopDistancePct.toFixed(1)}%</span>
                  </div>
                  <input
                    id="sl-slider"
                    type="range"
                    min={0.5}
                    max={8}
                    step={0.5}
                    value={stopDistancePct}
                    onChange={(e) => setStopDistancePct(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm text-slate-300">
                    <label htmlFor="rr-slider">Reward Target (R)</label>
                    <span className="font-mono-tabular">{rewardMultiple.toFixed(1)}R</span>
                  </div>
                  <input
                    id="rr-slider"
                    type="range"
                    min={1}
                    max={6}
                    step={0.2}
                    value={rewardMultiple}
                    onChange={(e) => setRewardMultiple(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {topic !== 'position-rr' && topic !== 'heatmap' && (
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStep((s) => (s >= activeCandles.length ? 1 : s + 1));
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <StepForward className="h-4 w-4" />
                <span>Step</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(3);
                  setPlaying(true);
                }}
                aria-label="Reset animation"
                className="inline-flex items-center justify-center rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <span className="ml-auto font-mono-tabular text-sm text-slate-400">
                {step}/{activeCandles.length}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
