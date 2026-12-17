import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  DataViewAbsorptionEvent,
  DataViewCandle,
  DataViewExchangeMode,
  DataViewHeatmapFrame,
  DataViewOrderBook,
  DataViewTimeframe,
  DataViewTrade,
} from '../types/dataView';

export interface DeepMapLayerSettings {
  heatmap: boolean;
  candles: boolean;
  bboLine: boolean;
  volumeBubbles: boolean;
  domBars: boolean;
  absorptions: boolean;
  deltaStrip: boolean;
}

export type DeepMapTimeWindowPreset = 'auto' | '5m' | '15m' | '30m' | '1h' | '4h';

interface DeepMapCanvasProps {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  whaleThresholdUsd: number;
  heatmapFrames: DataViewHeatmapFrame[];
  heatmapStep: number;
  candles: DataViewCandle[];
  orderBook: DataViewOrderBook;
  trades: DataViewTrade[];
  absorptions: DataViewAbsorptionEvent[];
  layers: DeepMapLayerSettings;
  heatmapGain: number;
  timeWindowPreset: DeepMapTimeWindowPreset;
  playbackMode: boolean;
  playbackTimestamp: number | null;
}

const TF_SECONDS: Record<DataViewTimeframe, number> = {
  '1m': 60,
  '3m': 180,
  '5m': 300,
  '15m': 900,
  '30m': 1800,
  '1h': 3600,
  '4h': 14400,
  '1d': 86400,
};

function fmtPrice(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 10) return p.toFixed(3);
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

function fmtUsd(v: number): string {
  if (!Number.isFinite(v)) return '$0';
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function fmtTimeShort(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

interface HoverInspect {
  x: number;
  y: number;
  price: number;
  timestampMs: number;
  bidLiqUsd: number;
  askLiqUsd: number;
  candle: DataViewCandle | null;
  nearestTrade: DataViewTrade | null;
}

export function DeepMapCanvas({
  symbol,
  exchangeMode,
  timeframe,
  whaleThresholdUsd,
  heatmapFrames,
  heatmapStep,
  candles,
  orderBook,
  trades,
  absorptions,
  layers,
  heatmapGain,
  timeWindowPreset,
  playbackMode,
  playbackTimestamp,
}: DeepMapCanvasProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [priceZoom, setPriceZoom] = useState(1);
  const [priceOffset, setPriceOffset] = useState(0); // in price units
  const [timeZoom, setTimeZoom] = useState(1);
  const [timeShiftMs, setTimeShiftMs] = useState(0);
  const [autoFit, setAutoFit] = useState(true);
  const [lockedRange, setLockedRange] = useState<{ min: number; max: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [axisHovered, setAxisHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [resizeTick, setResizeTick] = useState(0);
  const [hoverInfo, setHoverInfo] = useState<HoverInspect | null>(null);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startTimeZoom: number;
    startPriceZoom: number;
    fracX: number;
    anchorEnd: number;
    baseSpanMs: number;
    origTEnd: number;
    origSpanMs: number;
  } | null>(null);

  const dragRef = useRef<{
    mode: 'none' | 'pan' | 'yscale';
    startX: number;
    startY: number;
    origTimeShift: number;
    origPriceOffset: number;
    origPriceZoom: number;
    priceSpanPerPx: number;
    msPerPx: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    origTimeShift: 0,
    origPriceOffset: 0,
    origPriceZoom: 1,
    priceSpanPerPx: 0,
    msPerPx: 0,
  });

  // Reset pan/zoom on symbol or exchange switch
  useEffect(() => {
    setAutoFit(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
    setTimeZoom(1);
    setTimeShiftMs(0);
  }, [symbol, exchangeMode]);

  // Escape key & body scroll lock when expanded
  useEffect(() => {
    if (!isExpanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isExpanded]);

  // Reset transient drag/pinch state when toggling fullscreen portal
  useEffect(() => {
    activePointersRef.current.clear();
    pinchRef.current = null;
    dragRef.current.mode = 'none';
    setIsDragging(false);
    setAxisHovered(false);
  }, [isExpanded]);

  // ResizeObserver so toggling fullscreen / sidebar immediately resizes the canvas
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setResizeTick((t) => t + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [isExpanded]);

  const sortedTrades = useMemo(() => {
    return [...trades].sort((a, b) => a.timestamp - b.timestamp);
  }, [trades]);

  // Compute time span and price bounds cleanly in a memoized viewport model
  const viewport = useMemo(() => {
    const tfMs = TF_SECONDS[timeframe] * 1000;
    const latestFrameTs =
      heatmapFrames.length > 0 ? heatmapFrames[heatmapFrames.length - 1].timestamp : 0;
    const latestCandleTs =
      candles.length > 0 ? candles[candles.length - 1].time * 1000 + tfMs : 0;
    const latestTradeTs =
      sortedTrades.length > 0 ? sortedTrades[sortedTrades.length - 1].timestamp : 0;

    const anchorEnd = playbackMode && playbackTimestamp
      ? playbackTimestamp
      : Math.max(latestFrameTs, latestCandleTs, latestTradeTs, Date.now());

    let baseSpanMs: number;
    if (timeWindowPreset === '5m') baseSpanMs = 5 * 60_000;
    else if (timeWindowPreset === '15m') baseSpanMs = 15 * 60_000;
    else if (timeWindowPreset === '30m') baseSpanMs = 30 * 60_000;
    else if (timeWindowPreset === '1h') baseSpanMs = 60 * 60_000;
    else if (timeWindowPreset === '4h') baseSpanMs = 240 * 60_000;
    else {
      // Auto window: balance showing high-res L2 heatmap & synchronized candles
      const frameSpan =
        heatmapFrames.length >= 2
          ? heatmapFrames[heatmapFrames.length - 1].timestamp - heatmapFrames[0].timestamp
          : 0;
      if (timeframe === '1m') {
        baseSpanMs = Math.max(10 * 60_000, Math.min(24 * 60_000, frameSpan * 1.15 || 12 * 60_000));
      } else if (timeframe === '3m' || timeframe === '5m') {
        baseSpanMs = Math.max(25 * 60_000, tfMs * 18);
      } else {
        baseSpanMs = tfMs * 28;
      }
    }

    const spanMs = Math.max(2 * 60_000, baseSpanMs / Math.max(0.15, Math.min(8, timeZoom)));
    const rightMarginMs = Math.max(12_000, spanMs * 0.04);
    const tEnd = anchorEnd + rightMarginMs + timeShiftMs;
    const tStart = tEnd - spanMs;

    // Collect visible candles & frames to derive balanced Y-axis bounds when autoFit is enabled
    const visCandles = candles.filter((c) => c.time * 1000 + tfMs >= tStart && c.time * 1000 <= tEnd);
    const visFrames = heatmapFrames.filter((f) => f.timestamp >= tStart && f.timestamp <= tEnd);

    const refMid =
      (orderBook.bestBid && orderBook.bestAsk
        ? (orderBook.bestBid + orderBook.bestAsk) / 2
        : orderBook.bestBid || orderBook.bestAsk) ||
      (visFrames.length > 0 ? visFrames[visFrames.length - 1].midPrice : 0) ||
      (candles.length > 0 ? candles[candles.length - 1].close : 0);

    let rawMin = Infinity;
    let rawMax = -Infinity;

    if (!autoFit && lockedRange) {
      rawMin = lockedRange.min;
      rawMax = lockedRange.max;
    } else {
      for (const c of visCandles) {
        if (c.low < rawMin) rawMin = c.low;
        if (c.high > rawMax) rawMax = c.high;
      }

      // Include heatmap levels near reference mid-price so far-off spoof walls don't crush candles
      const maxHeatDev = refMid > 0 ? refMid * 0.035 : Infinity;
      for (const f of visFrames) {
        for (const [p] of f.levels) {
          if (Math.abs(p - refMid) <= maxHeatDev) {
            if (p < rawMin) rawMin = p;
            if (p > rawMax) rawMax = p;
          }
        }
      }

      if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax) || rawMax <= rawMin) {
        if (refMid > 0) {
          rawMin = refMid * 0.992;
          rawMax = refMid * 1.008;
        } else {
          rawMin = 0;
          rawMax = 1;
        }
      }
    }

    const baseSpan = Math.max(rawMax - rawMin, refMid * 0.0025 || 1e-5);
    const pad = baseSpan * 0.14;
    const center = (rawMin + rawMax) / 2 + priceOffset;
    const zoomedHalf = ((baseSpan + pad * 2) / 2) / priceZoom;

    const hasData = visCandles.length > 0 || visFrames.length > 0 || refMid > 0;

    return {
      tfMs,
      anchorEnd,
      baseSpanMs,
      rightMarginMs,
      tStart,
      tEnd,
      spanMs,
      rawMin,
      rawMax,
      minPrice: center - zoomedHalf,
      maxPrice: center + zoomedHalf,
      priceSpan: zoomedHalf * 2,
      refMid,
      hasData,
    };
  }, [
    timeframe,
    heatmapFrames,
    candles,
    sortedTrades,
    playbackMode,
    playbackTimestamp,
    timeWindowPreset,
    timeZoom,
    timeShiftMs,
    orderBook,
    autoFit,
    lockedRange,
    priceOffset,
    priceZoom,
  ]);

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const unlockAutoFit = useCallback(() => {
    if (!viewportRef.current.hasData) return;
    setAutoFit(false);
    setLockedRange((prev) =>
      prev ?? {
        min: viewportRef.current.rawMin,
        max: viewportRef.current.rawMax,
      },
    );
  }, []);

  // Draw canvas on data/viewport/hover updates
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const renderCanvas = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(380, Math.floor(rect.height));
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

      // Background
      ctx.fillStyle = '#020713';
      ctx.fillRect(0, 0, width, height);

      const axisW = width < 640 ? 68 : 84;
      const domW = layers.domBars ? (width < 640 ? 64 : 104) : 0;
      const timeAxisH = 26;
      const deltaH = layers.deltaStrip ? 62 : 0;
      const plotW = Math.max(160, width - axisW - domW);
      const plotH = Math.max(220, height - timeAxisH - deltaH);

      const { tStart, tEnd, spanMs, minPrice, maxPrice, priceSpan, tfMs, refMid } = viewport;

      const xFromTs = (ms: number) => ((ms - tStart) / spanMs) * plotW;
      const yFromPrice = (p: number) => plotH - ((p - minPrice) / priceSpan) * plotH;

      // 1. Subtle Price & Time Grid
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, plotW, plotH);
      ctx.clip();

      const priceTicks = Math.max(5, Math.min(11, Math.floor(plotH / 56)));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= priceTicks; i++) {
        const py = (i / priceTicks) * plotH;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(plotW, py);
        ctx.stroke();
      }

      const timeTicks = width < 640 ? 4 : 7;
      for (let i = 1; i < timeTicks; i++) {
        const tx = (i / timeTicks) * plotW;
        ctx.beginPath();
        ctx.moveTo(tx, 0);
        ctx.lineTo(tx, plotH + deltaH);
        ctx.stroke();
      }

      // 2. Liquidity Heatmap Layer (Resting L2 Depth over Time)
      if (layers.heatmap && heatmapFrames.length > 0) {
        const visibleFrames = heatmapFrames.filter(
          (f) => f.timestamp >= tStart - 20_000 && f.timestamp <= tEnd + 20_000,
        );

        let maxLiq = 1;
        for (const f of visibleFrames) {
          for (const [p, b, a] of f.levels) {
            if (p >= minPrice && p <= maxPrice) {
              if (b > maxLiq) maxLiq = b;
              if (a > maxLiq) maxLiq = a;
            }
          }
        }

        // Dynamic column width derived from average frame spacing
        let avgStepMs = 2000;
        if (visibleFrames.length >= 2) {
          const diffs: number[] = [];
          for (let i = 1; i < visibleFrames.length; i++) {
            const d = visibleFrames[i].timestamp - visibleFrames[i - 1].timestamp;
            if (d > 200 && d < 60_000) diffs.push(d);
          }
          if (diffs.length > 0) {
            avgStepMs = diffs.reduce((s, d) => s + d, 0) / diffs.length;
          }
        }

        const stepPx = Math.max(2.5, (heatmapStep / priceSpan) * plotH);

        for (let i = 0; i < visibleFrames.length; i++) {
          const f = visibleFrames[i];
          const nextTs =
            i + 1 < visibleFrames.length
              ? Math.min(visibleFrames[i + 1].timestamp, f.timestamp + avgStepMs * 1.5)
              : f.timestamp + avgStepMs;
          const x1 = xFromTs(f.timestamp);
          const x2 = xFromTs(nextTs);
          const colW = Math.max(2, x2 - x1 + 0.6);

          for (const [p, bidUsd, askUsd] of f.levels) {
            if (p + heatmapStep < minPrice || p - heatmapStep > maxPrice) continue;
            const total = bidUsd + askUsd;
            if (total <= 0) continue;

            const norm = Math.min(1, Math.pow(total / maxLiq, 0.52) * heatmapGain);
            if (norm < 0.06) continue;

            const y = yFromPrice(p);
            if (askUsd >= bidUsd) {
              // Amber -> Gold -> Incandescent white-yellow thermal ask ramp
              const r = Math.round(165 + norm * 90);
              const g = Math.round(68 + norm * 162);
              const b = Math.round(16 + Math.max(0, norm - 0.65) * 280);
              ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.14 + norm * 0.78).toFixed(3)})`;
            } else {
              // Deep sapphire -> Electric Cyan -> Luminous Ice-Blue thermal bid ramp
              const r = Math.round(8 + Math.max(0, norm - 0.6) * 140);
              const g = Math.round(115 + norm * 125);
              const b = Math.round(195 + norm * 60);
              ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.14 + norm * 0.78).toFixed(3)})`;
            }
            ctx.fillRect(x1, y - stepPx / 2, colW, stepPx);
          }
        }
      }

      // 3. Synchronized Candlesticks Layer
      if (layers.candles && candles.length > 0) {
        const candleW = Math.max(2.5, Math.min(24, (tfMs / spanMs) * plotW * 0.72));
        for (const c of candles) {
          const openMs = c.time * 1000;
          const closeMs = openMs + tfMs;
          if (closeMs < tStart || openMs > tEnd) continue;

          const cx = xFromTs(openMs + tfMs / 2);
          const yHigh = yFromPrice(c.high);
          const yLow = yFromPrice(c.low);
          const yOpen = yFromPrice(c.open);
          const yClose = yFromPrice(c.close);
          const bullish = c.close >= c.open;

          // Wick
          ctx.strokeStyle = bullish ? 'rgba(52, 211, 153, 0.92)' : 'rgba(251, 113, 133, 0.92)';
          ctx.lineWidth = Math.max(1, candleW > 8 ? 1.5 : 1);
          ctx.beginPath();
          ctx.moveTo(cx, yHigh);
          ctx.lineTo(cx, yLow);
          ctx.stroke();

          // Body
          const bodyTop = Math.min(yOpen, yClose);
          const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
          ctx.fillStyle = bullish ? 'rgba(16, 185, 129, 0.72)' : 'rgba(244, 63, 94, 0.72)';
          ctx.strokeStyle = bullish ? '#34D399' : '#FB7185';
          ctx.lineWidth = 1;
          ctx.fillRect(cx - candleW / 2, bodyTop, candleW, bodyH);
          ctx.strokeRect(cx - candleW / 2, bodyTop, candleW, bodyH);
        }
      }

      // 4. Mid-Price / BBO Trajectory Line
      if (layers.bboLine && heatmapFrames.length > 1) {
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let started = false;
        for (const f of heatmapFrames) {
          if (f.timestamp < tStart - 15_000 || f.timestamp > tEnd + 15_000) continue;
          const x = xFromTs(f.timestamp);
          const y = yFromPrice(f.midPrice);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      // 5. Executed Trade Volume Bubbles
      if (layers.volumeBubbles && sortedTrades.length > 0) {
        for (const tr of sortedTrades) {
          if (tr.timestamp < tStart || tr.timestamp > tEnd) continue;
          if (tr.price < minPrice || tr.price > maxPrice) continue;
          const x = xFromTs(tr.timestamp);
          const y = yFromPrice(tr.price);
          const isWhale = tr.isWhale || tr.usdValue >= whaleThresholdUsd;
          // Smooth perceptual radius scaled by sqrt notional
          const radius = Math.max(3, Math.min(24, Math.sqrt(tr.usdValue / 1800)));

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          if (tr.side === 'buy') {
            ctx.fillStyle = isWhale ? 'rgba(16, 185, 129, 0.55)' : 'rgba(16, 185, 129, 0.32)';
            ctx.strokeStyle = isWhale ? '#6EE7B7' : '#10B981';
          } else {
            ctx.fillStyle = isWhale ? 'rgba(244, 63, 94, 0.55)' : 'rgba(244, 63, 94, 0.32)';
            ctx.strokeStyle = isWhale ? '#FDA4AF' : '#F43F5E';
          }
          ctx.lineWidth = isWhale ? 2 : 1.1;
          ctx.fill();
          ctx.stroke();

          if (isWhale) {
            // Outer amber/cyan highlight halo for whale prints
            ctx.beginPath();
            ctx.arc(x, y, radius + 3.5, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            if (radius >= 9) {
              ctx.fillStyle = '#EAECEF';
              ctx.font = '600 10.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(fmtUsd(tr.usdValue), x, y);
            }
          }
        }
      }

      // 6. Absorption Markers
      if (layers.absorptions && absorptions.length > 0) {
        for (const abs of absorptions) {
          if (abs.timestamp < tStart || abs.timestamp > tEnd) continue;
          if (abs.price < minPrice || abs.price > maxPrice) continue;
          const x = xFromTs(abs.timestamp);
          const y = yFromPrice(abs.price);
          const size = 6.5;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = abs.absorbedSide === 'buy' ? 'rgba(245, 158, 11, 0.9)' : 'rgba(56, 189, 248, 0.9)';
          ctx.strokeStyle = '#020713';
          ctx.lineWidth = 1.4;
          ctx.fillRect(-size / 2, -size / 2, size, size);
          ctx.strokeRect(-size / 2, -size / 2, size, size);
          ctx.restore();
        }
      }

      // Live Best Bid / Best Ask Reference Lines
      if (orderBook.bestBid && orderBook.bestBid >= minPrice && orderBook.bestBid <= maxPrice) {
        const yBid = yFromPrice(orderBook.bestBid);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, yBid);
        ctx.lineTo(plotW, yBid);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (orderBook.bestAsk && orderBook.bestAsk >= minPrice && orderBook.bestAsk <= maxPrice) {
        const yAsk = yFromPrice(orderBook.bestAsk);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, yAsk);
        ctx.lineTo(plotW, yAsk);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore(); // end main plot clip

      // 7. Right-Edge Horizontal Resting DOM Depth Histogram (Synced 1:1 with Price Y-Axis)
      if (layers.domBars && domW > 0) {
        const domX = plotW;
        ctx.fillStyle = '#040B1B';
        ctx.fillRect(domX, 0, domW, plotH);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(domX, 0);
        ctx.lineTo(domX, plotH);
        ctx.stroke();

        const visibleBids = orderBook.bids.filter((b) => b.price >= minPrice && b.price <= maxPrice);
        const visibleAsks = orderBook.asks.filter((a) => a.price >= minPrice && a.price <= maxPrice);
        let maxDomUsd = 1;
        for (const l of visibleBids) if (l.usdValue > maxDomUsd) maxDomUsd = l.usdValue;
        for (const l of visibleAsks) if (l.usdValue > maxDomUsd) maxDomUsd = l.usdValue;

        const barH = Math.max(2, Math.min(8, (heatmapStep / priceSpan) * plotH));

        ctx.save();
        ctx.beginPath();
        ctx.rect(domX + 1, 0, domW - 2, plotH);
        ctx.clip();

        for (const ask of visibleAsks) {
          const y = yFromPrice(ask.price);
          const w = Math.max(2, (ask.usdValue / maxDomUsd) * (domW - 6));
          ctx.fillStyle = ask.isWhaleWall ? 'rgba(251, 191, 36, 0.92)' : 'rgba(245, 158, 11, 0.62)';
          ctx.fillRect(domX + domW - w - 2, y - barH / 2, w, barH);
        }

        for (const bid of visibleBids) {
          const y = yFromPrice(bid.price);
          const w = Math.max(2, (bid.usdValue / maxDomUsd) * (domW - 6));
          ctx.fillStyle = bid.isWhaleWall ? 'rgba(125, 211, 252, 0.95)' : 'rgba(56, 189, 248, 0.62)';
          ctx.fillRect(domX + domW - w - 2, y - barH / 2, w, barH);
        }

        // Subtle DOM Header badge inside strip
        ctx.fillStyle = 'rgba(11, 14, 20, 0.88)';
        ctx.fillRect(domX + 1, 0, domW - 2, 18);
        ctx.fillStyle = '#9BA3B0';
        ctx.font = '600 9.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DOM DEPTH', domX + domW / 2, 12);

        ctx.restore();
      }

      // 8. Bottom Volume Delta Histogram Strip (Synced to Candle X-Axis)
      if (layers.deltaStrip && deltaH > 0) {
        const stripTop = plotH;
        ctx.fillStyle = '#030A18';
        ctx.fillRect(0, stripTop, plotW + domW, deltaH);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, stripTop);
        ctx.lineTo(plotW + domW, stripTop);
        ctx.stroke();

        const midY = stripTop + deltaH / 2;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(plotW, midY);
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, stripTop + 1, plotW, deltaH - 2);
        ctx.clip();

        const visCandles = candles.filter(
          (c) => c.time * 1000 + tfMs >= tStart && c.time * 1000 <= tEnd,
        );
        let maxAbsDelta = 1;
        for (const c of visCandles) {
          const d = c.delta ?? 0;
          if (Math.abs(d) > maxAbsDelta) maxAbsDelta = Math.abs(d);
        }

        const barW = Math.max(2.5, Math.min(22, (tfMs / spanMs) * plotW * 0.68));
        for (const c of visCandles) {
          const d = c.delta;
          if (d === null || d === 0) continue;
          const cx = xFromTs(c.time * 1000 + tfMs / 2);
          const h = Math.max(2, (Math.abs(d) / maxAbsDelta) * (deltaH * 0.42));
          ctx.fillStyle = d >= 0 ? 'rgba(16, 185, 129, 0.75)' : 'rgba(244, 63, 94, 0.75)';
          if (d >= 0) {
            ctx.fillRect(cx - barW / 2, midY - h, barW, h);
          } else {
            ctx.fillRect(cx - barW / 2, midY, barW, h);
          }
        }
        ctx.restore();

        ctx.fillStyle = '#8B93A3';
        ctx.font = '600 9.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('CANDLE DELTA', 8, stripTop + 12);
      }

      // 9. Right Price Axis
      const axisX = plotW + domW;
      ctx.fillStyle = axisHovered || dragRef.current.mode === 'yscale' ? '#141820' : '#0B0E14';
      ctx.fillRect(axisX, 0, axisW, height);
      ctx.strokeStyle = axisHovered ? 'rgba(155, 163, 176, 0.4)' : 'rgba(35, 40, 52, 0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(axisX, 0);
      ctx.lineTo(axisX, height);
      ctx.stroke();

      ctx.fillStyle = '#9BA3B0';
      ctx.font = '500 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= priceTicks; i++) {
        const py = (i / priceTicks) * plotH;
        const pVal = maxPrice - (i / priceTicks) * priceSpan;
        if (py > 10 && py < plotH - 10) {
          ctx.fillText(fmtPrice(pVal), axisX + 8, py);
        }
      }

      // Current Price Pill on Y-Axis
      if (refMid >= minPrice && refMid <= maxPrice) {
        const yRef = yFromPrice(refMid);
        ctx.fillStyle = '#2F6BFF';
        ctx.fillRect(axisX + 2, yRef - 10, axisW - 4, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(fmtPrice(refMid), axisX + 7, yRef + 0.5);
      }

      // 10. Bottom Time Axis
      const timeY = plotH + deltaH;
      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(0, timeY, axisX, timeAxisH);
      ctx.strokeStyle = 'rgba(35, 40, 52, 0.9)';
      ctx.beginPath();
      ctx.moveTo(0, timeY);
      ctx.lineTo(axisX, timeY);
      ctx.stroke();

      ctx.fillStyle = '#9BA3B0';
      ctx.font = '500 10.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 1; i < timeTicks; i++) {
        const tx = (i / timeTicks) * plotW;
        const ts = tStart + (i / timeTicks) * spanMs;
        ctx.fillText(fmtTimeShort(ts), tx, timeY + timeAxisH / 2);
      }

      // 11. Hover Crosshair + Axis Badges
      if (hoverInfo && hoverInfo.x <= plotW && hoverInfo.y <= plotH) {
        ctx.strokeStyle = 'rgba(155, 163, 176, 0.5)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hoverInfo.x, 0);
        ctx.lineTo(hoverInfo.x, plotH + deltaH);
        ctx.moveTo(0, hoverInfo.y);
        ctx.lineTo(axisX, hoverInfo.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Price Badge
        ctx.fillStyle = '#161A22';
        ctx.fillRect(axisX + 2, hoverInfo.y - 10, axisW - 4, 20);
        ctx.strokeStyle = '#343C4D';
        ctx.strokeRect(axisX + 2, hoverInfo.y - 10, axisW - 4, 20);
        ctx.fillStyle = '#EAECEF';
        ctx.font = '600 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(fmtPrice(hoverInfo.price), axisX + 6, hoverInfo.y + 0.5);

        // Time Badge
        const tbW = 72;
        const tbX = Math.max(4, Math.min(plotW - tbW - 4, hoverInfo.x - tbW / 2));
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(tbX, timeY + 3, tbW, timeAxisH - 6);
        ctx.strokeStyle = '#38BDF8';
        ctx.strokeRect(tbX, timeY + 3, tbW, timeAxisH - 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.fillText(fmtTimeShort(hoverInfo.timestampMs), tbX + tbW / 2, timeY + timeAxisH / 2);
      }
    };

    const raf = window.requestAnimationFrame(renderCanvas);
    const onResize = () => renderCanvas();
    window.addEventListener('resize', onResize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [
    viewport,
    heatmapFrames,
    heatmapStep,
    candles,
    orderBook,
    sortedTrades,
    absorptions,
    layers,
    heatmapGain,
    whaleThresholdUsd,
    hoverInfo,
    axisHovered,
    isExpanded,
    resizeTick,
  ]);

  const computePlotMetrics = (clientX: number, clientY: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return null;
    const rect = wrap.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(380, Math.floor(rect.height));
    const axisW = width < 640 ? 68 : 84;
    const domW = layers.domBars ? (width < 640 ? 64 : 104) : 0;
    const timeAxisH = 26;
    const deltaH = layers.deltaStrip ? 62 : 0;
    const plotW = Math.max(160, width - axisW - domW);
    const plotH = Math.max(220, height - timeAxisH - deltaH);
    const axisX = plotW + domW;

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return { x, y, plotW, plotH, axisX };
  };

  const navStateRef = useRef({
    timeZoom,
    timeShiftMs,
    priceZoom,
    priceOffset,
    layers,
  });
  navStateRef.current = { timeZoom, timeShiftMs, priceZoom, priceOffset, layers };

  // Attach native non-passive wheel listener for smooth zoom & trackpad pan without scrolling page
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const { layers: curLayers, timeZoom: tz, timeShiftMs: ts, priceZoom: pz } = navStateRef.current;
      const axisW = width < 640 ? 68 : 84;
      const domW = curLayers.domBars ? (width < 640 ? 64 : 104) : 0;
      const plotW = Math.max(160, width - axisW - domW);
      const axisX = plotW + domW;
      const localX = e.clientX - rect.left;

      // Wheel over right Y-axis adjusts vertical price zoom
      if (localX >= axisX) {
        unlockAutoFit();
        const factor = Math.exp(-Math.max(-180, Math.min(180, e.deltaY)) * 0.0022);
        setPriceZoom(Math.max(0.25, Math.min(8, Number((pz * factor).toFixed(3)))));
        return;
      }

      const vp = viewportRef.current;

      // Shift+Wheel or horizontal trackpad swipe pans time horizontally
      if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
        const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const deltaMs = (rawDelta / Math.max(160, plotW)) * vp.spanMs * 0.7;
        setTimeShiftMs(ts + deltaMs);
        return;
      }

      // Cursor-anchored X-axis zoom (mouse wheel & trackpad ctrl+pinch)
      const factor = Math.exp(-Math.max(-180, Math.min(180, e.deltaY)) * 0.002);
      const nextZoom = Math.max(0.2, Math.min(8, Number((tz * factor).toFixed(3))));
      const nextSpanMs = Math.max(2 * 60_000, vp.baseSpanMs / Math.max(0.15, Math.min(8, nextZoom)));
      const frac = Math.max(0, Math.min(1, localX / Math.max(1, plotW)));
      setTimeZoom(nextZoom);
      setTimeShiftMs(ts + (1 - frac) * (nextSpanMs - vp.spanMs));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [unlockAutoFit, isExpanded]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const m = computePlotMetrics(e.clientX, e.clientY);
    if (!m) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger touch pinch zoom
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const rect = e.currentTarget.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const fracX = Math.max(0, Math.min(1, midX / Math.max(1, m.plotW)));
      dragRef.current.mode = 'none';
      pinchRef.current = {
        active: true,
        startDist: dist,
        startTimeZoom: timeZoom,
        startPriceZoom: priceZoom,
        fracX,
        anchorEnd: viewport.anchorEnd,
        baseSpanMs: viewport.baseSpanMs,
        origTEnd: timeShiftMs,
        origSpanMs: viewport.spanMs,
      };
      return;
    }

    if (m.y > m.plotH) return;

    // Right price Y-axis drag scales vertical price range
    if (m.x >= m.axisX) {
      unlockAutoFit();
      setIsDragging(true);
      dragRef.current = {
        mode: 'yscale',
        startX: e.clientX,
        startY: e.clientY,
        origTimeShift: timeShiftMs,
        origPriceOffset: priceOffset,
        origPriceZoom: priceZoom,
        priceSpanPerPx: viewport.priceSpan / m.plotH,
        msPerPx: viewport.spanMs / m.plotW,
      };
      return;
    }

    // Free 2D pan anywhere inside plot + DOM area
    unlockAutoFit();
    setIsDragging(true);
    dragRef.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origTimeShift: timeShiftMs,
      origPriceOffset: priceOffset,
      origPriceZoom: priceZoom,
      priceSpanPerPx: viewport.priceSpan / m.plotH,
      msPerPx: viewport.spanMs / m.plotW,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current?.active && activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const ratio = dist / pinchRef.current.startDist;
      const nextZoom = Math.max(0.2, Math.min(8, Number((pinchRef.current.startTimeZoom * ratio).toFixed(3))));
      const nextSpanMs = Math.max(2 * 60_000, pinchRef.current.baseSpanMs / Math.max(0.15, Math.min(8, nextZoom)));
      setTimeZoom(nextZoom);
      setTimeShiftMs(
        pinchRef.current.origTEnd + (1 - pinchRef.current.fracX) * (nextSpanMs - pinchRef.current.origSpanMs),
      );
      return;
    }

    const m = computePlotMetrics(e.clientX, e.clientY);
    if (!m) return;

    if (dragRef.current.mode === 'yscale') {
      const dy = e.clientY - dragRef.current.startY;
      const factor = Math.exp(-dy / 140);
      setPriceZoom(Math.max(0.25, Math.min(8, Number((dragRef.current.origPriceZoom * factor).toFixed(3)))));
      return;
    }

    if (dragRef.current.mode === 'pan') {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setTimeShiftMs(dragRef.current.origTimeShift - dx * dragRef.current.msPerPx);
      setPriceOffset(dragRef.current.origPriceOffset + dy * dragRef.current.priceSpanPerPx);
      return;
    }

    setAxisHovered(m.x >= m.axisX && m.y <= m.plotH);

    if (m.x >= 0 && m.x <= m.plotW && m.y >= 0 && m.y <= m.plotH) {
      const price = viewport.maxPrice - (m.y / m.plotH) * viewport.priceSpan;
      const timestampMs = viewport.tStart + (m.x / m.plotW) * viewport.spanMs;

      // Nearest heatmap frame & level
      let bidLiqUsd = 0;
      let askLiqUsd = 0;
      if (heatmapFrames.length > 0) {
        let bestFrame = heatmapFrames[0];
        let bestDist = Infinity;
        for (const f of heatmapFrames) {
          const d = Math.abs(f.timestamp - timestampMs);
          if (d < bestDist) {
            bestDist = d;
            bestFrame = f;
          }
        }
        if (bestDist < 120_000) {
          let bestLvlDist = Infinity;
          for (const [p, b, a] of bestFrame.levels) {
            const ld = Math.abs(p - price);
            if (ld < bestLvlDist && ld <= heatmapStep * 1.5) {
              bestLvlDist = ld;
              bidLiqUsd = b;
              askLiqUsd = a;
            }
          }
        }
      }

      const candle =
        candles.find(
          (c) => timestampMs >= c.time * 1000 && timestampMs <= c.time * 1000 + viewport.tfMs,
        ) || null;

      let nearestTrade: DataViewTrade | null = null;
      let bestTradeScore = Infinity;
      const maxTimeDist = viewport.spanMs * 0.025;
      const maxPriceDist = viewport.priceSpan * 0.04;
      for (const tr of sortedTrades) {
        const dt = Math.abs(tr.timestamp - timestampMs);
        const dp = Math.abs(tr.price - price);
        if (dt <= maxTimeDist && dp <= maxPriceDist) {
          const score = dt / maxTimeDist + dp / maxPriceDist;
          if (score < bestTradeScore) {
            bestTradeScore = score;
            nearestTrade = tr;
          }
        }
      }

      setHoverInfo({
        x: m.x,
        y: m.y,
        price,
        timestampMs,
        bidLiqUsd,
        askLiqUsd,
        candle,
        nearestTrade,
      });
    } else {
      setHoverInfo(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (dragRef.current.mode !== 'none') {
      dragRef.current.mode = 'none';
      setIsDragging(false);
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const resetView = () => {
    setAutoFit(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
    setTimeZoom(1);
    setTimeShiftMs(0);
  };

  const canvasPanel = (
    <div
      role={isExpanded ? 'dialog' : undefined}
      aria-modal={isExpanded ? true : undefined}
      className={`dm-coinglass-theme relative flex flex-col overflow-hidden ${
        isExpanded
          ? 'fixed inset-0 z-50 h-screen w-screen bg-[#080A0F]'
          : 'h-full min-h-[460px] rounded-xl border border-[#1E232D] bg-[#0B0E14]'
      }`}
    >
      {/* Top Canvas Overlay HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E232D] bg-[#0E1117] px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 font-mono-tabular">
          <span className="font-display text-sm font-semibold text-white tracking-tight">
            {symbol}
          </span>
          <span className="rounded bg-[#161A22] px-1.5 py-0.5 text-[11px] font-medium text-[#C4CBD6] uppercase">
            {exchangeMode}
          </span>
          <span className="text-[#8B93A3]">TF {timeframe}</span>
          {orderBook.bestBid && orderBook.bestAsk && (
            <span className="text-[#D6DBE3]">
              Bid <strong className="font-medium text-[#16C784]">{fmtPrice(orderBook.bestBid)}</strong>
              {' · '}
              Ask <strong className="font-medium text-[#EA3943]">{fmtPrice(orderBook.bestAsk)}</strong>
              {orderBook.spreadBps !== null && (
                <span className="text-[#8B93A3]"> ({orderBook.spreadBps.toFixed(2)} bps)</span>
              )}
            </span>
          )}
          <span className="hidden md:inline text-[#8B93A3]">
            Step: <strong className="font-medium text-[#EAECEF]">{heatmapStep}</strong> · Frames:{' '}
            <strong className="font-medium text-[#EAECEF]">{heatmapFrames.length}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#232834] bg-[#161A22] p-0.5">
          <button
            type="button"
            onClick={() => setTimeZoom((z) => Math.min(8, Number((z * 1.25).toFixed(2))))}
            title="Zoom in chart"
            className="rounded-md bg-transparent p-1.5 text-[#9BA3B0] hover:bg-[#080A0F] hover:text-white cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTimeZoom((z) => Math.max(0.2, Number((z * 0.8).toFixed(2))))}
            title="Zoom out chart"
            className="rounded-md bg-transparent p-1.5 text-[#9BA3B0] hover:bg-[#080A0F] hover:text-white cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Reset Auto-Fit & Live Anchor"
            className="inline-flex items-center gap-1 rounded-md border border-[#2B313F] bg-[#080A0F] px-2 py-1 text-[11px] font-medium text-[#EAECEF] hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Auto-Fit</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            title={isExpanded ? 'Exit full screen (Esc)' : 'Expand full screen'}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer ${
              isExpanded
                ? 'bg-[#EA3943]/20 text-[#EA3943] border border-[#EA3943]/40'
                : 'bg-transparent text-[#9BA3B0] hover:bg-[#080A0F] hover:text-white'
            }`}
          >
            {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{isExpanded ? 'Exit (Esc)' : 'Expand'}</span>
          </button>
        </div>
      </div>

      {/* Interactive High-DPI Canvas Container */}
      <div
        ref={wrapRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={(e) => {
          const m = computePlotMetrics(e.clientX, e.clientY);
          if (m && m.x >= m.axisX) {
            setAutoFit(true);
            setLockedRange(null);
            setPriceZoom(1);
            setPriceOffset(0);
          } else {
            resetView();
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
          if (dragRef.current.mode === 'none') {
            setHoverInfo(null);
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

        {/* Empty heatmap hint when initial frames are just starting */}
        {heatmapFrames.length === 0 && candles.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center">
            <div className="rounded-xl border border-slate-700/80 bg-[#061024]/90 px-5 py-4 text-sm text-slate-300">
              {playbackMode
                ? 'No recorded snapshots selected in this playback position.'
                : 'Connecting to live exchange depth & trade streams...'}
            </div>
          </div>
        )}

        {/* Floating Crosshair Inspector Card */}
        {hoverInfo && (
          <div className="pointer-events-none absolute left-3 top-3 z-20 max-w-xs rounded-lg border border-[#232834] bg-[#0E1117]/95 px-3 py-2 font-mono-tabular text-[11.5px] text-[#EAECEF] shadow-xl backdrop-blur-sm space-y-1">
            <div className="flex items-center justify-between gap-4 border-b border-[#1E232D] pb-1">
              <span className="text-white font-semibold">{fmtPrice(hoverInfo.price)}</span>
              <span className="text-[#8B93A3]">{fmtTimeShort(hoverInfo.timestampMs)}</span>
            </div>
            {(hoverInfo.bidLiqUsd > 0 || hoverInfo.askLiqUsd > 0) && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#16C784]">Bid Depth: {fmtUsd(hoverInfo.bidLiqUsd)}</span>
                <span className="text-[#EA3943]">Ask Depth: {fmtUsd(hoverInfo.askLiqUsd)}</span>
              </div>
            )}
            {hoverInfo.candle && (
              <div className="text-[11px] text-[#C4CBD6]">
                O {fmtPrice(hoverInfo.candle.open)} · H {fmtPrice(hoverInfo.candle.high)} · L{' '}
                {fmtPrice(hoverInfo.candle.low)} · C {fmtPrice(hoverInfo.candle.close)}
                {hoverInfo.candle.delta !== null && (
                  <span
                    className={
                      hoverInfo.candle.delta >= 0 ? ' ml-1.5 text-[#16C784]' : ' ml-1.5 text-[#EA3943]'
                    }
                  >
                    Δ {hoverInfo.candle.delta >= 0 ? '+' : ''}
                    {hoverInfo.candle.delta.toFixed(2)}
                  </span>
                )}
              </div>
            )}
            {hoverInfo.nearestTrade && (
              <div
                className={`border-t border-[#1E232D] pt-1 font-semibold ${
                  hoverInfo.nearestTrade.side === 'buy' ? 'text-[#16C784]' : 'text-[#EA3943]'
                }`}
              >
                {hoverInfo.nearestTrade.side === 'buy' ? 'BUY' : 'SELL'} PRINT ·{' '}
                {fmtUsd(hoverInfo.nearestTrade.usdValue)} @ {fmtPrice(hoverInfo.nearestTrade.price)} (
                {hoverInfo.nearestTrade.exchange.toUpperCase()})
              </div>
            )}
          </div>
        )}

        {/* Bottom Legend Strip */}
        <div className="pointer-events-none absolute bottom-8 left-3 z-10 hidden sm:flex flex-wrap items-center gap-3 rounded-lg border border-[#232834] bg-[#0E1117]/92 px-2.5 py-1 text-[11px] font-mono-tabular text-[#9BA3B0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
            Bid Liquidity
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Ask Liquidity
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Aggressive Buy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            Aggressive Sell
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rotate-45 bg-amber-300" />
            Absorption
          </span>
          <span className="text-slate-400">Drag: 2D Pan · Y-Axis Drag: Scale · Wheel/Pinch: Zoom</span>
        </div>
      </div>
    </div>
  );

  if (isExpanded && typeof document !== 'undefined') {
    return createPortal(canvasPanel, document.body);
  }
  return canvasPanel;
}
