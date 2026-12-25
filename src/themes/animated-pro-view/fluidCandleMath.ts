export interface FluidCandleSpec {
  /** Normalized UV X offset from center point (in aspect-unscaled 0..1 screen UV) */
  offsetX: number;
  /** Normalized UV Y offset from center point (0..1 screen UV) */
  offsetY: number;
  /** Half width of the candlestick body in aspect-corrected units */
  halfWidth: number;
  /** Half height of the candlestick body in aspect-corrected units */
  halfHeight: number;
  /** Upper wick extension above body top edge */
  topWick: number;
  /** Lower wick extension below body bottom edge */
  bottomWick: number;
  /** Half width of thin vertical wick line */
  wickWidth: number;
  /** Rainbow hue [0, 1) */
  hue: number;
  /** Gentle horizontal drift applied softly at wick tip */
  vx: number;
  /** Gentle vertical curl velocity applied softly at wick tip */
  vy: number;
  /** Bullish (upward momentum) vs Bearish (downward pull) */
  isBullish: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Generates an unmistakable staircase / breakout cluster of fluid crypto candlesticks
 * spaced cleanly apart so every body + upper/lower wick stays crisp before curling into fluid.
 */
export function buildCandleBreakoutCluster(
  count: number,
  baseHue: number,
  scale = 1,
  rand: () => number = Math.random,
): FluidCandleSpec[] {
  const safeCount = Math.max(1, Math.min(8, Math.round(count)));
  const candles: FluidCandleSpec[] = [];
  const stepX = 0.028 * scale;
  let priceY = -0.018 * scale;

  for (let i = 0; i < safeCount; i++) {
    const centeredIdx = i - (safeCount - 1) * 0.5;
    const isBullish = i % 3 !== 1;
    const halfWidth = (0.0078 + rand() * 0.0024) * scale;
    const halfHeight = (0.015 + rand() * 0.018) * scale;
    const topWick = (0.013 + rand() * 0.019) * scale;
    const bottomWick = (0.011 + rand() * 0.016) * scale;
    const wickWidth = Math.max(0.0016, halfWidth * 0.21);

    const deltaY = (isBullish ? 1 : -0.6) * (0.011 + rand() * 0.014) * scale;
    priceY = clamp(priceY + deltaY, -0.065 * scale, 0.078 * scale);

    const hue = (((baseHue + i * 0.165) % 1) + 1) % 1;
    const lateral = centeredIdx * 24;
    const vertical = isBullish ? 64 + rand() * 26 : -(58 + rand() * 22);

    candles.push({
      offsetX: centeredIdx * stepX,
      offsetY: priceY,
      halfWidth,
      halfHeight,
      topWick,
      bottomWick,
      wickWidth,
      hue,
      vx: lateral,
      vy: vertical,
      isBullish,
    });
  }

  return candles;
}

/**
 * Generates a crisp trailing candlestick offset gently beside cursor motion
 * so fast cursor sweeps keep silky rainbow ribbons while clearly dropping rising candlesticks.
 */
export function buildTrailingCandle(
  dx: number,
  dy: number,
  hue: number,
  scale = 1,
  rand: () => number = Math.random,
): FluidCandleSpec {
  const isBullish = dy >= -0.002;
  const halfWidth = (0.0070 + rand() * 0.0022) * scale;
  const halfHeight = (0.013 + rand() * 0.016) * scale;
  const topWick = (0.012 + rand() * 0.017) * scale;
  const bottomWick = (0.010 + rand() * 0.014) * scale;

  return {
    offsetX: (rand() - 0.5) * 0.008 * scale,
    offsetY: (dy >= 0 ? -0.014 : 0.014) * scale,
    halfWidth,
    halfHeight,
    topWick,
    bottomWick,
    wickWidth: Math.max(0.0015, halfWidth * 0.21),
    hue: ((hue % 1) + 1) % 1,
    vx: clamp(dx * 210, -52, 52),
    vy: isBullish ? 66 : -60,
    isBullish,
  };
}

/**
 * Startup diagonal ascending crypto candlestick wave positioned delicately across the stage
 * so users immediately see crisp rainbow candlesticks curl into slender liquid vortices.
 */
export function buildStartupCandleWave(scale = 1): Array<FluidCandleSpec & { x: number; y: number }> {
  const sequence = [
    { x: 0.40, y: 0.36, hh: 0.016, tw: 0.019, bw: 0.014, hue: 0.05, bull: true },
    { x: 0.48, y: 0.44, hh: 0.022, tw: 0.016, bw: 0.015, hue: 0.16, bull: true },
    { x: 0.56, y: 0.40, hh: 0.014, tw: 0.020, bw: 0.016, hue: 0.31, bull: false },
    { x: 0.64, y: 0.52, hh: 0.025, tw: 0.018, bw: 0.014, hue: 0.48, bull: true },
    { x: 0.72, y: 0.59, hh: 0.021, tw: 0.020, bw: 0.015, hue: 0.66, bull: true },
    { x: 0.80, y: 0.66, hh: 0.018, tw: 0.022, bw: 0.014, hue: 0.84, bull: true },
  ];

  return sequence.map((item, idx) => ({
    x: item.x,
    y: item.y,
    offsetX: 0,
    offsetY: 0,
    halfWidth: 0.0084 * scale,
    halfHeight: item.hh * scale,
    topWick: item.tw * scale,
    bottomWick: item.bw * scale,
    wickWidth: 0.0017 * scale,
    hue: item.hue,
    vx: (idx % 2 === 0 ? -1 : 1) * 20,
    vy: item.bull ? 66 : -56,
    isBullish: item.bull,
  }));
}
