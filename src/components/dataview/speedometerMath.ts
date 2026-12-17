/**
 * Pure speedometer dial angle & formatting helpers for the 3 Data View gauges.
 * Needle angle convention: -90° = far left (Bearish/Short/Sell), 0° = top center (Neutral), +90° = far right (Bullish/Long/Buy).
 */

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Convert 1-hour percentage price change to speedometer needle angle (-90° to +90°).
 * Default full-scale deflection is ±15% (matching the 15% fast-move threshold).
 */
export function change1hPctToAngle(pct: number | null | undefined, maxAbsPct = 15): number {
  if (pct === null || pct === undefined || !Number.isFinite(pct) || maxAbsPct <= 0) {
    return 0;
  }
  const normalized = clamp(pct / maxAbsPct, -1, 1);
  return Number((normalized * 90).toFixed(2));
}

/**
 * Convert a Long/Buy percentage (0..100, where 50 is balanced) to speedometer needle angle (-90° to +90°).
 * Uses a ±35% full-scale deflection around 50% (15%..85% maps to -90°..+90°) so real order book
 * imbalances deflect the needle clearly and responsively.
 */
export function balancePctToAngle(longBuyPct: number | null | undefined, halfSpanPct = 35): number {
  if (
    longBuyPct === null ||
    longBuyPct === undefined ||
    !Number.isFinite(longBuyPct) ||
    halfSpanPct <= 0
  ) {
    return 0;
  }
  const deltaFromCenter = longBuyPct - 50;
  const normalized = clamp(deltaFromCenter / halfSpanPct, -1, 1);
  return Number((normalized * 90).toFixed(2));
}

export function formatCompactWallUsd(usd: number | null | undefined): string {
  if (usd === null || usd === undefined || !Number.isFinite(usd) || usd <= 0) return '$0';
  if (usd >= 1_000_000_000) return `$${(usd / 1_000_000_000).toFixed(2)}B`;
  if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`;
  if (usd >= 1_000) return `$${(usd / 1_000).toFixed(1)}K`;
  return `$${usd.toFixed(0)}`;
}

export function formatRemainingMinutes(remainingMs: number): string {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return '0m';
  const mins = Math.max(1, Math.ceil(remainingMs / 60_000));
  return `${mins}m`;
}
