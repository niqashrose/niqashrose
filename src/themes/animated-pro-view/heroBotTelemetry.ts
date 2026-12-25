export interface Candle {
  open: number;
  close: number;
  high: number;
  low: number;
  vol: number;
}

export interface CameraFraming {
  distance: number;
  fov: number;
  centerX: number;
  centerY: number;
  centerZ: number;
}

/**
 * Generates deterministic or seeded initial candlestick series for the 3D trading monitors.
 */
export function createInitialCandles(count: number, startPrice: number, seed = 1): Candle[] {
  const list: Candle[] = [];
  let p = startPrice;
  let s = seed * 9301 + 49297;
  const nextRand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  for (let i = 0; i < count; i++) {
    const delta = (nextRand() - 0.485) * 3.6;
    const open = p;
    const close = Math.max(18, Math.min(86, open + delta));
    const high = Math.min(95, Math.max(open, close) + nextRand() * 2.9);
    const low = Math.max(9, Math.min(open, close) - nextRand() * 2.9);
    list.push({ open, close, high, low, vol: 0.25 + nextRand() * 0.75 });
    p = close;
  }
  return list;
}

/**
 * Appends one live candlestick bar with smooth mean-reversion so charts stay balanced inside the frame.
 */
export function pushNextCandle(candles: Candle[], maxBars = 52): void {
  const last = candles[candles.length - 1];
  const open = last ? last.close : 52;
  const meanRevert = (53 - open) * 0.09;
  const delta = meanRevert + (Math.random() - 0.49) * 5.0;
  const close = Math.max(18, Math.min(86, open + delta));
  const high = Math.min(95, Math.max(open, close) + 0.8 + Math.random() * 3.0);
  const low = Math.max(9, Math.min(open, close) - 0.8 - Math.random() * 3.0);
  candles.push({ open, close, high, low, vol: 0.24 + Math.random() * 0.76 });
  if (candles.length > maxBars) candles.shift();
}

/**
 * Computes responsive camera framing so the entire 3D robot + curved monitor arc + chair
 * fits inside any aspect ratio with clean transparent PNG margins (zero edge clipping).
 */
export function computeFramingForAspect(aspect: number): CameraFraming {
  const safeAspect = Math.max(0.55, Math.min(2.4, Number.isFinite(aspect) ? aspect : 1.33));
  const fov = 35;
  const tanHalfFov = Math.tan((fov * Math.PI) / 360);
  // Wide desktop/laptop full-screen hero composition shifts lookTarget left (-1.10) so the
  // large 3D workstation sits prominently across the right two-thirds with zero text overlap.
  const wideMix = Math.max(0, Math.min(1, (safeAspect - 1.18) / 0.52));
  const centerX = -0.22 - wideMix * 0.88;
  const minDistForWidth = (2.66 - wideMix * 0.08) / (tanHalfFov * safeAspect);
  const baseDistance = 5.75 + (1 - wideMix) * 0.45;
  return {
    distance: Math.max(baseDistance, minDistForWidth),
    fov,
    centerX,
    centerY: 1.36,
    centerZ: -0.08,
  };
}
