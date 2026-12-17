import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CandlestickChart,
  ChevronDown,
  Clock,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  DataViewAbsorptionEvent,
  DataViewCandle,
  DataViewWhaleOrder,
} from '../../types/dataView';
import type {
  KlineInterval,
  LargeLimitOrderLine,
  OhlcvCandle,
  TokenLargeOrdersResponse,
} from '../../types/market';
import { calculateFVG } from '../../lib/indicators/fvg';
import {
  DEFAULT_DATAVIEW_FVG_CONFIG,
  type DataViewFvgConfig,
} from './DataViewFvgToolbar';
import {
  computeOrderLineThickness,
  findOrderStartX,
  formatOrderAge,
  formatOrderCompactUsd,
  hitTestOrderLine,
  type DrawnOrderLineHitbox,
  type LargeOrdersConfig,
} from './largeOrderLineMath';

interface DataViewCandlestickChartProps {
  symbol: string;
  timeframe: string;
  candles: DataViewCandle[];
  executedWhales: DataViewWhaleOrder[];
  absorptions: DataViewAbsorptionEvent[];
  historicalNote: string;
  showCvdPanel?: boolean;
  fvgConfig?: DataViewFvgConfig;
  onChangeFvgConfig?: (next: DataViewFvgConfig) => void;
  largeOrders?: TokenLargeOrdersResponse | null;
  largeOrdersConfig?: LargeOrdersConfig;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

export function DataViewCandlestickChart({
  symbol,
  timeframe,
  candles,
  executedWhales,
  absorptions,
  historicalNote,
  showCvdPanel = true,
  fvgConfig = DEFAULT_DATAVIEW_FVG_CONFIG,
  onChangeFvgConfig,
  largeOrders = null,
  largeOrdersConfig,
}: DataViewCandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawnOrderLinesRef = useRef<DrawnOrderLineHitbox[]>([]);
  const [hoveredOrderId, setHoveredOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<{
    order: LargeLimitOrderLine;
    anchorX: number;
    anchorY: number;
  } | null>(null);

  const [showBuySellVol, setShowBuySellVol] = useState(true);
  const [showCvdStrip, setShowCvdStrip] = useState(true);
  const [showImbalances, setShowImbalances] = useState(true);
  const [showWhaleMarkers, setShowWhaleMarkers] = useState(true);
  const [showAbsorptionMarkers, setShowAbsorptionMarkers] = useState(true);
  const [overlayMenuOpen, setOverlayMenuOpen] = useState(false);
  const [fvgMenuOpen, setFvgMenuOpen] = useState(false);
  const overlayMenuRef = useRef<HTMLDivElement | null>(null);
  const fvgMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!overlayMenuOpen && !fvgMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (overlayMenuOpen && overlayMenuRef.current && !overlayMenuRef.current.contains(target)) {
        setOverlayMenuOpen(false);
      }
      if (fvgMenuOpen && fvgMenuRef.current && !fvgMenuRef.current.contains(target)) {
        setFvgMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOverlayMenuOpen(false);
        setFvgMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [overlayMenuOpen, fvgMenuOpen]);

  const [visibleCount, setVisibleCount] = useState(84);
  const [rightOffset, setRightOffset] = useState(0); // 0 = pinned to latest candle
  const [autoScale, setAutoScale] = useState(true);
  const [lockedRange, setLockedRange] = useState<{ min: number; max: number } | null>(null);
  const [priceZoom, setPriceZoom] = useState(1);
  const [priceOffset, setPriceOffset] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [axisHovered, setAxisHovered] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);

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
    startOffset: number;
    startPriceOffset: number;
    startPriceZoom: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startOffset: 0,
    startPriceOffset: 0,
    startPriceZoom: 1,
  });

  const metricsRef = useRef<{
    rawMin: number;
    rawMax: number;
    paddedRange: number;
    priceH: number;
    hasData: boolean;
  }>({
    rawMin: 0,
    rawMax: 1,
    paddedRange: 1,
    priceH: 300,
    hasData: false,
  });

  // Reset pan when symbol or timeframe changes
  useEffect(() => {
    setRightOffset(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
    setHoverIdx(null);
    setHoveredOrderId(null);
    setSelectedOrder(null);
  }, [symbol, timeframe]);

  // Keep selected order popover live-updated, and auto-close if the order is cancelled/filled
  useEffect(() => {
    setSelectedOrder((prev) => {
      if (!prev) return null;
      const allActive: LargeLimitOrderLine[] = [
        ...(largeOrdersConfig?.futuresEnabled !== false ? largeOrders?.futuresOrders ?? [] : []),
        ...(largeOrdersConfig?.spotEnabled !== false ? largeOrders?.spotOrders ?? [] : []),
      ];
      const fresh = allActive.find((o) => o.id === prev.order.id);
      if (!fresh) return null;
      return { ...prev, order: fresh };
    });
  }, [largeOrders, largeOrdersConfig?.futuresEnabled, largeOrdersConfig?.spotEnabled]);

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

  const viewSlice = useMemo(() => {
    if (candles.length === 0) {
      return {
        items: [] as DataViewCandle[],
        startIdx: 0,
        clampedCount: 84,
        leftEdgeFloat: 0,
        minRight: -32,
        maxRight: 0,
        clampedRight: 0,
      };
    }
    const clampedCount = Math.min(Math.max(8, candles.length), Math.max(8, visibleCount));
    const maxRight = Math.max(0, candles.length - 4);
    const minRight = -Math.max(4, clampedCount * 0.45);
    const clampedRight = Math.max(minRight, Math.min(maxRight, rightOffset));
    const rightEdgeFloat = candles.length - clampedRight;
    const leftEdgeFloat = rightEdgeFloat - clampedCount;
    const startIdx = Math.max(0, Math.floor(leftEdgeFloat));
    const endIdx = Math.min(candles.length, Math.ceil(rightEdgeFloat));
    return {
      items: candles.slice(startIdx, endIdx),
      startIdx,
      clampedCount,
      leftEdgeFloat,
      minRight,
      maxRight,
      clampedRight,
    };
  }, [candles, visibleCount, rightOffset]);

  const viewSliceRef = useRef(viewSlice);
  viewSliceRef.current = viewSlice;

  const unlockAutoScale = useCallback(() => {
    if (!metricsRef.current.hasData) return;
    setAutoScale(false);
    setLockedRange((prev) =>
      prev ?? { min: metricsRef.current.rawMin, max: metricsRef.current.rawMax },
    );
  }, []);

  // Native non-passive wheel listener for smooth zoom & scroll prevention
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const plotW = Math.max(100, rect.width - 86);
      const localX = e.clientX - rect.left;
      const vs = viewSliceRef.current;

      if (localX >= plotW || e.altKey) {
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
      const nextCount = Math.min(240, Math.max(12, Number((vs.clampedCount * factor).toFixed(2))));
      const fracFromRight = Math.max(0, Math.min(1, 1 - localX / Math.max(1, plotW)));
      const nextRight = vs.clampedRight + (vs.clampedCount - nextCount) * fracFromRight;
      setVisibleCount(nextCount);
      setRightOffset(Math.max(vs.minRight, Math.min(vs.maxRight, nextRight)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [unlockAutoScale, isFullscreen]);

  // Index whale and absorption markers by candle open time
  const markersByTime = useMemo(() => {
    const tfSec =
      timeframe === '1m'
        ? 60
        : timeframe === '3m'
          ? 180
          : timeframe === '5m'
            ? 300
            : timeframe === '15m'
              ? 900
              : timeframe === '30m'
                ? 1800
                : timeframe === '1h'
                  ? 3600
                  : timeframe === '4h'
                    ? 14400
                    : 86400;

    const whalesMap = new Map<number, DataViewWhaleOrder[]>();
    for (const w of executedWhales) {
      const bucket = Math.floor(w.timestamp / 1000 / tfSec) * tfSec;
      const arr = whalesMap.get(bucket) || [];
      arr.push(w);
      whalesMap.set(bucket, arr);
    }

    const absMap = new Map<number, DataViewAbsorptionEvent[]>();
    for (const a of absorptions) {
      const bucket = Math.floor(a.timestamp / 1000 / tfSec) * tfSec;
      const arr = absMap.get(bucket) || [];
      arr.push(a);
      absMap.set(bucket, arr);
    }
    return { whalesMap, absMap };
  }, [executedWhales, absorptions, timeframe]);

  // Convert DataViewCandles to OhlcvCandle[] for FVG indicator
  const ohlcvCandles = useMemo<OhlcvCandle[]>(
    () =>
      candles.map((c) => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      })),
    [candles],
  );

  // Compute Confirmed (Green Bullish / Red Bearish) and Unconfirmed (Yellow) Fair Value Gaps
  const fvgZones = useMemo(() => {
    if (!fvgConfig.enabled || ohlcvCandles.length < 3) return [];
    const allZones = calculateFVG(ohlcvCandles, timeframe as KlineInterval, {
      enabled: true,
      visible: true,
      minGapPct: 0.02,
      onlyUnfilled: true,
      showTimeframeLabel: true,
      bullColor: '#22C55E',
      bearColor: '#EF4444',
      partialColor: '#FACC15',
      opacity: 0.22,
    });
    return allZones.filter((z) => {
      if (z.provisional) return fvgConfig.showUnconfirmed;
      if (z.direction === 'bullish') return fvgConfig.showBuyConfirmed;
      return fvgConfig.showSellConfirmed;
    });
  }, [ohlcvCandles, timeframe, fvgConfig]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(320, Math.floor(rect.height));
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
      ctx.fillStyle = '#060A13';
      ctx.fillRect(0, 0, width, height);

      const items = viewSlice.items;
      if (items.length === 0) {
        metricsRef.current.hasData = false;
        ctx.fillStyle = '#64748B';
        ctx.font = '700 13px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Loading Futures candlestick stream...', width / 2, height / 2);
        return;
      }

      const rightAxisW = 86;
      const bottomAxisH = 26;
      const plotW = Math.max(120, width - rightAxisW);
      const plotTotalH = Math.max(200, height - bottomAxisH);

      const hasCvd = showCvdPanel && showCvdStrip && items.some((c) => c.cvd !== null);
      const cvdH = hasCvd ? Math.round(plotTotalH * 0.16) : 0;
      const volH = showBuySellVol ? Math.round(plotTotalH * 0.18) : 0;
      const priceH = Math.max(140, plotTotalH - cvdH - volH);
      const volTop = priceH;
      const cvdTop = priceH + volH;

      // Price bounds
      let rawMinP = Infinity;
      let rawMaxP = -Infinity;
      let maxV = 0;
      let minCvd = Infinity;
      let maxCvd = -Infinity;

      for (const c of items) {
        if (c.low < rawMinP) rawMinP = c.low;
        if (c.high > rawMaxP) rawMaxP = c.high;
        if (c.volume > maxV) maxV = c.volume;
        if (c.cvd !== null) {
          if (c.cvd < minCvd) minCvd = c.cvd;
          if (c.cvd > maxCvd) maxCvd = c.cvd;
        }
      }

      if (!autoScale && lockedRange) {
        rawMinP = lockedRange.min;
        rawMaxP = lockedRange.max;
      }

      const pRange = Math.max(1e-9, rawMaxP - rawMinP);
      const baseMin = rawMinP - pRange * 0.08;
      const baseMax = rawMaxP + pRange * 0.08;
      const baseSpan = Math.max(1e-9, baseMax - baseMin);
      const midP = (baseMin + baseMax) / 2 + priceOffset;
      const paddedRange = baseSpan / Math.max(0.2, Math.min(8, priceZoom));
      const minP = midP - paddedRange / 2;
      const maxP = midP + paddedRange / 2;

      metricsRef.current = {
        rawMin: rawMinP,
        rawMax: rawMaxP,
        paddedRange,
        priceH,
        hasData: true,
      };

      if (axisHovered || dragRef.current.mode === 'yscale') {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
        ctx.fillRect(plotW, 0, rightAxisW, plotTotalH);
      }

      const yFromPrice = (p: number) => priceH - ((p - minP) / paddedRange) * (priceH - 18) - 9;
      const priceFromY = (y: number) => minP + ((priceH - 9 - y) / (priceH - 18)) * paddedRange;

      // Horizontal grid lines & right price axis labels
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      ctx.font = '700 11.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';

      const gridRows = 6;
      for (let i = 0; i <= gridRows; i++) {
        const y = Math.round(10 + ((priceH - 20) * i) / gridRows) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();

        const pVal = priceFromY(y);
        ctx.fillStyle = '#94A3B8';
        ctx.fillText(fmtPrice(pVal), plotW + 6, y + 3.5);
      }

      // Section dividers
      if (showBuySellVol) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, volTop + 0.5);
        ctx.lineTo(width, volTop + 0.5);
        ctx.stroke();
      }
      if (hasCvd) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, cvdTop + 0.5);
        ctx.lineTo(width, cvdTop + 0.5);
        ctx.stroke();
      }

      // Right axis vertical divider
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.moveTo(plotW + 0.5, 0);
      ctx.lineTo(plotW + 0.5, plotTotalH);
      ctx.stroke();

      const slotW = plotW / viewSlice.clampedCount;
      const candleW = Math.max(2, Math.min(22, Math.floor(slotW * 0.68)));

      // Clip plot region so candles, FVG zones, & volume never overflow right axis
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, plotW, plotTotalH);
      ctx.clip();

      // Draw Fair Value Gap (FVG) Zones:
      // - Unconfirmed (live candle): Yellow (#FACC15)
      // - Confirmed Bullish (Buy Side): Green (#22C55E)
      // - Confirmed Bearish (Sell Side): Red (#EF4444)
      if (fvgConfig.enabled && fvgZones.length > 0) {
        const recentZones = fvgZones.slice(-18);
        for (const z of recentZones) {
          const zStartX = (z.startIndex - viewSlice.leftEdgeFloat + 0.5) * slotW;
          const zEndX = Math.min(
            plotW,
            Math.max(
              zStartX + slotW * 2.4,
              (z.endIndex - viewSlice.leftEdgeFloat + 0.9) * slotW,
            ),
          );
          if (zEndX < 0 || zStartX > plotW) continue;

          const drawX = Math.max(0, zStartX);
          const drawW = Math.max(4, zEndX - drawX);
          const yTop = yFromPrice(z.remainingTop);
          const yBot = yFromPrice(z.remainingBottom);
          const rectTop = Math.max(0, Math.min(yTop, yBot));
          const rectBot = Math.min(priceH, Math.max(yTop, yBot));
          const rectH = Math.max(2, rectBot - rectTop);
          if (rectTop > priceH || rectBot < 0) continue;

          const isUnconfirmed = Boolean(z.provisional);
          const isBull = z.direction === 'bullish';

          const fillColor = isUnconfirmed
            ? 'rgba(250, 204, 21, 0.24)'
            : isBull
              ? 'rgba(34, 197, 94, 0.20)'
              : 'rgba(239, 68, 68, 0.20)';
          const borderColor = isUnconfirmed
            ? '#FACC15'
            : isBull
              ? '#22C55E'
              : '#EF4444';
          const textColor = isUnconfirmed
            ? '#FEF08A'
            : isBull
              ? '#86EFAC'
              : '#FCA5A5';

          ctx.save();
          ctx.fillStyle = fillColor;
          ctx.fillRect(drawX, rectTop, drawW, rectH);
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = isUnconfirmed ? 1.5 : 1.15;
          if (isUnconfirmed) {
            ctx.setLineDash([5, 3]);
          }
          ctx.strokeRect(drawX + 0.5, rectTop + 0.5, Math.max(1, drawW - 1), Math.max(1, rectH - 1));
          ctx.setLineDash([]);

          if (rectH >= 11 && drawW >= 46) {
            const label = isUnconfirmed
              ? `UNCONFIRMED ${isBull ? 'BUY' : 'SELL'} FVG`
              : `${isBull ? 'BULL' : 'BEAR'} FVG · ${timeframe.toUpperCase()}`;
            ctx.fillStyle = textColor;
            ctx.font = '700 9.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(label, drawX + 5, Math.min(rectBot - 2, rectTop + 11));
          }
          ctx.restore();
        }
      }

      const cvdPoints: Array<{ x: number; y: number }> = [];
      const cvdSpan = Math.max(1e-9, maxCvd - minCvd);
      const timeStep = Math.max(6, Math.round(items.length / 7));

      for (let i = 0; i < items.length; i++) {
        const c = items[i];
        const globalIdx = viewSlice.startIdx + i;
        const cx = Math.round((globalIdx - viewSlice.leftEdgeFloat + 0.5) * slotW);
        const isBull = c.close >= c.open;
        const bodyColor = isBull ? '#00E676' : '#FF3B5C';

        if (globalIdx % timeStep === 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
          ctx.beginPath();
          ctx.moveTo(cx + 0.5, 0);
          ctx.lineTo(cx + 0.5, plotTotalH);
          ctx.stroke();
        }

        // Volume imbalance subtle backdrop halo
        if (
          showImbalances &&
          c.delta !== null &&
          c.volume > 0 &&
          Math.abs(c.delta) / c.volume >= 0.35
        ) {
          ctx.fillStyle =
            c.delta > 0 ? 'rgba(0, 230, 118, 0.11)' : 'rgba(255, 59, 92, 0.11)';
          ctx.fillRect(cx - slotW / 2, 0, slotW, priceH);
        }

        // Wick
        const yHigh = yFromPrice(c.high);
        const yLow = yFromPrice(c.low);
        const yOpen = yFromPrice(c.open);
        const yClose = yFromPrice(c.close);

        ctx.strokeStyle = bodyColor;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + 0.5, yHigh);
        ctx.lineTo(cx + 0.5, yLow);
        ctx.stroke();

        // Body
        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
        ctx.fillStyle = bodyColor;
        ctx.fillRect(Math.round(cx - candleW / 2), bodyTop, candleW, bodyH);

        // Executed Buy vs Sell Volume bars
        if (showBuySellVol && maxV > 0) {
          const barTotalH = (c.volume / maxV) * (volH - 10);
          const baseBottom = volTop + volH - 2;
          if (c.buyVolume !== null && c.sellVolume !== null && c.volume > 0) {
            const buyH = (c.buyVolume / c.volume) * barTotalH;
            const sellH = Math.max(0, barTotalH - buyH);
            ctx.fillStyle = 'rgba(255, 59, 92, 0.72)';
            ctx.fillRect(Math.round(cx - candleW / 2), baseBottom - barTotalH, candleW, sellH);
            ctx.fillStyle = 'rgba(0, 230, 118, 0.82)';
            ctx.fillRect(Math.round(cx - candleW / 2), baseBottom - buyH, candleW, buyH);
          } else {
            ctx.fillStyle = isBull ? 'rgba(0, 230, 118, 0.48)' : 'rgba(255, 59, 92, 0.48)';
            ctx.fillRect(Math.round(cx - candleW / 2), baseBottom - barTotalH, candleW, barTotalH);
          }
        }

        // CVD Line collector
        if (hasCvd && c.cvd !== null) {
          const yCvd = cvdTop + cvdH - 6 - ((c.cvd - minCvd) / cvdSpan) * (cvdH - 12);
          cvdPoints.push({ x: cx, y: yCvd });
        }

        // Executed Whale markers
        if (showWhaleMarkers) {
          const whales = markersByTime.whalesMap.get(c.time);
          if (whales && whales.length > 0) {
            const hasBuy = whales.some((w) => w.side === 'buy');
            const yMark = hasBuy ? Math.min(priceH - 12, yLow + 12) : Math.max(12, yHigh - 12);
            ctx.fillStyle = hasBuy ? '#00E676' : '#FF3B5C';
            ctx.beginPath();
            ctx.arc(cx, yMark, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#05080F';
            ctx.font = '800 8px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('W', cx, yMark + 2.8);
            ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
          }
        }

        // Absorption markers
        if (showAbsorptionMarkers) {
          const abs = markersByTime.absMap.get(c.time);
          if (abs && abs.length > 0) {
            const latestAbs = abs[0];
            const yAbs = yFromPrice(latestAbs.price);
            ctx.strokeStyle = '#00F0FF';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(cx - 5, yAbs - 5, 10, 10);
          }
        }
      }

      // Draw CVD Line
      if (hasCvd && cvdPoints.length > 1) {
        ctx.strokeStyle = '#00F0FF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        cvdPoints.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        ctx.fillStyle = '#00F0FF';
        ctx.textAlign = 'left';
        ctx.font = '800 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText('CVD', 8, cvdTop + 14);
      }

      // Draw Live Cross-Exchange Resting Large Limit Orders (Futures Long/Short + Spot Buy/Sell)
      // - Starts horizontally at the exact candle/timestamp where the order was placed
      // - Thickness scales with total USD resting size
      // - Automatically vanishes as soon as the order is cancelled or filled on live exchanges
      const nextDrawnOrders: DrawnOrderLineHitbox[] = [];
      const activeOrdersToDraw: LargeLimitOrderLine[] = [];
      if (largeOrders) {
        if (largeOrdersConfig?.futuresEnabled !== false && largeOrders.futuresOrders.length > 0) {
          activeOrdersToDraw.push(...largeOrders.futuresOrders);
        }
        if (largeOrdersConfig?.spotEnabled !== false && largeOrders.spotOrders.length > 0) {
          activeOrdersToDraw.push(...largeOrders.spotOrders);
        }
      }

      if (activeOrdersToDraw.length > 0) {
        const visibleTimes = items.map((c) => c.time);
        const padLeftForSlice = (viewSlice.startIdx - viewSlice.leftEdgeFloat) * slotW;
        // Draw smaller lines first so the largest walls and hovered/selected lines sit crisply on top
        const ordered = [...activeOrdersToDraw].sort((a, b) => {
          const aPri = a.id === selectedOrder?.order.id ? 2 : a.id === hoveredOrderId ? 1 : 0;
          const bPri = b.id === selectedOrder?.order.id ? 2 : b.id === hoveredOrderId ? 1 : 0;
          if (aPri !== bPri) return aPri - bPri;
          return a.currentUsd - b.currentUsd;
        });

        const usedLabelYs: number[] = [];

        for (const order of ordered) {
          const y = yFromPrice(order.price);
          if (!Number.isFinite(y) || y < 5 || y > priceH - 5) continue;

          const minFloor =
            order.marketType === 'futures'
              ? (largeOrdersConfig?.futuresMinUsd ?? 100_000)
              : (largeOrdersConfig?.spotMinUsd ?? 100_000);
          const baseThickness = computeOrderLineThickness(order.currentUsd, minFloor);
          const isSelected = selectedOrder?.order.id === order.id;
          const isHovered = hoveredOrderId === order.id;
          const lineThickness = isSelected || isHovered ? baseThickness + 1.5 : baseThickness;

          const rawStartX = findOrderStartX({
            placedAtMs: order.placedAtMs,
            visibleCandleTimes: visibleTimes,
            padLeft: padLeftForSlice,
            slotW,
            plotW,
          });
          const drawStartX = Math.max(2, Math.min(plotW - 24, rawStartX));

          const isFutures = order.marketType === 'futures';
          const isBid = order.side === 'bid';
          const strokeHex = isFutures
            ? isBid
              ? '#22C55E'
              : '#EF4444'
            : isBid
              ? '#14B8A6'
              : '#F97316';
          const glowRgba = isFutures
            ? isBid
              ? 'rgba(34, 197, 94, 0.48)'
              : 'rgba(239, 68, 68, 0.48)'
            : isBid
              ? 'rgba(20, 184, 166, 0.48)'
              : 'rgba(249, 115, 22, 0.48)';

          ctx.save();
          ctx.globalAlpha = isSelected || isHovered ? 1 : 0.84;
          ctx.strokeStyle = strokeHex;
          ctx.lineWidth = lineThickness;
          ctx.lineCap = 'round';
          if (isSelected || isHovered) {
            ctx.shadowColor = glowRgba;
            ctx.shadowBlur = 10;
          }
          ctx.beginPath();
          ctx.moveTo(drawStartX, y);
          ctx.lineTo(plotW - 2, y);
          ctx.stroke();

          // Origin dot showing exact candle where the resting limit order started
          ctx.shadowBlur = 0;
          ctx.fillStyle = strokeHex;
          ctx.beginPath();
          ctx.arc(drawStartX, y, Math.max(3, lineThickness * 0.62), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#080A0F';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Compact right-edge size pill inside plot (e.g. "F·L $1.4M" or "S·B $640K")
          const prefix = isFutures ? (isBid ? 'F·L' : 'F·S') : isBid ? 'S·B' : 'S·S';
          const tagText = `${prefix} ${formatOrderCompactUsd(order.currentUsd)}`;
          const hasLabelOverlap = usedLabelYs.some((uy) => Math.abs(uy - y) < 15);
          if (!hasLabelOverlap || isSelected || isHovered) {
            usedLabelYs.push(y);
            ctx.font = '800 9.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
            const textW = ctx.measureText(tagText).width;
            const pillW = Math.ceil(textW + 10);
            const pillH = 15;
            const pillX = Math.max(drawStartX + 6, plotW - pillW - 4);
            const pillY = Math.max(2, Math.min(priceH - pillH - 2, y - pillH / 2));

            ctx.globalAlpha = isSelected || isHovered ? 0.98 : 0.88;
            ctx.fillStyle = '#070A10';
            ctx.fillRect(pillX, pillY, pillW, pillH);
            ctx.strokeStyle = strokeHex;
            ctx.lineWidth = isSelected || isHovered ? 1.4 : 1;
            ctx.strokeRect(pillX + 0.5, pillY + 0.5, pillW - 1, pillH - 1);

            ctx.fillStyle = strokeHex;
            ctx.textAlign = 'left';
            ctx.fillText(tagText, pillX + 5, pillY + 10.8);
          }

          ctx.restore();

          nextDrawnOrders.push({
            order,
            y,
            startX: drawStartX,
            endX: plotW,
            thickness: lineThickness,
            labelEndX: plotW,
          });
        }
      }
      drawnOrderLinesRef.current = nextDrawnOrders;

      // Live Price Horizontal Dashed Line
      const latestCandle = candles[candles.length - 1];
      const lastY = yFromPrice(latestCandle.close);
      if (lastY >= 4 && lastY <= priceH - 4) {
        const isUp = latestCandle.close >= latestCandle.open;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isUp ? '#00E676' : '#FF3B5C';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, lastY);
        ctx.lineTo(plotW, lastY);
        ctx.stroke();
        ctx.restore();
      }

      // Crosshair lines inside plot
      if (hoverIdx !== null && items[hoverIdx]) {
        const globalIdx = viewSlice.startIdx + hoverIdx;
        const cx = Math.round((globalIdx - viewSlice.leftEdgeFloat + 0.5) * slotW);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.42)';
        ctx.beginPath();
        ctx.moveTo(cx + 0.5, 0);
        ctx.lineTo(cx + 0.5, plotTotalH);
        if (hoverY !== null && hoverY <= priceH) {
          ctx.moveTo(0, hoverY + 0.5);
          ctx.lineTo(plotW, hoverY + 0.5);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // end plot clip

      // Time Axis labels (bottom bar)
      ctx.fillStyle = '#64748B';
      ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < items.length; i++) {
        const globalIdx = viewSlice.startIdx + i;
        if (globalIdx % timeStep !== 0) continue;
        const cx = Math.round((globalIdx - viewSlice.leftEdgeFloat + 0.5) * slotW);
        if (cx < 20 || cx > plotW - 20) continue;
        const dt = new Date(items[i].time * 1000);
        const lbl =
          timeframe === '1d'
            ? `${dt.getMonth() + 1}/${dt.getDate()}`
            : `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
        ctx.fillText(lbl, cx, height - 8);
      }

      // Live Price Y-Axis Pill
      if (lastY >= 4 && lastY <= priceH - 4) {
        const isUp = latestCandle.close >= latestCandle.open;
        ctx.fillStyle = isUp ? '#00E676' : '#FF3B5C';
        ctx.fillRect(plotW + 1, lastY - 10, rightAxisW - 2, 20);
        ctx.fillStyle = '#05080F';
        ctx.font = '800 11.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(fmtPrice(latestCandle.close), plotW + 6, lastY + 4);
      }
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    candles,
    viewSlice,
    autoScale,
    lockedRange,
    priceZoom,
    priceOffset,
    showBuySellVol,
    showCvdStrip,
    showCvdPanel,
    showImbalances,
    showWhaleMarkers,
    showAbsorptionMarkers,
    hoverIdx,
    hoverY,
    axisHovered,
    markersByTime,
    timeframe,
    isFullscreen,
    fvgConfig,
    fvgZones,
    largeOrders,
    largeOrdersConfig,
    hoveredOrderId,
    selectedOrder,
  ]);

  const resetAll = () => {
    setVisibleCount(84);
    setRightOffset(0);
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
  };

  const resetVerticalOnly = () => {
    setAutoScale(true);
    setLockedRange(null);
    setPriceZoom(1);
    setPriceOffset(0);
  };

  const activeCandle =
    hoverIdx !== null && viewSlice.items[hoverIdx]
      ? viewSlice.items[hoverIdx]
      : viewSlice.items[viewSlice.items.length - 1] || null;

  const chartContent = (
    <div
      role={isFullscreen ? 'dialog' : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? `${symbol} Full Screen Candlesticks` : undefined}
      className={
        isFullscreen
          ? 'dm-coinglass-theme fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#080A0F]'
          : 'dm-coinglass-theme dv-glass-card relative z-10 flex flex-col overflow-visible'
      }
    >
      {/* Chart Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-t-2xl border-b border-[#1E232D] bg-[#0B0E14] px-4 py-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <CandlestickChart className="h-4 w-4 text-[#16C784]" />
            <span className="text-[14px] font-bold text-white uppercase tracking-wide whitespace-nowrap">
              {symbol} · {timeframe} Candlesticks
            </span>
          </div>

          {activeCandle && (
            <div className="hidden xl:flex items-center gap-3 font-mono-tabular text-[12px] font-semibold text-[#9BA3B0]">
              <span>
                O <strong className="text-white">{fmtPrice(activeCandle.open)}</strong>
              </span>
              <span>
                H <strong className="text-[#16C784]">{fmtPrice(activeCandle.high)}</strong>
              </span>
              <span>
                L <strong className="text-[#EA3943]">{fmtPrice(activeCandle.low)}</strong>
              </span>
              <span>
                C <strong className="text-white">{fmtPrice(activeCandle.close)}</strong>
              </span>
              <span>
                Vol <strong className="text-white">{activeCandle.volume.toFixed(2)}</strong>
              </span>
              {activeCandle.delta !== null && (
                <span>
                  Delta{' '}
                  <strong className={activeCandle.delta >= 0 ? 'text-[#16C784]' : 'text-[#EA3943]'}>
                    {activeCandle.delta >= 0 ? '+' : ''}
                    {activeCandle.delta.toFixed(2)}
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Compact Technical Overlays Dropdown & Zoom */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <div ref={overlayMenuRef} className="relative">
            <button
              type="button"
              aria-label="Chart Technical Overlays"
              aria-expanded={overlayMenuOpen}
              onClick={() => {
                setOverlayMenuOpen((o) => !o);
                setFvgMenuOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition cursor-pointer whitespace-nowrap ${
                overlayMenuOpen
                  ? 'border-[#00F0FF]/60 bg-[#080A0F] text-white'
                  : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#00F0FF]" />
              <span>Technical</span>
              <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[10px] font-mono-tabular text-cyan-300 border border-[#232834]">
                {[
                  showBuySellVol,
                  showCvdPanel && showCvdStrip,
                  showImbalances,
                  showWhaleMarkers,
                  showAbsorptionMarkers,
                ].filter(Boolean).length}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
            </button>

            {overlayMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-2 shadow-2xl space-y-1">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D] mb-1">
                  Chart Technical Overlays
                </div>
                {(
                  [
                    {
                      label: 'Buy/Sell Vol',
                      active: showBuySellVol,
                      toggle: () => setShowBuySellVol((v) => !v),
                      show: true,
                    },
                    {
                      label: 'CVD',
                      active: showCvdStrip,
                      toggle: () => setShowCvdStrip((v) => !v),
                      show: Boolean(showCvdPanel),
                    },
                    {
                      label: 'Imbalance',
                      active: showImbalances,
                      toggle: () => setShowImbalances((v) => !v),
                      show: true,
                    },
                    {
                      label: 'Whales (W)',
                      active: showWhaleMarkers,
                      toggle: () => setShowWhaleMarkers((v) => !v),
                      show: true,
                    },
                    {
                      label: 'Absorption',
                      active: showAbsorptionMarkers,
                      toggle: () => setShowAbsorptionMarkers((v) => !v),
                      show: true,
                    },
                  ] as const
                )
                  .filter((item) => item.show)
                  .map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.toggle}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        item.active
                          ? 'border-[#00F0FF]/40 bg-[#080A0F] text-white'
                          : 'border-transparent text-[#8B93A3] hover:bg-[#161A22] hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-mono-tabular ${
                          item.active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.active ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* Technical FVG Dropdown right next to Technical */}
          {onChangeFvgConfig && (
            <div ref={fvgMenuRef} className="relative">
              <button
                type="button"
                aria-label="Technical FVG"
                aria-expanded={fvgMenuOpen}
                onClick={() => {
                  setFvgMenuOpen((o) => !o);
                  setOverlayMenuOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition cursor-pointer whitespace-nowrap ${
                  fvgMenuOpen || fvgConfig.enabled
                    ? 'border-cyan-400/50 bg-[#121926] text-cyan-100'
                    : 'border-[#232834] bg-[#161A22] text-[#8B93A3] hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-cyan-300" />
                <span>Technical FVG</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                    fvgConfig.enabled
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {fvgConfig.enabled ? 'ON' : 'OFF'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
              </button>

              {fvgMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-2 shadow-2xl space-y-1.5">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D]">
                    Technical · FVG
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeFvgConfig({ ...fvgConfig, enabled: !fvgConfig.enabled })
                    }
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-bold transition cursor-pointer ${
                      fvgConfig.enabled
                        ? 'border-cyan-400/45 bg-cyan-500/12 text-cyan-100'
                        : 'border-[#232834] bg-[#161A22] text-[#8B93A3] hover:text-white'
                    }`}
                  >
                    <span>FVG Indicator</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                        fvgConfig.enabled
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {fvgConfig.enabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div
                    className={`space-y-1 pt-1 ${
                      fvgConfig.enabled ? '' : 'opacity-45 pointer-events-none'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChangeFvgConfig({
                          ...fvgConfig,
                          showBuyConfirmed: !fvgConfig.showBuyConfirmed,
                        })
                      }
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        fvgConfig.showBuyConfirmed
                          ? 'border-[#16C784]/45 bg-[#080A0F] text-[#16C784]'
                          : 'border-transparent text-[#8B93A3] hover:bg-[#161A22] hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                        Buy Confirmed (Green)
                      </span>
                      <span className="text-[10px] font-mono-tabular">
                        {fvgConfig.showBuyConfirmed ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onChangeFvgConfig({
                          ...fvgConfig,
                          showSellConfirmed: !fvgConfig.showSellConfirmed,
                        })
                      }
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        fvgConfig.showSellConfirmed
                          ? 'border-[#EA3943]/45 bg-[#080A0F] text-[#EA3943]'
                          : 'border-transparent text-[#8B93A3] hover:bg-[#161A22] hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                        Sell Confirmed (Red)
                      </span>
                      <span className="text-[10px] font-mono-tabular">
                        {fvgConfig.showSellConfirmed ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onChangeFvgConfig({
                          ...fvgConfig,
                          showUnconfirmed: !fvgConfig.showUnconfirmed,
                        })
                      }
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        fvgConfig.showUnconfirmed
                          ? 'border-yellow-400/50 bg-[#080A0F] text-yellow-300'
                          : 'border-transparent text-[#8B93A3] hover:bg-[#161A22] hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#FACC15]" />
                        Unconfirmed (Yellow)
                      </span>
                      <span className="text-[10px] font-mono-tabular">
                        {fvgConfig.showUnconfirmed ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="ml-1 flex items-center gap-1 border-l border-[#232834] pl-2">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setVisibleCount((c) => Math.max(12, Math.round(c * 0.78)))}
              className="rounded-lg border border-sky-400/20 bg-[#05080F]/80 p-1.5 text-slate-300 hover:border-[#00F0FF]/50 hover:text-white transition cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setVisibleCount((c) => Math.min(240, Math.round(c * 1.25)))}
              className="rounded-lg border border-sky-400/20 bg-[#05080F]/80 p-1.5 text-slate-300 hover:border-[#00F0FF]/50 hover:text-white transition cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Auto-Fit and reset chart"
              onClick={resetAll}
              title="Auto-Fit X & Y Axes"
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/20 bg-[#05080F]/80 px-2 py-1.5 text-cyan-300 hover:border-[#00F0FF]/50 hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Auto-Fit</span>
            </button>
            <button
              type="button"
              aria-label={isFullscreen ? 'Exit full screen' : 'Expand chart'}
              onClick={() => setIsFullscreen((v) => !v)}
              title={isFullscreen ? 'Exit full screen (Esc)' : 'Expand full screen'}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 transition cursor-pointer ${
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
        </div>
      </div>

      {/* Interactive Canvas Surface */}
      <div
        ref={containerRef}
        className={`relative w-full select-none touch-none ${
          isFullscreen ? 'flex-1 min-h-0' : 'h-[430px] sm:h-[490px]'
        } ${
          axisHovered || dragRef.current.mode === 'yscale'
            ? 'cursor-ns-resize'
            : isDragging
              ? 'cursor-grabbing'
              : hoveredOrderId
                ? 'cursor-pointer'
                : 'cursor-crosshair'
        }`}
        onDoubleClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (e.clientX - rect.left >= rect.width - 86) {
            resetVerticalOnly();
          } else {
            resetAll();
          }
        }}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const plotW = Math.max(100, rect.width - 86);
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
            const fracFromRight = Math.max(0, Math.min(1, 1 - midX / Math.max(1, plotW)));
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

          if (x >= plotW) {
            unlockAutoScale();
          }
          setIsDragging(true);
          dragRef.current = {
            mode: x >= plotW ? 'yscale' : 'pan',
            startX: e.clientX,
            startY: e.clientY,
            startOffset: viewSlice.clampedRight,
            startPriceOffset: priceOffset,
            startPriceZoom: priceZoom,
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
            const nextCount = Math.max(12, Math.min(240, Number((pinchRef.current.startVisibleCount * ratio).toFixed(2))));
            const nextRight =
              pinchRef.current.startRightOffset +
              (pinchRef.current.startVisibleCount - nextCount) * pinchRef.current.fracFromRight;
            setVisibleCount(nextCount);
            setRightOffset(Math.max(viewSlice.minRight, Math.min(viewSlice.maxRight, nextRight)));
            return;
          }

          const rect = e.currentTarget.getBoundingClientRect();
          const plotW = Math.max(100, rect.width - 86);
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;

          if (dragRef.current.mode === 'yscale') {
            const dy = e.clientY - dragRef.current.startY;
            const factor = Math.exp(-dy / 140);
            setPriceZoom(Math.max(0.2, Math.min(8, Number((dragRef.current.startPriceZoom * factor).toFixed(3)))));
            return;
          }

          if (dragRef.current.mode === 'pan') {
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            if (Math.hypot(dx, dy) < 4) return;
            unlockAutoScale();
            const slotW = Math.max(2, plotW / Math.max(1, viewSlice.clampedCount));
            setRightOffset(
              Math.max(
                viewSlice.minRight,
                Math.min(viewSlice.maxRight, dragRef.current.startOffset + dx / slotW),
              ),
            );
            const { paddedRange, priceH } = metricsRef.current;
            const pricePerPx = paddedRange / Math.max(120, priceH - 18);
            setPriceOffset(dragRef.current.startPriceOffset + dy * pricePerPx);
            return;
          }

          setAxisHovered(x >= plotW);

          const orderHit = x >= 0 && x <= plotW ? hitTestOrderLine(x, y, drawnOrderLinesRef.current) : null;
          setHoveredOrderId(orderHit ? orderHit.order.id : null);

          if (x >= 0 && x <= plotW && viewSlice.items.length > 0) {
            const slotW = plotW / viewSlice.clampedCount;
            const globalIdx = Math.round(viewSlice.leftEdgeFloat + x / slotW - 0.5);
            const localIdx = globalIdx - viewSlice.startIdx;
            if (localIdx >= 0 && localIdx < viewSlice.items.length) {
              setHoverIdx(localIdx);
              setHoverY(y);
            } else {
              setHoverIdx(null);
              setHoverY(null);
            }
          } else {
            setHoverIdx(null);
            setHoverY(null);
          }
        }}
        onPointerUp={(e) => {
          const prevMode = dragRef.current.mode;
          const travel = Math.hypot(
            e.clientX - dragRef.current.startX,
            e.clientY - dragRef.current.startY,
          );
          activePointersRef.current.delete(e.pointerId);
          if (activePointersRef.current.size < 2) {
            pinchRef.current = null;
          }
          dragRef.current.mode = 'none';
          setIsDragging(false);
          try {
            (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }

          if (prevMode === 'pan' && travel < 6) {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const hit = hitTestOrderLine(x, y, drawnOrderLinesRef.current);
            if (hit) {
              setSelectedOrder((curr) =>
                curr?.order.id === hit.order.id
                  ? null
                  : { order: hit.order, anchorX: x, anchorY: hit.y },
              );
            } else {
              setSelectedOrder(null);
            }
          }
        }}
        onPointerCancel={(e) => {
          activePointersRef.current.delete(e.pointerId);
          if (activePointersRef.current.size < 2) {
            pinchRef.current = null;
          }
          dragRef.current.mode = 'none';
          setIsDragging(false);
        }}
        onPointerLeave={() => {
          setAxisHovered(false);
          setHoveredOrderId(null);
          if (activePointersRef.current.size === 0) {
            dragRef.current.mode = 'none';
            setIsDragging(false);
          }
          setHoverIdx(null);
          setHoverY(null);
        }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Click-to-Inspect Resting Large Limit Order Detail Popover */}
        {selectedOrder && (() => {
          const ord = selectedOrder.order;
          const isFutures = ord.marketType === 'futures';
          const isBid = ord.side === 'bid';
          const accentText = isFutures
            ? isBid
              ? 'text-emerald-400'
              : 'text-rose-400'
            : isBid
              ? 'text-teal-300'
              : 'text-orange-400';
          const accentBar = isFutures
            ? isBid
              ? 'bg-[#22C55E]'
              : 'bg-[#EF4444]'
            : isBid
              ? 'bg-[#14B8A6]'
              : 'bg-[#F97316]';
          const badgeCls = isFutures
            ? isBid
              ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
              : 'border-rose-500/45 bg-rose-500/15 text-rose-300'
            : isBid
              ? 'border-teal-500/45 bg-teal-500/15 text-teal-200'
              : 'border-orange-500/45 bg-orange-500/15 text-orange-300';
          const sideLabel = isFutures
            ? isBid
              ? 'FUTURE LONG LIMIT'
              : 'FUTURE SHORT LIMIT'
            : isBid
              ? 'SPOT BUY LIMIT'
              : 'SPOT SELL LIMIT';

          const containerW = containerRef.current?.clientWidth ?? 760;
          const containerH = containerRef.current?.clientHeight ?? 440;
          const popW = 296;
          const popH = 260;
          const leftPx = Math.max(10, Math.min(containerW - popW - 92, selectedOrder.anchorX + 14));
          const topPx = Math.max(10, Math.min(containerH - popH - 12, selectedOrder.anchorY - 36));
          const placedDate = new Date(ord.placedAtMs);
          const placedStr = placedDate.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });

          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onPointerMove={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onWheel={(e) => e.stopPropagation()}
              style={{ left: `${leftPx}px`, top: `${topPx}px`, width: `${popW}px` }}
              className="absolute z-40 rounded-xl border border-[#2C3445] bg-[#0B0F17]/96 p-3 shadow-2xl backdrop-blur-md text-left select-text cursor-default"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#1E2431] pb-2">
                <div>
                  <span
                    className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${badgeCls}`}
                  >
                    {sideLabel}
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono-tabular text-base font-extrabold text-white">
                      ${fmtPrice(ord.price)}
                    </span>
                    <span className={`font-mono-tabular text-xs font-extrabold ${accentText}`}>
                      {formatOrderCompactUsd(ord.currentUsd)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close limit order detail"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg border border-[#232A38] bg-[#141923] p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="rounded-lg border border-[#1D2330] bg-[#101520] px-2 py-1.5">
                  <div className="text-[9.5px] uppercase text-slate-400">Resting Size</div>
                  <div className="font-mono-tabular font-bold text-white">
                    ${Math.round(ord.currentUsd).toLocaleString()}
                  </div>
                  <div className="font-mono-tabular text-[10px] text-slate-400">
                    {ord.qtyBase >= 100
                      ? ord.qtyBase.toLocaleString(undefined, { maximumFractionDigits: 1 })
                      : ord.qtyBase.toLocaleString(undefined, { maximumFractionDigits: 4 })}{' '}
                    {ord.symbol}
                  </div>
                </div>
                <div className="rounded-lg border border-[#1D2330] bg-[#101520] px-2 py-1.5">
                  <div className="flex items-center gap-1 text-[9.5px] uppercase text-slate-400">
                    <Clock className="h-2.5 w-2.5" />
                    <span>Order Placed</span>
                  </div>
                  <div className="font-mono-tabular font-bold text-white">{placedStr}</div>
                  <div className="font-mono-tabular text-[10px] text-cyan-300">
                    Active {formatOrderAge(ord.placedAtMs)} · Peak {formatOrderCompactUsd(ord.peakUsd)}
                  </div>
                </div>
              </div>

              <div className="mt-2.5">
                <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Exchanges ({ord.exchangeCount})</span>
                  <span>Resting USD</span>
                </div>
                <div className="max-h-28 space-y-1 overflow-y-auto pr-0.5">
                  {ord.exchanges.map((ex) => {
                    const sharePct = ord.currentUsd > 0 ? Math.min(100, (ex.usd / ord.currentUsd) * 100) : 0;
                    return (
                      <div
                        key={ex.exchangeId}
                        className="rounded-md border border-[#1B212E] bg-[#0E131D] px-2 py-1 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-200 truncate">{ex.exchange}</span>
                          <span className="font-mono-tabular font-bold text-white shrink-0">
                            {formatOrderCompactUsd(ex.usd)}
                            <span className="ml-1 text-[9.5px] text-slate-400">
                              ({sharePct.toFixed(0)}%)
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#1C2331]">
                          <div
                            className={`h-full rounded-full ${accentBar}`}
                            style={{ width: `${Math.max(4, sharePct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Transparent Data Provenance Footnote */}
      <div className="border-t border-sky-400/15 bg-[#060C18]/90 px-4 py-2.5 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span>{historicalNote}</span>
        <span className="font-mono-tabular font-semibold text-slate-400">
          Drag: 2D Pan · Wheel/Pinch: Zoom · Drag Axis: Y-Scale · {candles.length} candles loaded
        </span>
      </div>
    </div>
  );

  if (isFullscreen && typeof document !== 'undefined') {
    return createPortal(chartContent, document.body);
  }
  return chartContent;
}
