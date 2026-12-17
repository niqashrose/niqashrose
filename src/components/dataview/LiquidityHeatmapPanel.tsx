import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flame, ArrowUpDown, Layers, Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  DataViewHeatmapFrame,
  DataViewLiquidityDeltaEvent,
  DataViewOrderBook,
} from '../../types/dataView';

interface LiquidityHeatmapPanelProps {
  heatmapFrames: DataViewHeatmapFrame[];
  heatmapStep: number;
  sessionStartedAt: number;
  orderBook: DataViewOrderBook;
  liquidityDeltas: DataViewLiquidityDeltaEvent[];
  historicalNote: string;
  focusMode?: 'split' | 'heatmap' | 'orderbook';
}

function fmtUsd(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function fmtPrice(p: number): string {
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

export function LiquidityHeatmapPanel({
  heatmapFrames,
  heatmapStep,
  sessionStartedAt,
  orderBook,
  liquidityDeltas,
  historicalNote,
  focusMode = 'split',
}: LiquidityHeatmapPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rightTab, setRightTab] = useState<'ladder' | 'deltas'>(
    focusMode === 'heatmap' ? 'deltas' : 'ladder',
  );

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [visibleSlots, setVisibleSlots] = useState(150);
  const [slotShift, setSlotShift] = useState(0);
  const [autoScale, setAutoScale] = useState(true);
  const [lockedRange, setLockedRange] = useState<{ min: number; max: number } | null>(null);
  const [priceZoom, setPriceZoom] = useState(1);
  const [priceOffset, setPriceOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [axisHovered, setAxisHovered] = useState(false);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startSlots: number;
    startShift: number;
    fracX: number;
  } | null>(null);
  const dragRef = useRef<{
    mode: 'none' | 'pan' | 'yscale';
    startX: number;
    startY: number;
    origSlotShift: number;
    origPriceOffset: number;
    origPriceZoom: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    origSlotShift: 0,
    origPriceOffset: 0,
    origPriceZoom: 1,
  });

  const metricsRef = useRef<{
    rawMin: number;
    rawMax: number;
    span: number;
    plotH: number;
    visibleSlots: number;
    hasData: boolean;
  }>({
    rawMin: 0,
    rawMax: 1,
    span: 1,
    plotH: 300,
    visibleSlots: 150,
    hasData: false,
  });

  const navRef = useRef({ visibleSlots, slotShift });
  navRef.current = { visibleSlots, slotShift };

  useEffect(() => {
    if (focusMode === 'heatmap') setRightTab('deltas');
    else setRightTab('ladder');
  }, [focusMode]);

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

  const unlockAutoScale = useCallback(() => {
    if (!metricsRef.current.hasData) return;
    setAutoScale(false);
    setLockedRange((prev) =>
      prev ?? { min: metricsRef.current.rawMin, max: metricsRef.current.rawMax },
    );
  }, []);

  // Native non-passive wheel zoom
  useEffect(() => {
    if (focusMode === 'orderbook') return;
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const plotW = Math.max(100, rect.width - 84);
      const localX = e.clientX - rect.left;
      const { visibleSlots: curSlots, slotShift: curShift } = navRef.current;

      if (localX >= plotW || e.altKey) {
        unlockAutoScale();
        const normDelta = Math.max(-180, Math.min(180, e.deltaY));
        const factor = Math.exp(-normDelta * 0.0018);
        setPriceZoom((z) => Math.max(0.2, Math.min(8, Number((z * factor).toFixed(3)))));
        return;
      }

      if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
        const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const colW = Math.max(1, plotW / curSlots);
        setSlotShift(Math.max(-120, Math.min(180, curShift - rawDelta / (colW * 1.5))));
        return;
      }

      const normDelta = Math.max(-180, Math.min(180, e.deltaY));
      const factor = Math.exp(normDelta * 0.0015);
      const nextSlots = Math.max(24, Math.min(260, Number((curSlots * factor).toFixed(2))));
      const fracX = Math.max(0, Math.min(1, localX / Math.max(1, plotW)));
      const nextShift = curShift - (1 - fracX) * (nextSlots - curSlots);
      setVisibleSlots(nextSlots);
      setSlotShift(Math.max(-120, Math.min(180, nextShift)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [focusMode, unlockAutoScale, isFullscreen]);

  useEffect(() => {
    if (focusMode === 'orderbook') return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#060A13';
      ctx.fillRect(0, 0, width, height);

      if (heatmapFrames.length === 0) {
        metricsRef.current.hasData = false;
        ctx.fillStyle = '#64748B';
        ctx.font = '700 13px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Recording first live L2 resting depth snapshots...', width / 2, height / 2);
        return;
      }

      const axisW = 84;
      const bottomH = 24;
      const plotW = Math.max(120, width - axisW);
      const plotH = Math.max(180, height - bottomH);

      let rawMin = Infinity;
      let rawMax = -Infinity;
      let maxLiq = 1;

      for (const f of heatmapFrames) {
        for (const [p, bidUsd, askUsd] of f.levels) {
          if (p < rawMin) rawMin = p;
          if (p > rawMax) rawMax = p;
          if (bidUsd > maxLiq) maxLiq = bidUsd;
          if (askUsd > maxLiq) maxLiq = askUsd;
        }
      }

      if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax) || rawMax <= rawMin) {
        metricsRef.current.hasData = false;
        return;
      }

      if (!autoScale && lockedRange) {
        rawMin = lockedRange.min;
        rawMax = lockedRange.max;
      }

      const baseSpan = Math.max(1e-9, rawMax - rawMin);
      const center = (rawMin + rawMax) / 2 + priceOffset;
      const span = baseSpan / Math.max(0.2, Math.min(8, priceZoom));
      const minP = center - span / 2;
      const maxP = center + span / 2;

      metricsRef.current = {
        rawMin,
        rawMax,
        span,
        plotH,
        visibleSlots,
        hasData: true,
      };

      const yFromPrice = (p: number) => plotH - ((p - minP) / span) * (plotH - 12) - 6;

      const maxSlots = Math.max(24, visibleSlots);
      const colW = plotW / maxSlots;
      const startSlot = maxSlots - heatmapFrames.length + slotShift;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, plotW, plotH);
      ctx.clip();

      if (startSlot > 4) {
        ctx.fillStyle = 'rgba(13, 19, 33, 0.45)';
        ctx.fillRect(0, 0, startSlot * colW, plotH);
        ctx.fillStyle = '#64748B';
        ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        if (startSlot * colW > 130) {
          ctx.fillText('Pre-session (no exchange history)', (startSlot * colW) / 2, plotH / 2);
        }
      }

      const stepPx = Math.max(3, (heatmapStep / span) * (plotH - 12));

      for (let fIdx = 0; fIdx < heatmapFrames.length; fIdx++) {
        const frame = heatmapFrames[fIdx];
        const x = (startSlot + fIdx) * colW;
        if (x + colW < 0 || x > plotW) continue;
        for (const [p, bidUsd, askUsd] of frame.levels) {
          const y = yFromPrice(p);
          if (y + stepPx < 0 || y - stepPx > plotH) continue;
          const totalUsd = bidUsd + askUsd;
          if (totalUsd <= 0) continue;
          const intensity = Math.min(1, Math.sqrt(totalUsd / maxLiq));
          if (askUsd >= bidUsd) {
            const r = 245;
            const g = Math.round(158 - intensity * 95);
            const b = Math.round(66 - intensity * 30);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.18 + intensity * 0.78})`;
          } else {
            const r = Math.round(20 + intensity * 16);
            const g = Math.round(165 + intensity * 70);
            const b = Math.round(210 + intensity * 45);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.18 + intensity * 0.78})`;
          }
          ctx.fillRect(x, y - stepPx / 2, Math.max(1.5, colW + 0.5), stepPx);
        }
      }

      // Overlay live mid-price trajectory line across frames
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      heatmapFrames.forEach((f, idx) => {
        const x = (startSlot + idx) * colW + colW / 2;
        const y = yFromPrice(f.midPrice);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.restore();

      // Right price axis
      ctx.fillStyle = axisHovered || dragRef.current.mode === 'yscale' ? '#0A162D' : '#060A13';
      ctx.fillRect(plotW, 0, axisW, plotH);
      ctx.strokeStyle = axisHovered ? 'rgba(56, 189, 248, 0.42)' : 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.moveTo(plotW + 0.5, 0);
      ctx.lineTo(plotW + 0.5, plotH);
      ctx.stroke();

      ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'left';
      for (let i = 0; i <= 5; i++) {
        const p = minP + (span * (5 - i)) / 5;
        const y = yFromPrice(p);
        if (y > 8 && y < plotH - 8) {
          ctx.fillText(fmtPrice(p), plotW + 6, y + 4);
        }
      }

      // Bottom time labels
      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'left';
      ctx.fillText(
        `Session start: ${new Date(sessionStartedAt).toLocaleTimeString()}`,
        8,
        height - 7,
      );
      const latest = heatmapFrames[heatmapFrames.length - 1];
      ctx.textAlign = 'right';
      ctx.fillText(
        `Latest: ${new Date(latest.timestamp).toLocaleTimeString()} (${heatmapFrames.length} frames)`,
        plotW - 6,
        height - 7,
      );
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    heatmapFrames,
    heatmapStep,
    sessionStartedAt,
    focusMode,
    visibleSlots,
    slotShift,
    autoScale,
    lockedRange,
    priceZoom,
    priceOffset,
    axisHovered,
    isFullscreen,
  ]);

  const resetAll = () => {
    setVisibleSlots(150);
    setSlotShift(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
  };

  const depthLimit = focusMode === 'orderbook' ? 16 : 8;
  const maxDepthUsd = Math.max(
    1,
    ...orderBook.bids.slice(0, depthLimit).map((b) => b.usdValue),
    ...orderBook.asks.slice(0, depthLimit).map((a) => a.usdValue),
  );

  const renderLadder = (rows: number) => (
    <div className="space-y-2">
      <div className="grid grid-cols-3 px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400">
        <span>Price (USDT)</span>
        <span className="text-right">Size</span>
        <span className="text-right">Notional</span>
      </div>
      {/* Asks (reversed so lowest ask near spread) */}
      <div className="space-y-1 font-bold">
        {orderBook.asks
          .slice(0, rows)
          .reverse()
          .map((lvl) => {
            const pct = Math.min(100, (lvl.usdValue / maxDepthUsd) * 100);
            return (
              <div key={`ask-${lvl.price}`} className="relative grid grid-cols-3 items-center px-2 py-1 rounded-lg overflow-hidden">
                <div
                  className="absolute inset-y-0 right-0 bg-[#FF3B5C]/20"
                  style={{ width: `${pct}%` }}
                />
                <span className="relative text-[#FF3B5C] font-extrabold">${fmtPrice(lvl.price)}</span>
                <span className="relative text-right text-slate-300">{lvl.baseQty.toFixed(2)}</span>
                <span className="relative text-right text-slate-100">{fmtUsd(lvl.usdValue)}</span>
              </div>
            );
          })}
      </div>

      {/* Spread Bar */}
      <div className="flex items-center justify-between rounded-xl border border-[#00F0FF]/25 bg-[#05080F]/75 px-3 py-1.5 text-xs font-bold text-[#00F0FF]">
        <span className="font-display font-extrabold">SPREAD</span>
        <span>
          {orderBook.spread !== null ? `$${fmtPrice(orderBook.spread)}` : '—'} (
          {orderBook.spreadBps !== null ? `${orderBook.spreadBps.toFixed(2)} bps` : '—'})
        </span>
      </div>

      {/* Bids */}
      <div className="space-y-1 font-bold">
        {orderBook.bids.slice(0, rows).map((lvl) => {
          const pct = Math.min(100, (lvl.usdValue / maxDepthUsd) * 100);
          return (
            <div key={`bid-${lvl.price}`} className="relative grid grid-cols-3 items-center px-2 py-1 rounded-lg overflow-hidden">
              <div
                className="absolute inset-y-0 right-0 bg-[#00E676]/20"
                style={{ width: `${pct}%` }}
              />
              <span className="relative text-[#00E676] font-extrabold">${fmtPrice(lvl.price)}</span>
              <span className="relative text-right text-slate-300">{lvl.baseQty.toFixed(2)}</span>
              <span className="relative text-right text-slate-100">{fmtUsd(lvl.usdValue)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderDeltas = () =>
    liquidityDeltas.length === 0 ? (
      <div className="flex h-full min-h-[240px] items-center justify-center p-4 text-center text-sm text-slate-400">
        Monitoring L2 limit order additions (stacking) and cancellations (pulling)...
      </div>
    ) : (
      <div className="divide-y divide-slate-800/50 font-bold">
        {liquidityDeltas.map((ev) => (
          <div key={ev.id} className="flex items-center justify-between py-2 px-1.5 text-xs">
            <div>
              <span
                className={`font-extrabold uppercase ${
                  ev.action === 'added' ? 'text-[#00E676]' : 'text-amber-400'
                }`}
              >
                {ev.action === 'added' ? 'STACKED' : 'PULLED'}
              </span>{' '}
              <span className={ev.side === 'bid' ? 'text-[#00F0FF]' : 'text-[#FF3B5C]'}>
                {ev.side.toUpperCase()}
              </span>{' '}
              <span className="text-slate-300">@ ${fmtPrice(ev.price)}</span>
            </div>
            <div className="text-right">
              <span className="text-white font-extrabold">
                {ev.deltaUsd >= 0 ? '+' : '-'}
                {fmtUsd(Math.abs(ev.deltaUsd))}
              </span>
              <span className="ml-2 text-slate-400 uppercase">{ev.exchange}</span>
            </div>
          </div>
        ))}
      </div>
    );

  const panelNode = (
    <div
      role={isFullscreen ? 'dialog' : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? 'Full Screen Liquidity Heatmap' : undefined}
      className={
        isFullscreen
          ? 'dm-coinglass-theme fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#080A0F]'
          : 'dm-coinglass-theme dv-glass-card flex flex-col overflow-hidden'
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E232D] bg-[#0B0E14] px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2">
          {focusMode === 'orderbook' ? (
            <Layers className="h-4 w-4 text-[#00F0FF]" />
          ) : (
            <Flame className="h-4 w-4 text-amber-400" />
          )}
          <h3 className="font-display text-[15px] font-extrabold tracking-wide text-white uppercase">
            {focusMode === 'orderbook'
              ? 'Live L2 Order Book & Stacking / Pulling Feed'
              : focusMode === 'heatmap'
                ? 'Live L2 Resting Liquidity Heatmap'
                : 'L2 Liquidity Heatmap & Depth Book'}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono-tabular text-[13px] font-bold text-slate-300">
          <span>
            Bid Depth <strong className="text-[#00E676]">{fmtUsd(orderBook.totalBidUsd)}</strong>
          </span>
          <span>
            Ask Depth <strong className="text-[#FF3B5C]">{fmtUsd(orderBook.totalAskUsd)}</strong>
          </span>
          <span>
            Imbalance{' '}
            <strong className={orderBook.bidAskImbalancePct >= 0 ? 'text-[#00E676]' : 'text-[#FF3B5C]'}>
              {orderBook.bidAskImbalancePct >= 0 ? '+' : ''}
              {orderBook.bidAskImbalancePct.toFixed(1)}%
            </strong>
          </span>
          {focusMode !== 'orderbook' && (
            <div className="ml-1 flex items-center gap-1 border-l border-sky-400/15 pl-2">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setVisibleSlots((s) => Math.max(24, Math.round(s * 0.8)))}
                className="rounded-lg border border-sky-400/20 bg-[#05080F]/80 p-1.5 text-slate-300 hover:border-[#00F0FF]/50 hover:text-white transition cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setVisibleSlots((s) => Math.min(260, Math.round(s * 1.25)))}
                className="rounded-lg border border-sky-400/20 bg-[#05080F]/80 p-1.5 text-slate-300 hover:border-[#00F0FF]/50 hover:text-white transition cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetAll}
                title="Auto-Fit Heatmap"
                className="inline-flex items-center gap-1 rounded-lg border border-sky-400/20 bg-[#05080F]/80 px-2 py-1 text-xs text-cyan-300 hover:border-[#00F0FF]/50 hover:text-white transition cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Auto-Fit</span>
              </button>
              <button
                type="button"
                aria-label={isFullscreen ? 'Exit full screen' : 'Expand heatmap'}
                onClick={() => setIsFullscreen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition cursor-pointer ${
                  isFullscreen
                    ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                    : 'border-sky-400/20 bg-[#05080F]/80 text-slate-200 hover:border-[#00F0FF]/50 hover:text-white'
                }`}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Exit (Esc)</span>
                  </>
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {focusMode === 'orderbook' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-sky-400/15 p-3.5 font-mono-tabular text-[13px] max-h-[540px] overflow-y-auto">
            {renderLadder(16)}
          </div>
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex items-center gap-2 border-b border-sky-400/15 bg-[#060C18]/90 px-4 py-2.5 font-display text-xs font-bold text-white">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#00F0FF]" />
              <span>Real-Time Stacking / Pulling Deltas ({liquidityDeltas.length})</span>
            </div>
            <div className="max-h-[490px] overflow-y-auto p-3 font-mono-tabular">
              {renderDeltas()}
            </div>
          </div>
        </div>
      ) : (
        <div
          className={
            isFullscreen
              ? 'flex-1 min-h-0 grid grid-cols-1 grid-rows-[minmax(260px,1.35fr)_minmax(180px,0.65fr)] lg:grid-rows-1 lg:grid-cols-12'
              : 'grid grid-cols-1 lg:grid-cols-12'
          }
        >
          {/* Bookmap-style Heatmap */}
          <div
            className={`${
              focusMode === 'heatmap' ? 'lg:col-span-8' : 'lg:col-span-7'
            } flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-sky-400/15`}
          >
            <div
              ref={containerRef}
              onDoubleClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                if (e.clientX - rect.left >= rect.width - 84) {
                  setAutoScale(true);
                  setLockedRange(null);
                  setPriceZoom(1);
                  setPriceOffset(0);
                } else {
                  resetAll();
                }
              }}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const plotW = Math.max(100, rect.width - 84);
                const x = e.clientX - rect.left;
                activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                try {
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                if (activePointersRef.current.size === 2) {
                  const pts = Array.from(activePointersRef.current.values());
                  const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
                  const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
                  const fracX = Math.max(0, Math.min(1, midX / Math.max(1, plotW)));
                  dragRef.current.mode = 'none';
                  pinchRef.current = {
                    startDist: dist,
                    startSlots: visibleSlots,
                    startShift: slotShift,
                    fracX,
                  };
                  setIsDragging(false);
                  return;
                }
                unlockAutoScale();
                setIsDragging(true);
                dragRef.current = {
                  mode: x >= plotW ? 'yscale' : 'pan',
                  startX: e.clientX,
                  startY: e.clientY,
                  origSlotShift: slotShift,
                  origPriceOffset: priceOffset,
                  origPriceZoom: priceZoom,
                };
              }}
              onPointerMove={(e) => {
                if (activePointersRef.current.has(e.pointerId)) {
                  activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                }
                if (pinchRef.current && activePointersRef.current.size >= 2) {
                  const pts = Array.from(activePointersRef.current.values());
                  const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
                  const ratio = pinchRef.current.startDist / dist;
                  const nextSlots = Math.max(24, Math.min(260, Number((pinchRef.current.startSlots * ratio).toFixed(2))));
                  const nextShift =
                    pinchRef.current.startShift -
                    (1 - pinchRef.current.fracX) * (nextSlots - pinchRef.current.startSlots);
                  setVisibleSlots(nextSlots);
                  setSlotShift(Math.max(-120, Math.min(180, nextShift)));
                  return;
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const plotW = Math.max(100, rect.width - 84);
                const x = e.clientX - rect.left;
                if (dragRef.current.mode === 'yscale') {
                  const dy = e.clientY - dragRef.current.startY;
                  const factor = Math.exp(-dy / 140);
                  setPriceZoom(Math.max(0.2, Math.min(8, Number((dragRef.current.origPriceZoom * factor).toFixed(3)))));
                  return;
                }
                if (dragRef.current.mode === 'pan') {
                  const dx = e.clientX - dragRef.current.startX;
                  const dy = e.clientY - dragRef.current.startY;
                  const colW = Math.max(1, plotW / metricsRef.current.visibleSlots);
                  setSlotShift(Math.max(-120, Math.min(180, dragRef.current.origSlotShift + dx / colW)));
                  const pricePerPx = metricsRef.current.span / Math.max(120, metricsRef.current.plotH - 12);
                  setPriceOffset(dragRef.current.origPriceOffset + dy * pricePerPx);
                  return;
                }
                setAxisHovered(x >= plotW);
              }}
              onPointerUp={(e) => {
                activePointersRef.current.delete(e.pointerId);
                if (activePointersRef.current.size < 2) pinchRef.current = null;
                dragRef.current.mode = 'none';
                setIsDragging(false);
                try {
                  (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
              }}
              onPointerCancel={(e) => {
                activePointersRef.current.delete(e.pointerId);
                if (activePointersRef.current.size < 2) pinchRef.current = null;
                dragRef.current.mode = 'none';
                setIsDragging(false);
              }}
              onPointerLeave={() => {
                setAxisHovered(false);
                if (activePointersRef.current.size === 0) {
                  dragRef.current.mode = 'none';
                  setIsDragging(false);
                }
              }}
              className={`relative w-full select-none touch-none ${
                isFullscreen
                  ? 'flex-1 min-h-0'
                  : focusMode === 'heatmap'
                    ? 'h-[360px] sm:h-[440px]'
                    : 'h-[320px] sm:h-[360px]'
              } ${
                axisHovered || dragRef.current.mode === 'yscale'
                  ? 'cursor-ns-resize'
                  : isDragging
                    ? 'cursor-grabbing'
                    : 'cursor-crosshair'
              }`}
            >
              <canvas ref={canvasRef} className="block h-full w-full" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-400/15 bg-[#060C18]/90 px-3.5 py-2 text-xs font-mono-tabular font-bold text-slate-400 shrink-0">
              <span className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#00F0FF] inline-block" /> Bid Liquidity
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500 inline-block" /> Ask Liquidity
                </span>
              </span>
              <span>Bucket step: {heatmapStep}</span>
            </div>
          </div>

          {/* Right Column: Depth Ladder vs Pulling/Stacking Feed */}
          <div className={`${focusMode === 'heatmap' ? 'lg:col-span-4' : 'lg:col-span-5'} flex flex-col min-h-0`}>
            <div className="relative grid grid-cols-2 border-b border-sky-400/15 bg-[#060C18]/90 font-display text-xs font-bold shrink-0">
              <button
                type="button"
                onClick={() => setRightTab('ladder')}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 cursor-pointer transition-colors ${
                  rightTab === 'ladder' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-[#00F0FF]" /> Depth Ladder
              </button>
              <button
                type="button"
                onClick={() => setRightTab('deltas')}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 cursor-pointer transition-colors ${
                  rightTab === 'deltas' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[#00F0FF]" /> Stacking / Pulling ({liquidityDeltas.length})
              </button>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-1/2 bg-[#00F0FF] shadow-[0_0_12px_#00F0FF] transition-transform duration-200 ease-out"
                style={{ transform: `translateX(${rightTab === 'ladder' ? 0 : 100}%)` }}
              />
            </div>

            <div
              className={`${
                isFullscreen ? 'flex-1 min-h-0' : focusMode === 'heatmap' ? 'h-[410px]' : 'h-[330px]'
              } overflow-y-auto p-3 font-mono-tabular text-xs`}
            >
              {rightTab === 'ladder' ? renderLadder(8) : renderDeltas()}
            </div>
          </div>
        </div>
      )}

      {/* Honest Session Note */}
      <div className="border-t border-sky-400/15 bg-[#060C18]/90 px-4 py-2.5 text-xs text-slate-400 shrink-0">
        {historicalNote}
      </div>
    </div>
  );

  if (isFullscreen && typeof document !== 'undefined') {
    return createPortal(panelNode, document.body);
  }
  return panelNode;
}
