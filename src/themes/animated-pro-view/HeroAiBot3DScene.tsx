import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  computeFramingForAspect,
  createInitialCandles,
  pushNextCandle,
} from './heroBotTelemetry';

interface ScreenAnimator {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  update: (time: number, step: number) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Procedural fine brushed-metal micro-grain bump texture (linear data map).
 */
function createBrushedMetalTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 104 + ((y * 37) % 48);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Procedural dark carbon-fiber twill weave color + bump maps so desk surfaces render
 * deep luxury woven obsidian rather than washed-out flat grey.
 */
function createCarbonWeaveTextures(maxAniso: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const cCol = document.createElement('canvas');
  cCol.width = 128;
  cCol.height = 128;
  const ctxC = cCol.getContext('2d')!;
  ctxC.fillStyle = '#07090d';
  ctxC.fillRect(0, 0, 128, 128);

  const cBmp = document.createElement('canvas');
  cBmp.width = 128;
  cBmp.height = 128;
  const ctxB = cBmp.getContext('2d')!;
  ctxB.fillStyle = '#484848';
  ctxB.fillRect(0, 0, 128, 128);

  const cell = 16;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const diag = ((x + y) / cell) % 2 === 0;
      const gCol = ctxC.createLinearGradient(x, y, x + cell, y + cell);
      gCol.addColorStop(0, diag ? '#191f2b' : '#090c12');
      gCol.addColorStop(1, diag ? '#080b10' : '#161b26');
      ctxC.fillStyle = gCol;
      ctxC.fillRect(x + 1, y + 1, cell - 2, cell - 2);

      const gBmp = ctxB.createLinearGradient(x, y, x + cell, y + cell);
      gBmp.addColorStop(0, diag ? '#9a9a9a' : '#323232');
      gBmp.addColorStop(1, diag ? '#323232' : '#848484');
      ctxB.fillStyle = gBmp;
      ctxB.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  const colorMap = new THREE.CanvasTexture(cCol);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(9, 9);
  colorMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(cBmp);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 9);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, bumpMap };
}

/**
 * Procedural deep obsidian perforated leather maps for the ergonomic racing seat.
 */
function createPerforatedLeatherTextures(maxAniso: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const cCol = document.createElement('canvas');
  cCol.width = 128;
  cCol.height = 128;
  const ctxC = cCol.getContext('2d')!;
  ctxC.fillStyle = '#0d1017';
  ctxC.fillRect(0, 0, 128, 128);

  const cBmp = document.createElement('canvas');
  cBmp.width = 128;
  cBmp.height = 128;
  const ctxB = cBmp.getContext('2d')!;
  ctxB.fillStyle = '#929292';
  ctxB.fillRect(0, 0, 128, 128);

  for (let y = 4; y < 128; y += 8) {
    const off = (y / 8) % 2 === 0 ? 0 : 4;
    for (let x = 4 + off; x < 128; x += 8) {
      ctxC.fillStyle = '#05070a';
      ctxC.beginPath();
      ctxC.arc(x, y, 1.35, 0, Math.PI * 2);
      ctxC.fill();

      ctxB.fillStyle = '#323232';
      ctxB.beginPath();
      ctxB.arc(x, y, 1.35, 0, Math.PI * 2);
      ctxB.fill();
    }
  }

  const colorMap = new THREE.CanvasTexture(cCol);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(5, 5);
  colorMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(cBmp);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);
  bumpMap.anisotropy = maxAniso;

  return { colorMap, bumpMap };
}

/**
 * Soft studio floor shadow disc fading smoothly to 0% alpha so the PNG cutout sits naturally
 * over pure black + live paint-blast bursts without harsh circular rings.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
  g.addColorStop(0.38, 'rgba(0, 0, 0, 0.42)');
  g.addColorStop(0.72, 'rgba(0, 0, 0, 0.10)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTopCandlestickScreen(maxAniso: number): ScreenAnimator {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const candles = createInitialCandles(50, 52, 11);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;

  const update = (time: number, step: number) => {
    if (step > 0 && step % 3 === 0) {
      pushNextCandle(candles, 52);
    } else if (candles.length > 0) {
      const live = candles[candles.length - 1];
      live.close = Math.max(18, Math.min(86, live.close + Math.sin(time * 3.6) * 0.35));
      live.high = Math.max(live.high, live.close + 0.5);
      live.low = Math.min(live.low, live.close - 0.5);
    }

    const w = canvas.width;
    const h = canvas.height;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#020205');
    bg.addColorStop(0.5, '#07080d');
    bg.addColorStop(1, '#020204');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 222, 26, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 48; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 36; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Top dark terminal header strip matched to #000000 + #FFDE1A Gold
    ctx.fillStyle = 'rgba(8, 8, 12, 0.92)';
    ctx.fillRect(0, 0, w, 34);
    ctx.strokeStyle = 'rgba(255, 222, 26, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(w, 34);
    ctx.stroke();

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('BTC/USDT PERP · 15M', 18, 22);
    const liveVal = candles[candles.length - 1]?.close ?? 52;
    const displayPrice = (94200 + liveVal * 42.5).toFixed(2);
    ctx.fillStyle = '#14ef9e';
    ctx.fillText(`$${displayPrice}`, 215, 22);
    ctx.fillStyle = '#FFDE1A';
    ctx.fillText('ROSE AI · +3.84% VOL 48.2K', 330, 22);

    // Subtle anti-glare studio glass reflection sheen
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.24, 34);
    ctx.lineTo(w * 0.34, 34);
    ctx.lineTo(w * 0.16, h);
    ctx.lineTo(w * 0.06, h);
    ctx.closePath();
    const glare = ctx.createLinearGradient(0, 34, 0, h);
    glare.addColorStop(0, 'rgba(205, 242, 255, 0.055)');
    glare.addColorStop(1, 'rgba(205, 242, 255, 0.008)');
    ctx.fillStyle = glare;
    ctx.fill();
    ctx.restore();

    const padL = 22;
    const padR = 88;
    const usableW = w - padL - padR;
    const stepX = usableW / candles.length;
    const bodyW = Math.max(5.5, stepX * 0.6);
    const mapY = (v: number) => h - 42 - ((v - 8) / 88) * (h - 94);

    // Right price ladder axis
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.beginPath();
    ctx.moveTo(w - padR + 8, 34);
    ctx.lineTo(w - padR + 8, h);
    ctx.stroke();
    ctx.font = '11px monospace';
    ctx.fillStyle = 'rgba(148, 184, 212, 0.68)';
    for (let t = 0; t <= 4; t++) {
      const val = 20 + t * 16;
      const py = mapY(val);
      ctx.fillText((94200 + val * 42.5).toFixed(0), w - padR + 14, py + 4);
    }

    candles.forEach((c, idx) => {
      const cx = padL + idx * stepX + stepX * 0.5;
      const bull = c.close >= c.open;
      const col = bull ? '#14ef9e' : '#ff324b';
      const glow = bull ? 'rgba(20,239,158,0.24)' : 'rgba(255,50,75,0.24)';

      const vh = c.vol * 50;
      ctx.fillStyle = glow;
      ctx.fillRect(cx - bodyW * 0.5, h - 10 - vh, bodyW, vh);

      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, mapY(c.high));
      ctx.lineTo(cx, mapY(c.low));
      ctx.stroke();

      ctx.fillStyle = col;
      const yO = mapY(c.open);
      const yC = mapY(c.close);
      ctx.fillRect(cx - bodyW * 0.5, Math.min(yO, yC), bodyW, Math.max(4, Math.abs(yC - yO)));
    });

    // Dual EMA ribbons (Cyan fast + Amber slow)
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(56, 224, 255, 0.85)';
    ctx.beginPath();
    candles.forEach((c, idx) => {
      const cx = padL + idx * stepX + stepX * 0.5;
      const y = mapY((c.open + c.close) * 0.5 + Math.sin(idx * 0.25) * 2.5);
      if (idx === 0) ctx.moveTo(cx, y);
      else ctx.lineTo(cx, y);
    });
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255, 184, 56, 0.72)';
    ctx.beginPath();
    candles.forEach((c, idx) => {
      const cx = padL + idx * stepX + stepX * 0.5;
      const y = mapY((c.open + c.close) * 0.5 - 3.2 + Math.cos(idx * 0.16) * 2.1);
      if (idx === 0) ctx.moveTo(cx, y);
      else ctx.lineTo(cx, y);
    });
    ctx.stroke();

    const last = candles[candles.length - 1];
    if (last) {
      const ly = mapY(last.close);
      const bull = last.close >= last.open;
      const tagCol = bull ? '#14ef9e' : '#ff324b';
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = bull ? 'rgba(20,239,158,0.8)' : 'rgba(255,50,75,0.8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(16, ly);
      ctx.lineTo(w - padR + 8, ly);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = tagCol;
      ctx.fillRect(w - padR + 10, ly - 10, padR - 14, 20);
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#03100b';
      ctx.fillText((94200 + last.close * 42.5).toFixed(0), w - padR + 15, ly + 4);
    }

    texture.needsUpdate = true;
  };

  update(0, 0);
  return { canvas, ctx, texture, update };
}

function createOrderbookScreen(maxAniso: number, seedOffset: number): ScreenAnimator {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;

  const update = (time: number, _step: number) => {
    void _step;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#03080e';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(10, 22, 34, 0.9)';
    ctx.fillRect(0, 0, w, 28);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ff6b7c';
    ctx.fillText('ASKS · DEPTH', 16, 18);
    ctx.fillStyle = '#14ef9e';
    ctx.fillText('BIDS · LIQUIDITY', w * 0.54, 18);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 28, w - 16, h - 36);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 28);
    ctx.lineTo(w * 0.5, h - 8);
    ctx.stroke();

    const rows = 13;
    const rowH = (h - 46) / rows;
    for (let i = 0; i < rows; i++) {
      const y = 34 + i * rowH;
      const askW = (0.18 + 0.7 * Math.abs(Math.sin(time * 1.4 + i * 0.7 + seedOffset))) * (w * 0.44);
      const bidW = (0.18 + 0.7 * Math.abs(Math.cos(time * 1.2 + i * 0.65 + seedOffset))) * (w * 0.44);

      ctx.fillStyle = 'rgba(255, 52, 78, 0.25)';
      ctx.fillRect(w * 0.48 - askW, y + 2, askW, rowH - 5);
      ctx.fillStyle = i % 3 === 0 ? '#ff9f2e' : '#ff435c';
      ctx.fillRect(18, y + 6, 42 + ((i * 19) % 36), 3.5);
      ctx.fillStyle = 'rgba(205, 232, 250, 0.54)';
      ctx.fillRect(114, y + 6, 30 + ((i * 11) % 24), 3.5);

      ctx.fillStyle = 'rgba(16, 232, 154, 0.25)';
      ctx.fillRect(w * 0.52, y + 2, bidW, rowH - 5);
      ctx.fillStyle = i % 4 === 0 ? '#38d8ff' : '#10e89a';
      ctx.fillRect(w * 0.54, y + 6, 44 + ((i * 17) % 36), 3.5);
      ctx.fillStyle = 'rgba(205, 232, 250, 0.54)';
      ctx.fillRect(w * 0.74, y + 6, 28 + ((i * 13) % 26), 3.5);
    }

    texture.needsUpdate = true;
  };

  update(0, 0);
  return { canvas, ctx, texture, update };
}

function createSubChartScreen(maxAniso: number, seedOffset: number): ScreenAnimator {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const candles = createInitialCandles(32, 50, Math.round(seedOffset * 7) + 3);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;

  const update = (time: number, step: number) => {
    if (step > 0 && step % 4 === 0) pushNextCandle(candles, 32);
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#03080e';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(10, 22, 34, 0.9)';
    ctx.fillRect(0, 0, w, 28);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#38d8ff';
    ctx.fillText('ETH/USDT · AI SIGNAL MATRIX', 16, 18);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.64);
    ctx.lineTo(w, h * 0.64);
    ctx.stroke();

    const stepX = (w - 32) / candles.length;
    const mapY = (v: number) => h * 0.6 - ((v - 9) / 88) * (h * 0.44);

    // Subtle glowing area fill under close curve
    ctx.save();
    ctx.beginPath();
    candles.forEach((c, idx) => {
      const cx = 16 + idx * stepX + stepX * 0.5;
      const cy = mapY(c.close);
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.lineTo(w - 16, h * 0.64);
    ctx.lineTo(16, h * 0.64);
    ctx.closePath();
    const areaG = ctx.createLinearGradient(0, 28, 0, h * 0.64);
    areaG.addColorStop(0, 'rgba(20, 239, 158, 0.18)');
    areaG.addColorStop(1, 'rgba(20, 239, 158, 0.0)');
    ctx.fillStyle = areaG;
    ctx.fill();
    ctx.restore();

    candles.forEach((c, idx) => {
      const cx = 16 + idx * stepX + stepX * 0.5;
      const bull = c.close >= c.open;
      ctx.strokeStyle = bull ? '#14ef9e' : '#ff3852';
      ctx.fillStyle = bull ? '#14ef9e' : '#ff3852';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, mapY(c.high));
      ctx.lineTo(cx, mapY(c.low));
      ctx.stroke();
      const top = Math.min(mapY(c.open), mapY(c.close));
      const bh = Math.max(3, Math.abs(mapY(c.close) - mapY(c.open)));
      ctx.fillRect(cx - stepX * 0.3, top, stepX * 0.6, bh);
    });

    const bars = 28;
    const bw = (w - 36) / bars;
    for (let i = 0; i < bars; i++) {
      const amp = 0.25 + 0.75 * Math.abs(Math.sin(time * 1.15 + i * 0.32 + seedOffset));
      const bh = amp * (h * 0.26);
      ctx.fillStyle = i < bars * 0.56 ? 'rgba(20, 239, 158, 0.8)' : 'rgba(255, 68, 92, 0.74)';
      ctx.fillRect(18 + i * bw, h - 14 - bh, bw - 3, bh);
    }

    texture.needsUpdate = true;
  };

  update(0, 0);
  return { canvas, ctx, texture, update };
}

/**
 * Isolated, 100% Transparent-Background ("PNG-cutout") Full 3D Animated AI Crypto Trading Workstation:
 * - Zero room walls, zero fog haze, zero bounding boxes, zero clipping margins.
 * - Composites seamlessly directly over the pure #000000 + interactive paint-blast background.
 * - Deep woven carbon-fiber wing console, matte black perforated-leather racing chair with green trim,
 *   dark mechanical keyboard with glowing amber underglow, 4 curved crisp trading monitors, and a
 *   hyper-detailed glossy obsidian & chrome humanoid robot seated realistically typing at the console.
 */
export function HeroAiBot3DScene({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const scene = new THREE.Scene();

    const width = Math.max(1, container.clientWidth || 720);
    const height = Math.max(1, container.clientHeight || 560);
    const initialFraming = computeFramingForAspect(width / height);
    const camera = new THREE.PerspectiveCamera(initialFraming.fov, width / height, 0.1, 50);
    const lookTarget = new THREE.Vector3(
      initialFraming.centerX,
      initialFraming.centerY,
      initialFraming.centerZ,
    );
    camera.position.set(initialFraming.centerX + 0.15, 1.98, initialFraming.distance);
    camera.lookAt(lookTarget);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'grab';
    canvas.style.touchAction = 'pan-y';
    canvas.setAttribute('aria-label', 'Interactive 3D AI trading robot workstation');
    container.innerHTML = '';
    container.appendChild(canvas);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();
    track(envTarget);

    // =========================================================================
    // SCULPTED PURE-BLACK + CHAMPAGNE GOLD STUDIO LIGHTING RIG
    // Matches the #000000 + #FFDE1A + Rainbow Silk Aesthetic Seamlessly
    // =========================================================================
    const hemi = new THREE.HemisphereLight(0xfff4cc, 0x050507, 0.44);
    scene.add(hemi);

    const warmKey = new THREE.DirectionalLight(0xfff3c4, 2.15);
    warmKey.position.set(4.5, 5.2, 4.2);
    if (!isSoftwareGl) {
      warmKey.castShadow = true;
      warmKey.shadow.mapSize.set(1024, 1024);
      warmKey.shadow.camera.near = 0.5;
      warmKey.shadow.camera.far = 16;
      warmKey.shadow.camera.left = -4;
      warmKey.shadow.camera.right = 4;
      warmKey.shadow.camera.top = 4;
      warmKey.shadow.camera.bottom = -4;
      warmKey.shadow.bias = -0.0005;
      warmKey.shadow.normalBias = 0.02;
    }
    scene.add(warmKey);

    const rimLight = new THREE.DirectionalLight(0xffde1a, 2.25);
    rimLight.position.set(3.4, 3.6, -3.5);
    scene.add(rimLight);

    const coolEdgeRim = new THREE.DirectionalLight(0xb565ff, 1.05);
    coolEdgeRim.position.set(-3.8, 3.0, -2.2);
    scene.add(coolEdgeRim);

    // Harmonized Gold & Subtle Neon Emerald Display Bounce
    const screenBounce = new THREE.PointLight(0xffde1a, 1.75, 7.5, 1.8);
    screenBounce.position.set(-0.35, 1.65, 1.05);
    scene.add(screenBounce);

    const keyboardGlow = new THREE.PointLight(0xffde1a, 2.35, 3.8, 1.8);
    keyboardGlow.position.set(-0.14, 1.15, 0.52);
    scene.add(keyboardGlow);

    // =========================================================================
    // TEXTURED PBR MATERIALS (Pure Obsidian Carbon + Champagne Gold Trim)
    // =========================================================================
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const metalBumpTex = track(createBrushedMetalTexture(maxAniso));
    const carbonTex = createCarbonWeaveTextures(maxAniso);
    track(carbonTex.colorMap);
    track(carbonTex.bumpMap);
    const leatherTex = createPerforatedLeatherTextures(maxAniso);
    track(leatherTex.colorMap);
    track(leatherTex.bumpMap);
    const shadowTex = track(createContactShadowTexture());

    const glossyArmorMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x06070a,
        metalness: 0.92,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.15,
      }),
    );

    const brushedTitaniumMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x161820,
        metalness: 0.86,
        roughness: 0.34,
        bumpMap: metalBumpTex,
        bumpScale: 0.007,
        roughnessMap: metalBumpTex,
        envMapIntensity: 0.9,
      }),
    );

    const darkAnodizedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x08090d,
        metalness: 0.72,
        roughness: 0.42,
        bumpMap: metalBumpTex,
        bumpScale: 0.005,
        envMapIntensity: 0.5,
      }),
    );

    const chromeAccentMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe6c86a,
        metalness: 0.96,
        roughness: 0.14,
        envMapIntensity: 1.35,
      }),
    );

    const carbonDeskMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c0e13,
        map: carbonTex.colorMap,
        bumpMap: carbonTex.bumpMap,
        bumpScale: 0.008,
        metalness: 0.25,
        roughness: 0.46,
        clearcoat: 0.38,
        clearcoatRoughness: 0.22,
        envMapIntensity: 0.45,
      }),
    );

    const racingLeatherMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0d0f15,
        map: leatherTex.colorMap,
        bumpMap: leatherTex.bumpMap,
        bumpScale: 0.011,
        metalness: 0.05,
        roughness: 0.74,
        envMapIntensity: 0.3,
      }),
    );

    const bezelMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x050608,
        metalness: 0.65,
        roughness: 0.32,
        bumpMap: metalBumpTex,
        bumpScale: 0.004,
        envMapIntensity: 0.45,
      }),
    );

    const amberLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffde1a,
        emissive: 0xffca08,
        emissiveIntensity: 2.8,
        roughness: 0.2,
        metalness: 0.15,
      }),
    );

    const eyeLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfff3b0,
        emissive: 0xffde1a,
        emissiveIntensity: 4.4,
        roughness: 0.1,
      }),
    );

    const emeraldTrimMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffde1a,
        emissive: 0xe6b800,
        emissiveIntensity: 2.0,
        roughness: 0.22,
        metalness: 0.25,
      }),
    );

    const root = new THREE.Group();
    scene.add(root);

    // =========================================================================
    // 0. SOFT TRANSPARENT STUDIO CONTACT SHADOW + WEB 3.0 3D HOLOGRAPHIC AURA
    // =========================================================================
    const shadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 3.6)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.92,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI * 0.5;
    shadowPlane.position.set(0.05, 0.02, 0.05);
    root.add(shadowPlane);

    // Web3-inspired 3D Holographic Geodesic Constellation + Orbital Rings unifying Bot with /web3
    const web3HaloGroup = new THREE.Group();
    web3HaloGroup.position.set(-0.22, 1.52, -0.35);
    root.add(web3HaloGroup);

    const geodesicWire = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(2.15, 2)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xffde1a,
          wireframe: true,
          transparent: true,
          opacity: 0.095,
          depthWrite: false,
        }),
      ),
    );
    web3HaloGroup.add(geodesicWire);

    const nodeCount = 96;
    const nodePositions = new Float32Array(nodeCount * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const rad = 2.24 + (i % 5 === 0 ? 0.14 : 0);
      nodePositions[i * 3] = Math.cos(theta) * rAtY * rad;
      nodePositions[i * 3 + 1] = y * rad * 0.86;
      nodePositions[i * 3 + 2] = Math.sin(theta) * rAtY * rad;
    }
    const nodeGeo = track(new THREE.BufferGeometry());
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    const nodePoints = new THREE.Points(
      nodeGeo,
      track(
        new THREE.PointsMaterial({
          color: 0xffde1a,
          size: 0.052,
          transparent: true,
          opacity: 0.72,
          sizeAttenuation: true,
          depthWrite: false,
        }),
      ),
    );
    web3HaloGroup.add(nodePoints);

    const outerOrbitRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.38, 0.0085, 8, 96)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xffde1a,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        }),
      ),
    );
    outerOrbitRing.rotation.set(Math.PI * 0.42, 0.24, -0.18);
    web3HaloGroup.add(outerOrbitRing);

    const innerOrbitRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.04, 0.007, 8, 84)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
        }),
      ),
    );
    innerOrbitRing.rotation.set(-Math.PI * 0.36, -0.32, 0.22);
    web3HaloGroup.add(innerOrbitRing);

    const floorHoloRing = new THREE.Mesh(
      track(new THREE.RingGeometry(1.74, 1.765, 72)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xffde1a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
        }),
      ),
    );
    floorHoloRing.rotation.x = -Math.PI * 0.5;
    floorHoloRing.position.set(0.05, 0.024, 0.02);
    root.add(floorHoloRing);

    // =========================================================================
    // 1. SCULPTED CARBON-FIBER WING CONSOLE (y=0.94) + DARK MECHANICAL KEYBOARD
    // =========================================================================
    const deskGroup = new THREE.Group();
    root.add(deskGroup);

    const deskShape = new THREE.Shape();
    deskShape.moveTo(-1.82, 0.52);
    deskShape.quadraticCurveTo(-2.02, 0.04, -1.72, -0.74);
    deskShape.quadraticCurveTo(-0.32, -0.96, 1.0, -0.68);
    deskShape.quadraticCurveTo(1.3, -0.42, 1.12, 0.54);
    deskShape.quadraticCurveTo(0.14, 0.84, -0.88, 0.78);
    deskShape.quadraticCurveTo(-1.55, 0.74, -1.82, 0.52);

    const deskGeo = track(
      new THREE.ExtrudeGeometry(deskShape, {
        depth: 0.062,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.02,
        bevelSegments: 4,
        curveSegments: 24,
      }),
    );
    deskGeo.rotateX(Math.PI * 0.5);
    const deskSlab = new THREE.Mesh(deskGeo, carbonDeskMat);
    deskSlab.position.set(-0.22, 0.96, 0.05);
    deskSlab.receiveShadow = !isSoftwareGl;
    deskSlab.castShadow = !isSoftwareGl;
    deskGroup.add(deskSlab);

    // Dark obsidian anodized pedestal & contoured base foot (no bright grey pancake!)
    const deskPedestal = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.19, 0.84, 22)),
      darkAnodizedMat,
    );
    deskPedestal.position.set(-0.82, 0.48, -0.22);
    deskGroup.add(deskPedestal);

    const footProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.4, 0.032),
      new THREE.Vector2(0.22, 0.055),
      new THREE.Vector2(0.0, 0.06),
    ];
    const deskBaseFoot = new THREE.Mesh(
      track(new THREE.LatheGeometry(footProfile, 28)),
      darkAnodizedMat,
    );
    deskBaseFoot.position.set(-0.82, 0.02, -0.22);
    deskGroup.add(deskBaseFoot);

    // Embedded Subtle Amber LED Accent Strip on Console
    const deskLed = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.02, 0.01, 1.08, 2, 0.004)),
      amberLedMat,
    );
    deskLed.position.set(-0.08, 0.974, 0.25);
    deskLed.rotation.y = 0.22;
    deskGroup.add(deskLed);

    // Wide Dark Micro-Woven Desk Mat grounding the keyboard & mouse cleanly
    const deskMat = new THREE.Mesh(
      track(new RoundedBoxGeometry(1.58, 0.01, 0.62, 2, 0.005)),
      darkAnodizedMat,
    );
    deskMat.position.set(-0.48, 0.978, 0.33);
    deskMat.rotation.y = 0.26;
    deskGroup.add(deskMat);

    // Realistic Matte-Black Mechanical Keyboard with Glowing Amber Underglow Gaps
    const keyboardGroup = new THREE.Group();
    keyboardGroup.position.set(-0.16, 1.004, 0.28);
    keyboardGroup.rotation.y = 0.26;
    deskGroup.add(keyboardGroup);

    const kbBase = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.92, 0.044, 0.35, 3, 0.012)),
      darkAnodizedMat,
    );
    kbBase.rotation.x = 0.1;
    kbBase.castShadow = !isSoftwareGl;
    keyboardGroup.add(kbBase);

    // Recessed warm amber switch underglow plate visible cleanly between dark keys
    const kbPlate = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.84, 0.008, 0.28, 2, 0.003)),
      amberLedMat,
    );
    kbPlate.position.set(0, 0.016, 0);
    kbPlate.rotation.x = 0.1;
    keyboardGroup.add(kbPlate);

    // 52 Dark Obsidian Mechanical Keycaps with Signature #FFDE1A Gold Legend Emissive
    const KEY_ROWS = 4;
    const KEY_COLS = 13;
    const KEY_COUNT = KEY_ROWS * KEY_COLS;
    const keyGeo = track(new RoundedBoxGeometry(0.048, 0.022, 0.048, 2, 0.007));
    const keyMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x101116,
        emissive: 0xd4ac0d,
        emissiveIntensity: 0.36,
        roughness: 0.38,
        metalness: 0.28,
      }),
    );
    const keyInstanced = new THREE.InstancedMesh(keyGeo, keyMat, KEY_COUNT);
    keyInstanced.frustumCulled = false;
    const keyDummy = new THREE.Object3D();
    const keyBaseColor = new THREE.Color(0x1f1c12);
    const keyHotColor = new THREE.Color(0xffde1a);
    const keyPositions: Array<{ x: number; y: number; z: number }> = [];

    let kIdx = 0;
    for (let r = 0; r < KEY_ROWS; r++) {
      for (let c = 0; c < KEY_COLS; c++) {
        const kx = -0.39 + c * 0.065;
        const kz = -0.105 + r * 0.07;
        const ky = 0.036 - r * 0.0065;
        keyPositions.push({ x: kx, y: ky, z: kz });
        keyDummy.position.set(kx, ky, kz);
        keyDummy.rotation.set(0.1, 0, 0);
        keyDummy.updateMatrix();
        keyInstanced.setMatrixAt(kIdx, keyDummy.matrix);
        keyInstanced.setColorAt(kIdx, keyBaseColor);
        kIdx++;
      }
    }
    keyInstanced.instanceMatrix.needsUpdate = true;
    if (keyInstanced.instanceColor) keyInstanced.instanceColor.needsUpdate = true;
    keyboardGroup.add(keyInstanced);

    // Sculpted Ergonomic Wireless Mouse
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(-1.02, 0.988, 0.41);
    mouseGroup.rotation.y = 0.34;
    const mouseShell = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 22, 16)), glossyArmorMat);
    mouseShell.scale.set(0.75, 0.42, 1.38);
    mouseGroup.add(mouseShell);
    const mouseWheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 12)), amberLedMat);
    mouseWheel.rotation.z = Math.PI * 0.5;
    mouseWheel.position.set(0, 0.031, -0.052);
    mouseGroup.add(mouseWheel);
    deskGroup.add(mouseGroup);

    // =========================================================================
    // 2. ARTICULATED MULTI-ARM MONITOR WALL (4 Crisp Live Trading Screens)
    // =========================================================================
    const topScreenAnim = createTopCandlestickScreen(maxAniso);
    const leftScreenAnim = createOrderbookScreen(maxAniso, 1.1);
    const midScreenAnim = createOrderbookScreen(maxAniso, 3.7);
    const rightScreenAnim = createSubChartScreen(maxAniso, 2.3);
    const screenAnimators = [topScreenAnim, leftScreenAnim, midScreenAnim, rightScreenAnim];
    screenAnimators.forEach((s) => track(s.texture));

    const buildMonitor = (
      w: number,
      h: number,
      tex: THREE.CanvasTexture,
      emissiveBoost: number,
    ): THREE.Group => {
      const grp = new THREE.Group();
      const chassis = new THREE.Mesh(
        track(new RoundedBoxGeometry(w + 0.052, h + 0.052, 0.042, 3, 0.011)),
        bezelMat,
      );
      chassis.castShadow = !isSoftwareGl;
      grp.add(chassis);

      const vesaHub = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.18, 0.16, 0.04, 2, 0.008)),
        brushedTitaniumMat,
      );
      vesaHub.position.set(0, 0, -0.034);
      grp.add(vesaHub);

      // Matte anti-reflective OLED panel (zero harsh spotlight washout blobs!)
      const displayMat = track(
        new THREE.MeshPhysicalMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: emissiveBoost,
          roughness: 0.44,
          metalness: 0.0,
          clearcoat: 0.12,
          clearcoatRoughness: 0.25,
          envMapIntensity: 0.28,
        }),
      );
      const display = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), displayMat);
      display.position.z = 0.0225;
      grp.add(display);
      return grp;
    };

    const monitorWall = new THREE.Group();
    root.add(monitorWall);

    const topMonitor = buildMonitor(2.14, 0.82, topScreenAnim.texture, 1.32);
    topMonitor.position.set(-0.96, 2.28, -0.34);
    topMonitor.rotation.set(0.06, 0.38, 0);
    monitorWall.add(topMonitor);

    const lowerLeft = buildMonitor(0.92, 0.64, leftScreenAnim.texture, 1.24);
    lowerLeft.position.set(-1.58, 1.48, 0.04);
    lowerLeft.rotation.set(-0.02, 0.54, 0);
    monitorWall.add(lowerLeft);

    const lowerMid = buildMonitor(0.92, 0.64, midScreenAnim.texture, 1.26);
    lowerMid.position.set(-0.74, 1.48, -0.36);
    lowerMid.rotation.set(-0.02, 0.34, 0);
    monitorWall.add(lowerMid);

    const lowerRight = buildMonitor(0.92, 0.64, rightScreenAnim.texture, 1.24);
    lowerRight.position.set(0.14, 1.48, -0.64);
    lowerRight.rotation.set(-0.02, 0.14, 0);
    monitorWall.add(lowerRight);

    const standPillar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.038, 0.052, 1.54, 18)),
      darkAnodizedMat,
    );
    standPillar.position.set(-0.98, 1.66, -0.62);
    monitorWall.add(standPillar);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.58, 1.48, -0.04),
      new THREE.Vector3(-0.98, 1.48, -0.62),
      new THREE.Vector3(0.14, 1.48, -0.7),
    ]);
    const armTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(armCurve, 24, 0.022, 10, false)),
      brushedTitaniumMat,
    );
    monitorWall.add(armTube);

    // =========================================================================
    // 3. SCULPTED BLACK PERFORATED-LEATHER RACING CHAIR (Seat at y=0.63 Below Desk!)
    // =========================================================================
    const chairGroup = new THREE.Group();
    chairGroup.position.set(1.16, 0.0, 0.24);
    chairGroup.rotation.y = -0.34;
    root.add(chairGroup);

    const chairPiston = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.04, 0.05, 0.54, 16)),
      darkAnodizedMat,
    );
    chairPiston.position.set(0, 0.34, 0);
    chairGroup.add(chairPiston);

    const starLegGeo = track(new RoundedBoxGeometry(0.54, 0.045, 0.06, 2, 0.015));
    const casterGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 0.032, 14));
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const leg = new THREE.Mesh(starLegGeo, darkAnodizedMat);
      leg.position.set(Math.cos(ang) * 0.23, 0.08, Math.sin(ang) * 0.23);
      leg.rotation.y = -ang;
      chairGroup.add(leg);

      const wheel = new THREE.Mesh(casterGeo, glossyArmorMat);
      wheel.rotation.x = Math.PI * 0.5;
      wheel.position.set(Math.cos(ang) * 0.46, 0.035, Math.sin(ang) * 0.46);
      chairGroup.add(wheel);
    }

    // Seat Cushion positioned realistically at y=0.63 (cleanly beneath the y=0.96 desk!)
    const seatCushion = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.78, 0.12, 0.74, 4, 0.045)),
      racingLeatherMat,
    );
    seatCushion.position.set(0, 0.63, 0);
    chairGroup.add(seatCushion);

    // Sculpted Racing Backrest
    const backShape = new THREE.Shape();
    backShape.moveTo(-0.31, -0.58);
    backShape.lineTo(0.31, -0.58);
    backShape.quadraticCurveTo(0.38, -0.08, 0.32, 0.28);
    backShape.quadraticCurveTo(0.24, 0.62, 0.15, 0.66);
    backShape.lineTo(-0.15, 0.66);
    backShape.quadraticCurveTo(-0.24, 0.62, -0.32, 0.28);
    backShape.quadraticCurveTo(-0.38, -0.08, -0.31, -0.58);
    const backGeo = track(
      new THREE.ExtrudeGeometry(backShape, {
        depth: 0.095,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.026,
        bevelSegments: 4,
      }),
    );
    backGeo.rotateY(Math.PI * 0.5);
    const backRest = new THREE.Mesh(backGeo, racingLeatherMat);
    backRest.position.set(0.24, 1.24, 0);
    backRest.rotation.z = -0.17;
    backRest.castShadow = !isSoftwareGl;
    chairGroup.add(backRest);

    const bolsterGeo = track(new RoundedBoxGeometry(0.12, 1.02, 0.12, 3, 0.04));
    const bolsterL = new THREE.Mesh(bolsterGeo, glossyArmorMat);
    bolsterL.position.set(0.19, 1.2, 0.32);
    bolsterL.rotation.set(0.1, 0.34, -0.17);
    chairGroup.add(bolsterL);

    const bolsterR = new THREE.Mesh(bolsterGeo, glossyArmorMat);
    bolsterR.position.set(0.19, 1.2, -0.32);
    bolsterR.rotation.set(-0.1, -0.34, -0.17);
    chairGroup.add(bolsterR);

    // Signature emerald green racing chair side piping (matches reference green accent)
    const greenPipingGeo = track(new RoundedBoxGeometry(0.016, 0.56, 0.02, 2, 0.005));
    const chairGreenL = new THREE.Mesh(greenPipingGeo, emeraldTrimMat);
    chairGreenL.position.set(0.24, 1.05, 0.37);
    chairGreenL.rotation.z = -0.17;
    chairGroup.add(chairGreenL);

    const chairGreenR = new THREE.Mesh(greenPipingGeo, emeraldTrimMat);
    chairGreenR.position.set(0.24, 1.05, -0.37);
    chairGreenR.rotation.z = -0.17;
    chairGroup.add(chairGreenR);

    // =========================================================================
    // 4. HYPER-DETAILED ARTICULATED HUMANOID AI TRADING ROBOT (Realistic Seated Fit!)
    // =========================================================================
    const robotGroup = new THREE.Group();
    // Hips seated squarely on cushion (y=0.71) so thighs & knees tuck naturally UNDER the y=0.96 desk
    robotGroup.position.set(0.92, 0.71, 0.25);
    robotGroup.rotation.y = -Math.PI * 0.62;
    root.add(robotGroup);

    // Full Articulated Seated Legs (Thighs -> Knees -> Shins -> Mechanical Feet)
    const thighGeo = track(new THREE.CapsuleGeometry(0.095, 0.34, 8, 16));
    const kneeGeo = track(new THREE.SphereGeometry(0.088, 16, 14));
    const shinGeo = track(new THREE.CapsuleGeometry(0.075, 0.36, 8, 16));
    const footGeo = track(new RoundedBoxGeometry(0.14, 0.07, 0.24, 2, 0.024));
    [-1, 1].forEach((side) => {
      const thigh = new THREE.Mesh(thighGeo, glossyArmorMat);
      thigh.rotation.x = Math.PI * 0.52;
      thigh.rotation.z = side * -0.1;
      thigh.position.set(side * 0.14, -0.02, 0.22);
      robotGroup.add(thigh);

      const knee = new THREE.Mesh(kneeGeo, brushedTitaniumMat);
      knee.position.set(side * 0.16, -0.05, 0.44);
      robotGroup.add(knee);

      const shin = new THREE.Mesh(shinGeo, glossyArmorMat);
      shin.rotation.x = 0.08;
      shin.position.set(side * 0.16, -0.32, 0.47);
      robotGroup.add(shin);

      const foot = new THREE.Mesh(footGeo, brushedTitaniumMat);
      foot.position.set(side * 0.16, -0.57, 0.54);
      robotGroup.add(foot);
    });

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.04, 0);
    robotGroup.add(torsoPivot);

    // Segmented Ribbed Hydraulic Abdomen (LatheGeometry silhouette)
    const waistProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.2, 0.02),
      new THREE.Vector2(0.16, 0.15),
      new THREE.Vector2(0.18, 0.26),
      new THREE.Vector2(0.15, 0.36),
      new THREE.Vector2(0.0, 0.38),
    ];
    const waistCore = new THREE.Mesh(track(new THREE.LatheGeometry(waistProfile, 24)), brushedTitaniumMat);
    torsoPivot.add(waistCore);

    // Sculpted Glossy Obsidian Pectoral Armor Carapace
    const chestArmor = new THREE.Mesh(track(new THREE.SphereGeometry(0.31, 28, 24)), glossyArmorMat);
    chestArmor.scale.set(0.95, 1.16, 0.78);
    chestArmor.position.set(0, 0.56, 0.04);
    chestArmor.castShadow = !isSoftwareGl;
    torsoPivot.add(chestArmor);

    const chestPlate = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.4, 0.22, 0.13, 3, 0.036)),
      brushedTitaniumMat,
    );
    chestPlate.position.set(0, 0.64, 0.2);
    chestPlate.rotation.x = 0.22;
    torsoPivot.add(chestPlate);

    const chestCoreStrip = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.14, 0.024, 0.032, 2, 0.008)),
      amberLedMat,
    );
    chestCoreStrip.position.set(0, 0.62, 0.275);
    torsoPivot.add(chestCoreStrip);

    // Contoured Dorsal Armored Spine Reactor Shell (Sleek capsule silhouette instead of flat box)
    const backShell = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.16, 0.32, 10, 20)), glossyArmorMat);
    backShell.scale.set(1.1, 1.0, 0.72);
    backShell.position.set(0, 0.58, -0.18);
    backShell.rotation.x = -0.15;
    torsoPivot.add(backShell);

    const spineFin = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.055, 0.38, 0.1, 2, 0.018)),
      chromeAccentMat,
    );
    spineFin.position.set(0, 0.62, -0.27);
    spineFin.rotation.x = -0.15;
    torsoPivot.add(spineFin);

    const dorsalLed = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.018, 0.26, 0.025, 2, 0.006)),
      amberLedMat,
    );
    dorsalLed.position.set(0, 0.62, -0.32);
    dorsalLed.rotation.x = -0.15;
    torsoPivot.add(dorsalLed);

    // Articulated Neck + Braided Power Conduits + Sculpted Visor Helmet
    const neck = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.078, 0.105, 0.22, 18)),
      brushedTitaniumMat,
    );
    neck.position.set(0, 0.96, 0.06);
    neck.rotation.x = 0.22;
    torsoPivot.add(neck);

    [-1, 0, 1].forEach((offset) => {
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(offset * 0.052, 0.8, -0.13),
        new THREE.Vector3(offset * 0.06, 0.98, -0.09),
        new THREE.Vector3(offset * 0.042, 1.14, 0.02),
      ]);
      const cable = new THREE.Mesh(
        track(new THREE.TubeGeometry(cableCurve, 14, 0.014, 8, false)),
        chromeAccentMat,
      );
      torsoPivot.add(cable);
    });

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.14, 0.12);
    torsoPivot.add(headPivot);

    const cranium = new THREE.Mesh(track(new THREE.SphereGeometry(0.225, 32, 26)), glossyArmorMat);
    cranium.scale.set(0.84, 1.04, 1.16);
    cranium.castShadow = !isSoftwareGl;
    headPivot.add(cranium);

    const faceplate = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 28, 22)), glossyArmorMat);
    faceplate.scale.set(0.8, 0.94, 1.04);
    faceplate.position.set(0, -0.045, 0.08);
    faceplate.rotation.x = 0.24;
    headPivot.add(faceplate);

    // Sleek flush obsidian optic visor contour
    const visorBand = new THREE.Mesh(track(new THREE.SphereGeometry(0.184, 24, 18)), glossyArmorMat);
    visorBand.scale.set(0.82, 0.36, 1.0);
    visorBand.position.set(0, -0.012, 0.085);
    headPivot.add(visorBand);

    const jawGuard = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.18, 0.068, 0.2, 3, 0.022)),
      brushedTitaniumMat,
    );
    jawGuard.position.set(0, -0.155, 0.105);
    jawGuard.rotation.x = 0.34;
    headPivot.add(jawGuard);

    const crownCrest = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.032, 0.036, 0.32, 2, 0.01)),
      chromeAccentMat,
    );
    crownCrest.position.set(0, 0.215, -0.01);
    crownCrest.rotation.x = 0.12;
    headPivot.add(crownCrest);

    const eyeGeo = track(new THREE.SphereGeometry(0.03, 16, 12));
    const templeGeo = track(new THREE.BoxGeometry(0.016, 0.01, 0.032));
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, eyeLedMat);
      eye.scale.set(1.42, 0.68, 0.65);
      eye.position.set(side * 0.08, -0.018, 0.258);
      eye.rotation.z = side * 0.2;
      headPivot.add(eye);

      const temple = new THREE.Mesh(templeGeo, amberLedMat);
      temple.position.set(side * 0.148, 0.038, 0.145);
      headPivot.add(temple);

      const earPod = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.056, 0.056, 0.042, 22)),
        brushedTitaniumMat,
      );
      earPod.rotation.z = Math.PI * 0.5;
      earPod.position.set(side * 0.185, 0.01, -0.01);
      headPivot.add(earPod);

      const earRing = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.052, 0.008, 12, 26)),
        chromeAccentMat,
      );
      earRing.rotation.y = Math.PI * 0.5;
      earRing.position.set(side * 0.205, 0.01, -0.01);
      headPivot.add(earRing);
    });

    interface ArmRig {
      shoulder: THREE.Group;
      elbow: THREE.Group;
      wrist: THREE.Group;
      fingers: THREE.Group[];
    }

    const buildArm = (side: -1 | 1): ArmRig => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.35, 0.74, 0.04);
      torsoPivot.add(shoulder);

      // Contoured Spherical Pauldron Dome (replaces blocky box slab)
      const pauldron = new THREE.Mesh(track(new THREE.SphereGeometry(0.145, 22, 18)), glossyArmorMat);
      pauldron.scale.set(0.92, 0.96, 1.15);
      pauldron.position.set(side * 0.02, 0.02, 0);
      shoulder.add(pauldron);

      const shoulderRing = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.105, 0.012, 10, 22)),
        chromeAccentMat,
      );
      shoulderRing.rotation.y = Math.PI * 0.5;
      shoulderRing.position.set(side * 0.075, 0.01, 0);
      shoulder.add(shoulderRing);

      const upperArm = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.074, 0.062, 0.48, 18)),
        glossyArmorMat,
      );
      upperArm.position.set(0, -0.25, 0.04);
      upperArm.rotation.x = 0.24;
      shoulder.add(upperArm);

      const bicepPiston = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 12)),
        chromeAccentMat,
      );
      bicepPiston.position.set(side * 0.05, -0.25, 0.08);
      bicepPiston.rotation.x = 0.24;
      shoulder.add(bicepPiston);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.49, 0.11);
      shoulder.add(elbow);

      const elbowCore = new THREE.Mesh(track(new THREE.SphereGeometry(0.072, 18, 14)), brushedTitaniumMat);
      elbow.add(elbowCore);

      const elbowRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.064, 0.012, 10, 22)), chromeAccentMat);
      elbowRing.rotation.y = Math.PI * 0.5;
      elbow.add(elbowRing);

      const forearm = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.135, 0.125, 0.52, 3, 0.032)),
        glossyArmorMat,
      );
      forearm.position.set(0, -0.01, 0.26);
      forearm.castShadow = !isSoftwareGl;
      elbow.add(forearm);

      const forearmArmor = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.095, 0.028, 0.4, 2, 0.01)),
        chromeAccentMat,
      );
      forearmArmor.position.set(0, 0.062, 0.26);
      elbow.add(forearmArmor);

      const armLed = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.018, 0.024, 0.32, 2, 0.006)),
        amberLedMat,
      );
      armLed.position.set(side * 0.07, 0.005, 0.27);
      elbow.add(armLed);

      const wrist = new THREE.Group();
      wrist.position.set(0, -0.01, 0.53);
      elbow.add(wrist);

      const palm = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.12, 0.035, 0.125, 2, 0.012)),
        chromeAccentMat,
      );
      palm.position.set(0, 0, 0.042);
      wrist.add(palm);

      const fingers: THREE.Group[] = [];
      const proxGeo = track(new RoundedBoxGeometry(0.02, 0.02, 0.062, 2, 0.006));
      const distGeo = track(new RoundedBoxGeometry(0.017, 0.018, 0.052, 2, 0.005));
      for (let f = 0; f < 4; f++) {
        const fingerRoot = new THREE.Group();
        fingerRoot.position.set(-0.042 + f * 0.028, 0.0, 0.1);
        fingerRoot.rotation.x = 0.36;

        const prox = new THREE.Mesh(proxGeo, brushedTitaniumMat);
        prox.position.set(0, 0, 0.03);
        fingerRoot.add(prox);

        const dist = new THREE.Mesh(distGeo, chromeAccentMat);
        dist.position.set(0, -0.013, 0.074);
        dist.rotation.x = 0.48;
        fingerRoot.add(dist);

        wrist.add(fingerRoot);
        fingers.push(fingerRoot);
      }

      shoulder.rotation.set(-0.42, side * -0.18, side * 0.12);
      elbow.rotation.set(0.18, side * -0.22, 0);
      return { shoulder, elbow, wrist, fingers };
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // INTERACTIVE 3D CAMERA PARALLAX & DRAG ORBIT
    // =========================================================================
    let targetYaw = 0;
    let targetPitch = 0;
    let currentYaw = 0;
    let currentPitch = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragBaseYaw = 0;
    let dragBasePitch = 0;
    let camDistance = initialFraming.distance;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragBaseYaw = targetYaw;
      dragBasePitch = targetPitch;
      canvas.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (isDragging) {
        const dx = (e.clientX - dragStartX) / Math.max(200, rect.width);
        const dy = (e.clientY - dragStartY) / Math.max(200, rect.height);
        targetYaw = THREE.MathUtils.clamp(dragBaseYaw + dx * 1.15, -0.58, 0.58);
        targetPitch = THREE.MathUtils.clamp(dragBasePitch + dy * 0.55, -0.24, 0.26);
        return;
      }
      if (rect.width > 0 && rect.height > 0) {
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        if (Math.abs(nx) <= 0.65 && Math.abs(ny) <= 0.65) {
          targetYaw = THREE.MathUtils.clamp(nx * 0.34, -0.2, 0.2);
          targetPitch = THREE.MathUtils.clamp(ny * 0.18, -0.11, 0.11);
        }
      }
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      canvas.style.cursor = 'grab';
    };

    const onPointerLeave = () => {
      if (!isDragging) {
        targetYaw = 0;
        targetPitch = 0;
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const asp = w / h;
      const framing = computeFramingForAspect(asp);
      camDistance = framing.distance;
      lookTarget.set(framing.centerX, framing.centerY, framing.centerZ);
      camera.fov = framing.fov;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // =========================================================================
    // ANIMATION LOOP (Software-WebGL Safe)
    // =========================================================================
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastScreenUpdate = 0;
    let screenStep = 0;
    let activeKeyA = 18;
    let activeKeyB = 34;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (!document.hidden) {
        const motionScale = reducedMotionRef.current ? 0.18 : 1.0;
        elapsed += dt * motionScale;

        currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 5.5, dt);
        currentPitch = THREE.MathUtils.damp(currentPitch, targetPitch, 5.5, dt);
        const orbitIdle = reducedMotionRef.current ? 0 : Math.sin(elapsed * 0.34) * 0.055;
        const yaw = currentYaw + orbitIdle;
        const pitch = currentPitch;

        camera.position.set(
          lookTarget.x + Math.sin(yaw + 0.03) * camDistance,
          1.98 + pitch * 1.35 + Math.sin(elapsed * 0.7) * 0.02,
          lookTarget.z + Math.cos(yaw + 0.03) * camDistance,
        );
        camera.lookAt(lookTarget);

        torsoPivot.position.y = 0.04 + Math.sin(elapsed * 1.45) * 0.015;
        torsoPivot.rotation.x = 0.08 + Math.sin(elapsed * 0.9) * 0.018;

        headPivot.rotation.y = Math.sin(elapsed * 0.62) * 0.25 + Math.sin(elapsed * 1.35) * 0.05;
        headPivot.rotation.x = 0.08 + Math.sin(elapsed * 0.48) * 0.12;
        headPivot.rotation.z = Math.sin(elapsed * 0.52) * 0.03;

        const typeL = Math.sin(elapsed * 8.2);
        const typeR = Math.sin(elapsed * 9.4 + 1.4);
        leftArm.elbow.rotation.x = 0.18 + typeL * 0.025;
        rightArm.elbow.rotation.x = 0.18 + typeR * 0.025;
        leftArm.wrist.rotation.x = typeL * 0.09;
        rightArm.wrist.rotation.x = typeR * 0.09;

        leftArm.fingers.forEach((f, idx) => {
          f.rotation.x = 0.36 + Math.sin(elapsed * 11.5 + idx * 1.45) * 0.18;
        });
        rightArm.fingers.forEach((f, idx) => {
          f.rotation.x = 0.36 + Math.cos(elapsed * 12.2 + idx * 1.35) * 0.18;
        });

        if (now - lastScreenUpdate > 165) {
          lastScreenUpdate = now;
          screenStep += 1;
          for (let i = 0; i < screenAnimators.length; i++) {
            screenAnimators[i].update(elapsed, screenStep);
          }

          [activeKeyA, activeKeyB].forEach((idx) => {
            const p = keyPositions[idx];
            keyDummy.position.set(p.x, p.y, p.z);
            keyDummy.rotation.set(0.1, 0, 0);
            keyDummy.updateMatrix();
            keyInstanced.setMatrixAt(idx, keyDummy.matrix);
            keyInstanced.setColorAt(idx, keyBaseColor);
          });

          activeKeyA = (13 + Math.floor(Math.random() * 20)) % KEY_COUNT;
          activeKeyB = (26 + Math.floor(Math.random() * 24)) % KEY_COUNT;
          [activeKeyA, activeKeyB].forEach((idx) => {
            const p = keyPositions[idx];
            keyDummy.position.set(p.x, p.y - 0.008, p.z);
            keyDummy.rotation.set(0.1, 0, 0);
            keyDummy.updateMatrix();
            keyInstanced.setMatrixAt(idx, keyDummy.matrix);
            keyInstanced.setColorAt(idx, keyHotColor);
          });
          keyInstanced.instanceMatrix.needsUpdate = true;
          if (keyInstanced.instanceColor) keyInstanced.instanceColor.needsUpdate = true;
        }

        keyboardGlow.intensity = 2.25 + Math.sin(elapsed * 9.0) * 0.32;
        screenBounce.intensity = 1.7 + Math.sin(elapsed * 2.4) * 0.22;

        // Animate Web3 holographic constellation & orbital rings smoothly around workstation
        geodesicWire.rotation.y = elapsed * 0.14;
        geodesicWire.rotation.x = Math.sin(elapsed * 0.22) * 0.08;
        nodePoints.rotation.y = -elapsed * 0.19;
        nodePoints.rotation.z = Math.cos(elapsed * 0.18) * 0.06;
        outerOrbitRing.rotation.z = -0.18 + elapsed * 0.16;
        innerOrbitRing.rotation.z = 0.22 - elapsed * 0.21;
        floorHoloRing.rotation.z = elapsed * 0.1;

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      });
      renderer.dispose();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="hero-ai-bot-3d-scene"
      className="relative w-full h-full select-none touch-pan-y"
    />
  );
}
