import { useEffect, useRef } from 'react';

interface SignalPath {
  points: Array<{ x: number; y: number }>;
  color: string;
  glow: string;
  speed: number;
  progress: number;
  tailLength: number;
  width: number;
}

interface LaserRay {
  angle: number;
  angularVelocity: number;
  lengthFactor: number;
  color: string;
  alphaBase: number;
  phase: number;
  pulseSpeed: number;
  thickness: number;
}

interface EnergySpark {
  angle: number;
  radius: number;
  speed: number;
  maxRadius: number;
  size: number;
  color: string;
  alpha: number;
}

const SIGNAL_PALETTE = [
  { color: '#FDE68A', glow: 'rgba(245, 158, 11, 0.92)' }, // Molten Amber Gold
  { color: '#FB7185', glow: 'rgba(225, 29, 72, 0.9)' }, // Crimson Rose
  { color: '#34D399', glow: 'rgba(16, 185, 129, 0.9)' }, // Emerald Signal
  { color: '#FDBA74', glow: 'rgba(234, 88, 12, 0.88)' }, // Solar Copper
];

function buildSignalPaths(width: number, height: number): SignalPath[] {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const isCompact = width < 640;
  const lanes = isCompact ? 10 : 18;
  const paths: SignalPath[] = [];

  for (let i = 0; i < lanes; i += 1) {
    const fromLeft = i % 2 === 0;
    const bandIndex = Math.floor(i / 2);
    const bandTotal = Math.ceil(lanes / 2);
    const yRatio = 0.08 + (bandIndex / Math.max(1, bandTotal - 1)) * 0.84;
    const startY = height * yRatio;
    const edgeX = fromLeft ? -20 : width + 20;
    const dir = fromLeft ? 1 : -1;

    const bend1X = fromLeft
      ? width * (0.14 + (bandIndex % 3) * 0.07)
      : width * (0.86 - (bandIndex % 3) * 0.07);
    const bend2X = cx - dir * Math.min(width * 0.24, isCompact ? 76 : 210);
    const stepY = startY + (cy - startY) * (0.34 + ((bandIndex * 19) % 25) / 100);
    const targetY = cy + (yRatio - 0.5) * Math.min(height * 0.54, 340);
    const endX = cx - dir * (isCompact ? 18 : 28);

    const palette = SIGNAL_PALETTE[i % SIGNAL_PALETTE.length];
    paths.push({
      points: [
        { x: edgeX, y: startY },
        { x: bend1X, y: startY },
        { x: bend2X, y: stepY },
        { x: endX, y: targetY },
      ],
      color: palette.color,
      glow: palette.glow,
      speed: 0.17 + ((i * 37) % 100) * 0.0022,
      progress: ((i * 23) % 100) / 100,
      tailLength: 0.14 + ((i * 13) % 10) * 0.012,
      width: i % 3 === 0 ? 2.1 : 1.35,
    });
  }

  return paths;
}

function buildLaserRays(count: number): LaserRay[] {
  const rayColors = [
    '251, 191, 36', // Bright Gold
    '225, 29, 72', // Crimson Rose
    '234, 88, 12', // Burnt Copper
    '16, 185, 129', // Emerald Jade
    '245, 158, 11', // Molten Amber
  ];

  const rays: LaserRay[] = [];
  for (let i = 0; i < count; i += 1) {
    const baseAngle = (i / count) * Math.PI * 2;
    rays.push({
      angle: baseAngle,
      angularVelocity: (i % 2 === 0 ? 1 : -1) * (0.04 + (i % 5) * 0.01),
      lengthFactor: 0.7 + (i % 4) * 0.14,
      color: rayColors[i % rayColors.length],
      alphaBase: 0.34 + (i % 4) * 0.08,
      phase: i * 1.17,
      pulseSpeed: 0.9 + (i % 5) * 0.3,
      thickness: i % 3 === 0 ? 2.2 : 1.25,
    });
  }
  return rays;
}

function buildSparks(count: number, maxRadius: number): EnergySpark[] {
  const sparkColors = ['#FDE68A', '#FB7185', '#34D399', '#FDBA74', '#FEF3C7'];
  const sparks: EnergySpark[] = [];
  for (let i = 0; i < count; i += 1) {
    sparks.push({
      angle: ((i * 137.5) % 360) * (Math.PI / 180),
      radius: 40 + ((i * 53) % Math.max(120, Math.floor(maxRadius))),
      speed: 42 + (i % 7) * 18,
      maxRadius,
      size: 1.3 + (i % 3) * 0.75,
      color: sparkColors[i % sparkColors.length],
      alpha: 0.52 + (i % 4) * 0.12,
    });
  }
  return sparks;
}

function samplePolyline(
  points: Array<{ x: number; y: number }>,
  t: number
): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, t));
  let totalLength = 0;
  const segLengths: number[] = [];

  for (let i = 0; i < points.length - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    totalLength += len;
  }

  let targetDist = clamped * totalLength;
  for (let i = 0; i < segLengths.length; i += 1) {
    const len = segLengths[i];
    if (targetDist <= len || i === segLengths.length - 1) {
      const localT = len > 0 ? targetDist / len : 0;
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * localT,
        y: points[i].y + (points[i + 1].y - points[i].y) * localT,
      };
    }
    targetDist -= len;
  }
  return points[points.length - 1];
}

export function DataIntelligenceAuthBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let signalPaths = buildSignalPaths(width, height);
    let laserRays = buildLaserRays(width < 640 ? 16 : 24);
    let sparks = buildSparks(width < 640 ? 28 : 54, Math.hypot(width, height) * 0.62);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      signalPaths = buildSignalPaths(width, height);
      laserRays = buildLaserRays(width < 640 ? 16 : 24);
      sparks = buildSparks(width < 640 ? 28 : 54, Math.hypot(width, height) * 0.62);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let rafId = 0;
    let lastDraw = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }

      // Smooth 30fps cap keeps mobile devices and compositor threads ultra-responsive
      if (lastDraw !== 0 && now - lastDraw < 32) {
        return;
      }
      const dt = Math.min(0.06, Math.max(0.008, (now - lastTs) / 1000));
      lastDraw = now;
      lastTs = now;
      const elapsed = now * 0.001;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxDim = Math.hypot(width, height) * 0.62;

      ctx.clearRect(0, 0, width, height);

      // 1. Concentric orbital telemetry rings & laser radar arcs
      const ringRadii = [
        Math.min(width, height) * 0.24,
        Math.min(width, height) * 0.37,
        Math.min(width, height) * 0.52,
      ];

      ringRadii.forEach((radius, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(elapsed * (idx % 2 === 0 ? 0.08 : -0.06) + idx * 0.7);
        ctx.setLineDash(idx === 1 ? [10, 14] : [3, 12]);
        ctx.lineWidth = 1.1;
        ctx.strokeStyle =
          idx === 1
            ? 'rgba(225, 29, 72, 0.28)'
            : idx === 2
              ? 'rgba(16, 185, 129, 0.2)'
              : 'rgba(251, 191, 36, 0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Active sweep arc
        ctx.setLineDash([]);
        ctx.lineWidth = idx === 0 ? 2.4 : 1.8;
        ctx.strokeStyle =
          idx === 0
            ? 'rgba(253, 230, 138, 0.72)'
            : idx === 1
              ? 'rgba(251, 113, 133, 0.62)'
              : 'rgba(52, 211, 153, 0.54)';
        ctx.beginPath();
        ctx.arc(0, 0, radius, -0.45, 0.78);
        ctx.stroke();
        ctx.restore();
      });

      // 2. Crisp radial laser filaments shooting from the core
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const ray of laserRays) {
        const currentAngle = ray.angle + (prefersReducedMotion ? 0 : elapsed * ray.angularVelocity);
        const pulse = 0.58 + 0.42 * Math.sin(elapsed * ray.pulseSpeed + ray.phase);
        const rayLen = maxDim * ray.lengthFactor;
        const xEnd = cx + Math.cos(currentAngle) * rayLen;
        const yEnd = cy + Math.sin(currentAngle) * rayLen;
        const alpha = ray.alphaBase * pulse;

        const lineGrad = ctx.createLinearGradient(cx, cy, xEnd, yEnd);
        lineGrad.addColorStop(0, `rgba(254, 243, 199, ${Math.min(0.85, alpha * 1.45)})`);
        lineGrad.addColorStop(0.32, `rgba(${ray.color}, ${alpha})`);
        lineGrad.addColorStop(1, `rgba(${ray.color}, 0)`);

        // Soft beam aura
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = ray.thickness * 4.5;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();

        // Razor laser core
        ctx.globalAlpha = 1;
        ctx.lineWidth = ray.thickness;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Structured fiber-optic signal tracks & live traveling data pulses
      ctx.save();
      for (const path of signalPaths) {
        if (!prefersReducedMotion) {
          path.progress = (path.progress + dt * path.speed) % 1.2;
        }

        // Static conduit trace
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(path.points[0].x, path.points[0].y);
        for (let p = 1; p < path.points.length; p += 1) {
          ctx.lineTo(path.points[p].x, path.points[p].y);
        }
        ctx.stroke();

        // Circuit bend nodes
        for (let p = 1; p < path.points.length - 1; p += 1) {
          const node = path.points[p];
          ctx.fillStyle = 'rgba(251, 191, 36, 0.34)';
          ctx.beginPath();
          ctx.arc(node.x, node.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Traveling glowing signal pulse
        const headT = Math.min(1, path.progress);
        const tailT = Math.max(0, path.progress - path.tailLength);
        if (headT > tailT && tailT < 1) {
          const steps = 8;
          const headPt = samplePolyline(path.points, headT);
          const tailPt = samplePolyline(path.points, tailT);
          const pulseGrad = ctx.createLinearGradient(tailPt.x, tailPt.y, headPt.x, headPt.y);
          pulseGrad.addColorStop(0, 'rgba(0,0,0,0)');
          pulseGrad.addColorStop(0.55, path.glow);
          pulseGrad.addColorStop(1, '#FFFBEB');

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let s = 0; s <= steps; s += 1) {
            const pt = samplePolyline(path.points, tailT + ((headT - tailT) * s) / steps);
            if (s === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }

          ctx.strokeStyle = path.glow;
          ctx.globalAlpha = 0.36;
          ctx.lineWidth = path.width * 4.2;
          ctx.stroke();

          ctx.globalAlpha = 1;
          ctx.strokeStyle = pulseGrad;
          ctx.lineWidth = path.width;
          ctx.stroke();

          ctx.fillStyle = path.glow;
          ctx.globalAlpha = 0.48;
          ctx.beginPath();
          ctx.arc(headPt.x, headPt.y, path.width * 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 1;
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(headPt.x, headPt.y, path.width + 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();

      // 4. Dual live frequency telemetry signal waves (top and bottom horizon)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const drawSignalWave = (
        baseY: number,
        amp: number,
        freq: number,
        speed: number,
        strokeColor: string,
        glowColor: string
      ) => {
        ctx.beginPath();
        const step = width < 640 ? 12 : 10;
        for (let x = 0; x <= width; x += step) {
          const normX = x / Math.max(1, width);
          const envelope = Math.sin(normX * Math.PI);
          const wave =
            Math.sin(normX * Math.PI * freq + elapsed * speed) * amp * 0.62 +
            Math.sin(normX * Math.PI * (freq * 2.3) - elapsed * speed * 1.45) * amp * 0.28 +
            Math.cos(normX * Math.PI * (freq * 4.1) + elapsed * speed * 2.1) * amp * 0.12;
          const y = baseY + wave * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = glowColor;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.75;
        ctx.stroke();
      };

      drawSignalWave(
        height * 0.12,
        18,
        5.5,
        2.2,
        'rgba(251, 191, 36, 0.56)',
        'rgba(245, 158, 11, 0.72)'
      );
      drawSignalWave(
        height * 0.126,
        12,
        7.5,
        -1.8,
        'rgba(251, 113, 133, 0.44)',
        'rgba(225, 29, 72, 0.62)'
      );
      drawSignalWave(
        height * 0.88,
        20,
        6.2,
        -2.4,
        'rgba(52, 211, 153, 0.54)',
        'rgba(16, 185, 129, 0.72)'
      );
      drawSignalWave(
        height * 0.886,
        14,
        8.4,
        1.9,
        'rgba(251, 146, 60, 0.46)',
        'rgba(234, 88, 12, 0.66)'
      );
      ctx.restore();

      // 5. Outward photon sparks streaming along the rays
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const spark of sparks) {
        if (!prefersReducedMotion) {
          spark.radius += spark.speed * dt;
          if (spark.radius > spark.maxRadius) {
            spark.radius = 28 + (spark.radius % 45);
          }
        }
        const x = cx + Math.cos(spark.angle) * spark.radius;
        const y = cy + Math.sin(spark.angle) * spark.radius;
        const fade = Math.sin(Math.min(1, spark.radius / spark.maxRadius) * Math.PI);
        const alpha = spark.alpha * fade;
        if (alpha <= 0.02) continue;

        const tailX = cx + Math.cos(spark.angle) * Math.max(0, spark.radius - 16);
        const tailY = cy + Math.sin(spark.angle) * Math.max(0, spark.radius - 16);
        ctx.strokeStyle = spark.color;
        ctx.globalAlpha = alpha * 0.7;
        ctx.lineWidth = spark.size;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = '#FFFBEB';
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, spark.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      data-testid="data-intelligence-auth-backdrop"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#070505]"
    >
      {/* Atmospheric warm obsidian + molten amber / crimson / emerald chambers (ZERO BLUE) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_50%_48%,rgba(245,158,11,0.28),rgba(185,28,28,0.16)_34%,rgba(12,7,8,0.92)_74%,#070505_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_14%,rgba(225,29,72,0.28)_0%,rgba(225,29,72,0.08)_26%,transparent_54%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_86%,rgba(234,88,12,0.28)_0%,rgba(234,88,12,0.09)_28%,transparent_56%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_22%_84%,rgba(16,185,129,0.2)_0%,rgba(16,185,129,0.06)_22%,transparent_48%)]" />

      {/* Conic optical light-ray sunburst radiating from behind the login card */}
      <div
        className="absolute inset-[-20%] opacity-45"
        style={{
          background:
            'repeating-conic-gradient(from 12deg at 50% 50%, rgba(251, 191, 36, 0.22) 0deg 5deg, transparent 5deg 18deg, rgba(225, 29, 72, 0.18) 18deg 22deg, transparent 22deg 36deg, rgba(16, 185, 129, 0.14) 36deg 39deg, transparent 39deg 54deg)',
          maskImage: 'radial-gradient(circle at 50% 50%, black 18%, rgba(0,0,0,0.4) 55%, transparent 86%)',
        }}
      />

      {/* Precision high-tech coordinate micro-grid */}
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(245, 158, 11, 0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(225, 29, 72, 0.18) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 80% 75% at 50% 50%, black 25%, transparent 92%)',
        }}
      />

      {/* Diagonal volumetric optical beam shafts (SVG) */}
      <svg
        className="absolute inset-0 h-full w-full opacity-65"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="twr-ray-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
            <stop offset="48%" stopColor="#FDE68A" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="twr-ray-rose" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E11D48" stopOpacity="0" />
            <stop offset="50%" stopColor="#FB7185" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#9F1239" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="twr-ray-jade" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
            <stop offset="50%" stopColor="#34D399" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points="0,30 185,0 1440,765 1225,900" fill="url(#twr-ray-gold)" />
        <polygon points="1275,0 1440,65 190,900 0,805" fill="url(#twr-ray-rose)" />
        <rect x="0" y="448" width="1440" height="4" fill="url(#twr-ray-jade)" />
      </svg>

      {/* Live Canvas: Rotating Laser Filaments, Telemetry Rings, Fiber-Optic Signal Pulses & Frequency Waves */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Center readability cushion so the Sign In card pops cleanly */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(7,5,5,0.42)_0%,rgba(7,5,5,0.14)_36%,rgba(7,5,5,0.64)_100%)]" />
    </div>
  );
}
