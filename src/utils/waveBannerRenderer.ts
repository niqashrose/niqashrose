export const WAVE_BANNER_LOGICAL_HEIGHT = 96;
export const WAVE_BANNER_FONT_SIZE = 50;
export const WAVE_BANNER_FONT_FAMILY = "'Playfair Display', Georgia, 'Times New Roman', serif";
export const WAVE_BANNER_EXTRUDE_STEPS = 22;
export const WAVE_BANNER_PERIOD_MS = 2100;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getExtrudeColor(stepFraction: number): string {
  const r = Math.round(lerp(138, 255, stepFraction));
  const g = Math.round(lerp(168, 255, stepFraction));
  const b = Math.round(lerp(154, 255, stepFraction));
  return `rgb(${r}, ${g}, ${b})`;
}

function getFrontFaceColors(tiltRad: number): { top: string; mid: string; bottom: string } {
  const light = Math.max(-1, Math.min(1, tiltRad / 0.95));
  if (light >= 0) {
    return {
      top: `rgb(255, ${Math.round(lerp(108, 178, light))}, ${Math.round(lerp(116, 184, light))})`,
      mid: `rgb(255, ${Math.round(lerp(24, 108, light))}, ${Math.round(lerp(34, 118, light))})`,
      bottom: `rgb(${Math.round(lerp(215, 250, light))}, ${Math.round(lerp(8, 62, light))}, ${Math.round(lerp(18, 72, light))})`,
    };
  }
  const shade = -light;
  return {
    top: `rgb(${Math.round(lerp(255, 180, shade))}, ${Math.round(lerp(95, 18, shade))}, ${Math.round(lerp(102, 24, shade))})`,
    mid: `rgb(${Math.round(lerp(250, 145, shade))}, ${Math.round(lerp(20, 4, shade))}, ${Math.round(lerp(30, 10, shade))})`,
    bottom: `rgb(${Math.round(lerp(210, 105, shade))}, 0, ${Math.round(lerp(14, 6, shade))})`,
  };
}

export function computeWaveBannerLogicalWidth(text: string): number {
  return Math.max(400, Math.round(text.length * 26.5 + 48));
}

export function draw3DWaveBannerFrame(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  progress: number,
) {
  ctx.clearRect(0, 0, width, height);
  const chars = Array.from(text);
  if (chars.length === 0) return;

  ctx.save();
  const fontSpec = `italic 900 ${WAVE_BANNER_FONT_SIZE}px ${WAVE_BANNER_FONT_FAMILY}`;
  ctx.font = fontSpec;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const charWidths = chars.map((ch) => {
    if (ch === ' ') return WAVE_BANNER_FONT_SIZE * 0.34;
    return ctx.measureText(ch).width + 1.2;
  });
  const totalWidth = charWidths.reduce((sum, w) => sum + w, 0);
  const paddingX = 28;
  const maxContentWidth = Math.max(120, width - paddingX * 2);
  const fitScale = totalWidth > maxContentWidth ? maxContentWidth / totalWidth : 1;

  let cursorX = width / 2 - (totalWidth * fitScale) / 2;
  const baseY = height * 0.67;
  const waveSpread = Math.max(0.45, Math.min(0.68, 7 / Math.max(chars.length, 6)));

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cw = charWidths[i] * fitScale;
    const cx = cursorX + cw / 2;
    cursorX += cw;

    if (ch === ' ') continue;

    const phaseShift = (i / Math.max(chars.length, 1)) * 0.72;
    const localP = ((progress - phaseShift) % 1 + 1) % 1;

    let tilt = 0;
    let liftY = 0;

    if (localP < waveSpread) {
      const wp = localP / waveSpread;
      tilt = Math.sin(wp * Math.PI * 2) * 0.96 * (1 - wp * 0.22);
      liftY = -Math.sin(wp * Math.PI) * 5.5;
    }

    const scaleY = Math.max(0.28, Math.cos(tilt * 0.88));
    const skewX = Math.sin(tilt) * 0.14;
    const totalDx = 4.2 + Math.sin(tilt) * 1.4;
    const totalDy = -3.4 - Math.sin(tilt) * 17.5;

    ctx.save();
    ctx.translate(cx, baseY + liftY);
    ctx.scale(fitScale, fitScale);

    ctx.save();
    ctx.translate(totalDx + 2.2, totalDy + 3.2);
    ctx.transform(1, 0, skewX, scaleY, 0, 0);
    ctx.font = fontSpec;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    for (let k = WAVE_BANNER_EXTRUDE_STEPS; k >= 1; k--) {
      const t = k / WAVE_BANNER_EXTRUDE_STEPS;
      ctx.save();
      ctx.translate(totalDx * t, totalDy * t);
      ctx.transform(1, 0, skewX, scaleY, 0, 0);
      ctx.font = fontSpec;
      ctx.fillStyle = getExtrudeColor(1 - t);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }

    ctx.save();
    ctx.transform(1, 0, skewX, scaleY, 0, 0);
    ctx.font = fontSpec;
    const colors = getFrontFaceColors(tilt);
    const grad = ctx.createLinearGradient(0, -WAVE_BANNER_FONT_SIZE * 0.85, 0, WAVE_BANNER_FONT_SIZE * 0.18);
    grad.addColorStop(0, colors.top);
    grad.addColorStop(0.42, colors.mid);
    grad.addColorStop(1, colors.bottom);

    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.strokeText(ch, 0, 0);
    ctx.fillStyle = grad;
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    ctx.restore();
  }

  ctx.restore();
}
