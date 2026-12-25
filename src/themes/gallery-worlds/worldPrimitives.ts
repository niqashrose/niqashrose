import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';

export interface WorldSharedMaterials {
  obsidian: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  gold: THREE.MeshPhysicalMaterial;
  glassDark: THREE.MeshPhysicalMaterial;
  cyanEmit: THREE.MeshBasicMaterial;
  goldEmit: THREE.MeshBasicMaterial;
  emeraldEmit: THREE.MeshBasicMaterial;
  roseEmit: THREE.MeshBasicMaterial;
  violetEmit: THREE.MeshBasicMaterial;
  amberEmit: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createSharedWorldMaterials(bumpMap: THREE.Texture): WorldSharedMaterials {
  const mats: Omit<WorldSharedMaterials, 'dispose'> = {
    obsidian: new THREE.MeshStandardMaterial({
      color: 0x0b0e15,
      metalness: 0.72,
      roughness: 0.3,
      bumpMap,
      bumpScale: 0.015,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      color: 0x1b202b,
      metalness: 0.85,
      roughness: 0.32,
      bumpMap,
      bumpScale: 0.018,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: 0x384152,
      metalness: 0.88,
      roughness: 0.25,
      bumpMap,
      bumpScale: 0.016,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xdbe2ec,
      metalness: 0.96,
      roughness: 0.14,
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xffde1a,
      metalness: 0.93,
      roughness: 0.18,
      clearcoat: 0.6,
      emissive: 0x5c4600,
      emissiveIntensity: 0.42,
    }),
    glassDark: new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.15,
      roughness: 0.12,
      transparent: true,
      opacity: 0.52,
      clearcoat: 1.0,
      depthWrite: false,
    }),
    cyanEmit: new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    goldEmit: new THREE.MeshBasicMaterial({ color: 0xffde1a }),
    emeraldEmit: new THREE.MeshBasicMaterial({ color: 0x10b981 }),
    roseEmit: new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    violetEmit: new THREE.MeshBasicMaterial({ color: 0xa855f7 }),
    amberEmit: new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  };

  return {
    ...mats,
    dispose: () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}

/** Procedural skyscraper window facade CanvasTexture (SRGB) */
export function createBuildingFacadeTexture(
  accentHex: string,
  secondaryHex: string,
  aniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070B14';
  ctx.fillRect(0, 0, 256, 512);

  // Structural vertical mullions
  ctx.fillStyle = '#111827';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 4, 512);
  }

  // Illuminated office/trading floor windows (deterministic pseudo-random)
  for (let row = 0; row < 32; row++) {
    const y = row * 16 + 4;
    for (let col = 0; col < 8; col++) {
      const x = col * 32 + 6;
      const hash = ((row * 37 + col * 17) ^ (row * 13)) & 31;
      if (hash > 18) {
        ctx.fillStyle = hash > 27 ? accentHex : hash > 23 ? secondaryHex : '#94A3B8';
        ctx.globalAlpha = hash > 27 ? 0.85 : 0.42;
        ctx.fillRect(x, y, 22, 8);
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x, y, 22, 8);
      }
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.max(1, Math.min(8, aniso));
  return tex;
}

/** Procedural supercomputer server blade LED rack CanvasTexture (SRGB) */
export function createServerRackTexture(accentHex: string, aniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#05060D';
  ctx.fillRect(0, 0, 256, 512);

  for (let slot = 0; slot < 24; slot++) {
    const y = slot * 21 + 4;
    ctx.fillStyle = '#101424';
    ctx.fillRect(10, y, 236, 15);

    // Ventilation slits
    ctx.fillStyle = '#070912';
    for (let vx = 18; vx < 140; vx += 12) {
      ctx.fillRect(vx, y + 3, 6, 9);
    }

    // Telemetry status bars
    const h = (slot * 29 + 7) % 11;
    ctx.fillStyle = h < 3 ? '#FFDE1A' : h < 7 ? accentHex : '#38BDF8';
    ctx.fillRect(156, y + 5, 16 + (h * 5), 4);
    ctx.fillStyle = h % 2 === 0 ? '#10B981' : '#A855F7';
    ctx.fillRect(226, y + 4, 8, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, aniso));
  return tex;
}

/** Dynamic live-market CanvasTexture rendered onto 3D Jumbotrons & trading screens */
export interface LiveMarketScreenCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastSig: string;
  dispose: () => void;
}

export function createLiveMarketScreen(aniso: number): LiveMarketScreenCanvas {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, Math.min(8, aniso));
  return {
    canvas,
    ctx,
    texture,
    lastSig: '',
    dispose: () => texture.dispose(),
  };
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return `$${p.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  return `$${p.toFixed(4)}`;
}

/** Redraws real Trade With Rose market telemetry onto 3D displays (never invents prices) */
export function updateLiveMarketScreen(
  screen: LiveMarketScreenCanvas,
  snap: LiveUniverseMarketSnapshot,
  headerLabel: string,
  accentHex: string,
): void {
  const sig = `${headerLabel}|${snap.status}|${snap.coins.length}|${snap.coins[0]?.price ?? 0}|${snap.candles.length}|${snap.candles[snap.candles.length - 1]?.close ?? 0}`;
  if (sig === screen.lastSig) return;
  screen.lastSig = sig;

  const { ctx, canvas } = screen;
  const W = canvas.width;
  const H = canvas.height;

  // Deep obsidian display background
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#070C17');
  grad.addColorStop(1, '#04060C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle calibration grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  ctx.lineWidth = 1;
  for (let x = 64; x < W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x, H - 16);
    ctx.stroke();
  }
  for (let y = 96; y < H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(W - 16, y);
    ctx.stroke();
  }

  // Top header bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 60, W, 3);

  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(headerLabel, 24, 39);

  const badgeColor =
    snap.status === 'live' ? '#10B981' : snap.status === 'cached' ? '#F59E0B' : '#38BDF8';
  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.arc(W - 220, 31, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 17px monospace';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(
    snap.status === 'live' ? 'LIVE FEED' : snap.status === 'cached' ? 'CACHED FEED' : 'SYNCING FEED',
    W - 202,
    37,
  );

  // Left: real candlestick chart
  const chartX = 28;
  const chartY = 86;
  const chartW = 630;
  const chartH = 396;
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.strokeRect(chartX, chartY, chartW, chartH);

  if (snap.candles.length >= 2) {
    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of snap.candles) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    const span = Math.max(1e-6, maxP - minP);
    const step = (chartW - 36) / snap.candles.length;
    snap.candles.forEach((c, i) => {
      const cx = chartX + 18 + i * step + step * 0.5;
      const yHigh = chartY + 24 + (1 - (c.high - minP) / span) * (chartH - 56);
      const yLow = chartY + 24 + (1 - (c.low - minP) / span) * (chartH - 56);
      const yOpen = chartY + 24 + (1 - (c.open - minP) / span) * (chartH - 56);
      const yClose = chartY + 24 + (1 - (c.close - minP) / span) * (chartH - 56);
      const bull = c.close >= c.open;
      ctx.strokeStyle = bull ? '#34D399' : '#FB7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, yHigh);
      ctx.lineTo(cx, yLow);
      ctx.stroke();

      ctx.fillStyle = bull ? '#10B981' : '#F43F5E';
      const top = Math.min(yOpen, yClose);
      const h = Math.max(4, Math.abs(yClose - yOpen));
      ctx.fillRect(cx - step * 0.32, top, step * 0.64, h);
    });

    ctx.font = '700 15px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`BTC/USDT 15M · HIGH ${fmtPrice(maxP)} · LOW ${fmtPrice(minP)}`, chartX + 14, chartY + chartH - 10);
  } else {
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('Awaiting Authorized Exchange Candles…', chartX + 120, chartY + chartH / 2);
  }

  // Right: real coin ticker rows
  const listX = 682;
  const listW = W - listX - 24;
  const coins = snap.coins.slice(0, 6);
  if (coins.length > 0) {
    coins.forEach((c, i) => {
      const ry = 88 + i * 66;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(listX, ry, listW, 56);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.strokeRect(listX, ry, listW, 56);

      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(c.symbol, listX + 14, ry + 35);

      ctx.font = '700 19px monospace';
      ctx.fillStyle = '#FFDE1A';
      ctx.fillText(fmtPrice(c.price), listX + 102, ry + 35);

      const up = c.change24h >= 0;
      ctx.fillStyle = up ? '#10B981' : '#F43F5E';
      ctx.fillText(`${up ? '+' : ''}${c.change24h.toFixed(2)}%`, listX + listW - 88, ry + 35);
    });
  } else {
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('Connecting live prices…', listX + 24, 150);
  }

  screen.texture.needsUpdate = true;
}

/** Articulated Humanoid Robot Operator / Engineer (pivot at feet bottom-center) */
export interface HumanoidRobotRig {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
}

export function createHumanoidRobot(
  mats: WorldSharedMaterials,
  visorMat: THREE.Material,
  seated = false,
): HumanoidRobotRig {
  const root = new THREE.Group();

  // Legs / Base pedestal
  const legY = seated ? 0.55 : 0.95;
  for (const side of [-0.22, 0.22]) {
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.08, 0.34, 2, 0.02), mats.obsidian);
    foot.position.set(side, 0.04, 0.05);
    root.add(foot);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, seated ? 0.48 : 0.46, 12), mats.gunmetal);
    shin.position.set(side, seated ? 0.3 : 0.3, 0);
    root.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), mats.gold);
    knee.position.set(side, seated ? 0.54 : 0.54, 0);
    root.add(knee);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.44, 12), mats.titanium);
    if (seated) {
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(side, 0.56, -0.2);
    } else {
      thigh.position.set(side, 0.76, 0);
    }
    root.add(thigh);
  }

  // Pelvis
  const pelvis = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.22, 0.34, 2, 0.04), mats.obsidian);
  pelvis.position.set(0, legY, seated ? -0.34 : 0);
  root.add(pelvis);

  // Articulated Torso
  const torso = new THREE.Group();
  torso.position.set(0, legY + 0.12, seated ? -0.34 : 0);
  root.add(torso);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.24, 14), mats.gunmetal);
  waist.position.y = 0.12;
  torso.add(waist);

  const chest = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.58, 0.38, 3, 0.06), mats.titanium);
  chest.position.y = 0.5;
  torso.add(chest);

  const chestPlate = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.34, 0.08, 2, 0.03), mats.obsidian);
  chestPlate.position.set(0, 0.52, 0.18);
  torso.add(chestPlate);

  const coreEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), visorMat);
  coreEmblem.position.set(0, 0.52, 0.24);
  torso.add(coreEmblem);

  // Articulated Head & glowing optical visor
  const head = new THREE.Group();
  head.position.set(0, 0.86, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), mats.gunmetal);
  neck.position.y = 0.04;
  head.add(neck);

  const cranium = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.34, 0.36, 3, 0.08), mats.titanium);
  cranium.position.y = 0.26;
  head.add(cranium);

  const visor = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.11, 0.08, 2, 0.03), visorMat);
  visor.position.set(0, 0.27, 0.165);
  head.add(visor);

  // Articulated Arms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.44, 0.68, 0);
    torso.add(shoulder);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), mats.gold);
    shoulder.add(pauldron);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 12), mats.gunmetal);
    upperArm.position.y = -0.22;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.44, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), mats.chrome);
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.38, 12), mats.titanium);
    forearm.position.y = -0.2;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.12, 0.12, 2, 0.02), mats.obsidian);
    hand.position.y = -0.42;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const left = makeArm(-1);
  const right = makeArm(1);

  return {
    root,
    torso,
    head,
    leftShoulder: left.shoulder,
    leftElbow: left.elbow,
    rightShoulder: right.shoulder,
    rightElbow: right.elbow,
  };
}

/** Articulated heavy 5-DOF industrial robotic arm */
export interface HeavyRobotArmRig {
  root: THREE.Group;
  turret: THREE.Group;
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
}

export function createHeavyRobotArm(
  mats: WorldSharedMaterials,
  emitterMat: THREE.Material,
  scale = 1,
): HeavyRobotArmRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 0.28, 20), mats.obsidian);
  base.position.y = 0.14;
  root.add(base);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.045, 10, 28), mats.gold);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.29;
  root.add(ring);

  const turret = new THREE.Group();
  turret.position.y = 0.28;
  root.add(turret);

  const tCore = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.56, 18), mats.gunmetal);
  tCore.position.y = 0.28;
  turret.add(tCore);

  const shoulder = new THREE.Group();
  shoulder.position.y = 0.78;
  turret.add(shoulder);

  const sAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.96, 16), mats.gold);
  sAxle.rotation.x = Math.PI / 2;
  shoulder.add(sAxle);

  const boom = new THREE.Mesh(new RoundedBoxGeometry(0.42, 2.2, 0.38, 2, 0.05), mats.titanium);
  boom.position.y = 1.05;
  shoulder.add(boom);

  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.6, 10), mats.chrome);
  piston.position.set(-0.3, 0.9, 0);
  shoulder.add(piston);

  const elbow = new THREE.Group();
  elbow.position.y = 2.15;
  shoulder.add(elbow);

  const eDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.64, 18), mats.gunmetal);
  eDrum.rotation.x = Math.PI / 2;
  elbow.add(eDrum);

  const forearm = new THREE.Mesh(new RoundedBoxGeometry(0.3, 1.75, 0.28, 2, 0.04), mats.titanium);
  forearm.position.y = 0.86;
  elbow.add(forearm);

  const wrist = new THREE.Group();
  wrist.position.y = 1.76;
  elbow.add(wrist);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.26, 0.38, 2, 0.04), mats.obsidian);
  head.position.y = 0.2;
  wrist.add(head);

  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.28, 12), emitterMat);
  tip.position.y = 0.44;
  wrist.add(tip);

  return { root, turret, shoulder, elbow, wrist };
}

/** Procedural toothed gear geometry for industrial bays */
export function createToothedGearGeometry(
  teeth: number,
  outerRadius: number,
  innerRadius: number,
  holeRadius: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.74;
    const x0 = Math.cos(a0) * innerRadius;
    const y0 = Math.sin(a0) * innerRadius;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * innerRadius, Math.sin(a1) * innerRadius);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * innerRadius, Math.sin(a4) * innerRadius);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.14,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

/** Interface returned by every independent 3D gallery world builder */
export interface BuiltGalleryWorld {
  fogColor: number;
  fogDensity: number;
  update: (
    elapsed: number,
    smoothProgress: number,
    market: LiveUniverseMarketSnapshot,
  ) => void;
  dispose: () => void;
}
