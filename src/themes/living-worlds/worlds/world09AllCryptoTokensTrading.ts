import * as THREE from 'three';
import {
  ALL_CRYPTO_TOKEN_SPECS,
  createAllCryptoTokensTextures,
} from '../allCryptoTokensTextures';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
} from '../types';

const _dummy = new THREE.Object3D();

const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  // Grand symmetrical establishing view framing all 8 Sculpted Crypto Token Vaults, Central Order-Book Spire & North Exchange Wall
  { t: 0.0, pos: [0.0, 8.2, 19.2], lookAt: [0, 4.4, -4.6], fov: 45 },
  // Heroic low promenade glide along the BTC · ETH · SOL · BNB token monuments
  { t: 0.3, pos: [-13.6, 4.5, 8.6], lookAt: [1.4, 4.2, -5.2], fov: 44 },
  // Opposite promenade sweep along the XRP · AVAX · ADA · DOGE token monuments
  { t: 0.62, pos: [13.6, 4.5, 8.6], lookAt: [-1.4, 4.2, -5.2], fov: 44 },
  // High vaulted panoramic finale looking across the entire 360° All-Crypto Pantheon & dual scrolling ticker rings
  { t: 1.0, pos: [11.6, 12.8, -12.2], lookAt: [0, 4.2, -1.8], fov: 46 },
];

const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [0.0, 8.8, 23.6], lookAt: [0, 4.4, -4.4], fov: 55 },
  { t: 0.34, pos: [-12.4, 5.2, 10.8], lookAt: [0.8, 4.2, -4.8], fov: 54 },
  { t: 0.68, pos: [12.4, 5.2, 10.8], lookAt: [-0.8, 4.2, -4.8], fov: 54 },
  { t: 1.0, pos: [11.2, 13.0, -14.2], lookAt: [0, 4.2, -1.6], fov: 56 },
];

interface TokenMonumentRig {
  coinPivot: THREE.Group;
  gimbalRing: THREE.Mesh;
  baseY: number;
  phase: number;
  x: number;
  z: number;
}

interface TokenStreamLane {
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
 * World 09: All Crypto Trading & Token World
 *
 * A monumental Multi-Token Crypto Exchange Pantheon uniting:
 *  - 8 Sculpted Minted Crypto Token Vault Pedestals (BTC, ETH, SOL, BNB, XRP, AVAX, ADA, DOGE)
 *    each with embossed dual-sided metallic medallions & counter-rotating platinum gimbals
 *  - Central Multi-Token Liquidity Spire with 24 animated 3D Bid/Ask Order-Book columns & 3-ring Astrolabe
 *  - North Monumental 3-Wing All-Crypto Exchange Wall displaying genuine live prices & candlesticks
 *  - Dual-Tier 360° Counter-Scrolling Live Multi-Token Ticker Ribbons
 *  - Instanced emerald, gold & cyan cross-pair liquidity streams connecting every token to the core
 */
export function buildWorld09AllCryptoTokensTrading(
  opts: LivingWorldBuildOptions,
): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'World09_AllCryptoTokensTrading';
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

  const textures = createAllCryptoTokensTextures(maxAnisotropy);

  // =========================================================================
  // 1. ARCHITECTURAL LIGHTING RIG (Warm Gold Key + Cool Emerald/Cyan Fill)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x99f6e4, 0x0b101b, 0.88);
  hemiLight.position.set(0, 28, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe7ba, 1.85);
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

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
  rimLight.position.set(-18, 16, -20);
  root.add(rimLight);

  const coreEmeraldLight = new THREE.PointLight(0x14f195, 2.5, 28, 1.7);
  coreEmeraldLight.position.set(0, 6.2, -2.0);
  root.add(coreEmeraldLight);

  const leftGoldLight = new THREE.PointLight(0xf7931a, 2.0, 24, 1.8);
  leftGoldLight.position.set(-10.5, 5.2, 2.0);
  root.add(leftGoldLight);

  const rightCyanLight = new THREE.PointLight(0x38bdf8, 2.0, 24, 1.8);
  rightCyanLight.position.set(10.5, 5.2, 2.0);
  root.add(rightCyanLight);

  // =========================================================================
  // 2. SHARED PBR MATERIALS
  // =========================================================================
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pantheonFloorAlbedo,
      roughnessMap: textures.pantheonFloorRoughness,
      roughness: 0.36,
      metalness: 0.4,
    }),
  );

  const obsidianMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b121c,
      roughness: 0.44,
      metalness: 0.48,
    }),
  );

  const platinumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2d3e8,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const darkTealSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162936,
      roughness: 0.34,
      metalness: 0.78,
    }),
  );

  const emeraldGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x5eead4,
      emissive: 0x064e3b,
      emissiveIntensity: 0.38,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.42,
      depthWrite: false,
    }),
  );

  const emeraldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14f195,
      emissive: 0x14f195,
      emissiveIntensity: 1.8,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );

  const goldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7b93e,
      emissive: 0xf7b93e,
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
      metalness: 0.15,
    }),
  );

  const bidBarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.35,
    }),
  );

  const askBarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.25,
      roughness: 0.24,
      metalness: 0.35,
    }),
  );

  const marketWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.allMarketWallTexture,
      emissive: 0xffffff,
      emissiveMap: textures.allMarketWallTexture,
      emissiveIntensity: 0.94,
      roughness: 0.16,
      metalness: 0.08,
    }),
  );

  const upperTickerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tickerUpperTexture,
      emissive: 0xffffff,
      emissiveMap: textures.tickerUpperTexture,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.1,
      side: THREE.BackSide,
    }),
  );

  const lowerTickerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tickerLowerTexture,
      emissive: 0xffffff,
      emissiveMap: textures.tickerLowerTexture,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.1,
      side: THREE.BackSide,
    }),
  );

  // =========================================================================
  // 3. GRAND CIRCULAR PANTHEON FLOOR & ARCHITECTURAL ROTUNDA SHELL
  // =========================================================================
  const floorMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(34, 64)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  const rotundaShell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(33.5, 33.5, 24, 48, 1, true)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x050912,
        roughness: 0.74,
        metalness: 0.34,
        side: THREE.BackSide,
      }),
    ),
  );
  rotundaShell.position.y = 12;
  root.add(rotundaShell);

  // 12 Tapered Brushed-Platinum Pantheon Columns around outer perimeter
  const colGeo = trackGeo(new THREE.BoxGeometry(0.68, 19.5, 0.95));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const col = new THREE.Mesh(colGeo, darkTealSteelMat);
    col.position.set(Math.sin(a) * 22.8, 9.75, Math.cos(a) * 22.8);
    col.rotation.y = a;
    root.add(col);

    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 18.2, 0.14)),
      i % 2 === 0 ? emeraldGlowMat : cyanGlowMat,
    );
    trim.position.set(Math.sin(a) * 22.25, 9.5, Math.cos(a) * 22.25);
    trim.rotation.y = a;
    root.add(trim);
  }

  // =========================================================================
  // 4. HERO CENTERPIECE: MULTI-TOKEN LIQUIDITY ORDER-BOOK SPIRE (0, 0, -2.0)
  // =========================================================================
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 0, -2.0);
  root.add(coreGroup);

  const dais1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.5, 4.95, 0.48, 8)),
    obsidianMat,
  );
  dais1.position.y = 0.24;
  dais1.receiveShadow = true;
  coreGroup.add(dais1);

  const dais2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.65, 3.95, 0.42, 8)),
    darkTealSteelMat,
  );
  dais2.position.y = 0.69;
  coreGroup.add(dais2);

  const daisGlow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.62, 0.07, 10, 48)),
    emeraldGlowMat,
  );
  daisGlow.rotation.x = Math.PI / 2;
  daisGlow.position.y = 0.08;
  coreGroup.add(daisGlow);

  // Central Faceted Translucent Emerald Liquidity Prism Column
  const prismCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.18, 1.35, 11.4, 8)),
    emeraldGlassMat,
  );
  prismCore.position.y = 6.4;
  prismCore.renderOrder = 2;
  coreGroup.add(prismCore);

  const spireRibGeo = trackGeo(new THREE.BoxGeometry(0.18, 11.8, 0.24));
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(spireRibGeo, platinumMat);
    rib.position.set(Math.sin(a) * 1.48, 6.5, Math.cos(a) * 1.48);
    rib.rotation.y = a;
    coreGroup.add(rib);
  }

  // 24 Animated 3D Order-Book Bid (Left Emerald) & Ask (Right Crimson) Liquidity Bars
  const orderBars: THREE.Mesh[] = [];
  const barGeo = trackGeo(new THREE.BoxGeometry(0.28, 1.0, 0.28));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isBid = Math.sin(a) <= 0;
    const bar = new THREE.Mesh(barGeo, isBid ? bidBarMat : askBarMat);
    bar.position.set(Math.sin(a) * 3.1, 1.5, Math.cos(a) * 3.1);
    bar.rotation.y = a;
    coreGroup.add(bar);
    orderBars.push(bar);
  }

  // 3-Ring Universal Crypto Astrolabe crowning the Central Spire (y = 7.6m)
  const astrolabeRings: Array<{ mesh: THREE.Mesh; speedY: number; speedX: number }> = [];
  const astroSpecs: Array<{ r: number; mat: THREE.Material; sx: number; sy: number }> = [
    { r: 3.6, mat: platinumMat, sx: 0.14, sy: 0.26 },
    { r: 3.1, mat: goldGlowMat, sx: -0.22, sy: -0.32 },
    { r: 2.6, mat: emeraldGlowMat, sx: 0.28, sy: 0.22 },
  ];
  for (const s of astroSpecs) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(s.r, 0.085, 10, 48)),
      s.mat,
    );
    ring.position.y = 7.6;
    coreGroup.add(ring);
    astrolabeRings.push({ mesh: ring, speedX: s.sx, speedY: s.sy });
  }

  // =========================================================================
  // 5. 8 SCULPTED MINTED CRYPTO TOKEN VAULT PEDESTALS (BTC, ETH, SOL, BNB, XRP, AVAX, ADA, DOGE)
  // =========================================================================
  const tokenMonuments: TokenMonumentRig[] = [];
  const pedBaseGeo = trackGeo(new THREE.CylinderGeometry(1.48, 1.72, 0.44, 8));
  const pedNeckGeo = trackGeo(new THREE.CylinderGeometry(1.1, 1.28, 0.64, 8));
  const coinBodyGeo = trackGeo(new THREE.CylinderGeometry(1.26, 1.26, 0.24, 40));
  const coinRimGeo = trackGeo(new THREE.TorusGeometry(1.26, 0.1, 10, 40));
  const coinFaceGeo = trackGeo(new THREE.CircleGeometry(1.2, 40));
  const tokenGimbalGeo = trackGeo(new THREE.TorusGeometry(1.62, 0.055, 10, 40));

  // Sweeping semicircular grand showcase arc in front & sides of the Central Spire
  ALL_CRYPTO_TOKEN_SPECS.forEach((spec, idx) => {
    // Spread 8 monuments evenly from -112 deg to +112 deg around [0, 0, -2.0]
    const arcFrac = idx / (ALL_CRYPTO_TOKEN_SPECS.length - 1);
    const angle = (-0.64 + arcFrac * 1.28) * Math.PI;
    const radius = 11.2;
    const mx = Math.sin(angle) * radius;
    const mz = -2.0 + Math.cos(angle) * radius;

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.accentNum,
        emissive: spec.accentNum,
        emissiveIntensity: 1.5,
        roughness: 0.22,
        metalness: 0.55,
      }),
    );

    const coinFaceMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.tokenCoinTextures[idx],
        roughness: 0.24,
        metalness: 0.86,
        emissive: spec.accentNum,
        emissiveIntensity: 0.2,
      }),
    );

    const coinMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.accentNum,
        roughness: 0.22,
        metalness: 0.94,
      }),
    );

    const ped = new THREE.Group();
    ped.position.set(mx, 0, mz);
    ped.rotation.y = angle + Math.PI; // Face toward central observatory axis

    const b1 = new THREE.Mesh(pedBaseGeo, obsidianMat);
    b1.position.y = 0.22;
    b1.receiveShadow = true;
    ped.add(b1);

    const b2 = new THREE.Mesh(pedNeckGeo, darkTealSteelMat);
    b2.position.y = 0.76;
    ped.add(b2);

    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.16, 0.055, 8, 32)),
      accentMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.1;
    ped.add(collar);

    // Rotating Minted Coin Medallion
    const coinPivot = new THREE.Group();
    const baseY = 3.15 + (idx % 2 === 0 ? 0.35 : 0);
    coinPivot.position.y = baseY;
    ped.add(coinPivot);

    const body = new THREE.Mesh(coinBodyGeo, coinMetalMat);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    coinPivot.add(body);

    const rim = new THREE.Mesh(coinRimGeo, platinumMat);
    coinPivot.add(rim);

    const frontFace = new THREE.Mesh(coinFaceGeo, coinFaceMat);
    frontFace.position.z = 0.13;
    coinPivot.add(frontFace);

    const backFace = new THREE.Mesh(coinFaceGeo, coinFaceMat);
    backFace.position.z = -0.13;
    backFace.rotation.y = Math.PI;
    coinPivot.add(backFace);

    const gimbalRing = new THREE.Mesh(tokenGimbalGeo, accentMat);
    gimbalRing.position.y = baseY;
    ped.add(gimbalRing);

    root.add(ped);
    tokenMonuments.push({
      coinPivot,
      gimbalRing,
      baseY,
      phase: idx * 0.78,
      x: mx,
      z: mz,
    });
  });

  // =========================================================================
  // 6. NORTH MONUMENTAL 3-WING ALL-CRYPTO MARKET MATRIX WALL (z = -16.8m)
  // =========================================================================
  const wallGroup = new THREE.Group();
  wallGroup.position.set(0, 6.2, -16.8);
  root.add(wallGroup);

  const addWallPanel = (w: number, h: number, x: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    wg.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.42, h + 0.42, 0.34)), obsidianMat));
    const topBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.48, 0.14, 0.4)),
      emeraldGlowMat,
    );
    topBar.position.y = h * 0.5 + 0.22;
    wg.add(topBar);
    const botBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.48, 0.12, 0.4)),
      platinumMat,
    );
    botBar.position.y = -(h * 0.5 + 0.21);
    wg.add(botBar);
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), marketWallMat);
    face.position.z = 0.19;
    wg.add(face);
    wallGroup.add(wg);
  };

  addWallPanel(10.8, 5.5, 0, 0, 0);
  addWallPanel(6.4, 4.9, -8.5, 1.55, 0.34);
  addWallPanel(6.4, 4.9, 8.5, 1.55, -0.34);

  // =========================================================================
  // 7. DUAL-TIER 360° COUNTER-SCROLLING MULTI-TOKEN TICKER RIBBONS
  // =========================================================================
  const addTickerRing = (y: number, r: number, mat: THREE.Material, trimMat: THREE.Material) => {
    const shell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r, r, 1.25, 64, 1, true)),
      darkTealSteelMat,
    );
    shell.position.y = y;
    root.add(shell);

    const screen = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r - 0.14, r - 0.14, 1.06, 64, 1, true)),
      mat,
    );
    screen.position.y = y;
    root.add(screen);

    for (const dy of [-0.64, 0.64]) {
      const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 0.08, 8, 64)), trimMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = y + dy;
      root.add(hoop);
    }
  };

  addTickerRing(10.8, 17.6, lowerTickerMat, cyanGlowMat);
  addTickerRing(12.6, 17.6, upperTickerMat, emeraldGlowMat);

  // =========================================================================
  // 8. INSTANCED MULTI-TOKEN LIQUIDITY STREAMS (8 Token Vaults -> Central Spire)
  // =========================================================================
  const emeraldLanes: TokenStreamLane[] = [];
  const goldLanes: TokenStreamLane[] = [];
  const cyanLanes: TokenStreamLane[] = [];

  tokenMonuments.forEach((m, idx) => {
    const targetList = idx % 3 === 0 ? goldLanes : idx % 3 === 1 ? cyanLanes : emeraldLanes;
    for (let k = 0; k < 10; k++) {
      targetList.push({
        sx: m.x,
        sy: m.baseY,
        sz: m.z,
        ex: 0,
        ey: 4.5 + (k % 3) * 1.4,
        ez: -2.0,
        arcY: 1.6 + (k % 2) * 0.7,
        phase: (k / 10 + idx * 0.11) % 1,
        speed: 0.24 + (idx % 3) * 0.04,
      });
    }
  });

  const makeStream = (lanes: readonly TokenStreamLane[], mat: THREE.Material) => {
    const mesh = new THREE.InstancedMesh(
      trackGeo(new THREE.BoxGeometry(0.72, 0.09, 0.14)),
      mat,
      lanes.length,
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, lanes };
  };

  const emeraldStream = makeStream(emeraldLanes, emeraldGlowMat);
  const goldStream = makeStream(goldLanes, goldGlowMat);
  const cyanStream = makeStream(cyanLanes, cyanGlowMat);

  const updateStream = (
    stream: { mesh: THREE.InstancedMesh; lanes: readonly TokenStreamLane[] },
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
  // 9. ANIMATION LOOP (Zero GC Allocations Per Frame)
  // =========================================================================
  return {
    key: 'world-09-all-crypto-tokens-trading',
    worldNumber: 9,
    title: 'All Crypto Trading & Token World',
    root,
    fogColor: 0x050912,
    fogDensity: 0.0145,
    exposure: 1.18,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update: ({ elapsed, moodPhase, market }) => {
      // 1. Refresh live 8-token exchange matrix, BTC candlesticks & counter-scrolling 360° tickers
      textures.updateLiveScreens(market, elapsed);

      // 2. Smooth rotation & hover on all 8 sculpted minted crypto token medallions
      for (let i = 0; i < tokenMonuments.length; i++) {
        const m = tokenMonuments[i];
        const dir = i % 2 === 0 ? 1 : -1;
        m.coinPivot.rotation.y = elapsed * 0.52 * dir + m.phase;
        m.coinPivot.position.y = m.baseY + Math.sin(elapsed * 1.3 + m.phase) * 0.14;
        m.gimbalRing.rotation.y = -elapsed * 0.36 * dir;
        m.gimbalRing.rotation.x = 0.4 + Math.sin(elapsed * 0.6 + m.phase) * 0.18;
      }

      // 3. Harmonic 3-ring rotation on Universal Crypto Astrolabe
      for (let i = 0; i < astrolabeRings.length; i++) {
        const ar = astrolabeRings[i];
        ar.mesh.rotation.y = elapsed * ar.speedY;
        ar.mesh.rotation.x = 0.35 + elapsed * ar.speedX;
      }

      // 4. Animate 24 3D Bid/Ask Order-Book Liquidity Columns around the Central Spire
      const liveCoins = market.coins;
      for (let i = 0; i < orderBars.length; i++) {
        const coinRef = liveCoins[i % Math.max(1, liveCoins.length)];
        const volBias = coinRef ? Math.min(1.2, Math.abs(coinRef.change24h) / 6) : 0.4;
        const h = 0.65 + (0.45 + 0.55 * Math.sin(elapsed * 1.6 + i * 0.55)) * (1.2 + volBias * 0.9);
        orderBars[i].scale.y = h;
        orderBars[i].position.y = 0.92 + h * 0.5;
      }

      // 5. Stream cross-pair optical liquidity packets from all 8 tokens into the core
      updateStream(emeraldStream, elapsed);
      updateStream(goldStream, elapsed);
      updateStream(cyanStream, elapsed);

      // 6. Subtle atmospheric lighting cadence
      const breath = 0.5 + 0.5 * Math.sin(moodPhase * Math.PI * 2 + elapsed * 0.22);
      coreEmeraldLight.intensity = 2.25 + breath * 0.55;
      leftGoldLight.intensity = 1.85 + (1 - breath) * 0.45;
      rightCyanLight.intensity = 1.85 + breath * 0.45;
    },
    dispose: () => {
      scene.remove(root);
      textures.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
