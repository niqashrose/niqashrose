import * as THREE from 'three';
import type { LuxuryMaterialPack } from './pbrMaterialLibrary';
import type { LiveBubbleEntry, LiveMarketCandle } from './liveHoloScreenPainter';

export interface QuantumOrreryRig {
  root: THREE.Group;
  update: (elapsed: number, dt: number, explodeTarget: number, camPos: THREE.Vector3) => void;
  setMarketData: (bubbles: LiveBubbleEntry[], candles: LiveMarketCandle[]) => void;
  setMoodAccent: (emeraldHex: number, goldHex: number, crystalHex: number) => void;
  disposeDynamic: () => void;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

/** Procedurally generates an authentic beveled involute watchmaker gear ring. */
function createInvoluteGearGeometry(
  outerR: number,
  innerR: number,
  holeR: number,
  teeth: number,
  depth: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.66;

    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function makePlanetBadgeTex(symbol: string, change24h: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 96);

  ctx.fillStyle = 'rgba(4, 10, 8, 0.78)';
  ctx.beginPath();
  ctx.roundRect(14, 10, 228, 76, 18);
  ctx.fill();
  ctx.strokeStyle = change24h >= 0 ? 'rgba(52, 211, 153, 0.72)' : 'rgba(251, 113, 133, 0.72)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText(symbol.slice(0, 6), 128, 44);
  ctx.fillStyle = change24h >= 0 ? '#34d399' : '#fda4af';
  ctx.font = '700 22px ui-monospace, monospace';
  const sign = change24h > 0 ? '+' : '';
  ctx.fillText(`${sign}${change24h.toFixed(2)}%`, 128, 72);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const _dummy = new THREE.Object3D();

/**
 * ChronoRose Quantum Orrery — a Swiss haute-horlogerie tourbillon mechanism fused
 * with a live 3D orbital cryptocurrency galaxy driven exclusively by real `/api/market/*` data.
 * Features smooth exponential exploded-view disassembly (`0..1`).
 */
export function buildQuantumOrrery3D(
  mats: LuxuryMaterialPack,
  isSoftwareGl: boolean,
): QuantumOrreryRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 2.1,
    roughness: 0.2,
    metalness: 0.1,
  });
  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c166,
    metalness: 0.96,
    roughness: 0.16,
    anisotropy: isSoftwareGl ? 0 : 0.85,
    clearcoat: 0.3,
    envMapIntensity: 1.55,
  });
  const crystalShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5,
    metalness: 0.08,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transmission: isSoftwareGl ? 0 : 0.82,
    thickness: 1.2,
    ior: 1.77, // synthetic sapphire crystal IOR
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.9,
    depthWrite: false,
    envMapIntensity: 1.7,
  });
  const coreHeartMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.65,
    metalness: 0.65,
    roughness: 0.18,
  });
  const bullBarMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.85,
    metalness: 0.3,
    roughness: 0.15,
    clearcoat: 0.9,
  });
  const bearBarMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    emissive: 0x9f1239,
    emissiveIntensity: 0.85,
    metalness: 0.3,
    roughness: 0.18,
    clearcoat: 0.9,
  });
  const planetBullMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x064e3b,
    emissiveIntensity: 0.5,
    metalness: 0.55,
    roughness: 0.16,
    clearcoat: 1.0,
  });
  const planetBearMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    emissive: 0x4c0519,
    emissiveIntensity: 0.5,
    metalness: 0.55,
    roughness: 0.18,
    clearcoat: 1.0,
  });
  materials.push(
    accentGlowMat,
    goldTrimMat,
    crystalShellMat,
    coreHeartMat,
    bullBarMat,
    bearBarMat,
    planetBullMat,
    planetBearMat,
  );

  // 1. Grounded Architectural Obsidian Horology Plinth (flush at y = 0)
  const plinthGroup = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(2.65, 2.95, 0.22, 64);
  const baseRingGeo = new THREE.TorusGeometry(2.68, 0.032, 16, 96);
  baseRingGeo.rotateX(Math.PI / 2);
  const innerPedGeo = new THREE.CylinderGeometry(1.5, 1.85, 0.24, 48);
  geometries.push(baseGeo, baseRingGeo, innerPedGeo);

  const baseDisc = new THREE.Mesh(baseGeo, mats.obsidianArch);
  baseDisc.position.y = 0.11;
  baseDisc.receiveShadow = true;
  baseDisc.castShadow = true;
  const baseBezel = new THREE.Mesh(baseRingGeo, goldTrimMat);
  baseBezel.position.y = 0.22;
  const innerPed = new THREE.Mesh(innerPedGeo, mats.carbonArmor);
  innerPed.position.y = 0.34;
  innerPed.receiveShadow = true;
  const pedGlow = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.018, 12, 72).rotateX(Math.PI / 2),
    accentGlowMat,
  );
  geometries.push(pedGlow.geometry);
  pedGlow.position.y = 0.46;
  plinthGroup.add(baseDisc, baseBezel, innerPed, pedGlow);
  root.add(plinthGroup);

  // 2. Main Elevated Mechanism Assembly (centered cleanly at y = 2.65)
  const mechCenter = new THREE.Group();
  mechCenter.position.y = 2.65;
  root.add(mechCenter);

  // Outer fixed bezel ring with 60 instanced machined watchmaker index batons
  const outerBezelGroup = new THREE.Group();
  const bezelGeo = new THREE.TorusGeometry(2.75, 0.085, 20, 120);
  const bezelInnerGeo = new THREE.TorusGeometry(2.62, 0.02, 12, 120);
  geometries.push(bezelGeo, bezelInnerGeo);
  const bezelRing = new THREE.Mesh(bezelGeo, goldTrimMat);
  bezelRing.castShadow = true;
  const bezelGlow = new THREE.Mesh(bezelInnerGeo, accentGlowMat);
  outerBezelGroup.add(bezelRing, bezelGlow);

  const batonGeo = new THREE.BoxGeometry(0.028, 0.14, 0.06);
  geometries.push(batonGeo);
  const batons = new THREE.InstancedMesh(batonGeo, mats.brushedTitanium, 60);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const isHour = i % 5 === 0;
    _dummy.position.set(Math.sin(a) * 2.52, Math.cos(a) * 2.52, 0);
    _dummy.rotation.set(0, 0, -a);
    _dummy.scale.set(isHour ? 1.85 : 0.85, isHour ? 1.55 : 0.72, isHour ? 1.6 : 1.0);
    _dummy.updateMatrix();
    batons.setMatrixAt(i, _dummy.matrix);
  }
  batons.instanceMatrix.needsUpdate = true;
  batons.computeBoundingSphere();
  outerBezelGroup.add(batons);
  mechCenter.add(outerBezelGroup);

  // 3. Machined Escapement Gear Ring (32 involute teeth!)
  const gearGroup = new THREE.Group();
  const gearGeo = createInvoluteGearGeometry(2.26, 2.02, 1.82, 32, 0.08);
  geometries.push(gearGeo);
  const gearMesh = new THREE.Mesh(gearGeo, mats.brushedTitanium);
  gearMesh.castShadow = true;
  gearGroup.add(gearMesh);
  mechCenter.add(gearGroup);

  // 4. Nested Counter-Rotating Swiss Gimbal Tourbillon Rings
  const gimbalOuter = new THREE.Group();
  const gOutGeo = new THREE.TorusGeometry(1.78, 0.068, 18, 96);
  geometries.push(gOutGeo);
  const gOutMesh = new THREE.Mesh(gOutGeo, goldTrimMat);
  gOutMesh.castShadow = true;
  gimbalOuter.add(gOutMesh);
  // 4 ruby/emerald pivot jewel pins
  const pinGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.24, 16);
  geometries.push(pinGeo);
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a) => {
    const pin = new THREE.Mesh(pinGeo, accentGlowMat);
    pin.position.set(Math.cos(a) * 1.78, Math.sin(a) * 1.78, 0);
    pin.rotation.z = a + Math.PI / 2;
    gimbalOuter.add(pin);
  });
  mechCenter.add(gimbalOuter);

  const gimbalMid = new THREE.Group();
  const gMidGeo = new THREE.TorusGeometry(1.36, 0.054, 18, 84);
  geometries.push(gMidGeo);
  const gMidMesh = new THREE.Mesh(gMidGeo, mats.brushedTitanium);
  gimbalMid.add(gMidMesh);
  // Small secondary bevel gear inside mid gimbal
  const innerGearGeo = createInvoluteGearGeometry(1.24, 1.12, 1.0, 20, 0.06);
  geometries.push(innerGearGeo);
  const innerGear = new THREE.Mesh(innerGearGeo, goldTrimMat);
  gimbalMid.add(innerGear);
  mechCenter.add(gimbalMid);

  const gimbalInner = new THREE.Group();
  const gInGeo = new THREE.TorusGeometry(0.92, 0.036, 14, 64);
  geometries.push(gInGeo);
  gimbalInner.add(new THREE.Mesh(gInGeo, accentGlowMat));
  mechCenter.add(gimbalInner);

  // 5. Diamond-Cut Sapphire Crystal Quantum Core (Faceted Octahedron + Inner Lattice)
  const coreGroup = new THREE.Group();
  const heartGeo = new THREE.OctahedronGeometry(0.46, 0);
  const shellGeo = new THREE.OctahedronGeometry(0.72, 1);
  const cageGeo = new THREE.IcosahedronGeometry(0.84, 0);
  const cageEdgeGeo = new THREE.EdgesGeometry(cageGeo);
  geometries.push(heartGeo, shellGeo, cageGeo, cageEdgeGeo);

  const heartMesh = new THREE.Mesh(heartGeo, coreHeartMat);
  const shellMesh = new THREE.Mesh(shellGeo, crystalShellMat);
  shellMesh.renderOrder = 3;
  const cageMat = new THREE.LineBasicMaterial({ color: 0xf5d77f, transparent: true, opacity: 0.72 });
  materials.push(cageMat);
  const cageWire = new THREE.LineSegments(cageEdgeGeo, cageMat);

  coreGroup.add(heartMesh, shellMesh, cageWire);
  mechCenter.add(coreGroup);

  // 6. Equatorial 360° Live 3D Candlestick Crown (real Binance /api/market/klines data!)
  const crownGroup = new THREE.Group();
  crownGroup.position.y = -1.65;
  const MAX_CROWN = 24;
  const cBarGeo = new THREE.BoxGeometry(0.14, 1.0, 0.14);
  geometries.push(cBarGeo);
  const crownBars: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_CROWN; i++) {
    const a = (i / MAX_CROWN) * Math.PI * 2;
    const bar = new THREE.Mesh(cBarGeo, bullBarMat);
    bar.position.set(Math.sin(a) * 2.55, 0.25, Math.cos(a) * 2.55);
    bar.rotation.y = a;
    bar.scale.set(1, 0.22, 1);
    crownGroup.add(bar);
    crownBars.push(bar);
  }
  mechCenter.add(crownGroup);

  // 7. Orbiting Live Crypto Planets Galaxy (real /api/market/futures/bubbles movers!)
  const planetCount = 8;
  const planetsGroup = new THREE.Group();
  const orbGeo = new THREE.SphereGeometry(0.28, 24, 18);
  const pRingGeo = new THREE.TorusGeometry(0.42, 0.016, 10, 48);
  pRingGeo.rotateX(Math.PI / 2.4);
  const badgeGeo = new THREE.PlaneGeometry(0.95, 0.36);
  geometries.push(orbGeo, pRingGeo, badgeGeo);

  interface PlanetNode {
    holder: THREE.Group;
    orb: THREE.Mesh;
    badge: THREE.Mesh;
    badgeMat: THREE.MeshBasicMaterial;
    orbitRadius: number;
    angleOffset: number;
    speed: number;
    tiltY: number;
  }
  const planets: PlanetNode[] = [];

  for (let i = 0; i < planetCount; i++) {
    const holder = new THREE.Group();
    const orb = new THREE.Mesh(orbGeo, planetBullMat);
    const ring = new THREE.Mesh(pRingGeo, goldTrimMat);
    const bTex = makePlanetBadgeTex('—', 0);
    const bMat = new THREE.MeshBasicMaterial({ map: bTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    materials.push(bMat);
    const badge = new THREE.Mesh(badgeGeo, bMat);
    badge.position.y = 0.56;
    holder.add(orb, ring, badge);
    holder.visible = false;
    planetsGroup.add(holder);

    planets.push({
      holder,
      orb,
      badge,
      badgeMat: bMat,
      orbitRadius: 3.45 + (i % 3) * 0.55,
      angleOffset: (i / planetCount) * Math.PI * 2,
      speed: 0.22 + (i % 3) * 0.08,
      tiltY: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 4) * 0.22),
    });
  }
  mechCenter.add(planetsGroup);

  let currentExplode = 0;
  let lastDataKey = '';

  const setMarketData = (bubbles: LiveBubbleEntry[], candles: LiveMarketCandle[]) => {
    const key = `${bubbles.length}:${bubbles[0]?.lastPrice ?? 0}:${candles.length}:${candles[candles.length - 1]?.close ?? 0}`;
    if (key === lastDataKey) return;
    lastDataKey = key;

    // Update orbiting crypto planets
    planets.forEach((node, i) => {
      const b = bubbles[i];
      if (!b) {
        node.holder.visible = false;
        return;
      }
      node.holder.visible = true;
      const pos = b.change24h >= 0;
      node.orb.material = pos ? planetBullMat : planetBearMat;
      const sc = Math.min(1.38, 0.8 + Math.abs(b.change24h) / 28);
      node.orb.scale.setScalar(sc);

      const old = node.badgeMat.map;
      const next = makePlanetBadgeTex(b.symbol, b.change24h);
      node.badgeMat.map = next;
      node.badgeMat.needsUpdate = true;
      if (old) old.dispose();
    });

    // Update 360° 3D candlestick crown
    const cs = candles.slice(-MAX_CROWN);
    if (cs.length >= 4) {
      const minL = Math.min(...cs.map((c) => c.low));
      const maxH = Math.max(...cs.map((c) => c.high));
      const span = Math.max(1e-6, maxH - minL);
      crownBars.forEach((bar, i) => {
        const c = cs[Math.min(cs.length - 1, i)];
        bar.visible = i < cs.length;
        bar.material = c.close >= c.open ? bullBarMat : bearBarMat;
        const h = 0.14 + ((Math.max(c.open, c.close) - minL) / span) * 0.92;
        bar.scale.set(1, h, 1);
        bar.position.y = h * 0.5;
      });
    } else {
      crownBars.forEach((b) => {
        b.visible = false;
      });
    }
  };

  const setMoodAccent = (emeraldHex: number, goldHex: number, crystalHex: number) => {
    accentGlowMat.color.setHex(emeraldHex);
    accentGlowMat.emissive.setHex(emeraldHex);
    coreHeartMat.color.setHex(emeraldHex);
    coreHeartMat.emissive.setHex(emeraldHex);
    goldTrimMat.color.setHex(goldHex);
    crystalShellMat.color.setHex(crystalHex);
    cageMat.color.setHex(goldHex);
  };

  const update = (elapsed: number, dt: number, explodeTarget: number, camPos: THREE.Vector3) => {
    // Silky exponential damping on explode separation
    currentExplode = THREE.MathUtils.damp(currentExplode, explodeTarget, 5.0, dt);

    // Smooth Swiss mechanical rotation harmonics
    gearGroup.rotation.z = Math.floor(elapsed * 2.0) * 0.045 + elapsed * 0.14; // subtle escapement tick sweep!
    gimbalOuter.rotation.set(elapsed * 0.28, elapsed * 0.18, 0);
    gimbalMid.rotation.set(-elapsed * 0.36, elapsed * 0.42, elapsed * 0.12);
    gimbalInner.rotation.set(elapsed * 0.62, -elapsed * 0.48, elapsed * 0.22);

    coreGroup.rotation.y = elapsed * 0.55;
    coreGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.25;
    coreHeartMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 2.6) * 0.45;

    crownGroup.rotation.y = elapsed * 0.08;

    // Exploded view layer separation across Z and Y axes
    outerBezelGroup.position.z = -currentExplode * 1.45;
    gearGroup.position.z = -currentExplode * 0.8;
    gimbalOuter.position.z = currentExplode * 0.05;
    gimbalMid.position.z = currentExplode * 0.75;
    gimbalInner.position.z = currentExplode * 1.3;
    coreGroup.position.z = currentExplode * 1.95;
    crownGroup.position.y = -1.65 - currentExplode * 0.75;
    plinthGroup.position.y = -currentExplode * 0.55;

    // Orbiting real-data crypto planets
    const expandR = 1 + currentExplode * 0.42;
    planets.forEach((node) => {
      if (!node.holder.visible) return;
      const a = node.angleOffset + elapsed * node.speed;
      const r = node.orbitRadius * expandR;
      node.holder.position.set(
        Math.cos(a) * r,
        Math.sin(a * 1.4) * 0.52 + node.tiltY,
        Math.sin(a) * r,
      );
      node.orb.rotation.y = elapsed * 0.6;
      node.badge.lookAt(camPos);
    });
  };

  const disposeDynamic = () => {
    planets.forEach((p) => {
      if (p.badgeMat.map) {
        p.badgeMat.map.dispose();
        p.badgeMat.map = null;
      }
    });
  };

  return {
    root,
    update,
    setMarketData,
    setMoodAccent,
    disposeDynamic,
    geometries,
    materials,
  };
}
