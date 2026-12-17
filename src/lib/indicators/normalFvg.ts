import type { KlineInterval, OhlcvCandle } from '../../types/market';
import type { NormalFVGConfig, NormalFVGZone } from '../../types/indicators';

export function calculateNormalFVG(
  candles: OhlcvCandle[],
  timeframe: KlineInterval,
  config: NormalFVGConfig,
): NormalFVGZone[] {
  if (!config.enabled || candles.length < 3) return [];
  if (!config.enableHighBreak && !config.enableLowBreak) return [];

  const zones: NormalFVGZone[] = [];
  const lastIdx = candles.length - 1;
  const minGapPct = Math.max(0, config.minGapPct);

  for (let i = 2; i < candles.length; i++) {
    const c0 = candles[i - 2];
    const c1 = candles[i - 1];
    const c2 = candles[i];
    if (!c0 || !c1 || !c2 || c1.close <= 0) continue;

    // Mode 1: High Break FVG (bullish) -> candle breaks previous candle's high AND 3-candle bullish FVG is confirmed
    const highBreakDetected =
      config.enableHighBreak &&
      c1.high > c0.high &&
      (c1.close > c0.high || c2.high > c1.high) &&
      c2.low > c0.high;

    // Mode 2: Low Break FVG (bearish) -> candle breaks previous candle's low AND 3-candle bearish FVG is confirmed
    const lowBreakDetected =
      config.enableLowBreak &&
      c1.low < c0.low &&
      (c1.close < c0.low || c2.low < c1.low) &&
      c2.high < c0.low;

    if (highBreakDetected) {
      const bottom = c0.high;
      const top = c2.low;
      const gapSize = top - bottom;
      const gapPct = (gapSize / c1.close) * 100;
      if (gapSize > 0 && gapPct >= minGapPct) {
        let status: NormalFVGZone['status'] = 'fresh';
        let fillPct = 0;
        let endIndex = lastIdx;
        let minLow = top;
        let remainingTop = top;
        const remainingBottom = bottom;

        for (let j = i + 1; j < candles.length; j++) {
          const bar = candles[j];
          if (bar.low < minLow) minLow = bar.low;
          if (minLow <= bottom) {
            status = bar.close < bottom ? 'invalidated' : 'filled';
            fillPct = 100;
            endIndex = j;
            remainingTop = bottom;
            break;
          }
        }

        if (status === 'fresh' && minLow < top) {
          status = 'partial';
          remainingTop = Math.max(bottom, Math.min(top, minLow));
          fillPct = Math.min(99.9, Math.max(0, ((top - remainingTop) / gapSize) * 100));
        }

        if (!config.onlyUnfilled || status === 'fresh' || status === 'partial') {
          zones.push({
            id: `nfvg-hb-${c1.time}`,
            mode: 'high-break',
            direction: 'bullish',
            startIndex: i - 2,
            endIndex,
            startTime: c1.time,
            top,
            bottom,
            remainingTop,
            remainingBottom,
            breakLevel: c0.high,
            gapPct,
            status,
            fillPct,
            timeframe,
            provisional: i === lastIdx,
          });
        }
      }
    }

    if (lowBreakDetected) {
      const bottom = c2.high;
      const top = c0.low;
      const gapSize = top - bottom;
      const gapPct = (gapSize / c1.close) * 100;
      if (gapSize > 0 && gapPct >= minGapPct) {
        let status: NormalFVGZone['status'] = 'fresh';
        let fillPct = 0;
        let endIndex = lastIdx;
        let maxHigh = bottom;
        const remainingTop = top;
        let remainingBottom = bottom;

        for (let j = i + 1; j < candles.length; j++) {
          const bar = candles[j];
          if (bar.high > maxHigh) maxHigh = bar.high;
          if (maxHigh >= top) {
            status = bar.close > top ? 'invalidated' : 'filled';
            fillPct = 100;
            endIndex = j;
            remainingBottom = top;
            break;
          }
        }

        if (status === 'fresh' && maxHigh > bottom) {
          status = 'partial';
          remainingBottom = Math.min(top, Math.max(bottom, maxHigh));
          fillPct = Math.min(99.9, Math.max(0, ((remainingBottom - bottom) / gapSize) * 100));
        }

        if (!config.onlyUnfilled || status === 'fresh' || status === 'partial') {
          zones.push({
            id: `nfvg-lb-${c1.time}`,
            mode: 'low-break',
            direction: 'bearish',
            startIndex: i - 2,
            endIndex,
            startTime: c1.time,
            top,
            bottom,
            remainingTop,
            remainingBottom,
            breakLevel: c0.low,
            gapPct,
            status,
            fillPct,
            timeframe,
            provisional: i === lastIdx,
          });
        }
      }
    }
  }

  return zones;
}
