import type { FastMoveAlertBubble, OhlcvCandle } from '../types/market';

export type BubbleFvgTimeframe = '1h' | '1d';
export type BubbleFvgMode = 'pump' | 'dump';
export type BubbleFvgStatus =
  | 'idle'
  | 'monitoring'
  | 'partial-break'
  | 'completed-touch'
  | 'expired-2h';

export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const MIN_FVG_GAP_PCT = 0.02;
const HTF_LOOKBACK_BARS = 180;
const M1_LOOKBACK_BARS = 220;

export interface DetectedValidFvg {
  key: string;
  direction: 'bullish' | 'bearish';
  timeframe: '1m' | '1h' | '1d';
  c0Time: number;
  c1Time: number;
  c2Time: number;
  lowerBoundary: number;
  upperBoundary: number;
  /** Exact horizontal alert line boundary: Bullish FVG = lowerBoundary (c0.high); Bearish FVG = upperBoundary (c0.low) */
  boundaryLinePrice: number;
  gapPct: number;
  provisional: boolean;
}

export interface BubbleFvgTimeframeState {
  tokenKey: string;
  canonicalSymbol: string;
  timeframe: BubbleFvgTimeframe;
  mode: BubbleFvgMode | null;
  status: BubbleFvgStatus;

  /** Target HTF FVG line (Lower Bullish FVG on Pump, Upper Bearish FVG on Dump) */
  coverLineActive: boolean;
  coverLinePrice: number | null;
  coverFvg: DetectedValidFvg | null;

  /** Opposite 1m FVG line (Upper Bearish FVG on Pump, Lower Bullish FVG on Dump) */
  counterLineActive: boolean;
  counterLinePrice: number | null;
  counterFvg: DetectedValidFvg | null;

  /** Prominent blinking COVER AREA text near target HTF FVG boundary */
  coverAreaActive: boolean;

  activatedAtMs: number | null;
  bothActiveSinceMs: number | null;
  lastUpdatedMs: number;
  lastEventReason: string | null;

  dismissedHtfFvgKeys: string[];
  dismissedM1FvgKeys: string[];
  lastCounterBreakCandleTime: number | null;
}

export interface EvaluateBubbleFvgParams {
  tokenKey: string;
  canonicalSymbol: string;
  timeframe: BubbleFvgTimeframe;
  alertBubble: FastMoveAlertBubble | null;
  htfCandles: OhlcvCandle[];
  m1Candles: OhlcvCandle[];
  livePrice: number | null;
  /** Optional explicit intraday/realtime extremes since last evaluation for precise Scenario A/B checks */
  observedLow?: number | null;
  observedHigh?: number | null;
  nowMs: number;
}

export function createIdleBubbleFvgState(
  tokenKey: string,
  canonicalSymbol: string,
  timeframe: BubbleFvgTimeframe,
  nowMs = Date.now(),
  reason: string | null = null,
): BubbleFvgTimeframeState {
  return {
    tokenKey,
    canonicalSymbol,
    timeframe,
    mode: null,
    status: 'idle',
    coverLineActive: false,
    coverLinePrice: null,
    coverFvg: null,
    counterLineActive: false,
    counterLinePrice: null,
    counterFvg: null,
    coverAreaActive: false,
    activatedAtMs: null,
    bothActiveSinceMs: null,
    lastUpdatedMs: nowMs,
    lastEventReason: reason,
    dismissedHtfFvgKeys: [],
    dismissedM1FvgKeys: [],
    lastCounterBreakCandleTime: null,
  };
}

/**
 * Strict 3-candle Bullish FVG detector below current price.
 * Formation rule: Candle 3 Low > Candle 1 High (c2.low > c0.high) with bullish displacement candle c1.
 * Unfilled filter: no subsequent candle j > i has wicked through c0.high (lower boundary).
 */
export function findValidBullishFvgBelowPrice(
  candles: OhlcvCandle[],
  timeframe: '1m' | '1h' | '1d',
  currentPrice: number,
  dismissedKeys?: Set<string>,
  minC1TimeAfterSec?: number,
): DetectedValidFvg | null {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0 || candles.length < 3) {
    return null;
  }

  const lookback = timeframe === '1m' ? M1_LOOKBACK_BARS : HTF_LOOKBACK_BARS;
  const minIdx = Math.max(2, candles.length - lookback);
  const lastIdx = candles.length - 1;

  for (let i = lastIdx; i >= minIdx; i--) {
    const c0 = candles[i - 2];
    const c1 = candles[i - 1];
    const c2 = candles[i];
    if (!c0 || !c1 || !c2 || c1.close <= 0) continue;
    if (minC1TimeAfterSec !== undefined && c1.time <= minC1TimeAfterSec) continue;

    // Strict bullish 3-candle Fair Value Gap + bullish displacement confirmation
    if (!(c2.low > c0.high)) continue;
    if (!(c1.close > c1.open && c1.close > c0.high)) continue;

    const lowerBoundary = c0.high;
    const upperBoundary = c2.low;
    const gapSize = upperBoundary - lowerBoundary;
    const gapPct = (gapSize / c1.close) * 100;
    if (!Number.isFinite(gapPct) || gapPct < MIN_FVG_GAP_PCT) continue;

    // Must be below current price
    if (!(lowerBoundary < currentPrice)) continue;

    const key = `${timeframe}:bullish:${c1.time}`;
    if (dismissedKeys?.has(key)) continue;

    // Confirm gap's lower boundary was NOT already completely mitigated after formation
    let alreadyFilled = false;
    for (let j = i + 1; j < candles.length; j++) {
      if (candles[j].low <= lowerBoundary) {
        alreadyFilled = true;
        break;
      }
    }
    if (alreadyFilled) continue;

    return {
      key,
      direction: 'bullish',
      timeframe,
      c0Time: c0.time,
      c1Time: c1.time,
      c2Time: c2.time,
      lowerBoundary,
      upperBoundary,
      boundaryLinePrice: lowerBoundary,
      gapPct,
      provisional: i === lastIdx,
    };
  }

  return null;
}

/**
 * Strict 3-candle Bearish FVG detector above current price.
 * Formation rule: Candle 3 High < Candle 1 Low (c2.high < c0.low) with bearish displacement candle c1.
 * Unfilled filter: no subsequent candle j > i has wicked through c0.low (upper boundary).
 */
export function findValidBearishFvgAbovePrice(
  candles: OhlcvCandle[],
  timeframe: '1m' | '1h' | '1d',
  currentPrice: number,
  dismissedKeys?: Set<string>,
  minC1TimeAfterSec?: number,
): DetectedValidFvg | null {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0 || candles.length < 3) {
    return null;
  }

  const lookback = timeframe === '1m' ? M1_LOOKBACK_BARS : HTF_LOOKBACK_BARS;
  const minIdx = Math.max(2, candles.length - lookback);
  const lastIdx = candles.length - 1;

  for (let i = lastIdx; i >= minIdx; i--) {
    const c0 = candles[i - 2];
    const c1 = candles[i - 1];
    const c2 = candles[i];
    if (!c0 || !c1 || !c2 || c1.close <= 0) continue;
    if (minC1TimeAfterSec !== undefined && c1.time <= minC1TimeAfterSec) continue;

    // Strict bearish 3-candle Fair Value Gap + bearish displacement confirmation
    if (!(c2.high < c0.low)) continue;
    if (!(c1.close < c1.open && c1.close < c0.low)) continue;

    const lowerBoundary = c2.high;
    const upperBoundary = c0.low;
    const gapSize = upperBoundary - lowerBoundary;
    const gapPct = (gapSize / c1.close) * 100;
    if (!Number.isFinite(gapPct) || gapPct < MIN_FVG_GAP_PCT) continue;

    // Must be above current price
    if (!(upperBoundary > currentPrice)) continue;

    const key = `${timeframe}:bearish:${c1.time}`;
    if (dismissedKeys?.has(key)) continue;

    // Confirm gap's upper boundary was NOT already completely mitigated after formation
    let alreadyFilled = false;
    for (let j = i + 1; j < candles.length; j++) {
      if (candles[j].high >= upperBoundary) {
        alreadyFilled = true;
        break;
      }
    }
    if (alreadyFilled) continue;

    return {
      key,
      direction: 'bearish',
      timeframe,
      c0Time: c0.time,
      c1Time: c1.time,
      c2Time: c2.time,
      lowerBoundary,
      upperBoundary,
      boundaryLinePrice: upperBoundary,
      gapPct,
      provisional: i === lastIdx,
    };
  }

  return null;
}

function appendUniqueDismissed(list: string[], key: string | null | undefined, maxLen = 40): string[] {
  if (!key) return list;
  if (list.includes(key)) return list;
  const next = [...list, key];
  return next.length > maxLen ? next.slice(next.length - maxLen) : next;
}

/**
 * Evaluates and advances the independent state machine for a single (token, timeframe: '1h' | '1d').
 *
 * Strictly enforces:
 * - Zero activation if no active ±15% Crypto Bubble exists for this token.
 * - Pump (> +15%): HTF Bullish FVG lower line below price (COVER AREA) + 1m Bearish FVG upper line above price.
 * - Dump (< -15%): HTF Bearish FVG upper line above price (COVER AREA) + 1m Bullish FVG lower line below price.
 * - Scenario A (touch cover line): removes BOTH lines + COVER AREA.
 * - Scenario B (break opposite 1m line): removes ONLY opposite line; keeps cover line blinking + COVER AREA.
 * - Scenario C (stays strictly between both lines for 2 hours): removes ALL lines + COVER AREA.
 */
export function evaluateBubbleFvgTimeframe(
  prevState: BubbleFvgTimeframeState | null,
  params: EvaluateBubbleFvgParams,
): BubbleFvgTimeframeState {
  const {
    tokenKey,
    canonicalSymbol,
    timeframe,
    alertBubble,
    htfCandles,
    m1Candles,
    livePrice,
    observedLow,
    observedHigh,
    nowMs,
  } = params;

  // Strict Activation Gate: Crypto Bubble (±15%) must be active on the chart screen
  if (!alertBubble) {
    return createIdleBubbleFvgState(
      tokenKey,
      canonicalSymbol,
      timeframe,
      nowMs,
      'Crypto Bubble (±15%) inactive',
    );
  }

  const latestHtfClose =
    htfCandles.length > 0 ? htfCandles[htfCandles.length - 1].close : null;
  const currentPrice =
    livePrice !== null && Number.isFinite(livePrice) && livePrice > 0
      ? livePrice
      : latestHtfClose;

  if (currentPrice === null || !Number.isFinite(currentPrice) || currentPrice <= 0) {
    return (
      prevState ||
      createIdleBubbleFvgState(tokenKey, canonicalSymbol, timeframe, nowMs, 'Waiting for price')
    );
  }

  const desiredMode: BubbleFvgMode =
    alertBubble.direction === 'bullish' ? 'pump' : 'dump';

  // Reset cleanly if first run or mode flipped (e.g. pump turned into dump)
  let state: BubbleFvgTimeframeState =
    !prevState || (prevState.mode !== null && prevState.mode !== desiredMode)
      ? createIdleBubbleFvgState(tokenKey, canonicalSymbol, timeframe, nowMs)
      : { ...prevState };

  state.mode = desiredMode;
  state.lastUpdatedMs = nowMs;

  // Compute true post-activation price extremes (combine live tick with newly-formed 1m bars strictly after activation)
  let evalLow = currentPrice;
  let evalHigh = currentPrice;
  if (observedLow !== undefined && observedLow !== null && Number.isFinite(observedLow) && observedLow > 0) {
    evalLow = Math.min(evalLow, observedLow);
  }
  if (observedHigh !== undefined && observedHigh !== null && Number.isFinite(observedHigh) && observedHigh > 0) {
    evalHigh = Math.max(evalHigh, observedHigh);
  }
  if (state.activatedAtMs !== null && m1Candles.length > 0) {
    const activatedFullMinuteSec = Math.floor(state.activatedAtMs / 1000);
    // Only inspect 1m bars that STARTED strictly after activation so pre-activation wicks never cause false touches
    for (let idx = m1Candles.length - 1; idx >= Math.max(0, m1Candles.length - 180); idx--) {
      const bar = m1Candles[idx];
      if (bar.time > activatedFullMinuteSec) {
        evalLow = Math.min(evalLow, bar.low);
        evalHigh = Math.max(evalHigh, bar.high);
      } else {
        break;
      }
    }
  }

  const latestM1Time =
    m1Candles.length > 0 ? m1Candles[m1Candles.length - 1].time : Math.floor(nowMs / 1000);

  // =========================================================================
  // PHASE 1: Evaluate active line exit / breakout / 2-hour stagnation rules
  // =========================================================================
  if (state.coverLineActive && state.coverLinePrice !== null) {
    const targetPrice = state.coverLinePrice;

    // Scenario A: Price reaches Target Cover Area line -> Remove BOTH lines + COVER AREA
    const reachedCover =
      desiredMode === 'pump' ? evalLow <= targetPrice : evalHigh >= targetPrice;

    if (reachedCover) {
      return {
        ...state,
        status: 'completed-touch',
        coverLineActive: false,
        coverLinePrice: null,
        counterLineActive: false,
        counterLinePrice: null,
        coverAreaActive: false,
        activatedAtMs: null,
        bothActiveSinceMs: null,
        dismissedHtfFvgKeys: appendUniqueDismissed(state.dismissedHtfFvgKeys, state.coverFvg?.key),
        dismissedM1FvgKeys: appendUniqueDismissed(state.dismissedM1FvgKeys, state.counterFvg?.key),
        coverFvg: null,
        counterFvg: null,
        lastCounterBreakCandleTime: null,
        lastEventReason:
          desiredMode === 'pump'
            ? `Scenario A: Price reached ${timeframe.toUpperCase()} Bullish FVG cover line (${targetPrice})`
            : `Scenario A: Price reached ${timeframe.toUpperCase()} Bearish FVG cover line (${targetPrice})`,
      };
    }

    // Scenario B: Price breaks Opposite 1m Counter Line -> Remove ONLY Counter Line; keep Cover Line + COVER AREA
    if (state.counterLineActive && state.counterLinePrice !== null) {
      const brokeCounter =
        desiredMode === 'pump'
          ? evalHigh > state.counterLinePrice
          : evalLow < state.counterLinePrice;

      if (brokeCounter) {
        state = {
          ...state,
          status: 'partial-break',
          counterLineActive: false,
          counterLinePrice: null,
          dismissedM1FvgKeys: appendUniqueDismissed(state.dismissedM1FvgKeys, state.counterFvg?.key),
          counterFvg: null,
          bothActiveSinceMs: null,
          lastCounterBreakCandleTime: Math.max(
            state.counterFvg?.c1Time ?? 0,
            latestM1Time,
          ),
          lastEventReason:
            desiredMode === 'pump'
              ? `Scenario B: Price broke above upper 1m Bearish FVG line; ${timeframe.toUpperCase()} cover area kept blinking`
              : `Scenario B: Price broke below lower 1m Bullish FVG line; ${timeframe.toUpperCase()} cover area kept blinking`,
        };
      }
    }

    // Scenario C: 2-Hour Stagnation Timeout while BOTH upper & lower lines are active
    if (
      state.coverLineActive &&
      state.counterLineActive &&
      state.bothActiveSinceMs !== null &&
      nowMs - state.bothActiveSinceMs >= TWO_HOURS_MS
    ) {
      return {
        ...state,
        status: 'expired-2h',
        coverLineActive: false,
        coverLinePrice: null,
        counterLineActive: false,
        counterLinePrice: null,
        coverAreaActive: false,
        activatedAtMs: null,
        bothActiveSinceMs: null,
        dismissedHtfFvgKeys: appendUniqueDismissed(state.dismissedHtfFvgKeys, state.coverFvg?.key),
        dismissedM1FvgKeys: appendUniqueDismissed(state.dismissedM1FvgKeys, state.counterFvg?.key),
        coverFvg: null,
        counterFvg: null,
        lastCounterBreakCandleTime: null,
        lastEventReason: `Scenario C: Price stayed between both ${timeframe.toUpperCase()} alert lines for 2 hours — all lines removed`,
      };
    }
  }

  // =========================================================================
  // PHASE 2: Detect valid HTF (1H / 1D) FVG if not already holding an active line
  // =========================================================================
  if (!state.coverLineActive && htfCandles.length >= 3) {
    const dismissedHtf = new Set(state.dismissedHtfFvgKeys);
    const htfMatch =
      desiredMode === 'pump'
        ? findValidBullishFvgBelowPrice(htfCandles, timeframe, currentPrice, dismissedHtf)
        : findValidBearishFvgAbovePrice(htfCandles, timeframe, currentPrice, dismissedHtf);

    if (htfMatch) {
      state = {
        ...state,
        status: 'monitoring',
        coverLineActive: true,
        coverLinePrice: htfMatch.boundaryLinePrice,
        coverFvg: htfMatch,
        coverAreaActive: true,
        activatedAtMs: nowMs,
        lastCounterBreakCandleTime: null,
        lastEventReason:
          desiredMode === 'pump'
            ? `Detected ${timeframe.toUpperCase()} Bullish FVG lower line below price`
            : `Detected ${timeframe.toUpperCase()} Bearish FVG upper line above price`,
      };
    }
  }

  // =========================================================================
  // PHASE 3: Detect valid 1-Minute Opposite FVG while HTF Cover Setup is active
  // =========================================================================
  if (
    state.coverLineActive &&
    state.coverLinePrice !== null &&
    !state.counterLineActive &&
    m1Candles.length >= 3
  ) {
    const dismissedM1 = new Set(state.dismissedM1FvgKeys);
    const minBreakTimeSec = state.lastCounterBreakCandleTime ?? undefined;
    const m1Match =
      desiredMode === 'pump'
        ? findValidBearishFvgAbovePrice(m1Candles, '1m', currentPrice, dismissedM1, minBreakTimeSec)
        : findValidBullishFvgBelowPrice(m1Candles, '1m', currentPrice, dismissedM1, minBreakTimeSec);

    if (m1Match) {
      const validOppositeGeometry =
        desiredMode === 'pump'
          ? m1Match.boundaryLinePrice > state.coverLinePrice
          : m1Match.boundaryLinePrice < state.coverLinePrice;

      if (validOppositeGeometry) {
        state = {
          ...state,
          status: 'monitoring',
          counterLineActive: true,
          counterLinePrice: m1Match.boundaryLinePrice,
          counterFvg: m1Match,
          bothActiveSinceMs: nowMs,
          lastEventReason:
            desiredMode === 'pump'
              ? `1m Bearish FVG upper line active with ${timeframe.toUpperCase()} Bullish FVG cover area`
              : `1m Bullish FVG lower line active with ${timeframe.toUpperCase()} Bearish FVG cover area`,
        };
      }
    }
  }

  return state;
}
