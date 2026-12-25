import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';

export interface RoseBotQuantumVaultBuild {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  exposure: number;
  fogColor: THREE.Color;
  resize: (width: number, height: number) => void;
  update: (params: {
    elapsed: number;
    delta: number;
    scrollProgress: number;
    pointerX: number;
    pointerY: number;
    isPortrait: boolean;
    reducedMotion: boolean;
    transitionGlide: number;
    market: LiveUniverseMarketSnapshot;
  }) => void;
  dispose: () => void;
}

const SWARM_COUNT = 96;
const BAR_COUNT = 48;

const _dummy = new THREE.Object3D();
const _barColorUp = new THREE.Color(0x10b981);
const _barColorDown = new THREE.Color(0xf43f5e);
const _barColorGold = new THREE.Color(0xf5c451);
const _tmpColor = new THREE.Color();

function createVaultFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#050912';
  ctx.fillRect(0, 0, size, size);

  // Subtle metallic architectural tile grid
  const step = 64;
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Soft diagonal brushed highlights inside alternating tiles
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      if (((x + y) / step) % 2 === 0) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
      ctx.fillStyle = 'rgba(245, 196, 81, 0.24)';
      ctx.fillRect(x - 1, y - 1, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createBitcoinGlyphTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, 120);
  grad.addColorStop(0, 'rgba(255, 224, 102, 0.45)');
  grad.addColorStop(0.55, 'rgba(244, 162, 97, 0.22)');
  grad.addColorStop(1, 'rgba(244, 162, 97, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#f5c451';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffe066';
  ctx.font = '900 132px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₿', size / 2, size / 2 + 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Brand-new ultra-smooth 60 FPS bespoke 3D world created specifically for the
 * Trade With Rose Trading Bot App page.
 *
 * Uses instanced liquidity bars & quantum swarm nodes, 4 sleek sculpted Guardian Bots,
 * zero heavy dynamic shadow maps, and zero per-frame CanvasTexture redraws so video
 * playback and 3D animation both stay locked silky-smooth on desktop & mobile.
 */
export function buildRoseBotQuantumVault(params: {
  envTex: THREE.Texture;
  maxAnisotropy: number;
  width: number;
  height: number;
  initialScroll: number;
}): RoseBotQuantumVaultBuild {
  const { envTex, maxAnisotropy, width, height, initialScroll } = params;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const g = <T extends THREE.BufferGeometry>(geo: T): T => {
    geos.push(geo);
    return geo;
  };
  const m = <T extends THREE.Material>(mat: T): T => {
    mats.push(mat);
    return mat;
  };

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0x040710);
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2(0x040710, 0.022);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(45, width / Math.max(1, height), 0.2, 160);
  camera.position.set(0, 4.2, 15.6);
  const lookTarget = new THREE.Vector3(0, 2.35, 0);
  camera.lookAt(lookTarget);

  // Clean 3-point luxury lighting + 1 warm core glow (zero shadow map cost!)
  const hemi = new THREE.HemisphereLight(0x88c8ff, 0x0b0e18, 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe2a0, 2.2);
  keyLight.position.set(10, 16, 12);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.9);
  rimLight.position.set(-14, 10, -14);
  scene.add(rimLight);

  const coreLight = new THREE.PointLight(0xf5c451, 14, 24, 1.6);
  coreLight.position.set(0, 3.3, 0);
  scene.add(coreLight);

  // Architectural hex-grid vault floor
  const floorTex = createVaultFloorTexture(maxAnisotropy);
  textures.push(floorTex);
  const floorGeo = g(new THREE.PlaneGeometry(120, 120));
  const floorMat = m(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      metalness: 0.72,
      roughness: 0.28,
    }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // Shared luxury metallic materials
  const obsidianMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x0e1422,
      metalness: 0.82,
      roughness: 0.22,
    }),
  );
  const roseGoldMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xe6a168,
      metalness: 0.94,
      roughness: 0.16,
      emissive: 0x4b2109,
      emissiveIntensity: 0.35,
    }),
  );
  const goldMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      metalness: 0.95,
      roughness: 0.14,
      emissive: 0x5c3e04,
      emissiveIntensity: 0.4,
    }),
  );
  const cyanGlowMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.85,
      roughness: 0.15,
    }),
  );
  const goldGlowMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.65,
      roughness: 0.18,
    }),
  );
  const visorMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x03060f,
      metalness: 0.85,
      roughness: 0.08,
    }),
  );

  // Central Elevated Octagonal Reactor Pedestal
  const pedestalBase = new THREE.Mesh(g(new THREE.CylinderGeometry(3.6, 4.4, 0.36, 8)), obsidianMat);
  pedestalBase.position.y = 0.18;
  scene.add(pedestalBase);

  const pedestalStep = new THREE.Mesh(g(new THREE.CylinderGeometry(2.55, 3.05, 0.28, 8)), obsidianMat);
  pedestalStep.position.y = 0.5;
  scene.add(pedestalStep);

  const floorGlowRing = new THREE.Mesh(g(new THREE.TorusGeometry(4.55, 0.055, 8, 48)), goldGlowMat);
  floorGlowRing.rotation.x = Math.PI / 2;
  floorGlowRing.position.y = 0.06;
  scene.add(floorGlowRing);

  const outerFloorRing = new THREE.Mesh(g(new THREE.TorusGeometry(7.2, 0.04, 8, 64)), cyanGlowMat);
  outerFloorRing.rotation.x = Math.PI / 2;
  outerFloorRing.position.y = 0.04;
  scene.add(outerFloorRing);

  // Central Rose AI Quantum Gyroscope Core
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 3.35, 0);
  scene.add(coreGroup);

  const coreHeartMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      emissive: 0xe6a168,
      emissiveIntensity: 1.25,
      metalness: 0.88,
      roughness: 0.16,
      wireframe: false,
    }),
  );
  const coreHeart = new THREE.Mesh(g(new THREE.OctahedronGeometry(0.92, 0)), coreHeartMat);
  coreGroup.add(coreHeart);

  const coreWire = new THREE.Mesh(
    g(new THREE.IcosahedronGeometry(1.22, 1)),
    m(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      }),
    ),
  );
  coreGroup.add(coreWire);

  const ringA = new THREE.Mesh(g(new THREE.TorusGeometry(1.82, 0.075, 10, 48)), roseGoldMat);
  coreGroup.add(ringA);

  const ringB = new THREE.Mesh(g(new THREE.TorusGeometry(2.26, 0.055, 10, 56)), goldMat);
  coreGroup.add(ringB);

  const ringC = new THREE.Mesh(g(new THREE.TorusGeometry(2.68, 0.036, 8, 56)), cyanGlowMat);
  coreGroup.add(ringC);

  // Floating 24K Bitcoin Crest above core
  const btcTex = createBitcoinGlyphTexture();
  textures.push(btcTex);
  const btcBadgeMat = m(
    new THREE.MeshBasicMaterial({
      map: btcTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const btcBadge = new THREE.Mesh(g(new THREE.PlaneGeometry(1.65, 1.65)), btcBadgeMat);
  btcBadge.position.set(0, 2.95, 0.2);
  coreGroup.add(btcBadge);

  // Curved Holographic Liquidity Equalizer Arc (1 single InstancedMesh draw call for 48 bars!)
  const barGeo = g(new RoundedBoxGeometry(0.24, 1.0, 0.24, 1, 0.04));
  const barMat = m(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const liquidityBars = new THREE.InstancedMesh(barGeo, barMat, BAR_COUNT);
  liquidityBars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const barBaseAngles = new Float32Array(BAR_COUNT);
  const barBaseHeights = new Float32Array(BAR_COUNT);
  for (let i = 0; i < BAR_COUNT; i++) {
    const u = i / (BAR_COUNT - 1);
    barBaseAngles[i] = Math.PI * (0.14 + u * 0.72); // Graceful wide semicircular arc behind core
    barBaseHeights[i] = 1.2 + Math.sin(u * Math.PI * 3) * 0.75 + Math.cos(i * 1.7) * 0.45;
  }
  scene.add(liquidityBars);

  // Orbiting Quantum Particle Swarm (1 single InstancedMesh draw call for 96 nodes!)
  const swarmGeo = g(new THREE.OctahedronGeometry(0.085, 0));
  const swarmMat = m(
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const swarmMesh = new THREE.InstancedMesh(swarmGeo, swarmMat, SWARM_COUNT);
  swarmMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const swarmMeta = Array.from({ length: SWARM_COUNT }, (_, i) => ({
    radius: 3.4 + (i % 7) * 0.92,
    height: 1.0 + ((i * 37) % 100) * 0.055,
    speed: 0.14 + (i % 5) * 0.045,
    phase: (i / SWARM_COUNT) * Math.PI * 2,
    scale: 0.65 + (i % 4) * 0.32,
  }));
  scene.add(swarmMesh);

  // 4 Sleek Autonomous Guardian Bots flanking the Reactor Core (ultra-low draw calls!)
  const botChestGeo = g(new RoundedBoxGeometry(0.86, 0.96, 0.56, 2, 0.14));
  const botHeadGeo = g(new THREE.SphereGeometry(0.32, 12, 10));
  const botVisorGeo = g(new THREE.CylinderGeometry(0.33, 0.32, 0.18, 12, 1, false, -1.1, 2.2));
  const botEyeGeo = g(new THREE.SphereGeometry(0.042, 6, 6));
  const botArmGeo = g(new THREE.CapsuleGeometry(0.11, 0.58, 4, 8));
  const botPedestalGeo = g(new THREE.CylinderGeometry(0.45, 0.58, 0.18, 12));
  const botCoreGeo = g(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12));

  const botConfigs = [
    { x: -5.3, z: 1.6, yaw: 1.15, shell: 0xf1f6fc, led: 0x38bdf8, metalness: 0.45 },
    { x: 5.3, z: 1.6, yaw: -1.15, shell: 0x151b29, led: 0xf5c451, metalness: 0.78 },
    { x: -4.1, z: -3.2, yaw: 0.72, shell: 0x1d4ed8, led: 0x60a5fa, metalness: 0.65 },
    { x: 4.1, z: -3.2, yaw: -0.72, shell: 0x059669, led: 0x34d399, metalness: 0.64 },
  ];

  interface BotRig {
    group: THREE.Group;
    head: THREE.Group;
    eyeL: THREE.Mesh;
    eyeR: THREE.Mesh;
    beam: THREE.Mesh;
    phase: number;
    baseY: number;
  }

  const bots: BotRig[] = [];
  const beamGeo = g(new THREE.CylinderGeometry(0.022, 0.022, 1, 6));

  for (let i = 0; i < botConfigs.length; i++) {
    const cfg = botConfigs[i];
    const shellMat = m(
      new THREE.MeshStandardMaterial({
        color: cfg.shell,
        metalness: cfg.metalness,
        roughness: 0.2,
      }),
    );
    const ledMat = m(
      new THREE.MeshStandardMaterial({
        color: cfg.led,
        emissive: cfg.led,
        emissiveIntensity: 1.9,
        roughness: 0.14,
      }),
    );

    const group = new THREE.Group();
    group.position.set(cfg.x, 1.45, cfg.z);
    group.rotation.y = cfg.yaw;
    scene.add(group);

    // Subtle hovering repulsor ring beneath bot
    const hoverPad = new THREE.Mesh(botPedestalGeo, obsidianMat);
    hoverPad.position.y = -0.82;
    group.add(hoverPad);

    const chest = new THREE.Mesh(botChestGeo, shellMat);
    group.add(chest);

    const coreLens = new THREE.Mesh(botCoreGeo, ledMat);
    coreLens.rotation.x = Math.PI / 2;
    coreLens.position.set(0, 0.1, 0.29);
    group.add(coreLens);

    for (const side of [-1, 1] as const) {
      const arm = new THREE.Mesh(botArmGeo, shellMat);
      arm.position.set(side * 0.62, -0.02, 0.06);
      arm.rotation.z = side * 0.16;
      arm.rotation.x = -0.22;
      group.add(arm);
    }

    const head = new THREE.Group();
    head.position.y = 0.88;
    group.add(head);

    head.add(new THREE.Mesh(botHeadGeo, shellMat));

    const visor = new THREE.Mesh(botVisorGeo, visorMat);
    visor.position.set(0, 0.02, 0.02);
    head.add(visor);

    const eyeL = new THREE.Mesh(botEyeGeo, ledMat);
    eyeL.position.set(-0.1, 0.03, 0.32);
    head.add(eyeL);

    const eyeR = new THREE.Mesh(botEyeGeo, ledMat);
    eyeR.position.set(0.1, 0.03, 0.32);
    head.add(eyeR);

    // Pulsing data-link beam connecting Guardian Bot to central Rose AI Core
    const origin = new THREE.Vector3(cfg.x, 1.55, cfg.z);
    const target = new THREE.Vector3(0, 3.35, 0);
    const dir = target.clone().sub(origin);
    const len = dir.length();
    const beamMat = m(
      new THREE.MeshBasicMaterial({
        color: cfg.led,
        transparent: true,
        opacity: 0.24,
      }),
    );
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(origin).add(target).multiplyScalar(0.5);
    beam.scale.set(1, len, 1);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    scene.add(beam);

    bots.push({
      group,
      head,
      eyeL,
      eyeR,
      beam,
      phase: i * 1.57,
      baseY: 1.48,
    });
  }

  let smoothScroll = initialScroll;
  const smoothPos = new THREE.Vector3(0, 4.2, 15.6);

  return {
    scene,
    camera,
    exposure: 1.15,
    fogColor,
    resize: (w, h) => {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    update: ({
      elapsed,
      delta,
      scrollProgress,
      pointerX,
      pointerY,
      isPortrait,
      reducedMotion,
      transitionGlide,
      market,
    }) => {
      const t = reducedMotion ? elapsed * 0.2 : elapsed;
      smoothScroll = THREE.MathUtils.damp(smoothScroll, scrollProgress, 5.0, delta);

      // Gentle luxury orbital camera drift responding smoothly to scroll & pointer
      const orbitAngle = Math.sin(t * 0.16) * (isPortrait ? 0.16 : 0.28) + pointerX * 0.22;
      const dist = (isPortrait ? 19.5 : 15.2) + smoothScroll * 2.4 + transitionGlide * 1.4;
      const desiredX = Math.sin(orbitAngle) * dist;
      const desiredZ = Math.cos(orbitAngle) * dist;
      const desiredY = 4.25 + smoothScroll * 2.2 - pointerY * 0.8 + Math.cos(t * 0.22) * 0.25;

      smoothPos.x = THREE.MathUtils.damp(smoothPos.x, desiredX, 4.5, delta);
      smoothPos.y = THREE.MathUtils.damp(smoothPos.y, desiredY, 4.5, delta);
      smoothPos.z = THREE.MathUtils.damp(smoothPos.z, desiredZ, 4.5, delta);
      camera.position.copy(smoothPos);
      lookTarget.set(0, 2.45 + smoothScroll * 0.4, 0);
      camera.lookAt(lookTarget);

      // Core gyroscope rotation & subtle heartbeat
      coreHeart.rotation.y = t * 0.65;
      coreHeart.rotation.x = t * 0.38;
      coreHeart.scale.setScalar(1.0 + Math.sin(t * 2.4) * 0.06);
      coreWire.rotation.y = -t * 0.28;
      coreWire.rotation.z = t * 0.18;

      ringA.rotation.set(t * 0.52, t * 0.35, 0.4);
      ringB.rotation.set(-t * 0.36, t * 0.48, -0.35);
      ringC.rotation.set(Math.PI * 0.42 + Math.sin(t * 0.4) * 0.25, -t * 0.62, 0.15);

      btcBadge.position.y = 2.95 + Math.sin(t * 1.6) * 0.18;
      btcBadge.lookAt(camera.position);

      coreLight.intensity = 12 + Math.sin(t * 2.6) * 3.5;

      // Update semicircular holographic liquidity equalizer bars (1 draw call!)
      const btcCoin = market.coins.find((c) => c.symbol.toUpperCase() === 'BTC');
      const marketBull = !btcCoin || btcCoin.change24h >= 0;
      const radiusArc = 9.4;

      for (let i = 0; i < BAR_COUNT; i++) {
        const ang = barBaseAngles[i];
        const wave = 0.72 + 0.55 * Math.sin(t * 2.2 + i * 0.45) + 0.22 * Math.cos(t * 1.3 - i * 0.25);
        const h = Math.max(0.45, barBaseHeights[i] * wave);
        _dummy.position.set(Math.cos(ang) * radiusArc, h * 0.5, -Math.sin(ang) * radiusArc * 0.85);
        _dummy.rotation.set(0, -ang + Math.PI * 0.5, 0);
        _dummy.scale.set(1, h, 1);
        _dummy.updateMatrix();
        liquidityBars.setMatrixAt(i, _dummy.matrix);

        if (i % 7 === 0) _tmpColor.copy(_barColorGold);
        else if ((i + (marketBull ? 0 : 1)) % 3 === 0) _tmpColor.copy(_barColorDown);
        else _tmpColor.copy(_barColorUp);
        liquidityBars.setColorAt(i, _tmpColor);
      }
      liquidityBars.instanceMatrix.needsUpdate = true;
      if (liquidityBars.instanceColor) liquidityBars.instanceColor.needsUpdate = true;

      // Update orbiting quantum particle swarm (1 draw call!)
      for (let i = 0; i < SWARM_COUNT; i++) {
        const s = swarmMeta[i];
        const ang = s.phase + t * s.speed;
        _dummy.position.set(
          Math.cos(ang) * s.radius,
          s.height + Math.sin(t * 1.4 + s.phase) * 0.42,
          Math.sin(ang) * s.radius,
        );
        _dummy.rotation.set(t + s.phase, t * 0.7, 0);
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        swarmMesh.setMatrixAt(i, _dummy.matrix);
      }
      swarmMesh.instanceMatrix.needsUpdate = true;

      // Update 4 sleek Guardian Bots (breathing, blinking eyes, gentle beam pulse)
      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        const bt = t + b.phase;
        b.group.position.y = b.baseY + Math.sin(bt * 1.8) * 0.14;
        b.head.rotation.y = Math.sin(bt * 0.9) * 0.25;
        const blink = Math.sin(bt * 1.1) > 0.965 ? 0.18 : 1.0;
        b.eyeL.scale.y = blink;
        b.eyeR.scale.y = blink;
        (b.beam.material as THREE.MeshBasicMaterial).opacity = 0.14 + Math.abs(Math.sin(bt * 2.1)) * 0.22;
      }
    },
    dispose: () => {
      textures.forEach((tex) => tex.dispose());
      geos.forEach((geo) => geo.dispose());
      mats.forEach((mat) => mat.dispose());
    },
  };
}
