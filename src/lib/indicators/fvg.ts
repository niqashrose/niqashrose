import type { KlineInterval, OhlcvCandle } from '../../types/market';
import type { FVGConfig, FVGZone } from '../../types/indicators';

export function calculateFVG(
  candles: OhlcvCandle[],
  timeframe: KlineInterval,
  config: FVGConfig,
): FVGZone[] {
  if (!config.enabled || candles.length < 3) return [];

  const zones: FVGZone[] = [];
  const lastIdx = candles.length - 1;
  const minGapPct = Math.max(0, config.minGapPct);

  for (let i = 2; i < candles.length; i++) {
    const c0 = candles[i - 2];
    const c1 = candles[i - 1];
    const c2 = candles[i];
    if (!c0 || !c1 || !c2 || c1.close <= 0) continue;

    let direction: 'bullish' | 'bearish' | null = null;
    let top = 0;
    let bottom = 0;

    if (c2.low > c0.high) {
      direction = 'bullish';
      bottom = c0.high;
      top = c2.low;
    } else if (c2.high < c0.low) {
      direction = 'bearish';
      bottom = c2.high;
      top = c0.low;
    }

    if (!direction) continue;
    const gapSize = top - bottom;
    if (gapSize <= 0) continue;

    const gapPct = (gapSize / c1.close) * 100;
    if (gapPct < minGapPct) continue;

    let status: FVGZone['status'] = 'fresh';
    let fillPct = 0;
    let endIndex = lastIdx;
    let remainingTop = top;
    let remainingBottom = bottom;

    if (direction === 'bullish') {
      let minLow = top;
      for (let j = i + 1; j < candles.length; j++) {
        const bar = candles[j];
        if (bar.low < minLow) {
          minLow = bar.low;
        }
        if (minLow <= bottom) {
          status = 'filled';
          fillPct = 100;
          endIndex = j;
          remainingTop = bottom;
          break;
        }
      }
      if (status !== 'filled' && minLow < top) {
        status = 'partial';
        remainingTop = Math.max(bottom, Math.min(top, minLow));
        fillPct = Math.min(99.9, Math.max(0, ((top - remainingTop) / gapSize) * 100));
      }
    } else {
      let maxHigh = bottom;
      for (let j = i + 1; j < candles.length; j++) {
        const bar = candles[j];
        if (bar.high > maxHigh) {
          maxHigh = bar.high;
        }
        if (maxHigh >= top) {
          status = 'filled';
          fillPct = 100;
          endIndex = j;
          remainingBottom = top;
          break;
        }
      }
      if (status !== 'filled' && maxHigh > bottom) {
        status = 'partial';
        remainingBottom = Math.min(top, Math.max(bottom, maxHigh));
        fillPct = Math.min(99.9, Math.max(0, ((remainingBottom - bottom) / gapSize) * 100));
      }
    }

    if (config.onlyUnfilled && status === 'filled') {
      continue;
    }

    zones.push({
      id: `fvg-${direction}-${c1.time}`,
      direction,
      startIndex: i - 2,
      endIndex,
      startTime: c1.time,
      top,
      bottom,
      remainingTop,
      remainingBottom,
      gapPct,
      status,
      fillPct,
      timeframe,
      provisional: i === lastIdx,
    });
  }

  return zones;
}
