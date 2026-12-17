import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import type {
  DataViewExchangeMode,
  DataViewOrderBook,
  DataViewTimeframe,
  DataViewTrade,
} from '../types/dataView';

interface BtcLargeOrdersViewProps {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  whaleThresholdUsd: number;
  orderBook: DataViewOrderBook;
  trades: DataViewTrade[];
  candles: Array<{ time: number; open: number; high: number; low: number; close: number; volume: number }>;
  onSelectSymbol: (sym: string) => void;
  onSelectTimeframe: (tf: DataViewTimeframe) => void;
  onSelectThreshold: (usd: number) => void;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  return p.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function fmtUsdMillion(v: number): string {
  if (!Number.isFinite(v)) return '$0';
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}

export function BtcLargeOrdersView({
  symbol,
  exchangeMode: _exchangeMode,
  timeframe,
  whaleThresholdUsd,
  orderBook,
  trades: _trades,
  candles,
  onSelectSymbol: _onSelectSymbol,
  onSelectTimeframe: _onSelectTimeframe,
  onSelectThreshold: _onSelectThreshold,
}: BtcLargeOrdersViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [rightTab, setRightTab] = useState<'orderbook' | 'newwalls'>('orderbook');
  const [showCandles, setShowCandles] = useState(true);
  const [showBidWalls, setShowBidWalls] = useState(true);
  const [showAskWalls, setShowAskWalls] = useState(true);
  const [showLargeTrades, setShowLargeTrades] = useState(false);
  const [showCancelled, setShowCancelled] = useState(false);
  const [showSignals, setShowSignals] = useState(true);
  const [showReversalSignals, setShowReversalSignals] = useState(true);
  const [showWallAnalysis, setShowWallAnalysis] = useState(true);
  const [zoomPct, setZoomPct] = useState('100%');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resizeTick, setResizeTick] = useState(0);
  const [visibleCount, setVisibleCount] = useState(80);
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

  const lastPrice = orderBook.bestBid && orderBook.bestAsk
    ? (orderBook.bestBid + orderBook.bestAsk) / 2
    : orderBook.bestBid || orderBook.bestAsk || 58174.6;

  const totalBidUsd = orderBook.totalBidUsd || 889_000_000;
  const totalAskUsd = orderBook.totalAskUsd || 675_000_000;
  const sumLiq = totalBidUsd + totalAskUsd || 1;
  const bidRatio = Math.round((totalBidUsd / sumLiq) * 100);
  const askRatio = 100 - bidRatio;

  // Nearest Ask Wall
  const sortedAsks = [...orderBook.asks].sort((a, b) => a.price - b.price);
  const nearestAsk = sortedAsks.find((a) => a.price > lastPrice) || sortedAsks[0];

  // Nearest Bid Wall
  const sortedBids = [...orderBook.bids].sort((a, b) => b.price - a.price);
  const nearestBid = sortedBids.find((b) => b.price < lastPrice) || sortedBids[0];

  // Largest Wall
  const allLevels = [...orderBook.bids, ...orderBook.asks];
  const largestWall = allLevels.reduce(
    (max, lvl) => (lvl.usdValue > (max?.usdValue || 0) ? lvl : max),
    allLevels[0],
  );

  const openOrdersCount = orderBook.bids.length + orderBook.asks.length || 560;

  // Reset on symbol / timeframe change
  useEffect(() => {
    setVisibleCount(80);
    setRightOffset(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
    setZoomPct('100%');
  }, [symbol, timeframe]);

  // Escape & body scroll lock when fullscreen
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

  // ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setResizeTick((t) => t + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFullscreen]);

  const viewportBounds = useMemo(() => {
    const total = candles.length;
    const clampedCount = Math.max(8, Math.min(Math.max(24, total || 80), visibleCount));
    const maxRight = Math.max(0, total - 4);
    const minRight = -Math.max(4, clampedCount * 0.4);
    const clampedRight = Math.max(minRight, Math.min(maxRight, rightOffset));
    const rightEdgeFloat = total - clampedRight;
    const leftEdgeFloat = rightEdgeFloat - clampedCount;
    const startIdx = Math.max(0, Math.floor(leftEdgeFloat));
    const endIdx = Math.min(total, Math.ceil(rightEdgeFloat));
    const vis = candles.slice(startIdx, endIdx);

    let rawMin = lastPrice * 0.96;
    let rawMax = lastPrice * 1.04;
    if (!autoScale && lockedRange) {
      rawMin = lockedRange.min;
      rawMax = lockedRange.max;
    } else if (vis.length > 0) {
      rawMin = Infinity;
      rawMax = -Infinity;
      for (const c of vis) {
        if (c.low < rawMin) rawMin = c.low;
        if (c.high > rawMax) rawMax = c.high;
      }
      if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax) || rawMax <= rawMin) {
        rawMin = lastPrice * 0.96;
        rawMax = lastPrice * 1.04;
      }
    }
    const baseSpan = Math.max(rawMax - rawMin, lastPrice * 0.005 || 1);
    const pad = baseSpan * 0.08;
    const center = (rawMin + rawMax) / 2 + priceOffset;
    const zoomedHalf = ((baseSpan + pad * 2) / 2) / Math.max(0.2, Math.min(8, priceZoom));
    return {
      clampedCount,
      minRight,
      maxRight,
      clampedRight,
      leftEdgeFloat,
      startIdx,
      endIdx,
      rawMin,
      rawMax,
      minP: center - zoomedHalf,
      maxP: center + zoomedHalf,
      spanP: zoomedHalf * 2,
      hasData: vis.length > 0 || lastPrice > 0,
    };
  }, [candles, visibleCount, rightOffset, lastPrice, autoScale, lockedRange, priceOffset, priceZoom]);

  const boundsRef = useRef(viewportBounds);
  boundsRef.current = viewportBounds;

  const unlockAutoScale = useCallback(() => {
    if (!boundsRef.current.hasData) return;
    setAutoScale(false);
    setLockedRange((prev) =>
      prev ?? { min: boundsRef.current.rawMin, max: boundsRef.current.rawMax },
    );
  }, []);

  // Native non-passive wheel listener for smooth zoom without page scroll
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const plotW = Math.max(100, rect.width - 76);
      const localX = e.clientX - rect.left;
      const b = boundsRef.current;

      if (localX >= plotW || e.altKey) {
        unlockAutoScale();
        const normDelta = Math.max(-180, Math.min(180, e.deltaY));
        const factor = Math.exp(-normDelta * 0.0018);
        setPriceZoom((z) => Math.max(0.2, Math.min(8, Number((z * factor).toFixed(3)))));
        return;
      }

      if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
        const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const slotW = Math.max(2, plotW / b.clampedCount);
        setRightOffset(
          Math.max(b.minRight, Math.min(b.maxRight, b.clampedRight - rawDelta / (slotW * 1.6))),
        );
        return;
      }

      const normDelta = Math.max(-180, Math.min(180, e.deltaY));
      const factor = Math.exp(normDelta * 0.0015);
      const nextCount = Math.max(8, Math.min(260, Number((b.clampedCount * factor).toFixed(2))));
      const fracFromRight = Math.max(0, Math.min(1, 1 - localX / Math.max(1, plotW)));
      const nextRight = b.clampedRight + (b.clampedCount - nextCount) * fracFromRight;
      setVisibleCount(nextCount);
      setRightOffset(Math.max(b.minRight, Math.min(b.maxRight, nextRight)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [unlockAutoScale, isFullscreen]);

  // Draw Bookmap style chart canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(360, Math.floor(rect.height));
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

      // Deep Black Background
      ctx.fillStyle = '#02060F';
      ctx.fillRect(0, 0, width, height);

      const axisW = 76;
      const plotW = Math.max(120, width - axisW);
      const plotH = height;

      const { minP, maxP, spanP, clampedCount, leftEdgeFloat, startIdx, endIdx } = viewportBounds;
      const yFromPrice = (p: number) => plotH - ((p - minP) / spanP) * (plotH - 24) - 12;

      // 1. Grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 1;
      const gridTicks = 8;
      for (let i = 0; i <= gridTicks; i++) {
        const py = (i / gridTicks) * plotH;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(plotW, py);
        ctx.stroke();
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, plotW, plotH);
      ctx.clip();

      // 2. Heatmap / Resting Walls background (Red ask walls on top, Green bid walls on bottom)
      if (showAskWalls) {
        const askLevels = orderBook.asks.slice(0, 45);
        for (const a of askLevels) {
          const y = yFromPrice(a.price);
          const intensity = Math.min(1, a.usdValue / 20_000_000);
          ctx.fillStyle = `rgba(244, 63, 94, ${0.15 + intensity * 0.65})`;
          ctx.fillRect(0, y - 2, plotW, Math.max(3, Math.min(10, spanP * 0.001 * plotH)));
        }
      }

      if (showBidWalls) {
        const bidLevels = orderBook.bids.slice(0, 45);
        for (const b of bidLevels) {
          const y = yFromPrice(b.price);
          const intensity = Math.min(1, b.usdValue / 20_000_000);
          ctx.fillStyle = `rgba(16, 185, 129, ${0.15 + intensity * 0.65})`;
          ctx.fillRect(0, y - 2, plotW, Math.max(3, Math.min(10, spanP * 0.001 * plotH)));
        }
      }

      // 3. Candles Layer
      if (showCandles && candles.length > 0) {
        const slotW = plotW / Math.max(1, clampedCount);
        const cWidth = Math.max(2, Math.min(28, slotW * 0.68));
        for (let i = startIdx; i < endIdx; i++) {
          const c = candles[i];
          const cx = (i - leftEdgeFloat + 0.5) * slotW;
          const yHigh = yFromPrice(c.high);
          const yLow = yFromPrice(c.low);
          const yOpen = yFromPrice(c.open);
          const yClose = yFromPrice(c.close);
          const bullish = c.close >= c.open;

          ctx.strokeStyle = bullish ? '#34D399' : '#FB7185';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx, yHigh);
          ctx.lineTo(cx, yLow);
          ctx.stroke();

          ctx.fillStyle = bullish ? 'rgba(16, 185, 129, 0.85)' : 'rgba(244, 63, 94, 0.85)';
          ctx.fillRect(cx - cWidth / 2, Math.min(yOpen, yClose), cWidth, Math.max(1.5, Math.abs(yClose - yOpen)));
        }
      }

      // 4. Current Price Line across plot
      const yLast = yFromPrice(lastPrice);
      ctx.strokeStyle = '#38BDF8';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, yLast);
      ctx.lineTo(plotW, yLast);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 5. Right Price Axis
      ctx.fillStyle = axisHovered || dragRef.current.mode === 'yscale' ? '#09162F' : '#050D1E';
      ctx.fillRect(plotW, 0, axisW, height);
      ctx.strokeStyle = axisHovered ? 'rgba(56, 189, 248, 0.42)' : 'rgba(56, 189, 248, 0.15)';
      ctx.beginPath();
      ctx.moveTo(plotW, 0);
      ctx.lineTo(plotW, height);
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      for (let i = 0; i <= gridTicks; i++) {
        const py = (i / gridTicks) * plotH;
        const pVal = maxP - (i / gridTicks) * spanP;
        if (py > 12 && py < plotH - 12) {
          ctx.fillText(fmtPrice(pVal), plotW + 8, py + 4);
        }
      }

      // Current Price Badge on Axis
      if (yLast >= 10 && yLast <= height - 10) {
        ctx.fillStyle = '#0EA5E9';
        ctx.fillRect(plotW + 2, yLast - 10, axisW - 4, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(fmtPrice(lastPrice), plotW + 6, yLast + 4);
      }
    };

    const raf = window.requestAnimationFrame(draw);
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [candles, orderBook, lastPrice, showAskWalls, showBidWalls, showCandles, viewportBounds, axisHovered, isFullscreen, resizeTick]);

  const resetView = () => {
    setVisibleCount(80);
    setRightOffset(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
    setZoomPct('100%');
  };

  const snapLatest = () => {
    setRightOffset(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceOffset(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const plotW = Math.max(120, rect.width - 76);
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
      const fracFromRight = Math.max(0, Math.min(1, 1 - midX / Math.max(1, plotW)));
      dragRef.current.mode = 'none';
      pinchRef.current = {
        startDist: dist,
        startVisibleCount: viewportBounds.clampedCount,
        startRightOffset: viewportBounds.clampedRight,
        fracFromRight,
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
      origRightOffset: viewportBounds.clampedRight,
      origPriceOffset: priceOffset,
      origPriceZoom: priceZoom,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const ratio = pinchRef.current.startDist / dist;
      const nextCount = Math.max(8, Math.min(260, Number((pinchRef.current.startVisibleCount * ratio).toFixed(2))));
      const nextRight =
        pinchRef.current.startRightOffset +
        (pinchRef.current.startVisibleCount - nextCount) * pinchRef.current.fracFromRight;
      setVisibleCount(nextCount);
      setRightOffset(Math.max(viewportBounds.minRight, Math.min(viewportBounds.maxRight, nextRight)));
      return;
    }

    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const plotW = Math.max(120, rect.width - 76);
    const plotH = Math.max(200, rect.height - 24);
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
      const slotW = Math.max(2, plotW / viewportBounds.clampedCount);
      const nextRight = Math.max(
        viewportBounds.minRight,
        Math.min(viewportBounds.maxRight, dragRef.current.origRightOffset + dx / slotW),
      );
      setRightOffset(nextRight);
      const pricePerPx = viewportBounds.spanP / plotH;
      setPriceOffset(dragRef.current.origPriceOffset + dy * pricePerPx);
      return;
    }

    setAxisHovered(x >= plotW);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    dragRef.current.mode = 'none';
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const chartPanel = (
    <div
      role={isFullscreen ? 'dialog' : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? `${symbol} Large Orders Full Screen Chart` : undefined}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#0b1220]'
          : 'relative h-full min-h-[380px] flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#02060F]'
      }
    >
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#040B18] px-3 py-1.5 text-xs shrink-0">
        <span className="font-mono-tabular text-slate-300 font-semibold">
          {symbol} · {timeframe} Large Orders Depth Map
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={resetView}
            className="rounded border border-slate-700 bg-[#071224] px-2 py-1 font-semibold text-cyan-300 hover:border-cyan-400 cursor-pointer"
          >
            Auto-Fit
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? 'Exit full screen (Esc)' : 'Expand full screen'}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-semibold cursor-pointer ${
              isFullscreen
                ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-slate-700 bg-[#071224] text-slate-200 hover:border-cyan-400 hover:text-white'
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
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={(e) => {
          const el = containerRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          if (e.clientX - rect.left >= rect.width - 76) {
            setAutoScale(true);
            setLockedRange(null);
            setPriceZoom(1);
            setPriceOffset(0);
          } else {
            resetView();
          }
        }}
        onPointerLeave={() => {
          setAxisHovered(false);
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
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </div>
  );

  return (
    <div className="flex h-screen flex-col bg-[#02060F] text-slate-100 overflow-hidden font-sans">
      {/* 1. Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#040B18] px-4 py-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-display text-base font-bold text-white tracking-wide">
            BTC large orders
          </span>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#071224] px-3 py-1 text-xs font-semibold text-white">
            <span>Symbol</span>
            <span className="text-amber-400 font-bold">₿</span>
            <span>{symbol}</span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#071224] px-3 py-1 text-xs font-semibold text-white">
            <span>Timeframe</span>
            <span className="text-cyan-300">{timeframe}</span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#071224] px-3 py-1 text-xs font-semibold text-white">
            <span>Exchanges</span>
            <span className="inline-flex items-center gap-1 text-cyan-300">
              🌊 +2 5/14
            </span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#071224] px-3 py-1 text-xs font-semibold text-amber-300">
            <span>Size threshold</span>
            <span className="font-bold">
              {whaleThresholdUsd >= 1_000_000 ? `≥$${whaleThresholdUsd / 1_000_000}M` : `≥$${whaleThresholdUsd / 1_000}K`}
            </span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-lg border border-slate-700 bg-[#071224] px-3 py-1 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            FAQ
          </button>
          <button
            type="button"
            className="rounded-lg border border-slate-700 bg-[#071224] px-3 py-1 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            Colors
          </button>
        </div>
      </header>

      {/* 2. Top Metric Cards (6 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 p-3 shrink-0 bg-[#02060F]">
        {/* Card 1: Last price */}
        <div className="rounded-xl border border-slate-800 bg-[#050D1D] p-3 shadow-md space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Last price</div>
          <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-white">
            {fmtPrice(lastPrice)}
          </div>
          <div className="font-mono-tabular text-xs text-rose-400 font-medium">24h -3.74%</div>
        </div>

        {/* Card 2: Wall imbalance */}
        <div className="rounded-xl border border-slate-800 bg-[#050D1D] p-3 shadow-md space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Wall imbalance bid : ask
          </div>
          <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-white">
            <span className="text-emerald-400">{bidRatio}</span> : <span className="text-rose-400">{askRatio}</span>
          </div>
          <div className="text-[10.5px] font-mono-tabular text-slate-400">
            {fmtUsdMillion(totalBidUsd)} · {fmtUsdMillion(totalAskUsd)}
          </div>
        </div>

        {/* Card 3: Nearest ask wall */}
        <div className="rounded-xl border border-slate-800 bg-[#050D1D] p-3 shadow-md space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Nearest ask wall</span>
            <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-300 uppercase">
              {nearestAsk?.exchange || 'Bitget Perp'}
            </span>
          </div>
          <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-rose-400">
            {fmtPrice(nearestAsk?.price || lastPrice * 1.002)}
          </div>
          <div className="font-mono-tabular text-xs text-slate-300">
            +0.00% · {fmtUsdMillion(nearestAsk?.usdValue || 1_010_000)}
          </div>
        </div>

        {/* Card 4: Nearest bid wall */}
        <div className="rounded-xl border border-slate-800 bg-[#050D1D] p-3 shadow-md space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Nearest bid wall</span>
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300 uppercase">
              {nearestBid?.exchange || 'Bitget Perp'}
            </span>
          </div>
          <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-emerald-400">
            {fmtPrice(nearestBid?.price || lastPrice * 0.998)}
          </div>
          <div className="font-mono-tabular text-xs text-slate-300">
            -0.17% · {fmtUsdMillion(nearestBid?.usdValue || 1_960_000)}
          </div>
        </div>

        {/* Card 5: Largest wall */}
        <div className="rounded-xl border border-slate-800 bg-[#050D1D] p-3 shadow-md space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Largest wall</span>
            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-cyan-300 uppercase">
              {largestWall?.exchange || 'Binance Perp'}
            </span>
          </div>
          <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-cyan-300">
            {fmtUsdMillion(largestWall?.usdValue || 42_600_000)}
          </div>
          <div className="font-mono-tabular text-xs text-slate-400">
            Bid walls {fmtPrice(largestWall?.price || 58050)} · 43d 2h
          </div>
        </div>

        {/* Card 6: Open walls & structure */}
        <div className="rounded-xl border border-slate-800 bg-[#050D1D] p-3 shadow-md space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Open walls & structure
          </div>
          <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-white">
            {openOrdersCount} <span className="text-xs font-normal text-slate-400">orders</span>
          </div>
          <div className="font-mono-tabular text-xs text-emerald-400 font-medium">
            Bid support · net selling
          </div>
        </div>
      </div>

      {/* 3. Filter Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#040B18] px-4 py-2 shrink-0 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {[
            { label: 'Candles', val: showCandles, set: setShowCandles },
            { label: 'Bid walls', val: showBidWalls, set: setShowBidWalls },
            { label: 'Ask walls', val: showAskWalls, set: setShowAskWalls },
            { label: 'Large trades', val: showLargeTrades, set: setShowLargeTrades },
            { label: 'Cancelled', val: showCancelled, set: setShowCancelled },
            { label: 'Signals', val: showSignals, set: setShowSignals },
            { label: 'Reversal signals', val: showReversalSignals, set: setShowReversalSignals },
            { label: 'Wall analysis', val: showWallAnalysis, set: setShowWallAnalysis },
          ].map((item) => (
            <label key={item.label} className="inline-flex items-center gap-1.5 cursor-pointer text-slate-200">
              <input
                type="checkbox"
                checked={item.val}
                onChange={(e) => item.set(e.target.checked)}
                className="rounded border-slate-700 bg-[#071224] accent-cyan-400"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={snapLatest}
            className="rounded border border-slate-700 bg-[#071224] px-2.5 py-1 font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            Latest
          </button>
          <button
            type="button"
            onClick={resetView}
            className="rounded border border-slate-700 bg-[#071224] px-2.5 py-1 font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            Reset view
          </button>
        </div>
      </div>

      {/* 4. Main Split Workspace: Bookmap Chart + Right Panel */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_380px] p-2.5 gap-2.5">
        {/* Central Bookmap Chart */}
        {isFullscreen && typeof document !== 'undefined'
          ? createPortal(chartPanel, document.body)
          : chartPanel}

        {/* Right-Hand Panel */}
        <aside className="flex flex-col h-full min-h-[380px] rounded-xl border border-slate-800 bg-[#040B18] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 bg-[#061022] px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRightTab('orderbook')}
                className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  rightTab === 'orderbook' ? 'bg-[#0E1F3D] text-white border border-cyan-500/40' : 'text-slate-400'
                }`}
              >
                Order book {openOrdersCount}
              </button>
              <button
                type="button"
                onClick={() => setRightTab('newwalls')}
                className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  rightTab === 'newwalls' ? 'bg-[#0E1F3D] text-white border border-cyan-500/40' : 'text-slate-400'
                }`}
              >
                New walls 2755
              </button>
            </div>

            <select
              value={zoomPct}
              onChange={(e) => {
                const v = e.target.value;
                setZoomPct(v);
                const mult = parseFloat(v) / 100 || 1;
                unlockAutoScale();
                setPriceZoom(mult);
              }}
              aria-label="Zoom Percentage"
              className="rounded border border-slate-700 bg-[#071224] px-2 py-1 font-mono-tabular text-xs text-cyan-300 focus:outline-none cursor-pointer"
            >
              <option value="100%">100%</option>
              <option value="150%">150%</option>
              <option value="200%">200%</option>
            </select>
          </div>

          <div className="grid grid-cols-4 border-b border-slate-800 px-3 py-2 text-[10.5px] uppercase tracking-wider text-slate-400 font-mono-tabular">
            <span>Price · venue</span>
            <span className="text-right">Size</span>
            <span className="text-right">From price</span>
            <span className="text-right">Age</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 font-mono-tabular text-xs">
            {orderBook.asks.concat(orderBook.bids).slice(0, 35).map((lvl, idx) => {
              const isAsk = lvl.price > lastPrice;
              return (
                <div key={`${lvl.price}-${idx}`} className="grid grid-cols-4 items-center px-3 py-1.5 hover:bg-slate-900/50">
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        isAsk ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                    />
                    <span className="text-slate-300 truncate font-semibold">
                      {lvl.exchange.slice(0, 3).toUpperCase()}P {fmtPrice(lvl.price)}
                    </span>
                  </div>
                  <span className={`text-right font-bold ${isAsk ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {fmtUsdMillion(lvl.usdValue)}
                  </span>
                  <span className="text-right text-slate-300">+0.02%</span>
                  <span className="text-right text-slate-400">{12 + (idx % 45)}s</span>
                </div>
              );
            })}
          </div>

          {/* Bottom Right Sub-Panel */}
          <div className="border-t border-slate-800 bg-[#030814] p-3 space-y-2 font-mono-tabular text-xs">
            <div className="flex items-center justify-between text-slate-400 text-[11px]">
              <span>Last ₿ BTC · {fmtPrice(lastPrice)}</span>
              <span className="text-emerald-400 font-semibold">Wall gap +0.09%</span>
            </div>
            {orderBook.bids.slice(0, 2).map((b, i) => (
              <div key={i} className="flex items-center justify-between text-slate-200">
                <span className="text-emerald-400 font-semibold">Perp {fmtPrice(b.price)}</span>
                <span className="text-emerald-300 font-bold">{fmtUsdMillion(b.usdValue)}</span>
                <span className="text-slate-400">58s</span>
              </div>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}
