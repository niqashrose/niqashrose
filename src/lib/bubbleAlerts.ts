import type { BubbleTimeframe, ExchangeId } from '../types/market';

export const FAST_MOVE_ALERT_PCT = 15;

export const FUTURES_EXCHANGE_PRIORITY: Record<ExchangeId, number> = {
  binance: 4,
  bybit: 3,
  okx: 2,
  mexc: 1,
};

export function normalizeCanonicalTokenKey(symbol: string): string {
  const trimmed = symbol.trim();
  const noLowerK = /^k(?=[A-Z0-9]{2,})/.test(trimmed) ? trimmed.slice(1) : trimmed;
  const clean = noLowerK.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '') || clean;
}

export function getFastMoveAlertDirection(
  change60m: number | null | undefined,
): 'bullish' | 'bearish' | null {
  if (change60m === null || change60m === undefined || !Number.isFinite(change60m)) return null;
  if (change60m > FAST_MOVE_ALERT_PCT) return 'bullish';
  if (change60m < -FAST_MOVE_ALERT_PCT) return 'bearish';
  return null;
}

export function computeThreeTierRadius(
  absPct: number,
  maxAbs: number,
  g1MinR: number,
  g1MaxR: number,
  g2MinR: number,
  g2MaxR: number,
  g3MinR: number,
  g3MaxR: number,
): number {
  if (absPct < 5) {
    const t1 = Math.max(0, Math.min(1, absPct / 5));
    return g1MinR + Math.pow(t1, 0.88) * (g1MaxR - g1MinR);
  }
  if (absPct <= 50) {
    const t2 = Math.max(0, Math.min(1, (absPct - 5) / 45));
    return g2MinR + t2 * (g2MaxR - g2MinR);
  }
  const excess = absPct - 50;
  const topExcess = Math.max(50, maxAbs - 50);
  const relSpan = Math.min(1, excess / topExcess);
  const asymptotic = excess / (excess + 45);
  const t3 = Math.max(0.02, Math.min(1, 0.55 * relSpan + 0.45 * asymptotic));
  return g3MinR + t3 * (g3MaxR - g3MinR);
}

export function computeBatchTargetRadii(
  pcts: number[],
  tf: BubbleTimeframe,
  width: number,
  height: number,
  sizeScale: number,
  directionFilter: 'all' | 'gainers' | 'losers' = 'all',
): number[] {
  if (pcts.length === 0) return [];
  const isNarrowMobile = width < 640;
  const stageMin = Math.max(260, Math.min(width, height));
  const isExpandedSection =
    tf === '1h' || directionFilter === 'gainers' || directionFilter === 'losers';
  const radiusBoost = isExpandedSection ? 1.42 : 1.0;

  const g1MinR =
    Math.max(isNarrowMobile ? 3.8 : 3.0, Math.min(4.8, stageMin * 0.008)) *
    sizeScale *
    (isExpandedSection ? 1.7 : 1.0);
  const g1MaxR =
    Math.max(isNarrowMobile ? 30 : 25, Math.min(isNarrowMobile ? 40 : 35, stageMin * 0.068)) *
    sizeScale *
    radiusBoost;

  const g2MinR = g1MaxR + 1.8 * sizeScale * radiusBoost;
  const g2MaxR = Math.max(g2MinR + 18 * radiusBoost, g2MinR * 1.48);

  const g3MinR = g2MaxR + 7 * sizeScale * radiusBoost;
  const g3MaxR = Math.max(
    g3MinR + 28 * radiusBoost,
    Math.min(
      width * (isNarrowMobile ? 0.27 : 0.21),
      height * 0.21,
      stageMin * (isNarrowMobile ? 0.24 : 0.20),
    ) *
      sizeScale *
      radiusBoost,
  );

  let maxAbs = 50;
  for (let i = 0; i < pcts.length; i++) {
    const a = Math.abs(pcts[i]);
    if (a > maxAbs) maxAbs = a;
  }

  const rawRadii = pcts.map((pct) =>
    computeThreeTierRadius(
      Math.abs(pct),
      maxAbs,
      g1MinR,
      g1MaxR,
      g2MinR,
      g2MaxR,
      g3MinR,
      g3MaxR,
    ),
  );

  const areaBudget =
    width * height * (isNarrowMobile ? 0.92 : isExpandedSection ? 0.88 : 0.72);
  let totalArea = 0;
  for (let i = 0; i < rawRadii.length; i++) {
    totalArea += Math.PI * rawRadii[i] * rawRadii[i];
  }

  if (totalArea <= areaBudget || totalArea <= 0) {
    return rawRadii;
  }

  const fit = Math.sqrt(areaBudget / totalArea);
  return rawRadii.map((r) => Math.max(isExpandedSection ? 4.4 : isNarrowMobile ? 3.4 : 2.8, r * fit));
}

interface CachedTokenIcon {
  status: 'loading' | 'ready' | 'error';
  img?: HTMLImageElement;
}

const TOKEN_ICON_CACHE = new Map<string, CachedTokenIcon>();

const BADGE_PALETTE = [
  '#2563EB',
  '#0D9488',
  '#DC2626',
  '#D97706',
  '#7C3AED',
  '#059669',
  '#DB2777',
  '#0284C7',
  '#4F46E5',
  '#CA8A04',
];

export function getTokenIconEntry(baseSymbol: string): CachedTokenIcon {
  const sym = normalizeCanonicalTokenKey(baseSymbol);
  const existing = TOKEN_ICON_CACHE.get(sym);
  if (existing) return existing;

  const entry: CachedTokenIcon = { status: 'loading' };
  TOKEN_ICON_CACHE.set(sym, entry);

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      entry.status = 'ready';
      entry.img = img;
    };
    img.onerror = () => {
      entry.status = 'error';
    };
    img.src = `/api/market/token-icon/${encodeURIComponent(sym)}`;
  } else {
    entry.status = 'error';
  }
  return entry;
}

export function drawCoinLogoCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  iconR: number,
  baseSymbol: string,
) {
  if (iconR <= 2) return;
  const entry = getTokenIconEntry(baseSymbol);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, iconR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (entry.status === 'ready' && entry.img && entry.img.naturalWidth > 0) {
    ctx.drawImage(entry.img, cx - iconR, cy - iconR, iconR * 2, iconR * 2);
  } else {
    let hash = 0;
    for (let i = 0; i < baseSymbol.length; i++) {
      hash = (hash * 31 + baseSymbol.charCodeAt(i)) | 0;
    }
    const bg = BADGE_PALETTE[Math.abs(hash) % BADGE_PALETTE.length];
    ctx.fillStyle = bg;
    ctx.fillRect(cx - iconR, cy - iconR, iconR * 2, iconR * 2);

    const mono = normalizeCanonicalTokenKey(baseSymbol).slice(0, iconR >= 10 ? 2 : 1) || '?';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.max(6, Math.round(iconR * (mono.length > 1 ? 0.92 : 1.15)));
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.fillText(mono, cx, cy + 0.5);
  }
  ctx.restore();
}

export interface DrawAlertBubbleOptions {
  x: number;
  y: number;
  r: number;
  baseSymbol: string;
  pct: number;
  direction: 'bullish' | 'bearish';
  nowMs: number;
  isSelected?: boolean;
  isHovered?: boolean;
  isChartActive?: boolean;
  reducedMotion?: boolean;
  chartBackdropMode?: boolean;
}

/**
 * Shared Canvas 2D renderer for >+15% / <-15% (60-minute) rapid-blinking Alert Bubbles.
 * Used identically inside both CryptoBubblesPanel and ProCryptoChart (behind candlesticks)
 * so colors, sizes, coin artwork, and fast strobe timing remain 100% synchronized.
 */
export function drawFastMoveAlertBubble(
  ctx: CanvasRenderingContext2D,
  opts: DrawAlertBubbleOptions,
) {
  const {
    x,
    y,
    r,
    baseSymbol,
    pct,
    direction,
    nowMs,
    isSelected = false,
    isHovered = false,
    isChartActive = false,
    reducedMotion = false,
    chartBackdropMode = false,
  } = opts;

  if (r <= 2) return;

  // Very rapid strobe cadence (~6.4 Hz) synchronized globally via nowMs
  const sinWave = 0.5 + 0.5 * Math.sin(nowMs * 0.04);
  const strobe = reducedMotion ? 0.88 : sinWave > 0.48 ? 1.0 : 0.22;
  const smoothFlash = reducedMotion ? 0.85 : 0.25 + 0.75 * Math.pow(sinWave, 0.45);
  const isBull = direction === 'bullish';

  ctx.save();
  if (chartBackdropMode) {
    // Behind candlesticks: preserve vivid colors & rapid blink while keeping candles razor-sharp
    ctx.globalAlpha = 0.52 + smoothFlash * 0.34;
  }

  // 1. Expanding outer beacon shockwave ring
  const pulsePhase = reducedMotion ? 0.4 : (nowMs * 0.0026) % 1;
  const pulseR = r * (1.06 + pulsePhase * 0.36);
  const pulseAlpha = (1 - pulsePhase) * (0.48 + strobe * 0.32);
  ctx.beginPath();
  ctx.arc(x, y, pulseR, 0, Math.PI * 2);
  ctx.strokeStyle = isBull
    ? `rgba(255, 224, 27, ${pulseAlpha.toFixed(3)})`
    : `rgba(255, 30, 142, ${pulseAlpha.toFixed(3)})`;
  ctx.lineWidth = Math.max(1.5, r * 0.06 * (1 - pulsePhase * 0.5));
  ctx.stroke();

  // 2. High-luminance outer halo aura
  const haloR = r * (1.28 + smoothFlash * 0.16);
  const haloGrad = ctx.createRadialGradient(x, y, r * 0.78, x, y, haloR);
  if (isBull) {
    // Bullish fast alert: Electric Cyan-Gold beacon (unmistakable vs regular green bubbles)
    haloGrad.addColorStop(0, `rgba(0, 255, 200, ${(0.36 + strobe * 0.48).toFixed(3)})`);
    haloGrad.addColorStop(0.55, `rgba(250, 204, 21, ${(0.22 + strobe * 0.34).toFixed(3)})`);
    haloGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  } else {
    // Bearish fast alert: Blazing Hot Magenta / Electric Amber-Fuchsia beacon
    haloGrad.addColorStop(0, `rgba(255, 20, 147, ${(0.38 + strobe * 0.48).toFixed(3)})`);
    haloGrad.addColorStop(0.55, `rgba(255, 94, 0, ${(0.22 + strobe * 0.34).toFixed(3)})`);
    haloGrad.addColorStop(1, 'rgba(255, 20, 147, 0)');
  }
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fillStyle = haloGrad;
  ctx.fill();

  // 3. Special high-contrast alert sphere body (rapidly blinks between vivid core and blaze state)
  const sphereGrad = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
  if (isBull) {
    sphereGrad.addColorStop(0, strobe > 0.6 ? '#0A3B2E' : '#05221B');
    sphereGrad.addColorStop(0.52, strobe > 0.6 ? '#047857' : '#064E3B');
    sphereGrad.addColorStop(0.84, `rgba(0, 255, 198, ${(0.58 + strobe * 0.38).toFixed(3)})`);
    sphereGrad.addColorStop(1, strobe > 0.6 ? '#FEF08A' : '#FACC15');
  } else {
    sphereGrad.addColorStop(0, strobe > 0.6 ? '#4C0519' : '#2A0410');
    sphereGrad.addColorStop(0.52, strobe > 0.6 ? '#9D174D' : '#5E0B2C');
    sphereGrad.addColorStop(0.84, `rgba(255, 42, 133, ${(0.58 + strobe * 0.38).toFixed(3)})`);
    sphereGrad.addColorStop(1, strobe > 0.6 ? '#FF9E00' : '#FF1E8A');
  }

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = sphereGrad;
  ctx.fill();

  // 4. Rapidly blinking high-visibility perimeter ring
  ctx.lineWidth = isSelected || isHovered ? 3.2 : isChartActive ? 2.8 : strobe > 0.6 ? 3.0 : 2.0;
  if (isSelected) {
    ctx.strokeStyle = '#38BDF8';
  } else if (isHovered) {
    ctx.strokeStyle = '#FFFFFF';
  } else if (isBull) {
    ctx.strokeStyle = strobe > 0.6 ? '#FEF08A' : '#00FFC8';
  } else {
    ctx.strokeStyle = strobe > 0.6 ? '#FFCC00' : '#FF2E93';
  }
  ctx.stroke();

  // 5. Crisp icon + symbol + 60m % readout inside alert bubble
  if (r >= 15) {
    const iconR = Math.max(5.2, Math.min(18, r * 0.215));
    drawCoinLogoCircle(ctx, x, y - r * 0.42, iconR, baseSymbol);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const symText = baseSymbol.length > 8 ? `${baseSymbol.slice(0, 7)}..` : baseSymbol;
    let symSize = Math.max(8, Math.min(24, Math.round(r * 0.30)));
    ctx.font = `800 ${symSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    const maxLabelWidth = r * 1.56;
    const measuredSym = ctx.measureText(symText).width;
    if (measuredSym > maxLabelWidth && measuredSym > 0) {
      symSize = Math.max(7, Math.floor(symSize * (maxLabelWidth / measuredSym)));
      ctx.font = `800 ${symSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(symText, x, y + r * 0.04);

    const pctStr = `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
    const pctSize = Math.max(7.5, Math.min(16, Math.round(r * 0.22)));
    ctx.fillStyle = isBull ? '#FEF08A' : '#FFD6E7';
    ctx.font = `700 ${pctSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.fillText(pctStr, x, y + r * 0.40);

    if (r >= 34) {
      const tagSize = Math.max(7, Math.min(10.5, Math.round(r * 0.145)));
      ctx.font = `700 ${tagSize}px "Inter", -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillStyle = strobe > 0.6 ? '#FFFFFF' : isBull ? '#67E8F9' : '#FDA4AF';
      ctx.fillText(chartBackdropMode ? '60M · 1H↗' : '60M ALERT', x, y + r * 0.68);
    }
  } else {
    const iconR = Math.max(4, r * 0.56);
    drawCoinLogoCircle(ctx, x, y, iconR, baseSymbol);
  }

  ctx.restore();
}
