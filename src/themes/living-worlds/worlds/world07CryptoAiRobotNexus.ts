import * as THREE from 'three';
import { createCryptoAiRobotTextures } from '../cryptoAiRobotTextures';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
} from '../types';

const _dummy = new THREE.Object3D();

const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  // Grand establishing shot framing Central AI-Crypto Core, AI Robot Traders, West Mining, East Data & North Exchange Wall
  { t: 0.0, pos: [14.2, 9.2, 20.4], lookAt: [0, 4.6, -2.6], fov: 45 },
  // Sweeping descent into the AI Robot Trading Pit facing the curved triple-wing live exchange wall
  { t: 0.3, pos: [-6.4, 4.5, 11.4], lookAt: [0, 4.8, -11.2], fov: 44 },
  // Cross-hall cinematic sweep from West ASIC Mining Foundry & spinning turbines across Central Core to East Data Vaults
  { t: 0.62, pos: [-14.2, 5.4, -3.2], lookAt: [7.8, 4.4, -1.6], fov: 45 },
  // High vaulted balcony panoramic finale surveying all four unified domains & gliding gantry drone
  { t: 1.0, pos: [15.4, 12.2, -9.8], lookAt: [-1.4, 4.4, 1.4], fov: 46 },
];

const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [12.5, 9.6, 24.4], lookAt: [0, 4.6, -2.5], fov: 55 },
  { t: 0.34, pos: [-5.8, 5.0, 14.5], lookAt: [0, 4.6, -10.5], fov: 54 },
  { t: 0.68, pos: [-13.6, 5.8, -4.2], lookAt: [5.5, 4.4, -1.5], fov: 55 },
  { t: 1.0, pos: [14.2, 12.4, -12.5], lookAt: [-1.0, 4.4, 1.0], fov: 56 },
];

interface HumanoidRobotRig {
  root: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
  phase: number;
  mode: 'seated-trader' | 'standing-supervisor';
}

interface PacketLane {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  arcY: number;
  phase: number;
  speed: number;
}

/**
 * World 07: Crypto Trading, Mining, Data & AI Robot World
 *
 * A unified 4-domain sovereign citadel uniting:
 *  - NORTH: Monumental 3-wing live crypto exchange wall & 4 articulated humanoid AI robot trading pods
 *  - WEST:  Industrial liquid-immersion ASIC mining foundry with copper busbars & spinning cryo turbines
 *  - EAST:  High-density enterprise optical crypto data vault gallery with sapphire glass bays
 *  - CENTER: Sovereign AI-Crypto Core spire with real-time 3D live candlestick crown & 4 counter-rotating rings
 *  - OVERHEAD: Brushed-titanium gantry skybridge with autonomous inspection drone & cross-domain optical streams
 */
export function buildWorld07CryptoAiRobotNexus(
  opts: LivingWorldBuildOptions,
): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'World07_CryptoAiRobotNexus';
  scene.add(root);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const textures = createCryptoAiRobotTextures(maxAnisotropy);

  // =========================================================================
  // 1. ARCHITECTURAL LIGHTING RIG (Warm Gold/Copper Key + Cool Cyan/Violet Fill)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x111322, 0.88);
  hemiLight.position.set(0, 28, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe2b3, 1.8);
  keyLight.position.set(16, 26, 18);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 68;
    keyLight.shadow.camera.left = -26;
    keyLight.shadow.camera.right = 26;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -26;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
  rimLight.position.set(-18, 16, -20);
  root.add(rimLight);

  // Subtle zone-tinted point lights (no shadow casting for crisp 60fps performance)
  const miningAmberLight = new THREE.PointLight(0xf5c451, 2.2, 26, 1.8);
  miningAmberLight.position.set(-13.5, 6.2, 0);
  root.add(miningAmberLight);

  const dataCyanLight = new THREE.PointLight(0x38bdf8, 2.2, 26, 1.8);
  dataCyanLight.position.set(13.5, 6.2, 0);
  root.add(dataCyanLight);

  const aiVioletLight = new THREE.PointLight(0xa78bfa, 2.5, 28, 1.7);
  aiVioletLight.position.set(0, 8.2, 0);
  root.add(aiVioletLight);

  // =========================================================================
  // 2. SHARED PBR MATERIALS
  // =========================================================================
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.citadelFloorAlbedo,
      roughnessMap: textures.citadelFloorRoughness,
      roughness: 0.44,
      metalness: 0.36,
    }),
  );

  const obsidianMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0e1320,
      roughness: 0.52,
      metalness: 0.48,
    }),
  );

  const gunmetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b485e,
      roughness: 0.32,
      metalness: 0.84,
    }),
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb6c5da,
      roughness: 0.24,
      metalness: 0.9,
    }),
  );

  const robotArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce6f5,
      roughness: 0.22,
      metalness: 0.78,
    }),
  );

  const copperGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdca44c,
      roughness: 0.24,
      metalness: 0.94,
    }),
  );

  const sapphireGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 0.3,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    }),
  );

  const goldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      emissive: 0xf5c451,
      emissiveIntensity: 1.8,
      roughness: 0.2,
      metalness: 0.2,
    }),
  );

  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const violetGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0xa78bfa,
      emissiveIntensity: 1.9,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );

  const bullCandleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.35,
    }),
  );

  const bearCandleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.25,
      roughness: 0.24,
      metalness: 0.35,
    }),
  );

  const miningRackFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.miningRackAlbedo,
      emissive: 0xffffff,
      emissiveMap: textures.miningRackEmissive,
      emissiveIntensity: 1.15,
      roughness: 0.34,
      metalness: 0.65,
    }),
  );

  const dataVaultFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.dataVaultAlbedo,
      emissive: 0xffffff,
      emissiveMap: textures.dataVaultEmissive,
      emissiveIntensity: 1.15,
      roughness: 0.3,
      metalness: 0.64,
    }),
  );

  const exchangeWallScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.liveExchangeWallTexture,
      emissive: 0xffffff,
      emissiveMap: textures.liveExchangeWallTexture,
      emissiveIntensity: 0.94,
      roughness: 0.16,
      metalness: 0.08,
    }),
  );

  const robotScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.robotPodScreenTexture,
      emissive: 0xffffff,
      emissiveMap: textures.robotPodScreenTexture,
      emissiveIntensity: 0.96,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  // =========================================================================
  // 3. ARCHITECTURAL CITADEL HALL ENCLOSURE & FLOOR
  // =========================================================================
  const floorGeo = trackGeo(new THREE.PlaneGeometry(54, 54));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Vaulted architectural structural arches spanning the cathedral hall along Z
  const archPillarGeo = trackGeo(new THREE.BoxGeometry(0.9, 17.5, 1.1));
  const archBeamGeo = trackGeo(new THREE.BoxGeometry(40.0, 0.85, 1.0));
  for (const az of [-15, -5, 5, 15]) {
    for (const ax of [-19.5, 19.5]) {
      const pillar = new THREE.Mesh(archPillarGeo, obsidianMat);
      pillar.position.set(ax, 8.75, az);
      root.add(pillar);

      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 15.8, 0.18)),
        ax < 0 ? copperGoldMat : titaniumMat,
      );
      strip.position.set(ax + (ax < 0 ? 0.5 : -0.5), 8.6, az);
      root.add(strip);
    }
    const beam = new THREE.Mesh(archBeamGeo, gunmetalMat);
    beam.position.set(0, 17.6, az);
    root.add(beam);
  }

  // Deep enclosure perimeter backdrop shell
  const shellGeo = trackGeo(new THREE.CylinderGeometry(36, 36, 24, 32, 1, true));
  const shellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x050811,
      roughness: 0.78,
      metalness: 0.3,
      side: THREE.BackSide,
    }),
  );
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.position.y = 12;
  root.add(shell);

  // =========================================================================
  // 4. CENTERPIECE: SOVEREIGN AI-CRYPTO CORE & 3D LIVE CANDLESTICK CROWN
  // =========================================================================
  const coreGroup = new THREE.Group();
  root.add(coreGroup);

  const daisBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.6, 5.1, 0.5, 8)),
    obsidianMat,
  );
  daisBase.position.y = 0.25;
  daisBase.receiveShadow = true;
  coreGroup.add(daisBase);

  const daisMid = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.8, 4.15, 0.45, 8)),
    gunmetalMat,
  );
  daisMid.position.y = 0.72;
  coreGroup.add(daisMid);

  const daisRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.75, 0.08, 10, 48)),
    violetGlowMat,
  );
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.y = 0.08;
  coreGroup.add(daisRing);

  // Vertical Braided AI Neural Processor Spine (6 ribs + inner translucent violet glass column)
  const coreColumnGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.45, 1.45, 16.5, 8, 1, true)),
    sapphireGlassMat,
  );
  coreColumnGlass.position.y = 9.2;
  coreColumnGlass.renderOrder = 2;
  coreGroup.add(coreColumnGlass);

  const coreRibGeo = trackGeo(new THREE.BoxGeometry(0.24, 16.8, 0.38));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(coreRibGeo, i % 2 === 0 ? titaniumMat : copperGoldMat);
    rib.position.set(Math.sin(a) * 1.72, 9.2, Math.cos(a) * 1.72);
    rib.rotation.y = a;
    coreGroup.add(rib);
  }

  // Stacked illuminated AI neural processor discs inside the spine
  const neuralDiscs: THREE.Mesh[] = [];
  const discGeo = trackGeo(new THREE.CylinderGeometry(1.18, 1.18, 0.2, 8));
  for (let d = 0; d < 9; d++) {
    const disc = new THREE.Mesh(
      discGeo,
      d % 3 === 0 ? violetGlowMat : d % 3 === 1 ? cyanGlowMat : goldGlowMat,
    );
    disc.position.y = 2.6 + d * 1.55;
    coreGroup.add(disc);
    neuralDiscs.push(disc);
  }

  // 4 Counter-Rotating Domain Gimbal Rings (2 Gold Mining Hash + 2 Cyan Crypto Data)
  const coreRings: Array<{ group: THREE.Group; speed: number; tilt: number }> = [];
  const ringConfigs: Array<{ y: number; r: number; mat: THREE.Material; speed: number; tilt: number }> = [
    { y: 7.2, r: 4.1, mat: copperGoldMat, speed: 0.24, tilt: 0.08 },
    { y: 9.0, r: 3.6, mat: cyanGlowMat, speed: -0.31, tilt: -0.1 },
    { y: 10.8, r: 4.3, mat: goldGlowMat, speed: 0.2, tilt: 0.06 },
    { y: 12.6, r: 3.3, mat: violetGlowMat, speed: -0.28, tilt: -0.08 },
  ];
  for (const cfg of ringConfigs) {
    const rg = new THREE.Group();
    rg.position.y = cfg.y;
    const torus = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(cfg.r, 0.11, 10, 48)),
      cfg.mat,
    );
    torus.rotation.x = Math.PI / 2;
    rg.add(torus);
    coreGroup.add(rg);
    coreRings.push({ group: rg, speed: cfg.speed, tilt: cfg.tilt });
  }

  // 16 Real-Time 3D Sculptural Candlestick Columns around the Central Dais
  const candleBars: THREE.Mesh[] = [];
  const candleWicks: THREE.Mesh[] = [];
  const candleBarGeo = trackGeo(new THREE.BoxGeometry(0.32, 1.0, 0.32));
  const candleWickGeo = trackGeo(new THREE.BoxGeometry(0.06, 1.55, 0.06));
  for (let c = 0; c < 16; c++) {
    const angle = (c / 16) * Math.PI * 2;
    const bx = Math.sin(angle) * 3.15;
    const bz = Math.cos(angle) * 3.15;
    const bar = new THREE.Mesh(candleBarGeo, c % 3 === 0 ? bearCandleMat : bullCandleMat);
    bar.position.set(bx, 1.8, bz);
    bar.rotation.y = angle;
    coreGroup.add(bar);
    candleBars.push(bar);

    const wick = new THREE.Mesh(candleWickGeo, titaniumMat);
    wick.position.set(bx, 1.8, bz);
    coreGroup.add(wick);
    candleWicks.push(wick);
  }

  // =========================================================================
  // 5. ARTICULATED 14-PART HUMANOID AI ROBOT BUILDER (Composite Group)
  // =========================================================================
  const robots: HumanoidRobotRig[] = [];
  const rPelvisGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.24, 0.3));
  const rTorsoGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.64, 0.34));
  const rChestCoreGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.06));
  const rShoulderGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.22));
  const rUpperArmGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.36, 0.14));
  const rForearmGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.34, 0.12));
  const rHeadGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.3, 0.3));
  const rVisorGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.09, 0.06));
  const rThighGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.44, 0.18));
  const rShinGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.44, 0.16));

  const createHumanoidRobot = (
    mode: 'seated-trader' | 'standing-supervisor',
    phase: number,
  ): HumanoidRobotRig => {
    const rRoot = new THREE.Group();

    const pelvis = new THREE.Mesh(rPelvisGeo, gunmetalMat);
    pelvis.position.y = mode === 'seated-trader' ? 0.78 : 0.96;
    rRoot.add(pelvis);

    // Legs (seated bent knee posture vs standing poised stance)
    for (const side of [-1, 1]) {
      const thigh = new THREE.Mesh(rThighGeo, robotArmorMat);
      const shin = new THREE.Mesh(rShinGeo, gunmetalMat);
      if (mode === 'seated-trader') {
        thigh.position.set(side * 0.15, 0.72, 0.22);
        thigh.rotation.x = Math.PI / 2 - 0.1;
        shin.position.set(side * 0.15, 0.42, 0.42);
      } else {
        thigh.position.set(side * 0.15, 0.68, 0);
        shin.position.set(side * 0.15, 0.24, 0);
      }
      rRoot.add(thigh);
      rRoot.add(shin);
    }

    // Upper Torso & Luminous AI Chest Core
    const torso = new THREE.Group();
    torso.position.y = mode === 'seated-trader' ? 0.92 : 1.1;
    rRoot.add(torso);

    const chest = new THREE.Mesh(rTorsoGeo, robotArmorMat);
    chest.position.y = 0.34;
    chest.castShadow = true;
    torso.add(chest);

    const chestCore = new THREE.Mesh(
      rChestCoreGeo,
      mode === 'seated-trader' ? cyanGlowMat : violetGlowMat,
    );
    chestCore.position.set(0, 0.4, 0.18);
    torso.add(chestCore);

    // Head & Optical Visor
    const head = new THREE.Group();
    head.position.set(0, 0.78, 0);
    torso.add(head);

    const skull = new THREE.Mesh(rHeadGeo, robotArmorMat);
    skull.position.y = 0.12;
    head.add(skull);

    const visor = new THREE.Mesh(
      rVisorGeo,
      mode === 'seated-trader' ? cyanGlowMat : goldGlowMat,
    );
    visor.position.set(0, 0.14, 0.14);
    head.add(visor);

    // Articulated Left & Right Arms
    const makeArm = (side: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.38, 0.56, 0);
      const pauldron = new THREE.Mesh(rShoulderGeo, copperGoldMat);
      armPivot.add(pauldron);

      const upper = new THREE.Mesh(rUpperArmGeo, robotArmorMat);
      upper.position.y = -0.22;
      armPivot.add(upper);

      const fore = new THREE.Mesh(rForearmGeo, gunmetalMat);
      if (mode === 'seated-trader') {
        fore.position.set(0, -0.36, 0.22);
        fore.rotation.x = -1.25;
      } else {
        fore.position.set(0, -0.46, 0.1);
        fore.rotation.x = -0.35;
      }
      armPivot.add(fore);
      torso.add(armPivot);
      return armPivot;
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    const rig: HumanoidRobotRig = {
      root: rRoot,
      head,
      leftArm,
      rightArm,
      torso,
      phase,
      mode,
    };
    robots.push(rig);
    return rig;
  };

  // =========================================================================
  // 6. NORTH ZONE: 3-WING CURVED LIVE CRYPTO EXCHANGE WALL & 4 AI ROBOT PODS
  // =========================================================================
  const wallGroup = new THREE.Group();
  wallGroup.position.set(0, 6.2, -15.4);
  root.add(wallGroup);

  const buildWallWing = (w: number, h: number, x: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    wg.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.45, h + 0.45, 0.35)), obsidianMat));
    const topTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.52, 0.14, 0.42)),
      copperGoldMat,
    );
    topTrim.position.y = h * 0.5 + 0.24;
    wg.add(topTrim);
    const botTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.52, 0.12, 0.42)),
      cyanGlowMat,
    );
    botTrim.position.y = -(h * 0.5 + 0.22);
    wg.add(botTrim);
    const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), exchangeWallScreenMat);
    screen.position.z = 0.19;
    wg.add(screen);
    wallGroup.add(wg);
  };

  buildWallWing(10.6, 5.4, 0, 0, 0);
  buildWallWing(6.2, 4.9, -8.3, 1.45, 0.34);
  buildWallWing(6.2, 4.9, 8.3, 1.45, -0.34);

  // 4 Sculpted AI Robot Trading Pods facing the North Exchange Wall
  const podDeskGeo = trackGeo(new THREE.BoxGeometry(3.1, 0.12, 1.15));
  const podLegGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.96, 0.85));
  const podMonBodyGeo = trackGeo(new THREE.BoxGeometry(0.98, 0.58, 0.07));
  const podMonFaceGeo = trackGeo(new THREE.PlaneGeometry(0.92, 0.52));

  const podPositions: Array<[number, number, number]> = [
    [-6.6, -7.8, 0.26],
    [-2.4, -9.2, 0.08],
    [2.4, -9.2, -0.08],
    [6.6, -7.8, -0.26],
  ];

  podPositions.forEach(([px, pz, rotY], idx) => {
    const pod = new THREE.Group();
    pod.position.set(px, 0, pz);
    pod.rotation.y = rotY;

    // Grounded curved pedestal & trading desk
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.3, 0.16, 1.9)),
      obsidianMat,
    );
    base.position.y = 0.08;
    pod.add(base);

    for (const lx of [-1.15, 1.15]) {
      const leg = new THREE.Mesh(podLegGeo, titaniumMat);
      leg.position.set(lx, 0.58, -0.2);
      pod.add(leg);
    }

    const desk = new THREE.Mesh(podDeskGeo, gunmetalMat);
    desk.position.set(0, 1.08, -0.2);
    desk.castShadow = true;
    pod.add(desk);

    // Triple ultrawide live monitors facing the robot operator
    for (const [mx, mz, mr] of [
      [-0.98, -0.36, 0.26],
      [0, -0.52, 0],
      [0.98, -0.36, -0.26],
    ] as Array<[number, number, number]>) {
      const mRig = new THREE.Group();
      mRig.position.set(mx, 1.54, mz);
      mRig.rotation.y = mr;
      mRig.add(new THREE.Mesh(podMonBodyGeo, obsidianMat));
      const mFace = new THREE.Mesh(podMonFaceGeo, robotScreenMat);
      mFace.position.z = 0.04;
      mRig.add(mFace);
      pod.add(mRig);
    }

    // Operator chair + Seated Articulated Humanoid AI Robot Trader
    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.65, 0.65, 0.65)),
      obsidianMat,
    );
    seat.position.set(0, 0.42, 0.72);
    pod.add(seat);

    const robot = createHumanoidRobot('seated-trader', idx * 1.45);
    robot.root.position.set(0, 0, 0.66);
    robot.root.rotation.y = Math.PI; // Faces -Z toward monitors & North Exchange Wall
    pod.add(robot.root);

    root.add(pod);
  });

  // 2 Standing Humanoid AI Supervisor Robots flanking the front promenade
  const supLeft = createHumanoidRobot('standing-supervisor', 0.6);
  supLeft.root.position.set(-5.8, 0, 4.8);
  supLeft.root.rotation.y = 2.45;
  root.add(supLeft.root);

  const supRight = createHumanoidRobot('standing-supervisor', 3.7);
  supRight.root.position.set(5.8, 0, 4.8);
  supRight.root.rotation.y = -2.45;
  root.add(supRight.root);

  // =========================================================================
  // 7. WEST ZONE (x = -14.8m): LIQUID-IMMERSION CRYPTO MINING ASIC FOUNDRY
  // =========================================================================
  const rackBodyGeo = trackGeo(new THREE.BoxGeometry(1.5, 5.2, 2.3));
  const rackFaceGeo = trackGeo(new THREE.PlaneGeometry(2.1, 4.95));
  const busBarGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 16.4, 10));

  for (let i = 0; i < 6; i++) {
    const rz = -7.8 + i * 3.1;
    const rack = new THREE.Group();
    rack.position.set(-14.6, 0, rz);

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.85, 0.24, 2.55)),
      obsidianMat,
    );
    plinth.position.y = 0.12;
    rack.add(plinth);

    const body = new THREE.Mesh(rackBodyGeo, gunmetalMat);
    body.position.y = 2.84;
    body.castShadow = true;
    rack.add(body);

    const face = new THREE.Mesh(rackFaceGeo, miningRackFaceMat);
    face.position.set(0.76, 2.84, 0);
    face.rotation.y = Math.PI / 2;
    rack.add(face);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 0.18, 2.45)),
      copperGoldMat,
    );
    cap.position.y = 5.52;
    rack.add(cap);

    root.add(rack);
  }

  // Heavy copper overhead power busbar linking the 6 ASIC mining racks
  const miningBus = new THREE.Mesh(busBarGeo, copperGoldMat);
  miningBus.rotation.x = Math.PI / 2;
  miningBus.position.set(-14.2, 5.95, 0);
  root.add(miningBus);

  // 3 Large Spinning Industrial Cryo-Exhaust Turbines on the West Foundry Bulkhead
  const turbineRotors: THREE.Group[] = [];
  const shroudGeo = trackGeo(new THREE.TorusGeometry(1.55, 0.22, 12, 28));
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.28, 2.7, 0.08));

  for (const tz of [-5.2, 0, 5.2]) {
    const turb = new THREE.Group();
    turb.position.set(-17.8, 9.2, tz);
    turb.rotation.y = Math.PI / 2;

    turb.add(new THREE.Mesh(shroudGeo, copperGoldMat));
    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.35, 12)),
      gunmetalMat,
    );
    hub.rotation.x = Math.PI / 2;
    turb.add(hub);

    const rotor = new THREE.Group();
    for (let b = 0; b < 4; b++) {
      const bl = new THREE.Mesh(bladeGeo, titaniumMat);
      bl.rotation.z = (b / 4) * Math.PI;
      rotor.add(bl);
    }
    turb.add(rotor);
    turbineRotors.push(rotor);
    root.add(turb);
  }

  // =========================================================================
  // 8. EAST ZONE (x = +14.8m): ENTERPRISE OPTICAL CRYPTO DATA VAULT GALLERY
  // =========================================================================
  const vaultDoorGeo = trackGeo(new THREE.PlaneGeometry(2.15, 5.05));
  for (let i = 0; i < 6; i++) {
    const dz = -7.8 + i * 3.1;
    const vault = new THREE.Group();
    vault.position.set(14.6, 0, dz);

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.85, 0.24, 2.55)),
      obsidianMat,
    );
    plinth.position.y = 0.12;
    vault.add(plinth);

    const body = new THREE.Mesh(rackBodyGeo, obsidianMat);
    body.position.y = 2.84;
    body.castShadow = true;
    vault.add(body);

    const face = new THREE.Mesh(rackFaceGeo, dataVaultFaceMat);
    face.position.set(-0.76, 2.84, 0);
    face.rotation.y = -Math.PI / 2;
    vault.add(face);

    // Translucent sapphire glass climate-containment door
    const glassDoor = new THREE.Mesh(vaultDoorGeo, sapphireGlassMat);
    glassDoor.position.set(-0.84, 2.84, 0);
    glassDoor.rotation.y = -Math.PI / 2;
    glassDoor.renderOrder = 3;
    vault.add(glassDoor);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 0.18, 2.45)),
      titaniumMat,
    );
    cap.position.y = 5.52;
    vault.add(cap);

    const headerGlow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.08, 2.2)),
      cyanGlowMat,
    );
    headerGlow.position.set(-0.86, 5.52, 0);
    vault.add(headerGlow);

    root.add(vault);
  }

  // Overhead optical fiber data manifold linking the 6 East Data Vaults
  const dataBus = new THREE.Mesh(busBarGeo, titaniumMat);
  dataBus.rotation.x = Math.PI / 2;
  dataBus.position.set(14.2, 5.95, 0);
  root.add(dataBus);

  // =========================================================================
  // 9. OVERHEAD GANTRY SKYBRIDGE & GLIDING AUTONOMOUS INSPECTION DRONE
  // =========================================================================
  for (const gz of [-0.45, 0.45]) {
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(31.5, 0.22, 0.2)),
      titaniumMat,
    );
    rail.position.set(0, 14.2, gz);
    root.add(rail);
  }

  const gantryDrone = new THREE.Group();
  gantryDrone.position.set(0, 13.55, 0);
  gantryDrone.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.55, 1.35)), titaniumMat));
  const droneTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.5, 0.12, 1.4)),
    copperGoldMat,
  );
  droneTrim.position.y = 0.28;
  gantryDrone.add(droneTrim);
  const droneScanner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.5, 0.1, 0.65)),
    cyanGlowMat,
  );
  droneScanner.position.y = -0.32;
  gantryDrone.add(droneScanner);
  root.add(gantryDrone);

  // =========================================================================
  // 10. INSTANCED CROSS-DOMAIN HASH, DATA & AI NEURAL PACKET STREAMS
  // =========================================================================
  const buildPacketStream = (
    lanes: readonly PacketLane[],
    mat: THREE.Material,
  ): { mesh: THREE.InstancedMesh; lanes: readonly PacketLane[] } => {
    const pGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.09, 0.16));
    const mesh = new THREE.InstancedMesh(pGeo, mat, lanes.length);
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, lanes };
  };

  // Gold Hash Pulses: West Mining Foundry -> Central Sovereign Core
  const goldLanes: PacketLane[] = [];
  for (let i = 0; i < 6; i++) {
    const z = -7.8 + i * 3.1;
    for (let k = 0; k < 5; k++) {
      goldLanes.push({
        startX: -13.5,
        startY: 5.7,
        startZ: z,
        endX: -2.2,
        endY: 7.4,
        endZ: z * 0.25,
        arcY: 2.2,
        phase: (k / 5 + i * 0.13) % 1,
        speed: 0.26 + (i % 2) * 0.05,
      });
    }
  }

  // Cyan Market Data Pulses: East Data Vaults -> Central Core & North Wall
  const cyanLanes: PacketLane[] = [];
  for (let i = 0; i < 6; i++) {
    const z = -7.8 + i * 3.1;
    for (let k = 0; k < 5; k++) {
      cyanLanes.push({
        startX: 13.5,
        startY: 0.12,
        startZ: z,
        endX: 2.4,
        endY: 0.12,
        endZ: z * 0.25,
        arcY: 0,
        phase: (k / 5 + i * 0.17) % 1,
        speed: 0.28 + (i % 3) * 0.04,
      });
    }
  }

  // Violet AI Execution Signals: Central Sovereign Core -> 4 AI Robot Trading Pods
  const violetLanes: PacketLane[] = [];
  podPositions.forEach(([px, pz], idx) => {
    for (let k = 0; k < 6; k++) {
      violetLanes.push({
        startX: 0,
        startY: 3.4,
        startZ: -1.6,
        endX: px,
        endY: 1.85,
        endZ: pz,
        arcY: 1.4,
        phase: (k / 6 + idx * 0.21) % 1,
        speed: 0.34 + idx * 0.02,
      });
    }
  });

  const goldStream = buildPacketStream(goldLanes, goldGlowMat);
  const cyanStream = buildPacketStream(cyanLanes, cyanGlowMat);
  const violetStream = buildPacketStream(violetLanes, violetGlowMat);

  const updateStream = (
    stream: { mesh: THREE.InstancedMesh; lanes: readonly PacketLane[] },
    elapsed: number,
  ) => {
    for (let i = 0; i < stream.lanes.length; i++) {
      const l = stream.lanes[i];
      const u = (l.phase + elapsed * l.speed) % 1;
      const x = l.startX + (l.endX - l.startX) * u;
      const z = l.startZ + (l.endZ - l.startZ) * u;
      const y = l.startY + (l.endY - l.startY) * u + Math.sin(u * Math.PI) * l.arcY;
      const yaw = Math.atan2(l.endZ - l.startZ, l.endX - l.startX);
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, -yaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      stream.mesh.setMatrixAt(i, _dummy.matrix);
    }
    stream.mesh.instanceMatrix.needsUpdate = true;
  };

  // =========================================================================
  // 11. ANIMATION LOOP (Zero GC Allocations Per Frame)
  // =========================================================================
  return {
    key: 'world-07-crypto-ai-robot-nexus',
    worldNumber: 7,
    title: 'Crypto Trading, Mining, Data & AI Robot World',
    root,
    fogColor: 0x050811,
    fogDensity: 0.015,
    exposure: 1.16,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update: ({ elapsed, moodPhase, market }) => {
      // 1. Update genuine live exchange wall & robot pod monitors
      textures.updateLiveScreens(market, elapsed);

      // 2. Counter-rotate the 4 domain gimbal rings around the Sovereign Core
      for (let i = 0; i < coreRings.length; i++) {
        const cr = coreRings[i];
        cr.group.rotation.y = elapsed * cr.speed;
        cr.group.rotation.z = Math.sin(elapsed * 0.4 + i) * cr.tilt;
      }

      // 3. Harmonic pulse on internal AI neural processor discs
      for (let d = 0; d < neuralDiscs.length; d++) {
        const s = 0.94 + 0.08 * Math.sin(elapsed * 2.1 + d * 0.7);
        neuralDiscs[d].scale.set(s, 1, s);
      }

      // 4. Drive 3D live candlestick crown height subtly from genuine exchange candles
      const liveCandles = market.candles.slice(-16);
      let minP = Infinity;
      let maxP = -Infinity;
      for (let c = 0; c < liveCandles.length; c++) {
        if (liveCandles[c].low < minP) minP = liveCandles[c].low;
        if (liveCandles[c].high > maxP) maxP = liveCandles[c].high;
      }
      const span = Math.max(0.0001, maxP - minP);
      for (let i = 0; i < candleBars.length; i++) {
        const c = liveCandles[i % Math.max(1, liveCandles.length)];
        const normH = c
          ? 0.45 + ((Math.abs(c.close - c.open) / span) * 1.9 + ((c.close - minP) / span) * 0.85)
          : 0.8 + 0.45 * Math.sin(elapsed * 1.1 + i * 0.5);
        const targetH = Math.min(2.3, Math.max(0.45, normH));
        candleBars[i].scale.y = targetH;
        candleBars[i].position.y = 1.05 + targetH * 0.5;
        candleBars[i].material = c && c.close < c.open ? bearCandleMat : bullCandleMat;
        candleWicks[i].position.y = candleBars[i].position.y;
      }

      // 5. Spin West Foundry cryo-exhaust industrial cooling turbines
      for (let t = 0; t < turbineRotors.length; t++) {
        turbineRotors[t].rotation.z = -elapsed * (2.6 + t * 0.35);
      }

      // 6. Animate all 6 Articulated Humanoid AI Robots (natural typing, scanning & gesturing)
      for (let r = 0; r < robots.length; r++) {
        const bot = robots[r];
        const p = elapsed + bot.phase;
        if (bot.mode === 'seated-trader') {
          bot.head.rotation.y = Math.sin(p * 0.75) * 0.28;
          bot.head.rotation.x = -0.08 + Math.sin(p * 0.45) * 0.12;
          bot.leftArm.rotation.x = -0.35 + Math.sin(p * 3.1) * 0.08;
          bot.rightArm.rotation.x = -0.35 + Math.cos(p * 2.8) * 0.08;
          bot.torso.rotation.y = Math.sin(p * 0.4) * 0.06;
        } else {
          bot.head.rotation.y = Math.sin(p * 0.55) * 0.36;
          bot.rightArm.rotation.x = -0.45 + Math.sin(p * 1.15) * 0.16;
          bot.leftArm.rotation.x = -0.15 + Math.cos(p * 0.9) * 0.08;
          bot.torso.rotation.y = Math.sin(p * 0.35) * 0.09;
        }
      }

      // 7. Glide the overhead autonomous gantry drone across West Mining <-> Core <-> East Data
      gantryDrone.position.x = Math.sin(elapsed * 0.24) * 12.2;

      // 8. Stream all three cross-domain optical & cryptographic packet highways
      updateStream(goldStream, elapsed);
      updateStream(cyanStream, elapsed);
      updateStream(violetStream, elapsed);

      // 9. Subtle mood-driven architectural lighting cadence
      const breath = 0.5 + 0.5 * Math.sin(moodPhase * Math.PI * 2 + elapsed * 0.22);
      aiVioletLight.intensity = 2.25 + breath * 0.55;
      miningAmberLight.intensity = 2.0 + (1 - breath) * 0.45;
      dataCyanLight.intensity = 2.0 + breath * 0.45;
    },
    dispose: () => {
      scene.remove(root);
      textures.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
