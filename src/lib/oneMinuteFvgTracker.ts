import type { OhlcvCandle } from '../types/market';

export interface ActiveOneMinuteFvgLine {
  key: string;
  direction: 'bullish' | 'bearish';
  /** Exact horizontal level: lower side (c0.high) for Bullish, upper side (c0.low) for Bearish */
  price: number;
  lowerBoundary: number;
  upperBoundary: number;
  /** Exact candle timestamp (seconds) where the 3-candle FVG begins (c0.time) */
  startTimeSec: number;
  c1TimeSec: number;
  c2TimeSec: number;
  provisional: boolean;
}

const MIN_M1_FVG_GAP_PCT = 0.005;
const M1_SCAN_LOOKBACK = 180;

/**
 * Merges real-time live tick price onto 1-minute candles without mutating input array.
 */
export function mergeLivePriceWithM1Candles(
  candles: OhlcvCandle[],
  livePrice: number | null,
  nowMs = Date.now(),
): OhlcvCandle[] {
  if (candles.length === 0) return candles;
  if (livePrice === null || !Number.isFinite(livePrice) || livePrice <= 0) {
    return candles;
  }

  const next = candles.slice();
  const last = next[next.length - 1];
  const curMinuteSec = Math.floor(nowMs / 60_000) * 60;

  if (curMinuteSec <= last.time) {
    next[next.length - 1] = {
      ...last,
      high: Math.max(last.high, livePrice),
      low: Math.min(last.low, livePrice),
      close: livePrice,
    };
  } else {
    const prevClose = last.close > 0 ? last.close : livePrice;
    next.push({
      time: curMinuteSec,
      open: prevClose,
      high: Math.max(prevClose, livePrice),
      low: Math.min(prevClose, livePrice),
      close: livePrice,
      volume: 0,
    });
  }

  return next;
}

/**
 * Evaluates real-time 1-minute Bullish & Bearish Fair Value Gaps chronologically.
 *
 * Rules:
 * - Bullish FVG: c2.low > c0.high with bullish displacement candle c1 -> active GREEN line at lower side (c0.high).
 *   Removed when broken (subsequent low <= c0.high) OR when a new Bearish FVG forms on 1m.
 * - Bearish FVG: c2.high < c0.low with bearish displacement candle c1 -> active RED line at upper side (c0.low).
 *   Removed when broken (subsequent high >= c0.low) OR when a new Bullish FVG forms on 1m.
 */
export function evaluateActiveOneMinuteFvg(
  candles: OhlcvCandle[],
  livePrice: number | null = null,
  nowMs = Date.now(),
): ActiveOneMinuteFvgLine | null {
  const merged = mergeLivePriceWithM1Candles(candles, livePrice, nowMs);
  if (merged.length < 3) return null;

  const startIdx = Math.max(0, merged.length - M1_SCAN_LOOKBACK);
  const lastIdx = merged.length - 1;

  let active: ActiveOneMinuteFvgLine | null = null;
  let activeEndIdx = -1;

  for (let i = startIdx; i < merged.length; i++) {
    const bar = merged[i];

    // 1. Check if an active 1m FVG was broken by this subsequent candle
    if (active && i > activeEndIdx) {
      if (active.direction === 'bullish' && bar.low <= active.price) {
        active = null;
      } else if (active.direction === 'bearish' && bar.high >= active.price) {
        active = null;
      }
    }

    // 2. Check if [c0, c1, c2] at index i forms a valid 1-minute Bullish or Bearish FVG
    if (i - startIdx >= 2 && i >= 2) {
      const c0 = merged[i - 2];
      const c1 = merged[i - 1];
      const c2 = bar;
      if (!c0 || !c1 || !c2 || c1.close <= 0) continue;

      if (c2.low > c0.high && c1.close > c1.open && c1.close > c0.high) {
        const gapPct = ((c2.low - c0.high) / c1.close) * 100;
        if (Number.isFinite(gapPct) && gapPct >= MIN_M1_FVG_GAP_PCT) {
          active = {
            key: `1m:bullish:${c1.time}`,
            direction: 'bullish',
            price: c0.high,
            lowerBoundary: c0.high,
            upperBoundary: c2.low,
            startTimeSec: c0.time,
            c1TimeSec: c1.time,
            c2TimeSec: c2.time,
            provisional: i === lastIdx,
          };
          activeEndIdx = i;
        }
      } else if (c2.high < c0.low && c1.close < c1.open && c1.close < c0.low) {
        const gapPct = ((c0.low - c2.high) / c1.close) * 100;
        if (Number.isFinite(gapPct) && gapPct >= MIN_M1_FVG_GAP_PCT) {
          active = {
            key: `1m:bearish:${c1.time}`,
            direction: 'bearish',
            price: c0.low,
            lowerBoundary: c2.high,
            upperBoundary: c0.low,
            startTimeSec: c0.time,
            c1TimeSec: c1.time,
            c2TimeSec: c2.time,
            provisional: i === lastIdx,
          };
          activeEndIdx = i;
        }
      }
    }
  }

  return active;
}
