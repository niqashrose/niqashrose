import type { OhlcvCandle } from '../../types/market';
import type { VSABarResult, VSAConfig, VSASignalKind } from '../../types/indicators';

export function calculateVSA(
  candles: OhlcvCandle[],
  config: VSAConfig,
): VSABarResult[] {
  if (!config.enabled || candles.length === 0) return [];

  const lookback = Math.max(5, Math.min(100, Math.round(config.lookback)));
  const lastIdx = candles.length - 1;
  const results: VSABarResult[] = [];
  const emaAlpha = 2 / (Math.max(4, Math.round(lookback / 2)) + 1);
  let prevVolEma: number | null = null;

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const spread = Math.max(0, c.high - c.low);
    const closePos = spread > 0 ? (c.close - c.low) / spread : c.close >= c.open ? 0.75 : 0.25;
    const isUp = c.close >= c.open;

    // Baseline rolling SMA from preceding `lookback` closed bars (non-repainting)
    const start = Math.max(0, i - lookback);
    const count = i - start;

    let avgVol = c.volume;
    let avgSpread = spread;
    if (count > 0) {
      let volSum = 0;
      let spreadSum = 0;
      for (let j = start; j < i; j++) {
        volSum += candles[j].volume;
        spreadSum += Math.max(0, candles[j].high - candles[j].low);
      }
      avgVol = volSum / count;
      avgSpread = spreadSum / count;
    }

    const relativeVolume = avgVol > 0 ? c.volume / avgVol : 1;
    const volumeTrendEma: number =
      prevVolEma === null ? c.volume : c.volume * emaAlpha + prevVolEma * (1 - emaAlpha);
    prevVolEma = volumeTrendEma;

    // Estimate buying vs selling pressure inside the candle from close location & direction
    const rawBuyRatio = Math.min(0.95, Math.max(0.05, closePos * 0.75 + (isUp ? 0.2 : 0.05)));
    const buyingPressurePct = Math.round(rawBuyRatio * 100);
    const netVolumeDelta = (rawBuyRatio * 2 - 1) * c.volume;

    // Determine volume pressure trend by comparing recent bars vs prior window
    const prevDelta = i >= 1 ? results[i - 1].netVolumeDelta : 0;
    let volumePressureTrend: VSABarResult['volumePressureTrend'] = 'balanced';
    if (netVolumeDelta > 0) {
      volumePressureTrend =
        netVolumeDelta >= Math.max(0, prevDelta) ? 'increasing-buy' : 'decreasing-buy';
    } else if (netVolumeDelta < 0) {
      volumePressureTrend =
        Math.abs(netVolumeDelta) >= Math.abs(Math.min(0, prevDelta))
          ? 'increasing-sell'
          : 'decreasing-sell';
    }

    const strengthTier: VSABarResult['strengthTier'] =
      relativeVolume >= config.highVolMultiplier * 1.45
        ? 'extreme'
        : relativeVolume >= config.highVolMultiplier
          ? 'high'
          : relativeVolume <= config.lowVolMultiplier
            ? 'low'
            : 'moderate';

    const supportsMove =
      relativeVolume >= 0.9 &&
      ((isUp && buyingPressurePct >= 52) || (!isUp && buyingPressurePct <= 48));

    let signal: VSASignalKind = 'normal';
    let label = 'Normal Exchange Volume';
    let sentiment: VSABarResult['sentiment'] = 'neutral';

    if (i >= lookback && avgVol > 0 && avgSpread > 0) {
      const spreadRatio = spread / avgSpread;

      const isUltraHighVol = relativeVolume >= config.highVolMultiplier * 1.45;
      const isHighVol = relativeVolume >= config.highVolMultiplier;
      const isLowVol = relativeVolume <= config.lowVolMultiplier;
      const isWideSpread = spreadRatio >= config.wideSpreadMultiplier;
      const isNarrowSpread = spreadRatio <= config.narrowSpreadMultiplier;

      if (isUltraHighVol && isWideSpread) {
        signal = 'climactic-volume';
        label = 'Potential Climactic Volume';
        sentiment = 'warning';
      } else if (isHighVol && isNarrowSpread && !isUp && closePos >= 0.45) {
        signal = 'stopping-volume';
        label = 'Potential Stopping Volume';
        sentiment = 'bullish';
      } else if (isHighVol && isNarrowSpread) {
        signal = 'absorption';
        label = isUp ? 'Potential Supply Absorption' : 'Potential Demand Absorption';
        sentiment = 'warning';
      } else if (isHighVol && isUp && closePos >= 0.65) {
        signal = 'buying-pressure';
        label = 'Potential Buying Pressure';
        sentiment = 'bullish';
      } else if (isHighVol && !isUp && closePos <= 0.35) {
        signal = 'selling-pressure';
        label = 'Potential Selling Pressure';
        sentiment = 'bearish';
      } else if (isLowVol && isNarrowSpread && isUp && closePos < 0.55) {
        signal = 'no-demand';
        label = 'Potential No Demand';
        sentiment = 'bearish';
      } else if (isLowVol && isNarrowSpread && !isUp && closePos > 0.45) {
        signal = 'no-supply';
        label = 'Potential No Supply';
        sentiment = 'bullish';
      }
    }

    results.push({
      index: i,
      time: c.time,
      volume: c.volume,
      avgVolume: avgVol,
      volumeTrendEma,
      relativeVolume,
      spread,
      avgSpread,
      closePos,
      buyingPressurePct,
      netVolumeDelta,
      volumePressureTrend,
      strengthTier,
      supportsMove,
      signal,
      label,
      sentiment,
      provisional: i === lastIdx,
    });
  }

  return results;
}
