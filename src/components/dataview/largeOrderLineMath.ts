import type { LargeLimitOrderLine } from '../../types/market';

export interface LargeOrderThresholdOption {
  valueUsd: number;
  label: string;
}

export const LARGE_ORDER_THRESHOLD_OPTIONS: readonly LargeOrderThresholdOption[] = [
  { valueUsd: 5_000, label: '5k' },
  { valueUsd: 10_000, label: '10k' },
  { valueUsd: 20_000, label: '20k' },
  { valueUsd: 50_000, label: '50k' },
  { valueUsd: 100_000, label: '100k' },
  { valueUsd: 200_000, label: '200k' },
  { valueUsd: 500_000, label: '500k' },
  { valueUsd: 1_000_000, label: '1m' },
  { valueUsd: 5_000_000, label: '5m' },
  { valueUsd: 10_000_000, label: '10m' },
  { valueUsd: 20_000_000, label: '20m' },
] as const;

export interface LargeOrdersConfig {
  futuresEnabled: boolean;
  futuresMinUsd: number;
  spotEnabled: boolean;
  spotMinUsd: number;
}

export const DEFAULT_LARGE_ORDERS_CONFIG: LargeOrdersConfig = {
  futuresEnabled: true,
  futuresMinUsd: 100_000,
  spotEnabled: true,
  spotMinUsd: 100_000,
};

export function formatThresholdLabel(valueUsd: number): string {
  const match = LARGE_ORDER_THRESHOLD_OPTIONS.find((o) => o.valueUsd === valueUsd);
  if (match) return match.label;
  if (valueUsd >= 1_000_000) return `${Number((valueUsd / 1_000_000).toFixed(1))}m`;
  if (valueUsd >= 1_000) return `${Math.round(valueUsd / 1_000)}k`;
  return `${Math.round(valueUsd)}`;
}

export function formatOrderCompactUsd(usd: number): string {
  if (!Number.isFinite(usd) || usd <= 0) return '$0';
  if (usd >= 1_000_000_000) return `$${(usd / 1_000_000_000).toFixed(2)}B`;
  if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`;
  if (usd >= 1_000) {
    const k = usd / 1_000;
    return k >= 100 ? `$${Math.round(k)}K` : `$${k.toFixed(1)}K`;
  }
  return `$${Math.round(usd)}`;
}

export function formatOrderAge(placedAtMs: number, nowMs = Date.now()): string {
  const sec = Math.max(0, Math.floor((nowMs - placedAtMs) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ${sec % 60}s`;
  const hr = Math.floor(min / 60);
  return `${hr}h ${min % 60}m`;
}

/**
 * Scales line thickness proportionally to order USD size relative to the chosen threshold.
 * Returns between 2.2px (at threshold) and 7.2px (for very large resting walls).
 */
export function computeOrderLineThickness(usd: number, minThresholdUsd: number): number {
  const floor = Math.max(5_000, Number.isFinite(minThresholdUsd) ? minThresholdUsd : 5_000);
  const val = Math.max(floor, Number.isFinite(usd) ? usd : floor);
  const ratio = val / floor;
  // log10(1) = 0 -> 2.4px, log10(10) = 1 -> 4.6px, log10(100) = 2 -> 6.8px
  const thickness = 2.4 + Math.min(2.2, Math.log10(ratio)) * 2.18;
  return Number(Math.max(2.2, Math.min(7.2, thickness)).toFixed(2));
}

function toTimestampMs(rawTime: number): number {
  return rawTime < 1e12 ? rawTime * 1000 : rawTime;
}

/**
 * Computes the horizontal start X coordinate for an order line based on `placedAtMs`
 * so the line begins right at the candle where the limit order was placed and extends
 * to the right edge of the plot.
 */
export function findOrderStartX(params: {
  placedAtMs: number;
  visibleCandleTimes: number[];
  padLeft: number;
  slotW: number;
  plotW: number;
}): number {
  const { placedAtMs, visibleCandleTimes, padLeft, slotW, plotW } = params;
  const plotRight = padLeft + plotW;
  if (visibleCandleTimes.length === 0 || slotW <= 0) {
    return padLeft;
  }

  const timesMs = visibleCandleTimes.map(toTimestampMs);
  const firstMs = timesMs[0];
  const lastMs = timesMs[timesMs.length - 1];
  const stepMs =
    timesMs.length >= 2
      ? Math.max(1_000, timesMs[timesMs.length - 1] - timesMs[timesMs.length - 2])
      : 60_000;

  // Placed before the first visible candle -> start at left edge of chart
  if (placedAtMs <= firstMs) {
    return padLeft;
  }

  // Placed during or after the latest visible candle -> start at the latest candle center
  if (placedAtMs >= lastMs) {
    const frac = Math.min(0.45, Math.max(0, (placedAtMs - lastMs) / stepMs) * 0.45);
    const x = padLeft + (timesMs.length - 1 + 0.5 + frac) * slotW;
    return Math.min(plotRight - 18, Math.max(padLeft, x));
  }

  // Binary / linear search for the candle window containing placedAtMs
  let idx = timesMs.length - 1;
  for (let i = 0; i < timesMs.length; i += 1) {
    const nextMs = i + 1 < timesMs.length ? timesMs[i + 1] : timesMs[i] + stepMs;
    if (placedAtMs >= timesMs[i] && placedAtMs < nextMs) {
      idx = i;
      break;
    }
  }

  const x = padLeft + (idx + 0.5) * slotW;
  return Math.min(plotRight - 18, Math.max(padLeft, x));
}

export interface DrawnOrderLineHitbox {
  order: LargeLimitOrderLine;
  y: number;
  startX: number;
  endX: number;
  thickness: number;
  labelEndX: number;
}

/**
 * Returns the closest resting limit order line under pointer coordinates (x, y),
 * including its right-side size pill so clicking either the line or label inspects it.
 */
export function hitTestOrderLine(
  x: number,
  y: number,
  drawnLines: readonly DrawnOrderLineHitbox[],
  tolerancePx = 9,
): DrawnOrderLineHitbox | null {
  let best: DrawnOrderLineHitbox | null = null;
  let bestDist = Infinity;

  for (const line of drawnLines) {
    if (x < line.startX - 8 || x > line.labelEndX + 4) continue;
    const dist = Math.abs(y - line.y);
    const hitBand = Math.max(tolerancePx, line.thickness / 2 + 5);
    if (dist <= hitBand && dist < bestDist) {
      bestDist = dist;
      best = line;
    }
  }
  return best;
}
