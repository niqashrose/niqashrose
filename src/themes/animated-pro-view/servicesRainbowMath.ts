export interface PrismRibbonNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hue: number;
  born: number;
  width: number;
}

export interface PrismSpark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  hue: number;
  born: number;
  life: number;
  radius: number;
}

export interface LaserBlastRay {
  originX: number;
  originY: number;
  angle: number;
  hue: number;
  maxLength: number;
  thickness: number;
  born: number;
  durationMs: number;
}

export const PRISM_SPECTRUM_STOPS = [
  { hueOffset: 0, alphaScale: 0.94, spreadPx: -20 },
  { hueOffset: 54, alphaScale: 0.98, spreadPx: -10 },
  { hueOffset: 126, alphaScale: 0.96, spreadPx: 0 },
  { hueOffset: 202, alphaScale: 0.97, spreadPx: 10 },
  { hueOffset: 286, alphaScale: 0.94, spreadPx: 20 },
] as const;

export const LASER_RAINBOW_STOPS = [0, 32, 58, 128, 186, 224, 282, 326] as const;

export function normalizeHue(hue: number): number {
  const mod = hue % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Advances hue based on pointer travel distance and caps per-step rotation
 * so rapid mouse sweeps produce clean chromatic spectrum transitions.
 */
export function advanceSpectrumHue(currentHue: number, distancePx: number): number {
  const clampedDelta = Math.min(28, Math.max(0.4, distancePx * 0.24));
  return normalizeHue(currentHue + clampedDelta);
}

/**
 * Computes normalized perpendicular normal vector for a ribbon segment so
 * parallel rainbow dispersion strands fan cleanly without dividing by zero.
 */
export function computePerpNormal(dx: number, dy: number): { nx: number; ny: number } {
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) {
    return { nx: 0, ny: -1 };
  }
  return { nx: -dy / len, ny: dx / len };
}

/**
 * Builds deterministic compact streaking laser sparks along pointer motion or laser blast.
 */
export function buildPrismSparks(
  x: number,
  y: number,
  vx: number,
  vy: number,
  baseHue: number,
  now: number,
  count: number,
): PrismSpark[] {
  const safeCount = Math.max(1, Math.min(24, Math.round(count)));
  const sparks: PrismSpark[] = [];
  for (let i = 0; i < safeCount; i++) {
    const t = i / safeCount;
    const angle = t * Math.PI * 2 + (baseHue * Math.PI) / 180;
    const speed = 85 + (i % 5) * 38;
    sparks.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: vx * 0.22 + Math.cos(angle) * speed,
      vy: vy * 0.22 + Math.sin(angle) * speed,
      hue: normalizeHue(baseHue + t * 340),
      born: now,
      life: 440 + (i % 3) * 110,
      radius: 1.2 + (i % 3) * 0.55,
    });
  }
  return sparks;
}

/**
 * Builds a compact 360-degree mini-burst of rainbow laser needles for Services page laser blasts.
 */
export function buildLaserBlastRays(
  originX: number,
  originY: number,
  baseHue: number,
  now: number,
  count: number,
  viewportDiag: number,
): LaserBlastRay[] {
  const safeCount = Math.max(8, Math.min(32, Math.round(count)));
  const baseLength = Math.max(95, Math.min(240, viewportDiag * 0.145));
  const rays: LaserBlastRay[] = [];
  const baseRad = (baseHue * Math.PI) / 180;

  for (let i = 0; i < safeCount; i++) {
    const frac = i / safeCount;
    const jitter = ((i % 3) - 1) * 0.042;
    const angle = frac * Math.PI * 2 + baseRad * 0.45 + jitter;
    const lengthScale = 0.58 + ((i * 7) % 10) * 0.048;
    rays.push({
      originX,
      originY,
      angle,
      hue: normalizeHue(baseHue + frac * 345),
      maxLength: baseLength * lengthScale,
      thickness: i % 4 === 0 ? 2.1 : i % 2 === 0 ? 1.55 : 1.15,
      born: now,
      durationMs: 680 + (i % 4) * 90,
    });
  }

  return rays;
}

/**
 * Computes inner and outer coordinates of an outward-shooting laser spear over progress in [0, 1].
 */
export function computeLaserBeamEndpoints(
  ray: Pick<LaserBlastRay, 'originX' | 'originY' | 'angle' | 'maxLength'>,
  progress: number,
): { x0: number; y0: number; x1: number; y1: number } {
  const p = Math.max(0, Math.min(1, progress));
  const headEase = 1 - Math.pow(1 - p, 3.2);
  const tailEase = Math.pow(p, 2.15) * 0.78;
  const r0 = ray.maxLength * Math.min(headEase, tailEase);
  const r1 = ray.maxLength * headEase;
  const cos = Math.cos(ray.angle);
  const sin = Math.sin(ray.angle);
  return {
    x0: ray.originX + cos * r0,
    y0: ray.originY + sin * r0,
    x1: ray.originX + cos * r1,
    y1: ray.originY + sin * r1,
  };
}
