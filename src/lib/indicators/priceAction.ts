import type { OhlcvCandle } from '../../types/market';
import type {
  PriceActionConfig,
  PriceActionMarker,
  StructureEvent,
  SwingPoint,
  TrendPivotNode,
} from '../../types/indicators';
import { detectConfirmedSwings } from './liquidity';

export interface PriceActionResult {
  swings: SwingPoint[];
  markers: PriceActionMarker[];
  structures: StructureEvent[];
  trendPivots: TrendPivotNode[];
  trendEma: Array<number | null>;
  currentTrend: 'bullish' | 'bearish' | 'ranging';
}

export function calculatePriceAction(
  candles: OhlcvCandle[],
  config: PriceActionConfig,
): PriceActionResult {
  if (!config.enabled || candles.length < 5) {
    return {
      swings: [],
      markers: [],
      structures: [],
      trendPivots: [],
      trendEma: [],
      currentTrend: 'ranging',
    };
  }

  const lastIdx = candles.length - 1;
  const swings = detectConfirmedSwings(candles, config.swingLength);
  const markers: PriceActionMarker[] = [];
  const structures: StructureEvent[] = [];

  // Build chronological HH/HL/LH/LL trend pivots from confirmed non-repainting swings
  const sortedSwings = [...swings].sort((a, b) => a.index - b.index);
  const trendPivots: TrendPivotNode[] = [];
  let prevHigh: SwingPoint | null = null;
  let prevLow: SwingPoint | null = null;

  for (const sw of sortedSwings) {
    if (sw.kind === 'high') {
      const tag: TrendPivotNode['structureTag'] =
        prevHigh === null ? 'H' : sw.price > prevHigh.price ? 'HH' : 'LH';
      trendPivots.push({
        index: sw.index,
        time: sw.time,
        price: sw.price,
        kind: 'high',
        structureTag: tag,
        trendDirection: tag === 'HH' ? 'bullish' : tag === 'LH' ? 'bearish' : 'neutral',
      });
      prevHigh = sw;
    } else {
      const tag: TrendPivotNode['structureTag'] =
        prevLow === null ? 'L' : sw.price > prevLow.price ? 'HL' : 'LL';
      trendPivots.push({
        index: sw.index,
        time: sw.time,
        price: sw.price,
        kind: 'low',
        structureTag: tag,
        trendDirection: tag === 'HL' ? 'bullish' : tag === 'LL' ? 'bearish' : 'neutral',
      });
      prevLow = sw;
    }
  }

  // Smooth 20-EMA Trend Ribbon from real closes
  const period = 20;
  const k = 2 / (period + 1);
  let prevEma: number | null = null;
  const trendEma: Array<number | null> = candles.map((c, idx) => {
    if (idx < period - 1) return null;
    if (prevEma === null) {
      let sum = 0;
      for (let j = idx - period + 1; j <= idx; j++) sum += candles[j].close;
      prevEma = sum / period;
      return prevEma;
    }
    prevEma = c.close * k + prevEma * (1 - k);
    return prevEma;
  });

  // 1. Candlestick Patterns & Structural Breakouts / Breakdowns
  if (config.showPatterns) {
    const sens = Math.max(0.5, Math.min(2.0, config.engulfingSensitivity));
    const pinRatio = Math.max(1.2, Math.min(5.0, config.pinWickRatio));

    for (let i = 1; i < candles.length; i++) {
      const prev = candles[i - 1];
      const curr = candles[i];
      const isProvisional = i === lastIdx;
      if (isProvisional && !config.showProvisional) continue;

      const prevBody = Math.abs(prev.close - prev.open);
      const currBody = Math.abs(curr.close - curr.open);
      const totalRange = Math.max(1e-12, curr.high - curr.low);
      const upperWick = curr.high - Math.max(curr.open, curr.close);
      const lowerWick = Math.min(curr.open, curr.close) - curr.low;

      const currBull = curr.close > curr.open;
      const currBear = curr.close < curr.open;
      const prevBull = prev.close > prev.open;
      const prevBear = prev.close < prev.open;

      if (
        prevBear &&
        currBull &&
        curr.open <= prev.close * (1 + 0.0005 * (2 - sens)) &&
        curr.close >= prev.open &&
        currBody >= prevBody * (0.95 / sens)
      ) {
        markers.push({
          id: `pa-be-${curr.time}`,
          index: i,
          time: curr.time,
          price: curr.low,
          direction: 'bullish',
          kind: 'bull-engulfing',
          shortLabel: isProvisional ? 'BE*' : 'BE',
          fullLabel: isProvisional ? 'Bullish Engulfing [PROVISIONAL]' : 'Bullish Engulfing',
          provisional: isProvisional,
        });
      } else if (
        prevBull &&
        currBear &&
        curr.open >= prev.close * (1 - 0.0005 * (2 - sens)) &&
        curr.close <= prev.open &&
        currBody >= prevBody * (0.95 / sens)
      ) {
        markers.push({
          id: `pa-se-${curr.time}`,
          index: i,
          time: curr.time,
          price: curr.high,
          direction: 'bearish',
          kind: 'bear-engulfing',
          shortLabel: isProvisional ? 'SE*' : 'SE',
          fullLabel: isProvisional ? 'Bearish Engulfing [PROVISIONAL]' : 'Bearish Engulfing',
          provisional: isProvisional,
        });
      }

      const minBodyFloor = totalRange * 0.05;
      const effBody = Math.max(currBody, minBodyFloor);
      if (
        lowerWick >= effBody * pinRatio &&
        upperWick <= totalRange * 0.25 &&
        lowerWick >= totalRange * 0.52
      ) {
        markers.push({
          id: `pa-bpin-${curr.time}`,
          index: i,
          time: curr.time,
          price: curr.low,
          direction: 'bullish',
          kind: 'bull-pin',
          shortLabel: isProvisional ? 'PIN*' : 'PIN',
          fullLabel: isProvisional ? 'Bullish Rejection Pin [PROVISIONAL]' : 'Bullish Rejection Pin',
          provisional: isProvisional,
        });
      } else if (
        upperWick >= effBody * pinRatio &&
        lowerWick <= totalRange * 0.25 &&
        upperWick >= totalRange * 0.52
      ) {
        markers.push({
          id: `pa-spin-${curr.time}`,
          index: i,
          time: curr.time,
          price: curr.high,
          direction: 'bearish',
          kind: 'bear-pin',
          shortLabel: isProvisional ? 'PIN*' : 'PIN',
          fullLabel: isProvisional ? 'Bearish Rejection Pin [PROVISIONAL]' : 'Bearish Rejection Pin',
          provisional: isProvisional,
        });
      }

      if (curr.high > prev.high && curr.low < prev.low) {
        markers.push({
          id: `pa-ob-${curr.time}`,
          index: i,
          time: curr.time,
          price: currBull ? curr.low : curr.high,
          direction: currBull ? 'bullish' : 'bearish',
          kind: 'outside-bar',
          shortLabel: isProvisional ? 'OB*' : 'OB',
          fullLabel: isProvisional ? 'Outside Bar [PROVISIONAL]' : 'Outside Bar',
          provisional: isProvisional,
        });
      } else if (curr.high <= prev.high && curr.low >= prev.low && i > 2) {
        const prevWasInside = prev.high <= candles[i - 2].high && prev.low >= candles[i - 2].low;
        if (!prevWasInside) {
          markers.push({
            id: `pa-ib-${curr.time}`,
            index: i,
            time: curr.time,
            price: curr.high,
            direction: 'neutral',
            kind: 'inside-bar',
            shortLabel: isProvisional ? 'IB*' : 'IB',
            fullLabel: isProvisional ? 'Inside Bar [PROVISIONAL]' : 'Inside Bar',
            provisional: isProvisional,
          });
        }
      }
    }
  }

  // 2. Strictly Non-Repainting Market Structure (BOS / CHOCH) & Trend Determination
  let closedTrend: 'bullish' | 'bearish' | 'ranging' = 'ranging';
  if ((config.showStructure || config.showTrendVisualization) && swings.length >= 2) {
    const confirmDelay = Math.max(2, Math.round(config.swingLength));
    let activeSwingHigh: SwingPoint | null = null;
    let activeSwingLow: SwingPoint | null = null;
    let trend: 'bullish' | 'bearish' | null = null;
    let brokenHighIdx = -1;
    let brokenLowIdx = -1;

    const swingsByConfirmBar = new Map<number, SwingPoint[]>();
    for (const sw of swings) {
      const confIdx = sw.index + confirmDelay;
      const arr = swingsByConfirmBar.get(confIdx) || [];
      arr.push(sw);
      swingsByConfirmBar.set(confIdx, arr);
    }

    for (let i = 0; i < candles.length; i++) {
      const newlyConfirmed = swingsByConfirmBar.get(i);
      if (newlyConfirmed) {
        for (const sw of newlyConfirmed) {
          if (sw.kind === 'high') activeSwingHigh = sw;
          else activeSwingLow = sw;
        }
      }

      const bar = candles[i];
      const isProvisional = i === lastIdx;
      if (!isProvisional && trend) {
        closedTrend = trend;
      }
      if (isProvisional && !config.showProvisional) continue;

      if (activeSwingHigh && activeSwingHigh.index !== brokenHighIdx && bar.close > activeSwingHigh.price) {
        const kind: StructureEvent['kind'] = trend === 'bearish' ? 'CHOCH' : 'BOS';
        if (config.showStructure) {
          structures.push({
            id: `st-${kind}-${activeSwingHigh.time}-${bar.time}`,
            kind,
            direction: 'bullish',
            fromIndex: activeSwingHigh.index,
            toIndex: i,
            price: activeSwingHigh.price,
            label: isProvisional ? `${kind} [LIVE]` : kind,
            provisional: isProvisional,
          });
        }
        if (config.showPatterns) {
          markers.push({
            id: `pa-bo-${bar.time}`,
            index: i,
            time: bar.time,
            price: bar.low,
            direction: 'bullish',
            kind: 'breakout',
            shortLabel: isProvisional ? 'BO*' : 'BO',
            fullLabel: isProvisional ? 'Structure Breakout [PROVISIONAL]' : 'Structure Breakout',
            provisional: isProvisional,
          });
        }
        brokenHighIdx = activeSwingHigh.index;
        trend = 'bullish';
        if (!isProvisional) closedTrend = 'bullish';
      }

      if (activeSwingLow && activeSwingLow.index !== brokenLowIdx && bar.close < activeSwingLow.price) {
        const kind: StructureEvent['kind'] = trend === 'bullish' ? 'CHOCH' : 'BOS';
        if (config.showStructure) {
          structures.push({
            id: `st-${kind}-${activeSwingLow.time}-${bar.time}`,
            kind,
            direction: 'bearish',
            fromIndex: activeSwingLow.index,
            toIndex: i,
            price: activeSwingLow.price,
            label: isProvisional ? `${kind} [LIVE]` : kind,
            provisional: isProvisional,
          });
        }
        if (config.showPatterns) {
          markers.push({
            id: `pa-bd-${bar.time}`,
            index: i,
            time: bar.time,
            price: bar.high,
            direction: 'bearish',
            kind: 'breakdown',
            shortLabel: isProvisional ? 'BD*' : 'BD',
            fullLabel: isProvisional ? 'Structure Breakdown [PROVISIONAL]' : 'Structure Breakdown',
            provisional: isProvisional,
          });
        }
        brokenLowIdx = activeSwingLow.index;
        trend = 'bearish';
        if (!isProvisional) closedTrend = 'bearish';
      }
    }
  }

  // Fallback to latest HH/HL/LH/LL bias if no full BOS occurred in window yet
  if (closedTrend === 'ranging' && trendPivots.length >= 2) {
    const lastTwo = trendPivots.slice(-2);
    if (lastTwo.every((p) => p.structureTag === 'HH' || p.structureTag === 'HL')) {
      closedTrend = 'bullish';
    } else if (lastTwo.every((p) => p.structureTag === 'LH' || p.structureTag === 'LL')) {
      closedTrend = 'bearish';
    }
  }

  const closedMarkers = markers.filter((m) => !m.provisional).slice(-140);
  const provisionalMarkers = markers.filter((m) => m.provisional);
  const closedStructures = structures.filter((s) => !s.provisional).slice(-28);
  const provisionalStructures = structures.filter((s) => s.provisional);

  return {
    swings,
    markers: [...closedMarkers, ...provisionalMarkers],
    structures: [...closedStructures, ...provisionalStructures],
    trendPivots: trendPivots.slice(-30),
    trendEma,
    currentTrend: closedTrend,
  };
}
