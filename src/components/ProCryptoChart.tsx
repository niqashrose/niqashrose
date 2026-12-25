import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  Radio,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useChartStream } from '../hooks/useChartStream';
import { calculateFVG } from '../lib/indicators/fvg';
import { TradeWithRoseLoader } from './TradeWithRoseLoader';
import { loadUserChartPreferences, saveUserChartPreferences } from '../lib/chartPreferences';
import { drawFastMoveAlertBubble } from '../lib/bubbleAlerts';
import { useBubbleFvgAlerts } from '../hooks/useBubbleFvgAlerts';
import { useOneMinuteFvgTracker } from '../hooks/useOneMinuteFvgTracker';
import { usePersistentBubbleSignals } from '../hooks/usePersistentBubbleSignals';
import type { ActiveOneMinuteFvgLine } from '../lib/oneMinuteFvgTracker';
import type { BubbleFvgTimeframeState } from '../lib/bubbleFvgAlertEngine';
import type { IndicatorSettingsMap } from '../types/indicators';
import type {
  ExchangeId,
  FastMoveAlertBubble,
  KlineInterval,
  MarketCategory,
  OhlcvCandle,
} from '../types/market';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(56, 189, 248, ${alpha})`;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return p.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}

function fmtTime(sec: number, interval: KlineInterval): string {
  const d = new Date(sec * 1000);
  if (interval === '1Y') {
    return String(d.getUTCFullYear());
  }
  if (interval === '1M') {
    return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  if (interval === '1d' || interval === '1w') {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
  }
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

const DEFAULT_VISIBLE_COUNT = 96;
const getResponsiveDefaultCount = () =>
  typeof window !== 'undefined' && window.innerWidth < 640 ? 52 : DEFAULT_VISIBLE_COUNT;
const DEFAULT_RIGHT_MARGIN = -8; // negative rightOffset leaves breathing room right of newest candle

export function ProCryptoChart({
  exchangeId,
  marketType,
  pair,
  interval,
  indicators,
  enableOrderBook: _enableOrderBook = false,
  staleThresholdSeconds = 18,
  heightClass = 'h-[480px] sm:h-[580px]',
  heightStyle,
  showLogo,
  onToggleShowLogo,
  alertBubbles = [],
  onSelectAlertBubble,
  onSelectInterval,
  isFullscreen: controlledFullscreen,
  onToggleFullscreen,
}: {
  exchangeId: ExchangeId;
  marketType: MarketCategory;
  pair: string;
  interval: KlineInterval;
  indicators: IndicatorSettingsMap;
  enableOrderBook?: boolean;
  staleThresholdSeconds?: number;
  heightClass?: string;
  heightStyle?: CSSProperties;
  showLogo?: boolean;
  onToggleShowLogo?: () => void;
  alertBubbles?: FastMoveAlertBubble[];
  onSelectAlertBubble?: (alert: FastMoveAlertBubble) => void;
  onSelectInterval?: (interval: KlineInterval) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}) {
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const isControlledFullscreen = controlledFullscreen !== undefined && onToggleFullscreen !== undefined;
  const effectiveFullscreen = isControlledFullscreen ? controlledFullscreen : internalFullscreen;

  const handleToggleFullscreen = useCallback(() => {
    if (onToggleFullscreen) {
      onToggleFullscreen();
    } else {
      setInternalFullscreen((v) => !v);
    }
  }, [onToggleFullscreen]);

  useEffect(() => {
    if (isControlledFullscreen || !internalFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInternalFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isControlledFullscreen, internalFullscreen]);
  const [internalShowLogo, setInternalShowLogo] = useState<boolean>(() => {
    const prefs = loadUserChartPreferences();
    return prefs.showWatermarkLogo !== false;
  });
  const logoVisible = showLogo !== undefined ? showLogo : internalShowLogo;

  const handleToggleLogo = () => {
    if (onToggleShowLogo) {
      onToggleShowLogo();
      return;
    }
    setInternalShowLogo((prev) => {
      const next = !prev;
      const prefs = loadUserChartPreferences();
      saveUserChartPreferences({ ...prefs, showWatermarkLogo: next });
      return next;
    });
  };

  const stream = useChartStream({
    exchangeId,
    marketType,
    pair,
    interval,
    enableOrderBook: false,
    staleThresholdSeconds,
  });

  const bubbleFvg = useBubbleFvgAlerts({
    alertBubbles,
    activeExchangeId: exchangeId,
    activeMarketType: marketType,
    activePair: pair,
    activeInterval: interval,
    activeStreamCandles: stream.candles,
    activeLivePrice: stream.livePrice,
  });

  const oneMinFvgLine = useOneMinuteFvgTracker({
    exchangeId,
    marketType,
    pair,
    activeInterval: interval,
    activeStreamCandles: stream.candles,
    livePrice: stream.livePrice,
  });

  const persistentSignals = usePersistentBubbleSignals(alertBubbles);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const alertCanvasRef = useRef<HTMLCanvasElement>(null);
  const fvgAlertCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Viewport Navigation State (TradingView-style X width scaling/pan + Y scale/pan)
  const [visibleCount, setVisibleCount] = useState(getResponsiveDefaultCount);
  const [rightOffset, setRightOffset] = useState(DEFAULT_RIGHT_MARGIN);
  const [autoScale, setAutoScale] = useState(true);
  const [lockedYRange, setLockedYRange] = useState<{ mid: number; span: number } | null>(null);
  const [priceZoom, setPriceZoom] = useState(1);
  const [pricePanRatio, setPricePanRatio] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [crosshair, setCrosshair] = useState<{ x: number; y: number } | null>(null);
  const [axisHovered, setAxisHovered] = useState(false);
  const [xAxisHovered, setXAxisHovered] = useState(false);
  const [hoveredAlertBubble, setHoveredAlertBubble] = useState<FastMoveAlertBubble | null>(null);

  const currentAutoYRef = useRef<{ mid: number; span: number } | null>(null);
  const unlockVerticalScale = useCallback(() => {
    if (!currentAutoYRef.current && !lockedYRange) return;
    setAutoScale(false);
    setLockedYRange((prev) => prev ?? currentAutoYRef.current);
  }, [lockedYRange]);

  const fvgLayoutRef = useRef<{
    width: number;
    height: number;
    rightAxisW: number;
    plotW: number;
    topPad: number;
    priceBottom: number;
    priceH: number;
    minP: number;
    maxP: number;
    candles: OhlcvCandle[];
    leftEdgeFloat: number;
    slotW: number;
    lastCandleX: number;
  } | null>(null);
  const activeFvgAlertStateRef = useRef<BubbleFvgTimeframeState | null>(null);
  activeFvgAlertStateRef.current = bubbleFvg.activeIntervalState;
  const activeOneMinFvgRef = useRef<ActiveOneMinuteFvgLine | null>(null);
  activeOneMinFvgRef.current = oneMinFvgLine;
  const drawFvgOverlayRef = useRef<((nowMs: number) => void) | null>(null);

  const chartScaleMetricsRef = useRef<{
    priceH: number;
    paddedSpan: number;
    scaledSpan: number;
  }>({
    priceH: 400,
    paddedSpan: 1,
    scaledSpan: 1,
  });

  const alertNodesRef = useRef<
    Map<
      string,
      {
        alert: FastMoveAlertBubble;
        x: number;
        y: number;
        vx: number;
        vy: number;
        r: number;
        targetR: number;
        seedPhase: number;
        isPinned?: boolean;
      }
    >
  >(new Map());
  const pinnedAlertPositionsRef = useRef<Map<string, { rx: number; ry: number }>>(new Map());
  const [resizeTick, setResizeTick] = useState(0);
  const hoveredAlertIdRef = useRef<string | null>(null);

  const dragRef = useRef<{
    mode: 'none' | 'pan' | 'yscale' | 'xscale' | 'drag-bubble';
    button: number;
    dragBubbleId: string | null;
    startX: number;
    startY: number;
    startOffset: number;
    startVisibleCount: number;
    startPriceZoom: number;
    startPricePan: number;
    movedPx: number;
    pinchStartDist: number | null;
    pinchStartCount: number;
    pinchStartOffset: number;
    pinchStartFracFromRight: number;
  }>({
    mode: 'none',
    button: 0,
    dragBubbleId: null,
    startX: 0,
    startY: 0,
    startOffset: DEFAULT_RIGHT_MARGIN,
    startVisibleCount: DEFAULT_VISIBLE_COUNT,
    startPriceZoom: 1,
    startPricePan: 0,
    movedPx: 0,
    pinchStartDist: null,
    pinchStartCount: DEFAULT_VISIBLE_COUNT,
    pinchStartOffset: DEFAULT_RIGHT_MARGIN,
    pinchStartFracFromRight: 0.5,
  });

  // Reset pan & scale to live candles with right margin when symbol/exchange/interval changes
  useEffect(() => {
    currentAutoYRef.current = null;
    setRightOffset(DEFAULT_RIGHT_MARGIN);
    setAutoScale(true);
    setLockedYRange(null);
    setPriceZoom(1);
    setPricePanRatio(0);
    setHoverIdx(null);
    setCrosshair(null);
  }, [exchangeId, marketType, pair, interval]);

  // Compute ONLY Standard Fair Value Gap (FVG) indicator from current exchange candles
  const fvgZones = useMemo(
    () =>
      indicators.fvg.enabled && indicators.fvg.visible
        ? calculateFVG(stream.candles, interval, indicators.fvg)
        : [],
    [stream.candles, interval, indicators.fvg],
  );

  // Viewport slot math supporting empty right margin (`rightOffset < 0`) & fractional smooth panning
  const totalBars = stream.candles.length;
  const clampedCount = Math.max(6, Math.min(260, visibleCount));
  const maxRight = Math.max(0, totalBars - 4);
  const minRight = -Math.max(4, clampedCount * 0.65);
  const clampedRight = Math.max(minRight, Math.min(maxRight, rightOffset));
  const rightEdgeFloat = totalBars - clampedRight;
  const leftEdgeFloat = rightEdgeFloat - clampedCount;
  const startIdx = Math.max(0, Math.floor(leftEdgeFloat));
  const endIdx = Math.min(totalBars, Math.ceil(rightEdgeFloat));

  const resetChartView = useCallback(() => {
    setVisibleCount(getResponsiveDefaultCount());
    setRightOffset(DEFAULT_RIGHT_MARGIN);
    setAutoScale(true);
    setLockedYRange(null);
    setPriceZoom(1);
    setPricePanRatio(0);
    setHoverIdx(null);
    setCrosshair(null);
  }, []);

  const resetVerticalScale = useCallback(() => {
    setAutoScale(true);
    setLockedYRange(null);
    setPriceZoom(1);
    setPricePanRatio(0);
  }, []);

  // High-DPI Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const render = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Transparent plot background lets animated background watermark render strictly behind candlesticks
      const candles = stream.candles;
      if (candles.length === 0) {
        currentAutoYRef.current = null;
        fvgLayoutRef.current = null;
        return;
      }

      const rightAxisW = width < 520 ? 64 : 84;
      const bottomAxisH = 24;
      const topPad = 14;
      const priceBottom = height - bottomAxisH - 4;
      const priceH = Math.max(120, priceBottom - topPad);
      const plotW = Math.max(100, width - rightAxisW);

      const slice = candles.slice(startIdx, endIdx);
      if (slice.length === 0) {
        currentAutoYRef.current = null;
        fvgLayoutRef.current = null;
        return;
      }

      const slotW = plotW / clampedCount;
      const candleBodyW = Math.max(2, Math.min(48, slotW * 0.66));
      const idxToX = (globalIdx: number) => (globalIdx - leftEdgeFloat + 0.5) * slotW;

      // Compute Y scale across visible slice, then apply manual priceZoom & pricePanRatio when !autoScale
      let rawMinP = Infinity;
      let rawMaxP = -Infinity;
      for (const c of slice) {
        if (c.low < rawMinP) rawMinP = c.low;
        if (c.high > rawMaxP) rawMaxP = c.high;
      }
      if (!Number.isFinite(rawMinP) || !Number.isFinite(rawMaxP) || rawMaxP <= rawMinP) {
        rawMinP = slice[0].close * 0.99;
        rawMaxP = slice[0].close * 1.01;
      }

      // When autoScale is active and this Crypto Bubble token has active FVG lines within a clean visual range,
      // include those alert line prices in the auto-fit range so both blinking lines + COVER AREA remain clearly visible.
      const fvgStateForScale = activeFvgAlertStateRef.current;
      if (autoScale && fvgStateForScale) {
        if (
          fvgStateForScale.coverLineActive &&
          fvgStateForScale.coverLinePrice !== null &&
          fvgStateForScale.coverLinePrice >= rawMinP * 0.7 &&
          fvgStateForScale.coverLinePrice <= rawMaxP * 1.35
        ) {
          rawMinP = Math.min(rawMinP, fvgStateForScale.coverLinePrice);
          rawMaxP = Math.max(rawMaxP, fvgStateForScale.coverLinePrice);
        }
        if (
          fvgStateForScale.counterLineActive &&
          fvgStateForScale.counterLinePrice !== null &&
          fvgStateForScale.counterLinePrice >= rawMinP * 0.7 &&
          fvgStateForScale.counterLinePrice <= rawMaxP * 1.35
        ) {
          rawMinP = Math.min(rawMinP, fvgStateForScale.counterLinePrice);
          rawMaxP = Math.max(rawMaxP, fvgStateForScale.counterLinePrice);
        }
      }
      const oneMinForScale = activeOneMinFvgRef.current;
      if (
        autoScale &&
        oneMinForScale &&
        oneMinForScale.price >= rawMinP * 0.85 &&
        oneMinForScale.price <= rawMaxP * 1.18
      ) {
        rawMinP = Math.min(rawMinP, oneMinForScale.price);
        rawMaxP = Math.max(rawMaxP, oneMinForScale.price);
      }

      const rawSpan = Math.max(1e-9, rawMaxP - rawMinP);
      const paddedSpan = rawSpan * 1.22;
      const midP = (rawMaxP + rawMinP) / 2;
      currentAutoYRef.current = { mid: midP, span: paddedSpan };

      const baseMid = !autoScale && lockedYRange ? lockedYRange.mid : midP;
      const baseSpan = !autoScale && lockedYRange ? lockedYRange.span : paddedSpan;
      const scaledSpan = autoScale ? paddedSpan : baseSpan / Math.max(0.25, Math.min(4.0, priceZoom));
      const shiftedMid = autoScale ? midP : baseMid + pricePanRatio * baseSpan;

      chartScaleMetricsRef.current = {
        priceH,
        paddedSpan: baseSpan,
        scaledSpan,
      };

      const minP = shiftedMid - scaledSpan / 2;
      const maxP = shiftedMid + scaledSpan / 2;
      const priceRange = Math.max(1e-9, maxP - minP);
      const priceToY = (p: number) => topPad + ((maxP - p) / priceRange) * priceH;
      const yToPrice = (y: number) => maxP - ((y - topPad) / priceH) * priceRange;

      fvgLayoutRef.current = {
        width,
        height,
        rightAxisW,
        plotW,
        topPad,
        priceBottom,
        priceH,
        minP,
        maxP,
        candles,
        leftEdgeFloat,
        slotW,
        lastCandleX: idxToX(candles.length - 1),
      };

      // Clip price plot region
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topPad - 4, plotW, priceH + 8);
      ctx.clip();

      // Grid Lines (Price)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      const gridRows = 5;
      for (let g = 0; g <= gridRows; g++) {
        const y = topPad + (g / gridRows) * priceH;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
      }

      // Layer 1: Standard Fair Value Gap (FVG) Zones (Green Bullish / Red Bearish, clean colored zones only)
      for (const z of fvgZones) {
        if (z.endIndex < startIdx || z.startIndex > endIdx) continue;
        // Stop rendering once 100% mitigated/filled
        if (z.status === 'filled' || z.remainingTop <= z.remainingBottom) continue;

        const x1 = Math.max(0, idxToX(z.startIndex) - slotW * 0.35);
        const extendsRight = z.endIndex >= totalBars - 1;
        const rawX2 = extendsRight ? plotW : idxToX(z.endIndex) + slotW * 0.45;
        const x2 = Math.min(plotW, rawX2);

        const yTop = priceToY(z.remainingTop);
        const yBot = priceToY(z.remainingBottom);
        const rectH = Math.max(2, yBot - yTop);

        const baseColor =
          z.direction === 'bullish' ? indicators.fvg.bullColor : indicators.fvg.bearColor;

        ctx.fillStyle = hexToRgba(baseColor, indicators.fvg.opacity);
        ctx.fillRect(x1, yTop, Math.max(4, x2 - x1), rectH);
      }

      // Layer 2: Candlesticks (Green Bullish / Red Bearish)
      for (let i = startIdx; i < endIdx; i++) {
        const c = candles[i];
        const x = idxToX(i);
        const isBull = c.close >= c.open;
        const col = isBull ? '#22C55E' : '#EF4444';

        const yHigh = priceToY(c.high);
        const yLow = priceToY(c.low);
        const yOpen = priceToY(c.open);
        const yClose = priceToY(c.close);

        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1, Math.min(2.5, slotW * 0.14));
        ctx.beginPath();
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        ctx.stroke();

        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
        ctx.fillStyle = col;
        ctx.fillRect(x - candleBodyW / 2, bodyTop, candleBodyW, bodyH);
      }

      // Live Trade Price Line (extends across full plotW + margin space)
      const liveClose = candles[candles.length - 1].close;
      const liveY = priceToY(liveClose);
      if (liveY >= topPad && liveY <= priceBottom) {
        ctx.save();
        const liveCol =
          stream.priceDir === 'up'
            ? '#22C55E'
            : stream.priceDir === 'down'
              ? '#EF4444'
              : '#06B6D4';
        ctx.strokeStyle = hexToRgba(liveCol, 0.78);
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(0, liveY);
        ctx.lineTo(plotW, liveY);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // End price pane clip

      // Right Y-Axis (Interactive Vertical Price Scaling Axis)
      ctx.fillStyle = axisHovered || dragRef.current.mode === 'yscale' ? '#09142B' : '#050B18';
      ctx.fillRect(plotW, 0, rightAxisW, height);
      ctx.strokeStyle = axisHovered ? 'rgba(56, 189, 248, 0.48)' : 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotW, 0);
      ctx.lineTo(plotW, height - bottomAxisH);
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      for (let g = 0; g <= gridRows; g++) {
        const y = topPad + (g / gridRows) * priceH;
        const val = yToPrice(y);
        ctx.fillText(fmtPrice(val), plotW + 6, y + 3.5);
      }

      // Live Price Y-Axis Pill
      if (liveY >= topPad && liveY <= priceBottom) {
        const pillCol =
          stream.priceDir === 'up'
            ? '#16A34A'
            : stream.priceDir === 'down'
              ? '#DC2626'
              : '#0284C7';
        ctx.fillStyle = pillCol;
        ctx.fillRect(plotW + 1, liveY - 10, rightAxisW - 3, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(fmtPrice(liveClose), plotW + 6, liveY + 4);
      }

      // Bottom X-Axis Timestamps (Interactive Right-Click Width Scaling)
      ctx.fillStyle = xAxisHovered || dragRef.current.mode === 'xscale' ? '#09142B' : '#050B18';
      ctx.fillRect(0, height - bottomAxisH, width, bottomAxisH);
      ctx.strokeStyle = xAxisHovered || dragRef.current.mode === 'xscale'
        ? 'rgba(56, 189, 248, 0.5)'
        : 'rgba(148, 163, 184, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, height - bottomAxisH);
      ctx.lineTo(width, height - bottomAxisH);
      ctx.stroke();

      const labelCount = Math.max(3, Math.floor(plotW / 130));
      const step = Math.max(1, Math.floor(Math.max(1, slice.length) / labelCount));
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      for (let k = 0; k < slice.length; k += step) {
        const x = idxToX(startIdx + k);
        if (x < 0 || x > plotW - 40) continue;
        const txt = fmtTime(slice[k].time, interval);
        ctx.fillText(txt, Math.max(4, Math.min(plotW - 76, x - 28)), height - 7);
      }

      // Crosshair Lines & Hover Badges
      if (crosshair && crosshair.x <= plotW && crosshair.y <= height - bottomAxisH) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(crosshair.x, topPad);
        ctx.lineTo(crosshair.x, height - bottomAxisH);
        ctx.moveTo(0, crosshair.y);
        ctx.lineTo(plotW, crosshair.y);
        ctx.stroke();
        ctx.restore();

        if (crosshair.y >= topPad && crosshair.y <= priceBottom) {
          const hp = yToPrice(crosshair.y);
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(plotW + 1, crosshair.y - 10, rightAxisW - 3, 20);
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '600 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(fmtPrice(hp), plotW + 6, crosshair.y + 4);
        }

        if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < candles.length) {
          const hc = candles[hoverIdx];
          const timeStr = fmtTime(hc.time, interval);
          const tw = ctx.measureText(timeStr).width + 12;
          const tx = Math.max(2, Math.min(plotW - tw - 2, crosshair.x - tw / 2));
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(tx, height - bottomAxisH + 2, tw, 19);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '600 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(timeStr, tx + 6, height - bottomAxisH + 15);
        }
      }

      if (drawFvgOverlayRef.current) {
        drawFvgOverlayRef.current(
          typeof performance !== 'undefined' ? performance.now() : Date.now(),
        );
      }
    };

    const id = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(id);
  }, [
    stream.candles,
    stream.priceDir,
    startIdx,
    endIdx,
    totalBars,
    clampedCount,
    leftEdgeFloat,
    autoScale,
    lockedYRange,
    priceZoom,
    pricePanRatio,
    axisHovered,
    xAxisHovered,
    fvgZones,
    indicators.fvg,
    interval,
    crosshair,
    hoverIdx,
    bubbleFvg.activeIntervalState,
    oneMinFvgLine,
    resizeTick,
  ]);

  // Resize observer to trigger redraw when container changes size (including fullscreen transitions)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setResizeTick((n) => n + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [effectiveFullscreen, stream.candles.length]);

  // Synchronized +15% / -15% 60m Alert Bubbles Backdrop Layer (strictly behind candlesticks)
  useEffect(() => {
    const map = alertNodesRef.current;
    const el = containerRef.current;
    const rect = el?.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect?.width ?? 900));
    const rightAxisW = width < 520 ? 64 : 84;
    const plotW = Math.max(140, width - rightAxisW);
    const height = Math.max(240, Math.floor(rect?.height ?? 520) - 36);
    const maxAllowedR = Math.max(24, Math.min(68, Math.min(plotW, height) * 0.14));

    const nextIds = new Set<string>();
    for (let i = 0; i < alertBubbles.length; i++) {
      const alert = alertBubbles[i];
      nextIds.add(alert.id);
      const targetR = Math.max(22, Math.min(maxAllowedR, alert.bubbleRadius));
      const existing = map.get(alert.id);
      if (existing) {
        existing.alert = alert;
        existing.targetR = targetR;
      } else {
        let hash = 0;
        for (let c = 0; c < alert.id.length; c++) {
          hash = (hash * 31 + alert.id.charCodeAt(c)) >>> 0;
        }
        const angle = ((hash % 3600) / 3600) * Math.PI * 2 + i * 0.7;
        const pin = pinnedAlertPositionsRef.current.get(alert.id);
        let px: number;
        let py: number;
        if (pin) {
          px = Math.max(targetR + 14, Math.min(plotW - targetR - 14, pin.rx * plotW));
          py = Math.max(targetR + 22, Math.min(height - targetR - 18, pin.ry * height));
        } else {
          px = Math.max(
            targetR + 18,
            Math.min(plotW - targetR - 18, plotW * (0.2 + ((hash % 60) / 100))),
          );
          py = Math.max(
            targetR + 28,
            Math.min(height - targetR - 28, height * (0.22 + (((hash >> 6) % 55) / 100))),
          );
        }
        map.set(alert.id, {
          alert,
          x: px,
          y: py,
          vx: pin ? 0 : Math.cos(angle) * 0.35,
          vy: pin ? 0 : Math.sin(angle) * 0.32,
          r: Math.max(14, targetR * 0.8),
          targetR,
          seedPhase: (i * 1.61) % (Math.PI * 2),
          isPinned: Boolean(pin),
        });
      }
    }

    for (const k of map.keys()) {
      if (!nextIds.has(k)) {
        map.delete(k);
      }
    }

    if (alertBubbles.length === 0) {
      hoveredAlertIdRef.current = null;
      setHoveredAlertBubble(null);
    }
  }, [alertBubbles]);

  useEffect(() => {
    const canvas = alertCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    if (alertBubbles.length === 0) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    let rafId = 0;
    let tick = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const drawAlerts = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        rafId = window.requestAnimationFrame(drawAlerts);
        return;
      }
      tick += 1;
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width));
      const height = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        const rightAxisW = width < 520 ? 64 : 84;
        const plotW = Math.max(120, width - rightAxisW);
        const plotH = Math.max(140, height - 34);
        const nodes = Array.from(alertNodesRef.current.values());
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const t = tick * 0.016;
        const activeDragBubbleId =
          dragRef.current.mode === 'drag-bubble' ? dragRef.current.dragBubbleId : null;

        // Gentle floating & separation physics strictly inside price plot area (respecting right-click pinned bubbles)
        for (let i = 0; i < nodes.length; i++) {
          const b = nodes[i];
          b.r += (b.targetR - b.r) * 0.14;
          if (b.isPinned || activeDragBubbleId === b.alert.id) {
            const pin = pinnedAlertPositionsRef.current.get(b.alert.id);
            if (pin && activeDragBubbleId !== b.alert.id) {
              b.x = Math.max(b.r + 14, Math.min(plotW - b.r - 14, pin.rx * plotW));
              b.y = Math.max(b.r + 22, Math.min(plotH - b.r - 18, pin.ry * plotH));
            }
            b.vx = 0;
            b.vy = 0;
            continue;
          }
          const amp = reducedMotion ? 0.1 : 1;
          b.vx += Math.sin(t + b.seedPhase) * 0.012 * amp;
          b.vy += Math.cos(t * 0.9 + b.seedPhase) * 0.012 * amp;
          b.vx *= 0.985;
          b.vy *= 0.985;
          const spd = Math.hypot(b.vx, b.vy);
          if (spd > 1.1) {
            b.vx = (b.vx / spd) * 1.1;
            b.vy = (b.vy / spd) * 1.1;
          }
          b.x += b.vx;
          b.y += b.vy;
        }

        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i];
            const b = nodes[j];
            const aFixed = Boolean(a.isPinned || activeDragBubbleId === a.alert.id);
            const bFixed = Boolean(b.isPinned || activeDragBubbleId === b.alert.id);
            if (aFixed && bFixed) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.r + b.r + 12;
            const dist = Math.hypot(dx, dy) || 1;
            if (dist < minDist) {
              const push = (minDist - dist) * 0.08;
              const nx = dx / dist;
              const ny = dy / dist;
              if (!aFixed) {
                a.x -= nx * push * (bFixed ? 2 : 1);
                a.y -= ny * push * (bFixed ? 2 : 1);
              }
              if (!bFixed) {
                b.x += nx * push * (aFixed ? 2 : 1);
                b.y += ny * push * (aFixed ? 2 : 1);
              }
            }
          }
        }

        for (const b of nodes) {
          if (b.isPinned || activeDragBubbleId === b.alert.id) continue;
          const padX = b.r + 14;
          const padTop = b.r + 22;
          const padBot = b.r + 18;
          if (b.x < padX) {
            b.x = padX;
            if (b.vx < 0) b.vx *= -0.8;
          } else if (b.x > plotW - padX) {
            b.x = Math.max(padX, plotW - padX);
            if (b.vx > 0) b.vx *= -0.8;
          }
          if (b.y < padTop) {
            b.y = padTop;
            if (b.vy < 0) b.vy *= -0.8;
          } else if (b.y > plotH - padBot) {
            b.y = Math.max(padTop, plotH - padBot);
            if (b.vy > 0) b.vy *= -0.8;
          }
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, plotW, plotH);
        ctx.clip();

        for (const b of nodes) {
          drawFastMoveAlertBubble(ctx, {
            x: b.x,
            y: b.y,
            r: b.r,
            baseSymbol: b.alert.baseSymbol,
            pct: b.alert.change60m,
            direction: b.alert.direction,
            nowMs,
            isHovered: hoveredAlertIdRef.current === b.alert.id,
            isChartActive:
              marketType === 'futures' &&
              b.alert.pair === pair &&
              b.alert.exchangeId === exchangeId,
            reducedMotion,
            chartBackdropMode: true,
          });
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawAlerts);
    };

    rafId = window.requestAnimationFrame(drawAlerts);
    return () => window.cancelAnimationFrame(rafId);
  }, [alertBubbles.length, exchangeId, marketType, pair]);

  // Dedicated 60fps Blinking FVG Alert Lines + Right-Side COVER AREA Label + Real-Time 1-Minute Bullish/Bearish FVG Line Overlay
  useEffect(() => {
    const canvas = fvgAlertCanvasRef.current;
    if (!canvas) return;

    const state = bubbleFvg.activeIntervalState;
    const hasAlertLines = Boolean(state && (state.coverLineActive || state.counterLineActive));
    const hasOneMinLine = Boolean(oneMinFvgLine);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const drawOverlay = (nowMs: number) => {
      const layout = fvgLayoutRef.current;
      const st = activeFvgAlertStateRef.current;
      const m1Fvg = activeOneMinFvgRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const stActive = Boolean(st && (st.coverLineActive || st.counterLineActive));
      if (!layout || (!stActive && !m1Fvg)) {
        const ctxClear = canvas.getContext('2d');
        if (ctxClear) ctxClear.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      const {
        width,
        height,
        rightAxisW,
        plotW,
        topPad,
        priceBottom,
        priceH,
        minP,
        maxP,
        candles,
        leftEdgeFloat: layoutLeftEdge,
        slotW: layoutSlotW,
        lastCandleX,
      } = layout;

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const priceRange = Math.max(1e-9, maxP - minP);
      const priceToY = (p: number) => topPad + ((maxP - p) / priceRange) * priceH;

      // Resolve exact horizontal X pixel where an FVG's origin candle begins and extend forward across the entire chart
      const getStartXForCandleTime = (startTimeSec?: number): number => {
        if (!startTimeSec || candles.length === 0) return 0;
        let matchIdx = -1;
        for (let idx = candles.length - 1; idx >= 0; idx--) {
          if (candles[idx].time <= startTimeSec) {
            matchIdx = idx;
            break;
          }
        }
        if (matchIdx < 0) return 0;
        const xLeftOfCandle = (matchIdx - layoutLeftEdge + 0.15) * layoutSlotW;
        return Math.max(0, xLeftOfCandle);
      };

      // 1. Real-Time 1-Minute Bullish (GREEN) / Bearish (RED) FVG Horizontal Line
      if (m1Fvg) {
        const yRaw = priceToY(m1Fvg.price);
        const startX = getStartXForCandleTime(m1Fvg.startTimeSec);
        const isBull = m1Fvg.direction === 'bullish';
        const lineColor = isBull ? 'rgba(34, 197, 94, 0.95)' : 'rgba(239, 68, 68, 0.95)';
        const glowColor = isBull ? 'rgba(34, 197, 94, 0.45)' : 'rgba(239, 68, 68, 0.45)';
        const pillFill = isBull ? '#16A34A' : '#DC2626';
        const pillStroke = isBull ? '#86EFAC' : '#FCA5A5';

        if (yRaw >= topPad - 2 && yRaw <= priceBottom + 2) {
          if (startX < plotW) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, topPad - 4, plotW, priceH + 8);
            ctx.clip();

            ctx.strokeStyle = lineColor;
            ctx.lineWidth = 2;
            ctx.shadowColor = glowColor;
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.moveTo(startX, yRaw);
            ctx.lineTo(plotW, yRaw);
            ctx.stroke();
            ctx.restore();
          }

          // Matching Y-Axis price pill for the active 1-minute FVG boundary
          const pillY = Math.max(topPad, Math.min(priceBottom - 20, yRaw - 10));
          ctx.save();
          ctx.fillStyle = pillFill;
          ctx.fillRect(plotW + 1, pillY, rightAxisW - 3, 20);
          ctx.strokeStyle = pillStroke;
          ctx.lineWidth = 1;
          ctx.strokeRect(plotW + 1, pillY, rightAxisW - 3, 20);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(fmtPrice(m1Fvg.price), plotW + 6, pillY + 14);
          ctx.restore();
        }
      }

      // 2. Active ±15% Crypto Bubble Alert Blinking Lines & Right-Side COVER AREA Label
      if (!st || (!st.coverLineActive && !st.counterLineActive)) return;

      const wave = reducedMotion ? 1 : 0.5 + 0.5 * Math.sin(nowMs * 0.022);
      const isPeak = reducedMotion || wave > 0.42;
      const lineAlpha = reducedMotion ? 0.94 : isPeak ? 0.98 : 0.24;
      const glowAlpha = reducedMotion ? 0.35 : isPeak ? 0.72 : 0.08;
      const isPump = st.mode === 'pump';

      const drawRedAlertLine = (opts: {
        price: number;
        startTimeSec?: number;
        isCoverLine: boolean;
        zoneTag: string;
      }) => {
        const yRaw = priceToY(opts.price);
        const inViewport = yRaw >= topPad - 2 && yRaw <= priceBottom + 2;
        const startX = getStartXForCandleTime(opts.startTimeSec);

        if (inViewport) {
          // Blinking horizontal alert line starting from origin candle across the rest of the chart
          if (startX < plotW) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, topPad - 4, plotW, priceH + 8);
            ctx.clip();

            ctx.strokeStyle = `rgba(255, 42, 61, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = isPeak ? 2.4 : 1.5;
            ctx.shadowColor = `rgba(239, 68, 68, ${glowAlpha.toFixed(3)})`;
            ctx.shadowBlur = isPeak ? 10 : 0;
            ctx.setLineDash(opts.isCoverLine ? [] : [8, 4]);
            ctx.beginPath();
            ctx.moveTo(startX, yRaw);
            ctx.lineTo(plotW, yRaw);
            ctx.stroke();
            ctx.restore();
          }

          // Blinking red price pill on Right Y-Axis
          const pillY = Math.max(topPad, Math.min(priceBottom - 20, yRaw - 10));
          ctx.save();
          ctx.fillStyle = isPeak ? '#DC2626' : '#7F1D1D';
          ctx.fillRect(plotW + 1, pillY, rightAxisW - 3, 20);
          ctx.strokeStyle = isPeak ? '#FCA5A5' : '#EF4444';
          ctx.lineWidth = 1;
          ctx.strokeRect(plotW + 1, pillY, rightAxisW - 3, 20);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(fmtPrice(opts.price), plotW + 6, pillY + 14);
          ctx.restore();

          // Right-side FVG labels positioned forward of the latest candle with clean spacing
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, topPad - 2, plotW, priceH + 4);
          ctx.clip();

          if (opts.isCoverLine && st.coverAreaActive) {
            const dirArrow = isPump ? '▼' : '▲';
            const labelMain = 'COVER AREA';
            const subTag = `${st.timeframe.toUpperCase()} ${isPump ? 'BULL' : 'BEAR'} FVG`;

            ctx.font = '800 12px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
            const mainW = ctx.measureText(labelMain).width;
            ctx.font = '600 10px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
            const subW = ctx.measureText(subTag).width;
            const badgeW = Math.min(plotW - 24, mainW + subW + 40);
            const badgeH = 22;

            // Place on the right side of the chart forward from the newest candle with clear separation
            const minForwardX = lastCandleX + Math.max(20, layoutSlotW * 1.25);
            const badgeX = Math.max(
              12,
              Math.min(plotW - badgeW - 10, Math.max(minForwardX, plotW - badgeW - 12)),
            );
            const preferAbove = isPump;
            let badgeY = preferAbove ? yRaw - badgeH - 5 : yRaw + 5;
            if (badgeY < topPad + 24) badgeY = yRaw + 5;
            if (badgeY + badgeH > priceBottom - 4) badgeY = Math.max(topPad + 2, yRaw - badgeH - 5);

            ctx.fillStyle = isPeak ? 'rgba(38, 6, 14, 0.94)' : 'rgba(20, 5, 10, 0.78)';
            ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
            ctx.strokeStyle = `rgba(255, 59, 77, ${Math.max(0.45, lineAlpha).toFixed(3)})`;
            ctx.lineWidth = isPeak ? 1.6 : 1;
            ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

            ctx.fillStyle = isPeak ? '#FF2A3D' : '#991B1B';
            ctx.beginPath();
            ctx.arc(badgeX + 10, badgeY + badgeH / 2, 3.6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = isPeak ? '#FFFFFF' : '#FCA5A5';
            ctx.font = '800 12px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(`${dirArrow} ${labelMain}`, badgeX + 18, badgeY + 15);

            if (badgeW >= mainW + subW + 34) {
              ctx.fillStyle = isPeak ? '#FDA4AF' : '#F87171';
              ctx.font = '600 10px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
              ctx.fillText(subTag, badgeX + 24 + mainW + 10, badgeY + 14.5);
            }
          } else {
            ctx.font = '700 10px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
            const tagW = ctx.measureText(opts.zoneTag).width + 14;
            const tagH = 18;
            const tagX = Math.max(10, plotW - tagW - 12);
            let tagY = isPump ? yRaw + 5 : yRaw - tagH - 5;
            if (tagY < topPad + 4) tagY = yRaw + 5;
            if (tagY + tagH > priceBottom - 4) tagY = Math.max(topPad + 2, yRaw - tagH - 5);

            ctx.fillStyle = isPeak ? 'rgba(36, 7, 15, 0.92)' : 'rgba(20, 5, 10, 0.74)';
            ctx.fillRect(tagX, tagY, tagW, tagH);
            ctx.strokeStyle = `rgba(255, 59, 77, ${Math.max(0.4, lineAlpha).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(tagX, tagY, tagW, tagH);

            ctx.fillStyle = isPeak ? '#FECDD3' : '#F87171';
            ctx.fillText(opts.zoneTag, tagX + 7, tagY + 12.5);
          }

          ctx.restore();
        } else {
          // Offscreen edge directional pointer pill positioned on the right side
          const isAbove = yRaw < topPad;
          const arrow = isAbove ? '▲' : '▼';
          const text = opts.isCoverLine && st.coverAreaActive
            ? `${arrow} COVER AREA @ ${fmtPrice(opts.price)}`
            : `${arrow} ${opts.zoneTag} @ ${fmtPrice(opts.price)}`;
          ctx.save();
          ctx.font = '700 10.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
          const pillW = Math.min(plotW - 20, ctx.measureText(text).width + 14);
          const pillX = Math.max(12, plotW - pillW - 12);
          const pillY = isAbove ? topPad + 4 : priceBottom - 22;

          ctx.fillStyle = isPeak ? 'rgba(127, 29, 29, 0.92)' : 'rgba(69, 10, 10, 0.78)';
          ctx.fillRect(pillX, pillY, pillW, 18);
          ctx.strokeStyle = isPeak ? '#FF4D5E' : '#DC2626';
          ctx.lineWidth = 1;
          ctx.strokeRect(pillX, pillY, pillW, 18);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(text, pillX + 7, pillY + 12.5);
          ctx.restore();
        }
      };

      if (st.coverLineActive && st.coverLinePrice !== null) {
        drawRedAlertLine({
          price: st.coverLinePrice,
          startTimeSec: st.coverFvg?.c0Time,
          isCoverLine: true,
          zoneTag: `${st.timeframe.toUpperCase()} ${isPump ? 'BULL' : 'BEAR'} FVG`,
        });
      }

      if (st.counterLineActive && st.counterLinePrice !== null) {
        drawRedAlertLine({
          price: st.counterLinePrice,
          startTimeSec: st.counterFvg?.c0Time,
          isCoverLine: false,
          zoneTag: isPump ? '1M BEAR FVG · UPPER' : '1M BULL FVG · LOWER',
        });
      }
    };

    drawFvgOverlayRef.current = drawOverlay;

    if (!hasAlertLines && !hasOneMinLine) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    const loop = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        drawOverlay(typeof performance !== 'undefined' ? performance.now() : Date.now());
      }
      if (!reducedMotion && hasAlertLines) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    drawOverlay(typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (!reducedMotion && hasAlertLines) {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [bubbleFvg.activeIntervalState, oneMinFvgLine]);

  const findAlertBubbleAt = useCallback((clientX: number, clientY: number): FastMoveAlertBubble | null => {
    const el = containerRef.current;
    if (!el || alertNodesRef.current.size === 0) return null;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const rightAxisW = rect.width < 520 ? 64 : 84;
    const plotW = Math.max(100, rect.width - rightAxisW);
    if (x < 0 || x > plotW || y < 0 || y > rect.height - 24) return null;

    const nodes = Array.from(alertNodesRef.current.values());
    for (let i = nodes.length - 1; i >= 0; i--) {
      const b = nodes[i];
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) {
        return b.alert;
      }
    }
    return null;
  }, []);

  // Mouse, Wheel, Touch Pinch-Zoom & Keyboard Interaction Helpers
  const getAxisMetrics = (rect: DOMRect) => {
    const rightAxisW = rect.width < 520 ? 64 : 84;
    const bottomAxisH = 24;
    const plotW = Math.max(100, rect.width - rightAxisW);
    const plotH = Math.max(120, rect.height - bottomAxisH);
    return { rightAxisW, bottomAxisH, plotW, plotH };
  };

  const updateCrosshair = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const { plotW, bottomAxisH } = getAxisMetrics(rect);
      const onYAxis = x > plotW && y <= rect.height - bottomAxisH;
      const onXAxis = x <= plotW && y >= rect.height - bottomAxisH - 2;
      setAxisHovered(onYAxis);
      setXAxisHovered(onXAxis);
      setCrosshair({ x, y });

      if (x >= 0 && x <= plotW && totalBars > 0) {
        const slotW = plotW / clampedCount;
        const globalIdx = Math.round(leftEdgeFloat + x / slotW - 0.5);
        if (globalIdx >= 0 && globalIdx < totalBars) {
          setHoverIdx(globalIdx);
        } else {
          setHoverIdx(null);
        }
      } else {
        setHoverIdx(null);
      }
    },
    [clampedCount, leftEdgeFloat, totalBars],
  );

  // Apply drag movement across window so dragging outside canvas never drops or stutters
  const applyMouseDragMove = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return;
      const mode = dragRef.current.mode;
      if (mode === 'none') return;

      const rect = el.getBoundingClientRect();
      const { plotW, plotH } = getAxisMetrics(rect);

      if (mode === 'yscale') {
        unlockVerticalScale();
        const dy = clientY - dragRef.current.startY;
        dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.abs(dy));
        const factor = Math.exp(-dy / 140);
        setPriceZoom(
          Math.max(0.25, Math.min(4.0, Number((dragRef.current.startPriceZoom * factor).toFixed(3)))),
        );
      } else if (mode === 'xscale') {
        const dx = clientX - dragRef.current.startX;
        dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.abs(dx));
        // Dragging right stretches candles wider (fewer visible candles); dragging left narrows candles
        const nextCount = Math.max(
          6,
          Math.min(260, Number((dragRef.current.startVisibleCount * Math.exp(-dx / 180)).toFixed(2))),
        );
        setVisibleCount(nextCount);
      } else if (mode === 'drag-bubble' && dragRef.current.dragBubbleId) {
        const node = alertNodesRef.current.get(dragRef.current.dragBubbleId);
        if (node) {
          const lx = clientX - rect.left;
          const ly = clientY - rect.top;
          const dx = clientX - dragRef.current.startX;
          const dy = clientY - dragRef.current.startY;
          dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.hypot(dx, dy));
          const cx = Math.max(node.r + 14, Math.min(plotW - node.r - 14, lx));
          const cy = Math.max(node.r + 22, Math.min(Math.max(node.r + 22, plotH - node.r - 18), ly));
          node.x = cx;
          node.y = cy;
          node.vx = 0;
          node.vy = 0;
          node.isPinned = true;
          pinnedAlertPositionsRef.current.set(node.alert.id, {
            rx: cx / Math.max(100, plotW),
            ry: cy / Math.max(120, plotH),
          });
        }
      } else if (mode === 'pan') {
        const dx = clientX - dragRef.current.startX;
        const dy = clientY - dragRef.current.startY;
        dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.hypot(dx, dy));

        // Continuous sub-pixel horizontal panning
        const slotW = Math.max(2, plotW / clampedCount);
        const nextOffset = dragRef.current.startOffset + dx / slotW;
        setRightOffset(Math.max(minRight, Math.min(maxRight, nextOffset)));

        // Unlock Auto Y immediately on drag and pan freely in 2D
        if (Math.hypot(dx, dy) >= 2 || !autoScale) {
          unlockVerticalScale();
          const { priceH, paddedSpan, scaledSpan } = chartScaleMetricsRef.current;
          const panDelta =
            (dy / Math.max(120, priceH)) * (scaledSpan / Math.max(1e-9, paddedSpan));
          setPricePanRatio(
            Math.max(
              -12.0,
              Math.min(12.0, Number((dragRef.current.startPricePan + panDelta).toFixed(4))),
            ),
          );
        }
      }
      updateCrosshair(clientX, clientY);
    },
    [autoScale, clampedCount, maxRight, minRight, unlockVerticalScale, updateCrosshair],
  );

  const applyMouseDragMoveRef = useRef(applyMouseDragMove);
  applyMouseDragMoveRef.current = applyMouseDragMove;

  useEffect(() => {
    const onWinMove = (e: MouseEvent) => {
      if (dragRef.current.mode !== 'none') {
        applyMouseDragMoveRef.current(e.clientX, e.clientY);
      }
    };
    const onWinUp = (e: MouseEvent) => {
      if (dragRef.current.mode === 'none') return;
      const wasPan = dragRef.current.mode === 'pan';
      const wasLeft = dragRef.current.button === 0;
      const moved = dragRef.current.movedPx;
      dragRef.current.mode = 'none';
      dragRef.current.dragBubbleId = null;
      if (wasPan && wasLeft && moved < 6) {
        const hitAlert = findAlertBubbleAt(e.clientX, e.clientY);
        if (hitAlert && onSelectAlertBubble) {
          onSelectAlertBubble(hitAlert);
        }
      }
    };
    window.addEventListener('mousemove', onWinMove);
    window.addEventListener('mouseup', onWinUp);
    return () => {
      window.removeEventListener('mousemove', onWinMove);
      window.removeEventListener('mouseup', onWinUp);
    };
  }, [findAlertBubbleAt, onSelectAlertBubble]);

  const wheelStateRef = useRef({
    clampedCount,
    clampedRight,
    minRight,
    maxRight,
  });
  wheelStateRef.current = { clampedCount, clampedRight, minRight, maxRight };

  // Attach native non-passive wheel listener so cursor-anchored zoom & horizontal trackpad swipe never scroll the page
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const { plotW } = getAxisMetrics(rect);
      const localX = e.clientX - rect.left;
      const {
        clampedCount: curCount,
        clampedRight: curRight,
        minRight: mnRight,
        maxRight: mxRight,
      } = wheelStateRef.current;

      // Vertical zoom over Y-axis
      if (localX > plotW) {
        unlockVerticalScale();
        const normDelta = Math.max(-180, Math.min(180, e.deltaY));
        const factor = Math.exp(-normDelta * 0.0016);
        setPriceZoom((prev) => Math.max(0.25, Math.min(4.0, Number((prev * factor).toFixed(3)))));
        return;
      }

      // Horizontal pan via Shift+Wheel or trackpad horizontal swipe (unless ctrlKey pinch)
      if (!e.ctrlKey && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
        const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const shift = (rawDelta / Math.max(120, plotW)) * curCount * 0.6;
        setRightOffset(Math.max(mnRight, Math.min(mxRight, curRight - shift)));
        return;
      }

      // Cursor-anchored X-axis zoom (smooth mouse wheel & trackpad ctrl+pinch)
      const normDelta = Math.max(-180, Math.min(180, e.deltaY));
      const factor = Math.exp(normDelta * 0.0014);
      const nextCount = Math.max(6, Math.min(260, Number((curCount * factor).toFixed(2))));
      const fracFromRight = Math.max(0, Math.min(1, 1 - localX / Math.max(1, plotW)));
      const nextRight = curRight + (curCount - nextCount) * fracFromRight;
      setVisibleCount(nextCount);
      setRightOffset(Math.max(mnRight, Math.min(mxRight, nextRight)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [unlockVerticalScale, effectiveFullscreen, stream.candles.length]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setRightOffset((p) => Math.min(maxRight, p + Math.max(2, Math.round(clampedCount * 0.08))));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setRightOffset((p) => Math.max(minRight, p - Math.max(2, Math.round(clampedCount * 0.08))));
    } else if (e.key === 'ArrowUp' || e.key === '+' || e.key === '=') {
      e.preventDefault();
      setVisibleCount((c) => Math.max(6, Number((c * 0.85).toFixed(2))));
    } else if (e.key === 'ArrowDown' || e.key === '-') {
      e.preventDefault();
      setVisibleCount((c) => Math.min(260, Number((c * 1.15).toFixed(2))));
    } else if (e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      if (!autoScale) resetVerticalScale();
      else unlockVerticalScale();
    } else if (e.key === 'r' || e.key === 'R' || e.key === 'End') {
      e.preventDefault();
      resetChartView();
    }
  };

  const wsBadge =
    stream.wsState === 'connected'
      ? { label: 'LIVE WS', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40', dot: 'bg-emerald-400' }
      : stream.wsState === 'reconnecting' || stream.wsState === 'connecting'
        ? { label: 'CONNECTING', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40', dot: 'bg-amber-400 animate-pulse' }
        : stream.wsState === 'stale'
          ? { label: 'STALE STREAM', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/50', dot: 'bg-amber-400' }
          : { label: 'OFFLINE / REST', cls: 'bg-rose-500/20 text-rose-200 border-rose-500/40', dot: 'bg-rose-400' };

  const chartNode = (
    <div
      className={
        !isControlledFullscreen && internalFullscreen
          ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#0b1220]'
          : `${heightClass} w-full flex flex-col overflow-hidden rounded-none border-x-0 md:rounded-xl md:border border-slate-800 bg-[#050B18]`
      }
      style={!isControlledFullscreen && internalFullscreen ? undefined : heightStyle}
    >
      {/* Top Status & OHLCV Telemetry Bar (single horizontal scrollable line on mobile) */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#071024] px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-tabular text-xs font-semibold ${wsBadge.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${wsBadge.dot}`} />
            <span>{wsBadge.label}</span>
          </span>

          <span className="order-3 sm:order-2 font-mono-tabular text-[11px] sm:text-sm text-slate-200 font-medium whitespace-nowrap">
            {exchangeId.toUpperCase()} · {marketType === 'futures' ? 'PERP' : 'SPOT'} · {pair} ({interval})
          </span>

          {stream.livePrice !== null && (
            <span
              className={`order-2 sm:order-3 font-mono-tabular text-xs sm:text-base font-bold whitespace-nowrap ${
                stream.priceDir === 'up'
                  ? 'text-emerald-400'
                  : stream.priceDir === 'down'
                    ? 'text-rose-400'
                    : 'text-white'
              }`}
            >
              ${fmtPrice(stream.livePrice)}
            </span>
          )}

          {/* Persistent 2-Hour Blinking Circular Crypto Bubble Signal Buttons (max 10, color-only green/red) */}
          {persistentSignals.length > 0 && (
            <div
              className="inline-flex items-center gap-1.5 shrink-0"
              role="group"
              aria-label="Crypto Bubble 2-Hour Signal Indicators"
            >
              {persistentSignals.map((sig) => (
                <button
                  key={sig.id}
                  type="button"
                  onClick={() => {
                    onSelectAlertBubble?.({
                      id: sig.id,
                      baseSymbol: sig.baseSymbol,
                      canonicalSymbol: sig.canonicalSymbol,
                      exchangeId: sig.exchangeId,
                      exchange: sig.exchange,
                      marketType: 'futures',
                      contractType: 'USDT-PERP',
                      pair: sig.pair,
                      displayPair: sig.displayPair,
                      tradingViewSymbol: sig.tradingViewSymbol,
                      lastPrice: 0,
                      change60m: sig.direction === 'bullish' ? 15 : -15,
                      direction: sig.direction,
                      bubbleRadius: 42,
                    });
                    onSelectInterval?.('1h');
                  }}
                  aria-label={`${sig.baseSymbol} ${sig.direction} signal`}
                  title={`${sig.baseSymbol} · ${sig.exchange} PERP`}
                  className={`h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full shrink-0 cursor-pointer transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    sig.direction === 'bullish'
                      ? 'bg-emerald-500 border border-emerald-200 twr-signal-blink-green'
                      : 'bg-rose-500 border border-rose-200 twr-signal-blink-red'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Zoom + Margin + Auto Y-Scale + Timestamp + Reconnect */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {stream.lastUpdateIso && (
            <span className="hidden lg:inline font-mono-tabular text-slate-400">
              <Radio className="inline h-3 w-3 mr-1 text-cyan-400" />
              {new Date(stream.lastUpdateIso).toLocaleTimeString()}
            </span>
          )}

          <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => Math.max(6, Number((c * 0.8).toFixed(2))))}
              title="Zoom In (+)"
              className="rounded-md p-1 text-[#9BA3B0] hover:bg-[#080A0F] hover:text-white cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setVisibleCount((c) => Math.min(260, Number((c * 1.25).toFixed(2))))}
              title="Zoom Out (-)"
              className="rounded-md p-1 text-[#9BA3B0] hover:bg-[#080A0F] hover:text-white cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRightOffset((r) => (r <= -18 ? DEFAULT_RIGHT_MARGIN : r - 12))}
              title="Adjust Right Empty Margin Space"
              className="hidden sm:inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-mono-tabular font-semibold text-[#9BA3B0] hover:bg-[#080A0F] hover:text-white cursor-pointer whitespace-nowrap"
            >
              <MoveHorizontal className="h-3.5 w-3.5" />
              <span>Margin</span>
            </button>
            <button
              type="button"
              onClick={() => (autoScale ? unlockVerticalScale() : resetVerticalScale())}
              title="Toggle Auto Price Scaling (Double-click Y-Axis to reset)"
              className={`rounded-md border px-2 py-1 text-xs font-mono-tabular font-semibold cursor-pointer whitespace-nowrap ${
                autoScale
                  ? 'border-[#2B313F] bg-[#080A0F] text-white'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              Auto Y
            </button>
            <button
              type="button"
              onClick={resetChartView}
              title="Auto-Fit & Reset Chart View (R)"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-mono-tabular font-semibold text-[#9BA3B0] hover:bg-[#080A0F] hover:text-white cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Auto-Fit</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleLogo}
            aria-pressed={logoVisible}
            title="Show or hide TRADE WITH ROSE background logo"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              logoVisible
                ? 'border-[#2B313F] bg-[#080A0F] text-white'
                : 'border-[#232834] bg-[#161A22] text-[#8B93A3] hover:text-white'
            }`}
          >
            {logoVisible ? (
              <Eye className="h-3.5 w-3.5 text-[#16C784]" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-[#8B93A3]" />
            )}
            <span>Show Logo</span>
          </button>

          <button
            type="button"
            onClick={stream.reconnect}
            title="Reconnect Live Stream"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#050B18] px-2.5 py-1 text-xs text-slate-200 hover:border-cyan-400 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Reconnect</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={effectiveFullscreen ? 'Exit Fullscreen (Esc)' : 'Expand Fullscreen'}
            aria-label={effectiveFullscreen ? 'Exit Fullscreen' : 'Expand Fullscreen'}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              effectiveFullscreen
                ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400'
            }`}
          >
            {effectiveFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Expand</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stale or Error Transparent Notice */}
      {(stream.error || stream.staleWarning) && (
        <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-950/30 px-3 py-1.5 text-xs sm:text-sm text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{stream.error || stream.staleWarning}</span>
        </div>
      )}

      {/* Main Interactive Multi-Pane Canvas */}
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onContextMenu={(e) => {
          // Suppress browser context menu so right-click chart/axis/bubble drag works smoothly
          e.preventDefault();
        }}
        onDoubleClick={(e) => {
          const el = containerRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const { plotW, bottomAxisH } = getAxisMetrics(rect);
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          if (lx > plotW) {
            resetVerticalScale();
          } else if (ly >= rect.height - bottomAxisH - 2) {
            setVisibleCount(getResponsiveDefaultCount());
          }
        }}
        onMouseDown={(e) => {
          if (e.button !== 0 && e.button !== 2) return;
          const el = containerRef.current;
          if (!el) return;
          el.focus({ preventScroll: true });
          const rect = el.getBoundingClientRect();
          const { plotW, bottomAxisH } = getAxisMetrics(rect);
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          const onYAxis = lx > plotW && ly <= rect.height - bottomAxisH;
          const onXAxis = lx <= plotW && ly >= rect.height - bottomAxisH - 2;

          let mode: 'pan' | 'yscale' | 'xscale' | 'drag-bubble' = 'pan';
          let dragBubbleId: string | null = null;
          if (onYAxis) {
            mode = 'yscale';
          } else if (onXAxis) {
            mode = 'xscale';
          } else if (e.button === 2) {
            const hitAlert = findAlertBubbleAt(e.clientX, e.clientY);
            if (hitAlert) {
              mode = 'drag-bubble';
              dragBubbleId = hitAlert.id;
              const node = alertNodesRef.current.get(hitAlert.id);
              if (node) {
                node.isPinned = true;
                node.vx = 0;
                node.vy = 0;
              }
            }
          }

          dragRef.current = {
            mode,
            button: e.button,
            dragBubbleId,
            startX: e.clientX,
            startY: e.clientY,
            startOffset: clampedRight,
            startVisibleCount: clampedCount,
            startPriceZoom: priceZoom,
            startPricePan: pricePanRatio,
            movedPx: 0,
            pinchStartDist: null,
            pinchStartCount: clampedCount,
            pinchStartOffset: clampedRight,
            pinchStartFracFromRight: 0.5,
          };
        }}
        onMouseMove={(e) => {
          if (dragRef.current.mode !== 'none') {
            applyMouseDragMove(e.clientX, e.clientY);
            return;
          }
          const hitAlert = findAlertBubbleAt(e.clientX, e.clientY);
          hoveredAlertIdRef.current = hitAlert ? hitAlert.id : null;
          setHoveredAlertBubble((prev) => (prev?.id === hitAlert?.id ? prev : hitAlert));
          updateCrosshair(e.clientX, e.clientY);
        }}
        onMouseUp={() => {
          // Handled globally on window mouseup for consistent capture even if cursor leaves bounds
        }}
        onMouseLeave={() => {
          if (dragRef.current.mode !== 'none') return;
          hoveredAlertIdRef.current = null;
          setHoveredAlertBubble(null);
          setAxisHovered(false);
          setXAxisHovered(false);
          setCrosshair(null);
          setHoverIdx(null);
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 2 && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const { plotW } = getAxisMetrics(rect);
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
            dragRef.current.pinchStartDist = Math.max(10, Math.hypot(dx, dy));
            dragRef.current.pinchStartCount = clampedCount;
            dragRef.current.pinchStartOffset = clampedRight;
            dragRef.current.pinchStartFracFromRight = Math.max(0, Math.min(1, 1 - midX / Math.max(1, plotW)));
            dragRef.current.mode = 'none';
            return;
          }
          if (e.touches[0] && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const { plotW, bottomAxisH } = getAxisMetrics(rect);
            const lx = e.touches[0].clientX - rect.left;
            const ly = e.touches[0].clientY - rect.top;
            const onYAxis = lx > plotW && ly <= rect.height - bottomAxisH;
            const onXAxis = lx <= plotW && ly >= rect.height - bottomAxisH - 2;
            dragRef.current = {
              mode: onYAxis ? 'yscale' : onXAxis ? 'xscale' : 'pan',
              button: 0,
              dragBubbleId: null,
              startX: e.touches[0].clientX,
              startY: e.touches[0].clientY,
              startOffset: clampedRight,
              startVisibleCount: clampedCount,
              startPriceZoom: priceZoom,
              startPricePan: pricePanRatio,
              movedPx: 0,
              pinchStartDist: null,
              pinchStartCount: clampedCount,
              pinchStartOffset: clampedRight,
              pinchStartFracFromRight: 0.5,
            };
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && dragRef.current.pinchStartDist) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.max(10, Math.hypot(dx, dy));
            const ratio = dragRef.current.pinchStartDist / dist;
            const nextCount = Math.max(6, Math.min(260, Number((dragRef.current.pinchStartCount * ratio).toFixed(2))));
            const nextRight =
              dragRef.current.pinchStartOffset +
              (dragRef.current.pinchStartCount - nextCount) * dragRef.current.pinchStartFracFromRight;
            setVisibleCount(nextCount);
            setRightOffset(Math.max(minRight, Math.min(maxRight, nextRight)));
            return;
          }
          if (e.touches[0] && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const { plotW } = getAxisMetrics(rect);
            if (dragRef.current.mode === 'yscale') {
              unlockVerticalScale();
              const dy = e.touches[0].clientY - dragRef.current.startY;
              dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.abs(dy));
              const factor = Math.exp(-dy / 140);
              setPriceZoom(
                Math.max(0.25, Math.min(4.0, Number((dragRef.current.startPriceZoom * factor).toFixed(3)))),
              );
            } else if (dragRef.current.mode === 'xscale') {
              const dx = e.touches[0].clientX - dragRef.current.startX;
              dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.abs(dx));
              setVisibleCount(
                Math.max(6, Math.min(260, Number((dragRef.current.startVisibleCount * Math.exp(-dx / 180)).toFixed(2)))),
              );
            } else if (dragRef.current.mode === 'pan') {
              const dx = e.touches[0].clientX - dragRef.current.startX;
              const dy = e.touches[0].clientY - dragRef.current.startY;
              dragRef.current.movedPx = Math.max(dragRef.current.movedPx, Math.hypot(dx, dy));
              const slotW = Math.max(2, plotW / clampedCount);
              setRightOffset(
                Math.max(minRight, Math.min(maxRight, dragRef.current.startOffset + dx / slotW)),
              );
              if (Math.hypot(dx, dy) >= 2 || !autoScale) {
                unlockVerticalScale();
                const { priceH, paddedSpan, scaledSpan } = chartScaleMetricsRef.current;
                const panDelta =
                  (dy / Math.max(120, priceH)) *
                  (scaledSpan / Math.max(1e-9, paddedSpan));
                setPricePanRatio(
                  Math.max(
                    -12.0,
                    Math.min(12.0, Number((dragRef.current.startPricePan + panDelta).toFixed(4))),
                  ),
                );
              }
              updateCrosshair(e.touches[0].clientX, e.touches[0].clientY);
            }
          }
        }}
        onTouchEnd={(e) => {
          const wasPan = dragRef.current.mode === 'pan';
          const moved = dragRef.current.movedPx;
          dragRef.current.mode = 'none';
          dragRef.current.dragBubbleId = null;
          dragRef.current.pinchStartDist = null;
          if (wasPan && moved < 10 && e.changedTouches[0]) {
            const hitAlert = findAlertBubbleAt(
              e.changedTouches[0].clientX,
              e.changedTouches[0].clientY,
            );
            if (hitAlert && onSelectAlertBubble) {
              onSelectAlertBubble(hitAlert);
            }
          }
        }}
        className={`relative flex-1 min-h-0 select-none touch-none bg-gradient-to-b from-[#040916] to-[#060F24] focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60 ${
          axisHovered || dragRef.current.mode === 'yscale'
            ? 'cursor-ns-resize'
            : xAxisHovered || dragRef.current.mode === 'xscale'
              ? 'cursor-ew-resize'
              : hoveredAlertBubble
                ? 'cursor-pointer'
                : 'cursor-crosshair'
        }`}
      >
        {/* Background Animated Brand Watermark Layer (strictly behind candlesticks & non-interactive) */}
        {logoVisible && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-y-0 left-0 right-[64px] sm:right-[84px] pb-6 z-0 flex items-center justify-center overflow-hidden px-4"
          >
            <div className="twr-chart-watermark font-display font-extrabold uppercase tracking-[0.18em] sm:tracking-[0.24em] text-center text-[clamp(1.4rem,4.4vw,4.35rem)] leading-tight whitespace-nowrap">
              TRADE WITH ROSE
            </div>
          </div>
        )}

        {/* Synchronized +15% / -15% 60-Minute Rapid-Blinking Alert Bubbles (strictly behind candlesticks) */}
        <canvas
          ref={alertCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4] block h-full w-full"
        />

        {hoveredAlertBubble && (
          <div className="pointer-events-none absolute left-3 top-3 z-20 rounded-lg border border-yellow-400/60 bg-[#050B18]/95 px-3 py-1.5 text-xs font-mono-tabular text-white shadow-xl">
            <span className="font-bold text-yellow-300">{hoveredAlertBubble.baseSymbol}</span>{' '}
            <span className={hoveredAlertBubble.direction === 'bullish' ? 'text-emerald-300' : 'text-rose-300'}>
              {hoveredAlertBubble.change60m > 0 ? '+' : ''}
              {hoveredAlertBubble.change60m.toFixed(1)}% (60m)
            </span>{' '}
            <span className="text-slate-300">
              · {hoveredAlertBubble.exchange} PERP · Click to open 1H Chart · Right-drag to pin
            </span>
          </div>
        )}

        {stream.loading && stream.candles.length === 0 ? (
          <div className="relative z-10 flex h-full items-center justify-center px-4">
            <TradeWithRoseLoader
              size="md"
              message={`Streaming live ${exchangeId.toUpperCase()} ${marketType.toUpperCase()} OHLCV candles...`}
            />
          </div>
        ) : stream.candles.length === 0 ? (
          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-sm text-slate-400">
            <span>{stream.error || `No OHLCV candles returned for ${pair} on ${exchangeId.toUpperCase()}.`}</span>
          </div>
        ) : (
          <canvas ref={canvasRef} className="relative z-10 block h-full w-full" />
        )}

        {/* Blinking Red Horizontal FVG Lines + COVER AREA Overlay (only active for matched ±15% Crypto Bubble tokens on 1H / 1D) */}
        <canvas
          ref={fvgAlertCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[12] block h-full w-full"
        />
      </div>

      {/* Clean Indicator Footer & Controls Help */}
      <div className="hidden sm:flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 bg-[#060E20] px-3.5 py-2 text-xs text-slate-400 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            <strong className="text-slate-200">Controls:</strong> Drag chart smoothly (2D X/Y) · Drag bottom time axis for candle width · Drag Y-axis for price height · Right-drag bubbles to pin
          </span>
          {indicators.fvg.enabled && indicators.fvg.visible && (
            <span>
              <strong className="text-emerald-300">FVG:</strong> Standard Fair Value Gap
            </span>
          )}
        </div>
        {stream.sourceLabel && (
          <span className="font-mono-tabular text-slate-400">{stream.sourceLabel}</span>
        )}
      </div>
    </div>
  );

  if (!isControlledFullscreen && internalFullscreen && typeof document !== 'undefined') {
    return createPortal(chartNode, document.body);
  }
  return chartNode;
}
