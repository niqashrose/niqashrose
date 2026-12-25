import { useEffect, useRef } from 'react';
import {
  LASER_RAINBOW_STOPS,
  PRISM_SPECTRUM_STOPS,
  advanceSpectrumHue,
  buildLaserBlastRays,
  buildPrismSparks,
  computeLaserBeamEndpoints,
  computePerpNormal,
  normalizeHue,
  type LaserBlastRay,
  type PrismRibbonNode,
  type PrismSpark,
} from './servicesRainbowMath';

interface ServicesPrismRainbowCanvasProps {
  reducedMotion?: boolean;
  className?: string;
}

interface LaserBlastEvent {
  x: number;
  y: number;
  hue: number;
  born: number;
  flashLifeMs: number;
  maxLifeMs: number;
  ringMaxRadius: number;
  rays: LaserBlastRay[];
}

const NODE_LIFE_MS = 1250;
const MAX_RIBBON_NODES = 42;
const RIBBON_BUCKETS = 6;
const MAX_ACTIVE_BLASTS = 4;
const MAX_SPARKS = 120;

/**
 * Services Page Exclusive Rainbow Laser Blast Canvas:
 * Fires high-energy additive 360-degree rainbow laser blasts, multi-band chromatic laser trails,
 * speed-triggered pointer laser bursts, streaking photon sparks, and sweeping stage prism beams
 * over #000000 — strictly scoped to the Services page.
 */
export function ServicesPrismRainbowCanvas({
  reducedMotion = false,
  className = '',
}: ServicesPrismRainbowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let width = 1;
    let height = 1;
    let diag = 1700;
    let disposed = false;
    let rafId = 0;

    const nodes: PrismRibbonNode[] = [];
    const sparks: PrismSpark[] = [];
    const blasts: LaserBlastEvent[] = [];

    let hue = 12;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;
    let hasUserMoved = false;
    let lastPointerEventTs = 0;
    let lastSparkTs = 0;
    let lastMoveBlastTs = 0;
    let lastIdleSampleTs = 0;
    let lastAutoBlastTs = 0;
    let smoothCursorX = window.innerWidth * 0.5;
    let smoothCursorY = window.innerHeight * 0.36;
    let targetCursorX = smoothCursorX;
    let targetCursorY = smoothCursorY;
    let idleAngle = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width || window.innerWidth));
      height = Math.max(1, Math.floor(rect.height || window.innerHeight));
      diag = Math.hypot(width, height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
    };
    resize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
    resizeObserver?.observe(canvas);

    const emitLaserBlast = (
      x: number,
      y: number,
      now: number,
      rayCount = 20,
      sparkCount = 14,
    ) => {
      const blastHue = normalizeHue(hue + 22);
      hue = normalizeHue(hue + 42);
      blasts.push({
        x,
        y,
        hue: blastHue,
        born: now,
        flashLifeMs: 520,
        maxLifeMs: 1120,
        ringMaxRadius: Math.min(145, Math.max(85, width * 0.095)),
        rays: buildLaserBlastRays(x, y, blastHue, now, rayCount, diag),
      });
      while (blasts.length > MAX_ACTIVE_BLASTS) blasts.shift();

      const burst = buildPrismSparks(x, y, velX * 0.2, velY * 0.2, blastHue, now, sparkCount);
      sparks.push(...burst);
      while (sparks.length > MAX_SPARKS) sparks.shift();
    };

    const pushRibbonSample = (x: number, y: number, vx: number, vy: number, now: number) => {
      const speed = Math.hypot(vx, vy);
      hue = advanceSpectrumHue(hue, Math.max(7, speed * 0.1));
      nodes.push({
        x,
        y,
        vx,
        vy,
        hue,
        born: now,
        width: Math.min(5.6, 2.6 + speed * 0.0032),
      });
      while (nodes.length > MAX_RIBBON_NODES) nodes.shift();
    };

    const handleMove = (clientX: number, clientY: number, isPointer: boolean) => {
      const now = performance.now();
      if (!isPointer && now - lastPointerEventTs < 24) return;
      if (isPointer) lastPointerEventTs = now;

      const rect = canvas.getBoundingClientRect();
      const x = clientX - (rect.width > 0 ? rect.left : 0);
      const y = clientY - (rect.height > 0 ? rect.top : 0);

      targetCursorX = x;
      targetCursorY = y;

      if (!hasUserMoved) {
        hasUserMoved = true;
        lastX = x;
        lastY = y;
        smoothCursorX = x;
        smoothCursorY = y;
        emitLaserBlast(x, y, now, 18, 12);
        lastMoveBlastTs = now;
        return;
      }

      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);
      if (dist < 5) return;

      velX = dx * 18;
      velY = dy * 18;

      const steps = Math.min(3, Math.max(1, Math.ceil(dist / 32)));
      for (let s = 1; s <= steps; s++) {
        const f = s / steps;
        pushRibbonSample(lastX + dx * f, lastY + dy * f, velX, velY, now);
      }

      if (now - lastSparkTs > 36 && dist > 8) {
        lastSparkTs = now;
        sparks.push(...buildPrismSparks(x, y, dx * 4.5, dy * 4.5, hue, now, 5));
        while (sparks.length > MAX_SPARKS) sparks.shift();
      }

      // Live cursor compact laser shatter bursts on active mouse glides
      if (dist > 22 && now - lastMoveBlastTs > 220) {
        lastMoveBlastTs = now;
        emitLaserBlast(x, y, now, 14, 9);
      }

      lastX = x;
      lastY = y;
    };

    const onPointerMove = (e: PointerEvent) => handleMove(e.clientX, e.clientY, true);
    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY, false);
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - (rect.width > 0 ? rect.left : 0);
      const y = e.clientY - (rect.height > 0 ? rect.top : 0);
      hasUserMoved = true;
      smoothCursorX = x;
      smoothCursorY = y;
      targetCursorX = x;
      targetCursorY = y;
      emitLaserBlast(x, y, performance.now(), 20, 14);
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) handleMove(t.clientX, t.clientY, true);
    };

    let lastScrollTime = 0;
    const onScroll = () => {
      const now = performance.now();
      if (now - lastScrollTime < 260) return;
      lastScrollTime = now;
      const rx = hasUserMoved ? targetCursorX : width * (0.26 + Math.random() * 0.48);
      const ry = hasUserMoved ? targetCursorY : height * (0.25 + Math.random() * 0.45);
      emitLaserBlast(rx, ry, now, 16, 11);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true, capture: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true, capture: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true, capture: true });
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });

    // Opening compact rainbow laser blast
    const initNow = performance.now();
    lastAutoBlastTs = initNow;
    emitLaserBlast(width * 0.5, height * 0.34, initNow, 22, 16);

    let prevFrame = initNow;
    let lastRenderTs = 0;

    const drawOpticalLaserLine = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      beamHue: number,
      baseWidth: number,
      alpha: number,
    ) => {
      // Pass 1: Saturated rainbow chromatic laser outer bloom
      ctx.strokeStyle = `hsla(${Math.round(beamHue)}, 100%, 56%, ${(alpha * 0.34).toFixed(3)})`;
      ctx.lineWidth = baseWidth * 3.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Pass 2: Razor-sharp bright optical filament
      ctx.strokeStyle = `hsla(${Math.round(beamHue)}, 100%, 82%, ${Math.min(0.95, alpha * 0.92).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.0, baseWidth * 0.72);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };

    const draw = (now: number) => {
      if (disposed) return;
      const rectNow = canvas.getBoundingClientRect();
      if (
        rectNow.width > 0 &&
        rectNow.height > 0 &&
        (Math.abs(rectNow.width - width) > 2 || Math.abs(rectNow.height - height) > 2)
      ) {
        resize();
      }
      if (now - lastRenderTs < 20) {
        if (!reducedMotion) rafId = window.requestAnimationFrame(draw);
        return;
      }
      lastRenderTs = now;

      const dt = Math.min(0.05, Math.max(0.001, (now - prevFrame) * 0.001));
      prevFrame = now;

      if (!hasUserMoved && !reducedMotion) {
        idleAngle += dt * 1.25;
        const ix = width * 0.5 + Math.cos(idleAngle) * width * 0.3;
        const iy = height * 0.35 + Math.sin(idleAngle * 1.6) * height * 0.16;
        targetCursorX = ix;
        targetCursorY = iy;
        if (now - lastIdleSampleTs >= 34) {
          lastIdleSampleTs = now;
          velX = -Math.sin(idleAngle) * 280;
          velY = Math.cos(idleAngle * 1.6) * 220;
          pushRibbonSample(ix, iy, velX, velY, now);
        }
        // Periodic compact rainbow laser bursts across stage when idle
        if (now - lastAutoBlastTs >= 1800) {
          lastAutoBlastTs = now;
          emitLaserBlast(ix, iy, now, 18, 12);
        }
      }

      smoothCursorX += (targetCursorX - smoothCursorX) * Math.min(1, dt * 18);
      smoothCursorY += (targetCursorY - smoothCursorY) * Math.min(1, dt * 18);
      velX *= Math.max(0, 1 - dt * 5);
      velY *= Math.max(0, 1 - dt * 5);

      // Phosphor laser persistence trail over pure black
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = reducedMotion ? '#000000' : 'rgba(0, 0, 0, 0.21)';
      ctx.fillRect(0, 0, width, height);

      if (!document.hidden) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 1. Subtle Background Stage Prism Sweep Beams
        const sweepT = now * 0.00072;
        for (let b = 0; b < 4; b++) {
          const bHue = normalizeHue(hue + b * 85 + sweepT * 48);
          const originX = b % 2 === 0 ? -40 : width + 40;
          const originY = height * (0.14 + b * 0.22);
          const targetAngle =
            b % 2 === 0
              ? 0.2 + Math.sin(sweepT * (1 + b * 0.2) + b) * 0.34
              : Math.PI - (0.2 + Math.cos(sweepT * (1.1 + b * 0.16) + b) * 0.34);
          const endX = originX + Math.cos(targetAngle) * diag * 1.05;
          const endY = originY + Math.sin(targetAngle) * diag * 1.05;
          drawOpticalLaserLine(originX, originY, endX, endY, bHue, 1.25, 0.22);
        }

        // 2. Compact Cursor Chromatic Prism Flash + Starburst Lens Crosshair
        const auraR = Math.min(130, Math.max(85, width * 0.085));
        const g = ctx.createRadialGradient(
          smoothCursorX,
          smoothCursorY,
          0,
          smoothCursorX,
          smoothCursorY,
          auraR,
        );
        g.addColorStop(0, `hsla(${Math.round(hue)}, 100%, 64%, 0.14)`);
        g.addColorStop(0.32, `hsla(${Math.round(normalizeHue(hue + 92))}, 100%, 56%, 0.08)`);
        g.addColorStop(0.68, `hsla(${Math.round(normalizeHue(hue + 195))}, 96%, 50%, 0.02)`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(smoothCursorX, smoothCursorY, auraR, 0, Math.PI * 2);
        ctx.fill();

        const flareRot = now * 0.0018;
        for (let k = 0; k < 6; k++) {
          const ang = flareRot + (k * Math.PI) / 6;
          const innerGap = 6;
          const len = k % 2 === 0 ? 44 : 26;
          const fHue = normalizeHue(hue + k * 58);
          drawOpticalLaserLine(
            smoothCursorX + Math.cos(ang) * innerGap,
            smoothCursorY + Math.sin(ang) * innerGap,
            smoothCursorX + Math.cos(ang) * len,
            smoothCursorY + Math.sin(ang) * len,
            fHue,
            0.95,
            0.48,
          );
          drawOpticalLaserLine(
            smoothCursorX - Math.cos(ang) * innerGap,
            smoothCursorY - Math.sin(ang) * innerGap,
            smoothCursorX - Math.cos(ang) * len,
            smoothCursorY - Math.sin(ang) * len,
            fHue,
            0.95,
            0.48,
          );
        }

        // Compact forward rainbow laser lance ahead of pointer
        const speedMag = Math.hypot(velX, velY);
        if (speedMag > 35) {
          const dirX = velX / speedMag;
          const dirY = velY / speedMag;
          const lanceLen = Math.min(165, 50 + speedMag * 0.14);
          for (let i = 0; i < 5; i++) {
            const spread = (i - 2) * 0.085;
            const ca = Math.cos(spread);
            const sa = Math.sin(spread);
            const rx = dirX * ca - dirY * sa;
            const ry = dirX * sa + dirY * ca;
            drawOpticalLaserLine(
              smoothCursorX,
              smoothCursorY,
              smoothCursorX + rx * lanceLen,
              smoothCursorY + ry * lanceLen,
              normalizeHue(hue + i * 56),
              1.4 - Math.abs(i - 2) * 0.25,
              0.72,
            );
          }
        }

        // 3. Pointer-Trail Prismatic Laser Ribbons (white-hot filament + rainbow aura)
        for (let i = nodes.length - 1; i >= 0; i--) {
          if (now - nodes[i].born >= NODE_LIFE_MS) nodes.splice(i, 1);
        }
        const nLen = nodes.length;
        if (nLen >= 2) {
          for (let s = 0; s < PRISM_SPECTRUM_STOPS.length; s++) {
            const band = PRISM_SPECTRUM_STOPS[s];
            for (let b = 0; b < RIBBON_BUCKETS; b++) {
              const startIdx = Math.max(1, Math.floor((b * (nLen - 1)) / RIBBON_BUCKETS) + 1);
              const endIdx = Math.min(nLen - 1, Math.floor(((b + 1) * (nLen - 1)) / RIBBON_BUCKETS));
              if (endIdx < startIdx) continue;

              const midNode = nodes[Math.floor((startIdx + endIdx) * 0.5)];
              const ageFrac = (now - midNode.born) / NODE_LIFE_MS;
              const fade = Math.max(0, 1 - ageFrac);
              const alpha = Math.pow(fade, 1.25) * 0.92 * band.alphaScale;
              if (alpha <= 0.03) continue;

              const bandHue = normalizeHue(midNode.hue + band.hueOffset);
              ctx.beginPath();
              for (let i = startIdx; i <= endIdx; i++) {
                const p0 = nodes[i - 1];
                const p1 = nodes[i];
                if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 210) continue;
                const segAge = (now - p1.born) / NODE_LIFE_MS;
                const { nx, ny } = computePerpNormal(p1.x - p0.x, p1.y - p0.y);
                const offset = band.spreadPx * (0.65 + segAge * 2.25);
                ctx.moveTo(p0.x + nx * offset, p0.y + ny * offset);
                ctx.lineTo(p1.x + nx * offset, p1.y + ny * offset);
              }

              ctx.strokeStyle = `hsla(${Math.round(bandHue)}, 100%, 58%, ${(alpha * 0.36).toFixed(3)})`;
              ctx.lineWidth = Math.max(3.8, midNode.width * fade * 4.2);
              ctx.stroke();

              ctx.strokeStyle = `hsla(${Math.round(bandHue)}, 100%, 90%, ${(alpha * 0.95).toFixed(3)})`;
              ctx.lineWidth = Math.max(1.1, midNode.width * fade * 0.78);
              ctx.stroke();
            }
          }
        }

        // 4. Radial 360-Degree Rainbow Laser Blasts (Spears + Core Supernova + Shockwaves)
        for (let bIdx = blasts.length - 1; bIdx >= 0; bIdx--) {
          const blast = blasts[bIdx];
          const age = now - blast.born;
          if (age >= blast.maxLifeMs) {
            blasts.splice(bIdx, 1);
            continue;
          }

          if (age < blast.flashLifeMs) {
            const ft = age / blast.flashLifeMs;
            const flashAlpha = Math.pow(1 - ft, 2.2) * 0.2;
            const flashR = 12 + (1 - Math.pow(1 - ft, 3)) * 54;
            const fg = ctx.createRadialGradient(blast.x, blast.y, 0, blast.x, blast.y, flashR);
            fg.addColorStop(0, `hsla(${Math.round(blast.hue)}, 100%, 82%, ${flashAlpha.toFixed(3)})`);
            fg.addColorStop(0.32, `hsla(${Math.round(normalizeHue(blast.hue + 68))}, 100%, 58%, ${(flashAlpha * 0.52).toFixed(3)})`);
            fg.addColorStop(0.7, `hsla(${Math.round(normalizeHue(blast.hue + 174))}, 100%, 50%, ${(flashAlpha * 0.16).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(blast.x, blast.y, flashR, 0, Math.PI * 2);
            ctx.fill();
          }

          const ringT = Math.min(1, age / 760);
          if (ringT < 1) {
            const ringEase = 1 - Math.pow(1 - ringT, 3);
            const ringR = 10 + ringEase * blast.ringMaxRadius;
            const ringAlpha = (1 - ringT) * 0.84;
            for (let ringBand = 0; ringBand < 3; ringBand++) {
              const rHue = normalizeHue(blast.hue + ringBand * 96);
              ctx.strokeStyle = `hsla(${Math.round(rHue)}, 100%, 72%, ${(ringAlpha * (1 - ringBand * 0.24)).toFixed(3)})`;
              ctx.lineWidth = Math.max(1.0, (1 - ringT) * 2.2);
              ctx.beginPath();
              ctx.arc(blast.x, blast.y, Math.max(2, ringR - ringBand * 8), 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          for (let rIdx = 0; rIdx < blast.rays.length; rIdx++) {
            const ray = blast.rays[rIdx];
            const rayAge = now - ray.born;
            if (rayAge < 0 || rayAge >= ray.durationMs) continue;
            const progress = rayAge / ray.durationMs;
            const rayAlpha = Math.pow(1 - progress, 1.15) * 0.96;
            if (rayAlpha <= 0.03) continue;

            const { x0, y0, x1, y1 } = computeLaserBeamEndpoints(ray, progress);
            drawOpticalLaserLine(x0, y0, x1, y1, ray.hue, ray.thickness * (1 - progress * 0.3), rayAlpha);
          }
        }

        // 5. High-Speed Photon Laser Spark Streaks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          const age = now - sp.born;
          if (age >= sp.life) {
            sparks.splice(i, 1);
            continue;
          }
          const t = age / sp.life;
          sp.prevX = sp.x;
          sp.prevY = sp.y;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.95;
          sp.vy *= 0.95;
          const alpha = (1 - t) * 0.96;
          const streakDx = (sp.x - sp.prevX) * 2.5;
          const streakDy = (sp.y - sp.prevY) * 2.5;
          const streakHue = LASER_RAINBOW_STOPS[i % LASER_RAINBOW_STOPS.length] + sp.hue * 0.25;

          ctx.strokeStyle = `hsla(${Math.round(normalizeHue(streakHue))}, 100%, 76%, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(1.3, sp.radius * (1 - t * 0.4));
          ctx.beginPath();
          ctx.moveTo(sp.x - streakDx, sp.y - streakDy);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();
        }

        ctx.globalCompositeOperation = 'source-over';
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('pointermove', onPointerMove, { capture: true });
      window.removeEventListener('mousemove', onMouseMove, { capture: true });
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('resize', resize);
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="services-rainbow-canvas"
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
