import { useEffect, useRef } from 'react';
import {
  buildFibonacciSpherePoints,
  buildSphereNetworkEdges,
  rotateAndProjectPoint,
} from './web3MotionMath';

interface Web3Hero3DCanvasProps {
  reducedMotion?: boolean;
}

const FLOATING_NUMBERS = [
  { label: '0.943', xRatio: 0.36, yRatio: 0.14, speed: 0.7 },
  { label: '1.272', xRatio: 0.42, yRatio: 0.28, speed: 0.55 },
  { label: '0.598', xRatio: 0.14, yRatio: 0.34, speed: 0.8 },
  { label: '1.581', xRatio: 0.35, yRatio: 0.77, speed: 0.6 },
  { label: '0.602', xRatio: 0.69, yRatio: 0.47, speed: 0.75 },
  { label: '1.417', xRatio: 0.83, yRatio: 0.29, speed: 0.65 },
  { label: '0.328', xRatio: 0.76, yRatio: 0.69, speed: 0.5 },
  { label: '1.753', xRatio: 0.28, yRatio: 0.64, speed: 0.62 },
];

const GLITCH_SLICES = [
  { yOff: -0.52, xOff: -0.35, w: 0.72, h: 10, color: 'rgba(244, 63, 94, 0.72)' },
  { yOff: -0.24, xOff: -0.20, w: 0.62, h: 7, color: 'rgba(34, 211, 238, 0.74)' },
  { yOff: -0.02, xOff: -0.05, w: 0.82, h: 14, color: 'rgba(244, 63, 94, 0.55)' },
  { yOff: 0.16, xOff: -0.18, w: 0.76, h: 8, color: 'rgba(34, 211, 238, 0.78)' },
  { yOff: 0.40, xOff: -0.32, w: 0.65, h: 6, color: 'rgba(255, 255, 255, 0.65)' },
  { yOff: 0.56, xOff: -0.22, w: 0.54, h: 9, color: 'rgba(34, 211, 238, 0.68)' },
];

export function Web3Hero3DCanvas({ reducedMotion = false }: Web3Hero3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const points = buildFibonacciSpherePoints(78);
    const edges = buildSphereNetworkEdges(points, 0.54);
    const outerPoints = buildFibonacciSpherePoints(32);

    let pointerX = 0;
    let pointerY = 0;
    let animId = 0;
    const startTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth || window.innerWidth;
      const h = parent.clientHeight || 640;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: MouseEvent) => {
      const w = window.innerWidth || 1440;
      const h = window.innerHeight || 900;
      pointerX = (e.clientX / w - 0.5) * 0.36;
      pointerY = (e.clientY / h - 0.5) * 0.28;
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    const drawFrame = (now: number) => {
      const elapsed = reducedMotion ? 1.2 : (now - startTime) * 0.001;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || 640;

      // Transparent canvas preserves heroWeb3Img backdrop AND global InteractiveFluidCanvas rainbow fluid
      ctx.clearRect(0, 0, w, h);

      // Align dead-center with heroWeb3Img (16:9 object-cover object-center -> sphere radius ~45.5% of covered height)
      const coveredHeight = Math.max(h, w * (9 / 16));
      const cx = w * 0.5;
      const cy = h * 0.5;
      const radius = coveredHeight * 0.455;

      const rotY = elapsed * 0.24 + pointerX;
      const rotX = 0.22 + Math.sin(elapsed * 0.38) * 0.06 + pointerY;

      // Soft emerald-gold spherical hologram glow wrapping the background sphere
      const aura = ctx.createRadialGradient(cx, cy, radius * 0.18, cx, cy, radius * 1.28);
      aura.addColorStop(0, 'rgba(255, 222, 26, 0.06)');
      aura.addColorStop(0.6, 'rgba(16, 185, 129, 0.05)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Rotating 3D lattice mapped onto the exact radius of the picture behind it
      const projected = points.map((p) =>
        rotateAndProjectPoint(p, rotX, rotY, radius, cx, cy),
      );

      ctx.lineWidth = 0.9;
      for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        const a = projected[edge.a];
        const b = projected[edge.b];
        const avgAlpha = (a.alpha + b.alpha) * 0.5;
        ctx.strokeStyle = `rgba(255, 222, 26, ${(avgAlpha * 0.32).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const dotR = (i % 5 === 0 ? 3.1 : 1.9) * pt.scale;
        ctx.fillStyle =
          i % 7 === 0
            ? `rgba(255, 255, 255, ${(pt.alpha * 0.88).toFixed(3)})`
            : `rgba(255, 222, 26, ${(pt.alpha * 0.88).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer counter-rotating constellation ring matching reference perimeter nodes
      const outerProj = outerPoints.map((p) =>
        rotateAndProjectPoint(p, -rotX * 0.55, -rotY * 0.42, radius * 1.22, cx, cy),
      );
      for (let i = 0; i < outerProj.length; i++) {
        const op = outerProj[i];
        ctx.fillStyle = `rgba(255, 222, 26, ${(op.alpha * 0.4).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(op.x, op.y, 1.9 * op.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle dashed orbital ring around globe equator
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.18);
      ctx.strokeStyle = 'rgba(255, 222, 26, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.16, radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Drifting floating telemetry numerals around & inside the globe
      ctx.font = '600 11px "JetBrains Mono", monospace';
      for (let i = 0; i < FLOATING_NUMBERS.length; i++) {
        const item = FLOATING_NUMBERS[i];
        const fx = w * item.xRatio + Math.cos(elapsed * item.speed + i) * (reducedMotion ? 0 : 7);
        const fy = h * item.yRatio + Math.sin(elapsed * item.speed + i) * (reducedMotion ? 0 : 11);
        const pulse = 0.38 + 0.38 * Math.sin(elapsed * 1.35 + i * 1.25);
        ctx.fillStyle = `rgba(255, 222, 26, ${pulse.toFixed(2)})`;
        ctx.fillText(item.label, fx, fy);
      }

      // Periodic VHS Chromatic RGB Glitch + Scanline Slice effect aligned directly with the image's "WEB 3.0" badge
      const glitchCycle = elapsed % 3.5;
      const isGlitchActive = !reducedMotion && glitchCycle > 2.55 && glitchCycle < 3.12;
      if (isGlitchActive) {
        const fontSize = Math.round(Math.max(38, Math.min(78, radius * 0.24)));
        const web3CenterX = cx + radius * 0.37;
        const web3CenterY = cy + fontSize * 0.34;
        const jitterX = Math.sin(elapsed * 95) * 9;
        const jitterY = Math.cos(elapsed * 82) * 3;

        ctx.save();
        // Horizontal VHS chromatic scanline tear slices across sphere (matching digitalroar.ae hero video!)
        for (let s = 0; s < GLITCH_SLICES.length; s++) {
          const sl = GLITCH_SLICES[s];
          const waveShift = Math.sin(elapsed * 70 + s * 2.1) * 28;
          ctx.fillStyle = sl.color;
          ctx.fillRect(
            cx + sl.xOff * radius + waveShift,
            cy + sl.yOff * radius,
            sl.w * radius,
            sl.h,
          );
        }

        // Translucent chromatic RGB split echoes aligned directly onto heroWeb3Img's WEB 3.0 text
        ctx.textAlign = 'center';
        ctx.font = `900 ${fontSize}px "Montserrat", sans-serif`;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.72)';
        ctx.fillText('WEB 3.0', web3CenterX - 6 + jitterX, web3CenterY + jitterY);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.fillText('WEB 3.0', web3CenterX + 6 - jitterX, web3CenterY - jitterY);
        ctx.restore();
      }

      if (!reducedMotion) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onPointerMove);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="web3-hero-3d-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
