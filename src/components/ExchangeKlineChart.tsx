import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { ExchangeId, KlineInterval, MarketCategory, OhlcvCandle } from '../types/market';
import { TradeWithRoseLoader } from './TradeWithRoseLoader';

interface ExchangeKlineChartProps {
  exchangeId: ExchangeId;
  marketType: MarketCategory;
  pair: string;
  interval: KlineInterval;
  showIndicators: boolean;
  heightClass?: string;
}

function calcSma(candles: OhlcvCandle[], period: number): Array<number | null> {
  return candles.map((_, idx) => {
    if (idx < period - 1) return null;
    let sum = 0;
    for (let j = idx - period + 1; j <= idx; j++) sum += candles[j].close;
    return sum / period;
  });
}

function calcEma(candles: OhlcvCandle[], period: number): Array<number | null> {
  const k = 2 / (period + 1);
  let prev: number | null = null;
  return candles.map((c, idx) => {
    if (idx < period - 1) return null;
    if (prev === null) {
      let sum = 0;
      for (let j = idx - period + 1; j <= idx; j++) sum += candles[j].close;
      prev = sum / period;
      return prev;
    }
    prev = c.close * k + prev * (1 - k);
    return prev;
  });
}

export function ExchangeKlineChart({
  exchangeId,
  marketType,
  pair,
  interval,
  showIndicators,
  heightClass = 'h-[440px] sm:h-[540px]',
}: ExchangeKlineChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [candles, setCandles] = useState<OhlcvCandle[]>([]);
  const [source, setSource] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(96);
  const [rightOffset, setRightOffset] = useState(0);
  const [autoScale, setAutoScale] = useState(true);
  const [lockedRange, setLockedRange] = useState<{ min: number; max: number } | null>(null);
  const [priceZoom, setPriceZoom] = useState(1);
  const [priceOffset, setPriceOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [axisHovered, setAxisHovered] = useState(false);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startVisibleCount: number;
    startRightOffset: number;
    fracFromRight: number;
  } | null>(null);
  const dragRef = useRef<{
    mode: 'none' | 'pan' | 'yscale';
    startX: number;
    startY: number;
    origRightOffset: number;
    origPriceOffset: number;
    origPriceZoom: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    origRightOffset: 0,
    origPriceOffset: 0,
    origPriceZoom: 1,
  });

  const metricsRef = useRef<{
    rawMin: number;
    rawMax: number;
    totalRangeP: number;
    priceH: number;
    hasData: boolean;
  }>({
    rawMin: 0,
    rawMax: 1,
    totalRangeP: 1,
    priceH: 300,
    hasData: false,
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    metricsRef.current.hasData = false;
    setVisibleCount(96);
    setRightOffset(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);

    fetch(
      `/api/market/klines?exchange=${encodeURIComponent(exchangeId)}&marketType=${encodeURIComponent(
        marketType,
      )}&symbol=${encodeURIComponent(pair)}&interval=${encodeURIComponent(interval)}&limit=140`,
    )
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || `HTTP ${r.status}`);
        return json;
      })
      .then((data) => {
        if (cancelled) return;
        setCandles(Array.isArray(data.candles) ? data.candles : []);
        setSource(data.source || `${exchangeId} API`);
        setUpdatedAt(data.updatedAt || '');
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load exchange candles.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [exchangeId, marketType, pair, interval]);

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

  const viewSlice = useMemo(() => {
    const total = candles.length;
    if (total === 0) {
      return {
        clampedCount: 96,
        minRight: -36,
        maxRight: 0,
        clampedRight: 0,
        leftEdgeFloat: 0,
        startIdx: 0,
        endIdx: 0,
      };
    }
    const clampedCount = Math.min(Math.max(8, total), Math.max(8, visibleCount));
    const maxRight = Math.max(0, total - 4);
    const minRight = -Math.max(4, clampedCount * 0.45);
    const clampedRight = Math.max(minRight, Math.min(maxRight, rightOffset));
    const rightEdgeFloat = total - clampedRight;
    const leftEdgeFloat = rightEdgeFloat - clampedCount;
    const startIdx = Math.max(0, Math.floor(leftEdgeFloat));
    const endIdx = Math.min(total, Math.ceil(rightEdgeFloat));
    return {
      clampedCount,
      minRight,
      maxRight,
      clampedRight,
      leftEdgeFloat,
      startIdx,
      endIdx,
    };
  }, [candles.length, visibleCount, rightOffset]);

  const viewSliceRef = useRef(viewSlice);
  viewSliceRef.current = viewSlice;

  const unlockAutoScale = useCallback(() => {
    if (!metricsRef.current.hasData) return;
    setAutoScale(false);
    setLockedRange((prev) =>
      prev ?? { min: metricsRef.current.rawMin, max: metricsRef.current.rawMax },
    );
  }, []);

  // Native non-passive wheel zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const plotRight = rect.width - 72;
      const plotW = Math.max(100, plotRight - 14);
      const localX = e.clientX - rect.left;
      const vs = viewSliceRef.current;

      if (localX >= plotRight || e.altKey) {
        unlockAutoScale();
        const normDelta = Math.max(-180, Math.min(180, e.deltaY));
        const factor = Math.exp(-normDelta * 0.0018);
        setPriceZoom((z) => Math.max(0.2, Math.min(8, Number((z * factor).toFixed(3)))));
        return;
      }

      if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
        const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const slotW = Math.max(2, plotW / vs.clampedCount);
        setRightOffset(
          Math.max(vs.minRight, Math.min(vs.maxRight, vs.clampedRight - rawDelta / (slotW * 1.5))),
        );
        return;
      }

      const normDelta = Math.max(-180, Math.min(180, e.deltaY));
      const factor = Math.exp(normDelta * 0.0015);
      const nextCount = Math.min(260, Math.max(10, Number((vs.clampedCount * factor).toFixed(2))));
      const fracFromRight = Math.max(0, Math.min(1, 1 - (localX - 14) / Math.max(1, plotW)));
      const nextRight = vs.clampedRight + (vs.clampedCount - nextCount) * fracFromRight;
      setVisibleCount(nextCount);
      setRightOffset(Math.max(vs.minRight, Math.min(vs.maxRight, nextRight)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [unlockAutoScale, isFullscreen, loading]);

  const sma20 = useMemo(() => (showIndicators ? calcSma(candles, 20) : []), [candles, showIndicators]);
  const ema50 = useMemo(() => (showIndicators ? calcEma(candles, 50) : []), [candles, showIndicators]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || candles.length === 0) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width));
      const height = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Background
      ctx.fillStyle = '#050B18';
      ctx.fillRect(0, 0, width, height);

      const padLeft = 14;
      const padRight = 72;
      const padTop = 24;
      const padBottom = 34;
      const plotW = Math.max(100, width - padLeft - padRight);
      const plotH = Math.max(140, height - padTop - padBottom);
      const priceH = plotH * 0.78;
      const volTop = padTop + priceH + 10;
      const volH = plotH * 0.22 - 10;

      const vis = candles.slice(viewSlice.startIdx, viewSlice.endIdx);
      if (vis.length === 0) return;

      let rawMin = Infinity;
      let rawMax = -Infinity;
      let maxV = 0;
      vis.forEach((c) => {
        if (c.low < rawMin) rawMin = c.low;
        if (c.high > rawMax) rawMax = c.high;
        if (c.volume > maxV) maxV = c.volume;
      });
      if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax) || rawMax <= rawMin) {
        rawMin = vis[0].close * 0.99;
        rawMax = vis[0].close * 1.01;
      }

      if (!autoScale && lockedRange) {
        rawMin = lockedRange.min;
        rawMax = lockedRange.max;
      }

      const rangeP = Math.max(1e-9, rawMax - rawMin);
      const baseMin = rawMin - rangeP * 0.04;
      const baseMax = rawMax + rangeP * 0.04;
      const baseSpan = Math.max(1e-9, baseMax - baseMin);
      const midP = (baseMin + baseMax) / 2 + priceOffset;
      const totalRangeP = baseSpan / Math.max(0.2, Math.min(8, priceZoom));
      const minP = midP - totalRangeP / 2;
      const maxP = midP + totalRangeP / 2;

      metricsRef.current = {
        rawMin,
        rawMax,
        totalRangeP,
        priceH,
        hasData: true,
      };

      if (axisHovered || dragRef.current.mode === 'yscale') {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
        ctx.fillRect(width - padRight, padTop, padRight, priceH);
      }

      const toY = (p: number) => padTop + ((maxP - p) / totalRangeP) * priceH;
      const stepX = plotW / viewSlice.clampedCount;
      const candleW = Math.max(2, Math.min(24, stepX * 0.66));

      // Grid lines & price labels
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      for (let g = 0; g <= 4; g++) {
        const y = padTop + (priceH * g) / 4;
        const pVal = maxP - (totalRangeP * g) / 4;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(width - padRight, y);
        ctx.stroke();
        ctx.fillText(
          pVal < 1 ? pVal.toFixed(5) : pVal < 100 ? pVal.toFixed(2) : pVal.toLocaleString(undefined, { maximumFractionDigits: 2 }),
          width - padRight + 6,
          y + 4,
        );
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(padLeft, 0, plotW, height - padBottom);
      ctx.clip();

      // Candlesticks + Volume
      for (let i = viewSlice.startIdx; i < viewSlice.endIdx; i++) {
        const c = candles[i];
        const cx = padLeft + (i - viewSlice.leftEdgeFloat + 0.5) * stepX;
        const bull = c.close >= c.open;
        const color = bull ? '#10b981' : '#f43f5e';

        // Wick
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx, toY(c.high));
        ctx.lineTo(cx, toY(c.low));
        ctx.stroke();

        // Body
        const openY = toY(c.open);
        const closeY = toY(c.close);
        const bodyTop = Math.min(openY, closeY);
        const bodyH = Math.max(1.5, Math.abs(closeY - openY));
        ctx.fillStyle = color;
        ctx.fillRect(cx - candleW / 2, bodyTop, candleW, bodyH);

        // Volume bar
        if (maxV > 0) {
          const vh = (c.volume / maxV) * volH;
          ctx.fillStyle = bull ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)';
          ctx.fillRect(cx - candleW / 2, volTop + (volH - vh), candleW, vh);
        }
      }

      // Technical Indicators: SMA 20 & EMA 50
      if (showIndicators) {
        const drawLine = (vals: Array<number | null>, color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          let started = false;
          for (let i = viewSlice.startIdx; i < viewSlice.endIdx; i++) {
            const v = vals[i];
            if (v === null || v === undefined) continue;
            const x = padLeft + (i - viewSlice.leftEdgeFloat + 0.5) * stepX;
            const y = toY(v);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
        };
        drawLine(sma20, '#06b6d4');
        drawLine(ema50, '#a855f7');
      }

      // Crosshair hover guide
      if (hoverIdx !== null && candles[hoverIdx]) {
        const cx = padLeft + (hoverIdx - viewSlice.leftEdgeFloat + 0.5) * stepX;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, padTop);
        ctx.lineTo(cx, height - padBottom);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    candles,
    showIndicators,
    sma20,
    ema50,
    hoverIdx,
    viewSlice,
    autoScale,
    lockedRange,
    priceZoom,
    priceOffset,
    axisHovered,
    isFullscreen,
  ]);

  const resetAll = () => {
    setVisibleCount(96);
    setRightOffset(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
  };

  const hovered = hoverIdx !== null ? candles[hoverIdx] : candles[candles.length - 1];

  const chartNode = (
    <div
      role={isFullscreen ? 'dialog' : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? `${pair} Full Screen Chart` : undefined}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#0b1220]'
          : `${heightClass} relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#050B18] flex flex-col`
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2 text-xs shrink-0">
        <div className="flex flex-wrap items-center gap-3 font-mono-tabular">
          <span className="font-semibold text-white">{pair}</span>
          <span className="text-cyan-300">{source || `${exchangeId.toUpperCase()} OHLCV`}</span>
          {hovered && (
            <span className="text-slate-300">
              O:{hovered.open} H:{hovered.high} L:{hovered.low} C:{hovered.close}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs font-mono-tabular">
          {showIndicators && (
            <div className="hidden sm:flex items-center gap-3">
              <span className="text-cyan-400">SMA(20)</span>
              <span className="text-purple-400">EMA(50)</span>
              {updatedAt && <span className="text-slate-400">Synced {new Date(updatedAt).toLocaleTimeString()}</span>}
            </div>
          )}
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setVisibleCount((c) => Math.max(10, Math.round(c * 0.8)))}
            className="rounded border border-slate-700 bg-[#071226] p-1 text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setVisibleCount((c) => Math.min(260, Math.round(c * 1.25)))}
            className="rounded border border-slate-700 bg-[#071226] p-1 text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetAll}
            title="Auto-Fit Axes"
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#071226] px-2 py-1 text-cyan-300 hover:border-cyan-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Auto-Fit</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? 'Exit full screen (Esc)' : 'Expand full screen'}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-semibold cursor-pointer ${
              isFullscreen
                ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-slate-700 bg-[#071226] text-slate-200 hover:border-cyan-400 hover:text-white'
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
      </div>

      {loading && (
        <div className="flex-1 flex items-center justify-center">
          <TradeWithRoseLoader
            size="md"
            message={`Loading genuine OHLCV candlesticks from ${exchangeId.toUpperCase()}...`}
          />
        </div>
      )}

      {!loading && error && (
        <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-rose-300">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div
          ref={containerRef}
          onDoubleClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (e.clientX - rect.left >= rect.width - 72) {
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
            const plotRight = rect.width - 72;
            const plotW = Math.max(100, plotRight - 14);
            const x = e.clientX - rect.left;
            activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            if (activePointersRef.current.size === 2) {
              const pts = Array.from(activePointersRef.current.values());
              const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
              const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
              const fracFromRight = Math.max(0, Math.min(1, 1 - (midX - 14) / Math.max(1, plotW)));
              dragRef.current.mode = 'none';
              pinchRef.current = {
                startDist: dist,
                startVisibleCount: viewSlice.clampedCount,
                startRightOffset: viewSlice.clampedRight,
                fracFromRight,
              };
              setIsDragging(false);
              return;
            }
            unlockAutoScale();
            setIsDragging(true);
            dragRef.current = {
              mode: x >= plotRight ? 'yscale' : 'pan',
              startX: e.clientX,
              startY: e.clientY,
              origRightOffset: viewSlice.clampedRight,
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
              const nextCount = Math.max(10, Math.min(260, Number((pinchRef.current.startVisibleCount * ratio).toFixed(2))));
              const nextRight =
                pinchRef.current.startRightOffset +
                (pinchRef.current.startVisibleCount - nextCount) * pinchRef.current.fracFromRight;
              setVisibleCount(nextCount);
              setRightOffset(Math.max(viewSlice.minRight, Math.min(viewSlice.maxRight, nextRight)));
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            const plotRight = rect.width - 72;
            const plotW = Math.max(100, plotRight - 14);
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
              const stepX = Math.max(2, plotW / viewSlice.clampedCount);
              setRightOffset(
                Math.max(
                  viewSlice.minRight,
                  Math.min(viewSlice.maxRight, dragRef.current.origRightOffset + dx / stepX),
                ),
              );
              const pricePerPx = metricsRef.current.totalRangeP / Math.max(100, metricsRef.current.priceH);
              setPriceOffset(dragRef.current.origPriceOffset + dy * pricePerPx);
              return;
            }

            setAxisHovered(x >= plotRight);
            const relX = x - 14;
            if (relX >= 0 && relX <= plotW) {
              const idx = Math.round(viewSlice.leftEdgeFloat + relX / (plotW / viewSlice.clampedCount) - 0.5);
              if (idx >= 0 && idx < candles.length) setHoverIdx(idx);
              else setHoverIdx(null);
            } else {
              setHoverIdx(null);
            }
          }}
          onPointerUp={(e) => {
            activePointersRef.current.delete(e.pointerId);
            if (activePointersRef.current.size < 2) pinchRef.current = null;
            dragRef.current.mode = 'none';
            setIsDragging(false);
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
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
            setHoverIdx(null);
            if (activePointersRef.current.size === 0) {
              dragRef.current.mode = 'none';
              setIsDragging(false);
            }
          }}
          className={`relative flex-1 min-h-0 w-full select-none touch-none ${
            axisHovered || dragRef.current.mode === 'yscale'
              ? 'cursor-ns-resize'
              : isDragging
                ? 'cursor-grabbing'
                : 'cursor-crosshair'
          }`}
        >
          <canvas ref={canvasRef} className="h-full w-full block" />
        </div>
      )}
    </div>
  );

  if (isFullscreen && typeof document !== 'undefined') {
    return createPortal(chartNode, document.body);
  }
  return chartNode;
}
