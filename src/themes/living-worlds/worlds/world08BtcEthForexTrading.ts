import * as THREE from 'three';
import { createBtcEthForexTextures } from '../btcEthForexTextures';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
} from '../types';

const _dummy = new THREE.Object3D();

const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  // Grand symmetrical establishing view framing Bitcoin Gold Monolith (L), Global Forex Globe (C), Ethereum Crystal (R) & 3-Wing Exchange Wall
  { t: 0.0, pos: [0.0, 7.8, 18.2], lookAt: [0, 4.7, -5.2], fov: 45 },
  // Sweeping orbit past the 24K Gold Bitcoin Vault Medallion & Live BTC/USDT Candlestick Wing
  { t: 0.3, pos: [-12.6, 5.1, 6.4], lookAt: [-2.4, 4.6, -7.2], fov: 44 },
  // Cross-hall glide past the Sculpted Ethereum Sapphire-Diamond Spire & Live ETH/BTC Wing
  { t: 0.62, pos: [12.8, 5.2, 6.0], lookAt: [2.2, 4.6, -7.2], fov: 44 },
  // Majestic elevated mezzanine balcony finale capturing all 3 monuments & 360° scrolling ticker halo
  { t: 1.0, pos: [-11.2, 11.4, -10.2], lookAt: [0.4, 4.3, -2.2], fov: 46 },
];

const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [0.0, 8.6, 22.8], lookAt: [0, 4.8, -5.0], fov: 55 },
  { t: 0.34, pos: [-11.8, 5.6, 9.2], lookAt: [-2.0, 4.6, -6.5], fov: 54 },
  { t: 0.68, pos: [11.8, 5.6, 9.2], lookAt: [2.0, 4.6, -6.5], fov: 54 },
  { t: 1.0, pos: [-10.8, 11.8, -12.4], lookAt: [0, 4.3, -2.0], fov: 56 },
];

interface LiquidityLane {
  sx: number;
  sy: number;
  sz: number;
  ex: number;
  ey: number;
  ez: number;
  arcY: number;
  phase: number;
  speed: number;
}

/**
 * World 08: Bitcoin, ETH & Forex Trading World
 *
 * A sovereign institutional Bullion, Crypto & Multi-Session Global Forex Exchange Hall:
 *  - LEFT MONUMENT:   Rotating 24K Brushed-Gold Bitcoin Vault Medallion with milled ₿ engraving & orbital gimbals
 *  - CENTER MONUMENT: Global Forex & Crypto Meridian Globe with tilted London / New York / Tokyo session rings
 *  - RIGHT MONUMENT:  Sculpted Split-Octahedron Ethereum Sapphire-Diamond Crystal Spire with platinum facets
 *  - NORTH WALL:      Monumental 3-Panel Live Exchange Wall (BTC/USDT · Global UTC Forex Sessions · ETH/USDT & ETH/BTC)
 *  - FOREGROUND:      6 curved executive Crypto & Forex trading desks with dual live monitors
 *  - OVERHEAD:        360-degree bronze-gold scrolling live ticker halo & cross-market liquidity streams
 */
export function buildWorld08BtcEthForexTrading(
  opts: LivingWorldBuildOptions,
): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'World08_BtcEthForexTrading';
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

  const textures = createBtcEthForexTextures(maxAnisotropy);

  // =========================================================================
  // 1. ARCHITECTURAL LIGHTING RIG (Warm Sovereign Gold Key + Cool Sapphire Fill)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xc7d2fe, 0x16121c, 0.86);
  hemiLight.position.set(0, 28, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe0a3, 1.9);
  keyLight.position.set(14, 26, 18);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 66;
    keyLight.shadow.camera.left = -25;
    keyLight.shadow.camera.right = 25;
    keyLight.shadow.camera.top = 25;
    keyLight.shadow.camera.bottom = -25;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x818cf8, 1.0);
  rimLight.position.set(-18, 15, -18);
  root.add(rimLight);

  // Dedicated monument accent uplights (no shadow maps for locked 60fps)
  const btcSpotlight = new THREE.PointLight(0xf5b841, 2.8, 22, 1.7);
  btcSpotlight.position.set(-7.8, 4.6, -1.5);
  root.add(btcSpotlight);

  const ethSpotlight = new THREE.PointLight(0x818cf8, 2.8, 22, 1.7);
  ethSpotlight.position.set(7.8, 4.6, -1.5);
  root.add(ethSpotlight);

  const forexGlobeLight = new THREE.PointLight(0x34d399, 2.0, 24, 1.8);
  forexGlobeLight.position.set(0, 6.2, -5.4);
  root.add(forexGlobeLight);

  // =========================================================================
  // 2. SHARED LUXURY PBR MATERIALS
  // =========================================================================
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.marbleFloorAlbedo,
      roughnessMap: textures.marbleFloorRoughness,
      roughness: 0.34,
      metalness: 0.38,
    }),
  );

  const darkMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x100f1a,
      roughness: 0.38,
      metalness: 0.42,
    }),
  );

  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c5c33,
      roughness: 0.32,
      metalness: 0.86,
    }),
  );

  const gold24kMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4c253,
      roughness: 0.2,
      metalness: 0.96,
    }),
  );

  const btcCoinFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.btcCoinFaceTexture,
      roughness: 0.24,
      metalness: 0.9,
      emissive: 0x5c3c08,
      emissiveIntensity: 0.32,
    }),
  );

  const platinumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd8ec,
      roughness: 0.2,
      metalness: 0.92,
    }),
  );

  const ethCrystalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa5b4fc,
      emissive: 0x3730a3,
      emissiveIntensity: 0.48,
      roughness: 0.1,
      metalness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: isSoftwareGl ? 0.86 : 0.9,
    }),
  );

  const goldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      emissive: 0xf5c451,
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.2,
    }),
  );

  const indigoGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x818cf8,
      emissiveIntensity: 1.9,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );

  const emeraldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x34d399,
      emissiveIntensity: 1.75,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );

  const btcWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.btcWallTexture,
      emissive: 0xffffff,
      emissiveMap: textures.btcWallTexture,
      emissiveIntensity: 0.94,
      roughness: 0.16,
      metalness: 0.08,
    }),
  );

  const ethWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ethWallTexture,
      emissive: 0xffffff,
      emissiveMap: textures.ethWallTexture,
      emissiveIntensity: 0.94,
      roughness: 0.16,
      metalness: 0.08,
    }),
  );

  const forexWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.forexCenterWallTexture,
      emissive: 0xffffff,
      emissiveMap: textures.forexCenterWallTexture,
      emissiveIntensity: 0.94,
      roughness: 0.16,
      metalness: 0.08,
    }),
  );

  const deskScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.deskScreenTexture,
      emissive: 0xffffff,
      emissiveMap: textures.deskScreenTexture,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const tickerHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tickerHaloTexture,
      emissive: 0xffffff,
      emissiveMap: textures.tickerHaloTexture,
      emissiveIntensity: 0.96,
      roughness: 0.2,
      metalness: 0.1,
      side: THREE.BackSide,
    }),
  );

  // =========================================================================
  // 3. GRAND CIRCULAR EXCHANGE PAVILION FLOOR & COLONNADE
  // =========================================================================
  const floorMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(33, 64)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Architectural bronze-and-obsidian circular enclosure wall
  const enclosure = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(32.5, 32.5, 22, 48, 1, true)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x07070e,
        roughness: 0.72,
        metalness: 0.32,
        side: THREE.BackSide,
      }),
    ),
  );
  enclosure.position.y = 11;
  root.add(enclosure);

  // 12 Fluted Architectural Bronze & Marble Columns around the Exchange Rotunda
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.65, 18, 12));
  const colCapGeo = trackGeo(new THREE.CylinderGeometry(0.85, 0.62, 0.5, 12));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const cx = Math.sin(a) * 21.5;
    const cz = Math.cos(a) * 21.5;
    const col = new THREE.Mesh(colGeo, darkMarbleMat);
    col.position.set(cx, 9, cz);
    root.add(col);

    const cap = new THREE.Mesh(colCapGeo, gold24kMat);
    cap.position.set(cx, 17.8, cz);
    root.add(cap);

    const baseRing = new THREE.Mesh(colCapGeo, bronzeMat);
    baseRing.position.set(cx, 0.25, cz);
    root.add(baseRing);
  }

  // =========================================================================
  // 4. LEFT MONUMENT: 24K GOLD BITCOIN VAULT MEDALLION (-7.8, 0, -3.8)
  // =========================================================================
  const btcPedestal = new THREE.Group();
  btcPedestal.position.set(-7.8, 0, -3.8);
  root.add(btcPedestal);

  const pBase1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.8, 3.15, 0.55, 16)),
    darkMarbleMat,
  );
  pBase1.position.y = 0.275;
  pBase1.receiveShadow = true;
  btcPedestal.add(pBase1);

  const pBase2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.15, 2.45, 0.65, 16)),
    bronzeMat,
  );
  pBase2.position.y = 0.87;
  btcPedestal.add(pBase2);

  const btcGlowRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.2, 0.07, 10, 48)),
    goldGlowMat,
  );
  btcGlowRing.rotation.x = Math.PI / 2;
  btcGlowRing.position.y = 1.22;
  btcPedestal.add(btcGlowRing);

  // Rotating 24K Gold Bitcoin Medallion (beveled coin body + front/back ₿ faces + gimbal rings)
  const btcCoinPivot = new THREE.Group();
  btcCoinPivot.position.y = 4.35;
  btcPedestal.add(btcCoinPivot);

  const coinRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.92, 1.92, 0.34, 48)),
    gold24kMat,
  );
  coinRim.rotation.x = Math.PI / 2;
  coinRim.castShadow = true;
  btcCoinPivot.add(coinRim);

  const coinBevel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.92, 0.14, 12, 48)),
    gold24kMat,
  );
  btcCoinPivot.add(coinBevel);

  const coinFaceGeo = trackGeo(new THREE.CircleGeometry(1.82, 48));
  const coinFront = new THREE.Mesh(coinFaceGeo, btcCoinFaceMat);
  coinFront.position.z = 0.18;
  btcCoinPivot.add(coinFront);

  const coinBack = new THREE.Mesh(coinFaceGeo, btcCoinFaceMat);
  coinBack.position.z = -0.18;
  coinBack.rotation.y = Math.PI;
  btcCoinPivot.add(coinBack);

  const btcOuterGimbal = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.45, 0.08, 12, 48)),
    platinumMat,
  );
  btcOuterGimbal.position.y = 4.35;
  btcPedestal.add(btcOuterGimbal);

  const btcInnerGimbal = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.22, 0.05, 10, 48)),
    goldGlowMat,
  );
  btcInnerGimbal.position.y = 4.35;
  btcPedestal.add(btcInnerGimbal);

  // =========================================================================
  // 5. RIGHT MONUMENT: SCULPTED ETHEREUM SAPPHIRE-DIAMOND SPIRE (+7.8, 0, -3.8)
  // =========================================================================
  const ethPedestal = new THREE.Group();
  ethPedestal.position.set(7.8, 0, -3.8);
  root.add(ethPedestal);

  const eBase1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.8, 3.15, 0.55, 8)),
    darkMarbleMat,
  );
  eBase1.position.y = 0.275;
  eBase1.receiveShadow = true;
  ethPedestal.add(eBase1);

  const eBase2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.1, 2.4, 0.65, 8)),
    platinumMat,
  );
  eBase2.position.y = 0.87;
  ethPedestal.add(eBase2);

  const ethGlowRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.16, 0.07, 10, 48)),
    indigoGlowMat,
  );
  ethGlowRing.rotation.x = Math.PI / 2;
  ethGlowRing.position.y = 1.22;
  ethPedestal.add(ethGlowRing);

  // Authentic Split-Octahedron Ethereum Crystal Sculpture
  const ethCrystalPivot = new THREE.Group();
  ethCrystalPivot.position.y = 4.45;
  ethPedestal.add(ethCrystalPivot);

  const ethUpperPyramid = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.62, 2.55, 4)),
    ethCrystalMat,
  );
  ethUpperPyramid.position.y = 1.42;
  ethUpperPyramid.castShadow = true;
  ethCrystalPivot.add(ethUpperPyramid);

  const ethUpperCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.62, 0.55, 4)),
    platinumMat,
  );
  ethUpperCap.rotation.x = Math.PI;
  ethUpperCap.position.y = -0.14;
  ethCrystalPivot.add(ethUpperCap);

  // Luminous split diamond waist ring
  const ethWaistBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.38, 0.055, 8, 4)),
    indigoGlowMat,
  );
  ethWaistBand.rotation.x = Math.PI / 2;
  ethWaistBand.position.y = -0.34;
  ethCrystalPivot.add(ethWaistBand);

  const ethLowerPyramid = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.48, 2.05, 4)),
    ethCrystalMat,
  );
  ethLowerPyramid.rotation.x = Math.PI;
  ethLowerPyramid.position.y = -1.55;
  ethCrystalPivot.add(ethLowerPyramid);

  const ethOrbitRing1 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.42, 0.07, 12, 48)),
    platinumMat,
  );
  ethOrbitRing1.position.y = 4.45;
  ethPedestal.add(ethOrbitRing1);

  const ethOrbitRing2 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.15, 0.045, 10, 48)),
    indigoGlowMat,
  );
  ethOrbitRing2.position.y = 4.45;
  ethPedestal.add(ethOrbitRing2);

  // =========================================================================
  // 6. CENTER MONUMENT: GLOBAL FOREX & CRYPTO MERIDIAN GLOBE (0, 0, -5.4)
  // =========================================================================
  const globeDais = new THREE.Group();
  globeDais.position.set(0, 0, -5.4);
  root.add(globeDais);

  const gStep1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.8, 4.2, 0.45, 32)),
    darkMarbleMat,
  );
  gStep1.position.y = 0.225;
  gStep1.receiveShadow = true;
  globeDais.add(gStep1);

  const gStep2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.9, 3.25, 0.4, 32)),
    bronzeMat,
  );
  gStep2.position.y = 0.65;
  globeDais.add(gStep2);

  const gEmeraldTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.85, 0.06, 10, 48)),
    emeraldGlowMat,
  );
  gEmeraldTrim.rotation.x = Math.PI / 2;
  gEmeraldTrim.position.y = 0.08;
  globeDais.add(gEmeraldTrim);

  // Rotating Geodesic Architectural Meridian Globe (machined metal meridians + sapphire core)
  const meridianGlobe = new THREE.Group();
  meridianGlobe.position.y = 4.25;
  globeDais.add(meridianGlobe);

  const globeCore = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(2.12, 2)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b1629,
        roughness: 0.34,
        metalness: 0.72,
        wireframe: false,
      }),
    ),
  );
  meridianGlobe.add(globeCore);

  // 6 Longitude Brushed-Gold Meridian Hoops
  const merHoopGeo = trackGeo(new THREE.TorusGeometry(2.26, 0.045, 8, 48));
  for (let m = 0; m < 6; m++) {
    const hoop = new THREE.Mesh(merHoopGeo, m % 2 === 0 ? gold24kMat : platinumMat);
    hoop.rotation.y = (m / 6) * Math.PI;
    meridianGlobe.add(hoop);
  }

  // 3 Latitude Parallels (Equator + Northern/Southern FX Tropics)
  for (const [ly, lr] of [
    [0, 2.3],
    [1.15, 1.96],
    [-1.15, 1.96],
  ] as Array<[number, number]>) {
    const lat = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(lr, 0.04, 8, 48)),
      ly === 0 ? emeraldGlowMat : gold24kMat,
    );
    lat.rotation.x = Math.PI / 2;
    lat.position.y = ly;
    meridianGlobe.add(lat);
  }

  // 3 Tilted Global Forex Session Orbital Rings (Tokyo · London · New York)
  const fxSessionRings: THREE.Group[] = [];
  const sessionRingSpecs: Array<{ r: number; tiltX: number; tiltZ: number; mat: THREE.Material }> = [
    { r: 3.05, tiltX: 0.35, tiltZ: 0.22, mat: goldGlowMat },
    { r: 3.35, tiltX: -0.28, tiltZ: 0.42, mat: emeraldGlowMat },
    { r: 3.65, tiltX: 0.18, tiltZ: -0.34, mat: indigoGlowMat },
  ];
  for (const sr of sessionRingSpecs) {
    const rg = new THREE.Group();
    rg.position.y = 4.25;
    rg.rotation.set(sr.tiltX, 0, sr.tiltZ);
    const ringMesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(sr.r, 0.055, 10, 48)),
      sr.mat,
    );
    ringMesh.rotation.x = Math.PI / 2;
    rg.add(ringMesh);

    // 2 sculpted currency telemetry nodes orbiting on each session ring
    for (const dir of [-1, 1]) {
      const node = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
        platinumMat,
      );
      node.position.set(dir * sr.r, 0, 0);
      rg.add(node);
    }
    globeDais.add(rg);
    fxSessionRings.push(rg);
  }

  // =========================================================================
  // 7. NORTH 3-PANEL PANORAMIC EXCHANGE WALL (BTC · FOREX SESSIONS · ETH)
  // =========================================================================
  const exchangeWall = new THREE.Group();
  exchangeWall.position.set(0, 6.2, -15.6);
  root.add(exchangeWall);

  const addExchangeScreen = (
    w: number,
    h: number,
    x: number,
    z: number,
    rotY: number,
    screenMat: THREE.Material,
    trimMat: THREE.Material,
  ) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    sg.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.42, h + 0.42, 0.34)), darkMarbleMat));
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.48, 0.14, 0.4)), trimMat);
    topBar.position.y = h * 0.5 + 0.22;
    sg.add(topBar);
    const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.48, 0.12, 0.4)), bronzeMat);
    botBar.position.y = -(h * 0.5 + 0.21);
    sg.add(botBar);
    const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), screenMat);
    screen.position.z = 0.19;
    sg.add(screen);
    exchangeWall.add(sg);
  };

  // Left: Live BTC/USDT Wall · Center: Global Forex & Crypto Matrix · Right: Live ETH/USDT Wall
  addExchangeScreen(7.4, 4.9, -9.1, 1.8, 0.34, btcWallMat, gold24kMat);
  addExchangeScreen(10.2, 5.4, 0, 0, 0, forexWallMat, emeraldGlowMat);
  addExchangeScreen(7.4, 4.9, 9.1, 1.8, -0.34, ethWallMat, indigoGlowMat);

  // =========================================================================
  // 8. 6 EXECUTIVE CRYPTO & FOREX TRADING DESKS (Foreground Amphitheater)
  // =========================================================================
  const deskTopGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.12, 1.2));
  const deskPedGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.98, 0.88));
  const deskMonGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.64, 0.08));
  const deskFaceGeo = trackGeo(new THREE.PlaneGeometry(1.1, 0.56));
  const chairBackGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.82, 0.12));

  const deskCoords: Array<[number, number, number]> = [
    [-8.8, 3.2, 0.42],
    [-4.4, 5.2, 0.18],
    [0.0, 6.0, 0],
    [4.4, 5.2, -0.18],
    [8.8, 3.2, -0.42],
    [0.0, 1.2, 0],
  ];

  deskCoords.forEach(([dx, dz, rotY]) => {
    const dg = new THREE.Group();
    dg.position.set(dx, 0, dz);
    dg.rotation.y = rotY;

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.4, 0.14, 1.8)),
      darkMarbleMat,
    );
    plinth.position.y = 0.07;
    dg.add(plinth);

    for (const lx of [-1.15, 1.15]) {
      const leg = new THREE.Mesh(deskPedGeo, bronzeMat);
      leg.position.set(lx, 0.58, 0);
      dg.add(leg);
    }

    const top = new THREE.Mesh(deskTopGeo, darkMarbleMat);
    top.position.set(0, 1.08, 0);
    top.castShadow = true;
    dg.add(top);

    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.26, 0.05, 0.06)),
      gold24kMat,
    );
    trim.position.set(0, 1.1, 0.62);
    dg.add(trim);

    // Dual angled wide crypto & FX screens
    for (const [mx, mr] of [
      [-0.66, 0.14],
      [0.66, -0.14],
    ] as Array<[number, number]>) {
      const mrGroup = new THREE.Group();
      mrGroup.position.set(mx, 1.54, -0.16);
      mrGroup.rotation.y = mr;
      mrGroup.add(new THREE.Mesh(deskMonGeo, darkMarbleMat));
      const f1 = new THREE.Mesh(deskFaceGeo, deskScreenMat);
      f1.position.z = 0.045;
      mrGroup.add(f1);
      const f2 = new THREE.Mesh(deskFaceGeo, deskScreenMat);
      f2.position.z = -0.045;
      f2.rotation.y = Math.PI;
      mrGroup.add(f2);
      dg.add(mrGroup);
    }

    const chair = new THREE.Mesh(chairBackGeo, bronzeMat);
    chair.position.set(0, 0.85, 0.96);
    dg.add(chair);

    root.add(dg);
  });

  // =========================================================================
  // 9. 360° OVERHEAD BRONZE-GOLD SCROLLING LIVE CRYPTO-FOREX TICKER HALO
  // =========================================================================
  const haloRadius = 16.4;
  const haloY = 11.4;

  const haloShell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(haloRadius, haloRadius, 1.38, 64, 1, true)),
    bronzeMat,
  );
  haloShell.position.y = haloY;
  root.add(haloShell);

  const haloTicker = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(haloRadius - 0.14, haloRadius - 0.14, 1.16, 64, 1, true)),
    tickerHaloMat,
  );
  haloTicker.position.y = haloY;
  root.add(haloTicker);

  for (const dy of [-0.72, 0.72]) {
    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(haloRadius, 0.09, 10, 64)),
      gold24kMat,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = haloY + dy;
    root.add(rim);
  }

  // =========================================================================
  // 10. INSTANCED CROSS-MARKET LIQUIDITY BRIDGES (BTC -> GLOBE <- ETH -> DESKS)
  // =========================================================================
  const makeStream = (lanes: readonly LiquidityLane[], mat: THREE.Material) => {
    const mesh = new THREE.InstancedMesh(
      trackGeo(new THREE.BoxGeometry(0.75, 0.09, 0.14)),
      mat,
      lanes.length,
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, lanes };
  };

  const btcLanes: LiquidityLane[] = [];
  for (let i = 0; i < 16; i++) {
    btcLanes.push({
      sx: -7.8,
      sy: 4.35,
      sz: -3.8,
      ex: 0,
      ey: 4.25,
      ez: -5.4,
      arcY: 1.6 + (i % 3) * 0.45,
      phase: i / 16,
      speed: 0.28 + (i % 2) * 0.05,
    });
  }

  const ethLanes: LiquidityLane[] = [];
  for (let i = 0; i < 16; i++) {
    ethLanes.push({
      sx: 7.8,
      sy: 4.45,
      sz: -3.8,
      ex: 0,
      ey: 4.25,
      ez: -5.4,
      arcY: 1.6 + (i % 3) * 0.45,
      phase: i / 16,
      speed: 0.28 + (i % 2) * 0.05,
    });
  }

  const fxDeskLanes: LiquidityLane[] = [];
  deskCoords.forEach(([dx, dz], idx) => {
    for (let k = 0; k < 4; k++) {
      fxDeskLanes.push({
        sx: 0,
        sy: 0.14,
        sz: -5.4,
        ex: dx,
        ey: 0.14,
        ez: dz,
        arcY: 0,
        phase: (k / 4 + idx * 0.15) % 1,
        speed: 0.26 + (idx % 2) * 0.04,
      });
    }
  });

  const btcStream = makeStream(btcLanes, goldGlowMat);
  const ethStream = makeStream(ethLanes, indigoGlowMat);
  const fxDeskStream = makeStream(fxDeskLanes, emeraldGlowMat);

  const updateLiquidityStream = (
    stream: { mesh: THREE.InstancedMesh; lanes: readonly LiquidityLane[] },
    elapsed: number,
  ) => {
    for (let i = 0; i < stream.lanes.length; i++) {
      const l = stream.lanes[i];
      const u = (l.phase + elapsed * l.speed) % 1;
      const x = l.sx + (l.ex - l.sx) * u;
      const z = l.sz + (l.ez - l.sz) * u;
      const y = l.sy + (l.ey - l.sy) * u + Math.sin(u * Math.PI) * l.arcY;
      const yaw = Math.atan2(l.ez - l.sz, l.ex - l.sx);
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, -yaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      stream.mesh.setMatrixAt(i, _dummy.matrix);
    }
    stream.mesh.instanceMatrix.needsUpdate = true;
  };

  // =========================================================================
  // 11. ANIMATION LOOP (Zero Per-Frame GC Allocations)
  // =========================================================================
  return {
    key: 'world-08-btc-eth-forex-trading',
    worldNumber: 8,
    title: 'Bitcoin, ETH & Forex Trading World',
    root,
    fogColor: 0x07070f,
    fogDensity: 0.0145,
    exposure: 1.18,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update: ({ elapsed, moodPhase, market }) => {
      // 1. Update live BTC, ETH, Global UTC Forex Session walls & scrolling ticker halo
      textures.updateLiveScreens(market, elapsed);

      // 2. Smooth sovereign rotation of 24K Gold Bitcoin Vault Medallion & gimbals
      btcCoinPivot.rotation.y = elapsed * 0.46;
      btcCoinPivot.position.y = 4.35 + Math.sin(elapsed * 1.15) * 0.14;
      btcOuterGimbal.rotation.y = -elapsed * 0.28;
      btcOuterGimbal.rotation.x = 0.35 + Math.sin(elapsed * 0.5) * 0.12;
      btcInnerGimbal.rotation.x = elapsed * 0.42;
      btcInnerGimbal.rotation.y = elapsed * 0.2;

      // 3. Smooth rotation & levitation of Sculpted Ethereum Sapphire-Diamond Spire
      ethCrystalPivot.rotation.y = -elapsed * 0.52;
      ethCrystalPivot.position.y = 4.45 + Math.cos(elapsed * 1.1) * 0.16;
      ethOrbitRing1.rotation.y = elapsed * 0.32;
      ethOrbitRing1.rotation.z = 0.42 + Math.cos(elapsed * 0.45) * 0.1;
      ethOrbitRing2.rotation.x = -elapsed * 0.4;
      ethOrbitRing2.rotation.y = -elapsed * 0.24;

      // 4. Rotate Central Global Forex Meridian Globe & tilted session rings
      meridianGlobe.rotation.y = elapsed * 0.18;
      for (let i = 0; i < fxSessionRings.length; i++) {
        fxSessionRings[i].rotation.y = elapsed * (i % 2 === 0 ? 0.28 : -0.24) + i * 1.1;
      }

      // 5. Stream cross-market liquidity bridges between BTC, ETH, Forex Globe & Desks
      updateLiquidityStream(btcStream, elapsed);
      updateLiquidityStream(ethStream, elapsed);
      updateLiquidityStream(fxDeskStream, elapsed);

      // 6. Warm/cool architectural light cadence
      const breath = 0.5 + 0.5 * Math.sin(moodPhase * Math.PI * 2 + elapsed * 0.22);
      btcSpotlight.intensity = 2.55 + breath * 0.55;
      ethSpotlight.intensity = 2.55 + (1 - breath) * 0.55;
      forexGlobeLight.intensity = 1.85 + breath * 0.4;
    },
    dispose: () => {
      scene.remove(root);
      textures.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
