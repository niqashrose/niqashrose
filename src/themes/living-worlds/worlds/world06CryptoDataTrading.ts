import * as THREE from 'three';
import { createCryptoDataTradingTextures } from '../cryptoDataTradingTextures';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
} from '../types';

const _dummy = new THREE.Object3D();

const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  // Grand elevated mezzanine establishing shot over the Hexagonal Crypto Data Monolith & 360° Ticker Ring
  { t: 0.0, pos: [17.8, 10.6, 21.8], lookAt: [0, 5.8, 0], fov: 44 },
  // Sweeping orbital descent toward the Quantitative Crypto Trading Consoles & live candlestick screens
  { t: 0.28, pos: [-14.2, 6.4, 16.8], lookAt: [0, 5.4, -0.8], fov: 43 },
  // Low architectural promenade view along the radial optical fiber floor channels & Data Vault Bays
  { t: 0.62, pos: [-17.4, 4.3, -11.2], lookAt: [1.4, 6.2, 0], fov: 45 },
  // Soaring upper observatory dome panoramic finale with rotating telemetry rings & gliding rail shuttles
  { t: 1.0, pos: [14.2, 13.8, -18.8], lookAt: [0, 6.6, 0], fov: 46 },
];

const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [15.5, 10.8, 25.0], lookAt: [0, 5.8, 0], fov: 54 },
  { t: 0.34, pos: [-13.5, 6.8, 19.6], lookAt: [0, 5.4, 0], fov: 53 },
  { t: 0.68, pos: [-16.8, 5.2, -13.5], lookAt: [0, 6.0, 0], fov: 54 },
  { t: 1.0, pos: [14.6, 13.6, -21.0], lookAt: [0, 6.5, 0], fov: 55 },
];

interface ShuttleRig {
  group: THREE.Group;
  phase: number;
  speed: number;
  radius: number;
  altitude: number;
}

interface DataPacketSpec {
  kind: 'radial' | 'spine';
  laneIndex: number;
  phase: number;
  speed: number;
  isGold: boolean;
}

/**
 * World 06: Crypto Data & Trading World
 *
 * A cathedral-scale Swiss/Zurich institutional Crypto Data Observatory & Live Exchange Nexus:
 *  - Hexagonal Brushed-Titanium & Sapphire-Cooled Crypto Data Monolith at the rotunda core
 *  - 6 monumental curved panoramic live-market walls bound strictly to real exchange feeds
 *  - 2 counter-rotating machined platinum telemetry gimbal rings with optical prisms
 *  - 360-degree elevated Glass Mezzanine Gallery with continuous scrolling Live Ticker Ribbon
 *  - 12 radial Enterprise Crypto Data Vault Bays connected via under-floor optical fiber channels
 *  - 8 sculpted Quantitative Trading Consoles with triple live quant displays & optical depth planes
 *  - Overhead circular dual-track rail with 3 gliding autonomous data-inspection shuttles
 */
export function buildWorld06CryptoDataTrading(
  opts: LivingWorldBuildOptions,
): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'World06_CryptoDataTrading';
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

  const textures = createCryptoDataTradingTextures(maxAnisotropy);

  // =========================================================================
  // 1. ARCHITECTURAL LIGHTING RIG (Warm Champagne Key + Cool Arctic Skylight)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1222, 0.92);
  hemiLight.position.set(0, 32, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe6bd, 1.85);
  keyLight.position.set(18, 28, 16);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 70;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
  rimLight.position.set(-22, 18, -18);
  root.add(rimLight);

  const coreCyanLight = new THREE.PointLight(0x38bdf8, 2.8, 30, 1.7);
  coreCyanLight.position.set(0, 7.5, 0);
  root.add(coreCyanLight);

  const coreGoldLight = new THREE.PointLight(0xf4c95d, 1.8, 26, 1.8);
  coreGoldLight.position.set(0, 14.5, 0);
  root.add(coreGoldLight);

  // =========================================================================
  // 2. SHARED PBR MATERIALS (Distinct Platinum / Sapphire / Slate Palette)
  // =========================================================================
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.observatoryFloorAlbedo,
      roughnessMap: textures.observatoryFloorRoughness,
      roughness: 0.42,
      metalness: 0.35,
    }),
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8c7dc,
      roughness: 0.24,
      metalness: 0.9,
    }),
  );

  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x101829,
      roughness: 0.52,
      metalness: 0.45,
    }),
  );

  const anodizedNavyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x192842,
      roughness: 0.34,
      metalness: 0.78,
    }),
  );

  const champagneGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6be63,
      roughness: 0.22,
      metalness: 0.94,
    }),
  );

  const sapphireGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 0.3,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      depthWrite: false,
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

  const goldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4c95d,
      emissive: 0xf4c95d,
      emissiveIntensity: 1.65,
      roughness: 0.2,
      metalness: 0.2,
    }),
  );

  const dataCabinetFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.dataVaultAlbedo,
      emissive: 0xffffff,
      emissiveMap: textures.dataVaultEmissive,
      emissiveIntensity: 1.15,
      roughness: 0.32,
      metalness: 0.62,
    }),
  );

  const monolithScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.monolithLiveWallTexture,
      emissive: 0xffffff,
      emissiveMap: textures.monolithLiveWallTexture,
      emissiveIntensity: 0.92,
      roughness: 0.16,
      metalness: 0.08,
    }),
  );

  const quantScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.quantConsoleTexture,
      emissive: 0xffffff,
      emissiveMap: textures.quantConsoleTexture,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const tickerRibbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tickerRingTexture,
      emissive: 0xffffff,
      emissiveMap: textures.tickerRingTexture,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.1,
      side: THREE.BackSide,
    }),
  );

  // =========================================================================
  // 3. CIRCULAR OBSERVATORY FLOOR & OUTER PERIMETER CURB
  // =========================================================================
  const floorGeo = trackGeo(new THREE.CircleGeometry(34, 64));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Architectural outer cylindrical observatory enclosure wall (deep paneled sapphire-slate)
  const outerWallGeo = trackGeo(new THREE.CylinderGeometry(33.5, 33.5, 25, 48, 1, true));
  const outerWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x070e1c,
      roughness: 0.72,
      metalness: 0.35,
      side: THREE.BackSide,
    }),
  );
  const outerWall = new THREE.Mesh(outerWallGeo, outerWallMat);
  outerWall.position.y = 12.5;
  root.add(outerWall);

  // Subtle ambient contact ring at base of central monolith
  const plinthTrimGeo = trackGeo(new THREE.TorusGeometry(5.6, 0.09, 12, 64));
  const plinthTrim = new THREE.Mesh(plinthTrimGeo, cyanGlowMat);
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.y = 0.08;
  root.add(plinthTrim);

  // =========================================================================
  // 4. HERO CENTERPIECE: HEXAGONAL CRYPTO DATA MONOLITH & ORDER-BOOK CORE
  // =========================================================================
  const monolithGroup = new THREE.Group();
  root.add(monolithGroup);

  // Stepped hexagonal obsidian-and-platinum foundation plinth
  const baseStep1Geo = trackGeo(new THREE.CylinderGeometry(5.4, 5.9, 0.55, 6));
  const baseStep1 = new THREE.Mesh(baseStep1Geo, darkSlateMat);
  baseStep1.position.y = 0.275;
  baseStep1.receiveShadow = true;
  baseStep1.castShadow = true;
  monolithGroup.add(baseStep1);

  const baseStep2Geo = trackGeo(new THREE.CylinderGeometry(4.4, 4.85, 0.5, 6));
  const baseStep2 = new THREE.Mesh(baseStep2Geo, anodizedNavyMat);
  baseStep2.position.y = 0.8;
  baseStep2.receiveShadow = true;
  monolithGroup.add(baseStep2);

  const baseCrownRingGeo = trackGeo(new THREE.CylinderGeometry(4.5, 4.5, 0.08, 6));
  const baseCrownRing = new THREE.Mesh(baseCrownRingGeo, champagneGoldMat);
  baseCrownRing.position.y = 1.07;
  monolithGroup.add(baseCrownRing);

  // 6 Vertical Tapered Brushed-Titanium Monolith Spines rising 22m
  const spineGeo = trackGeo(new THREE.BoxGeometry(0.46, 21.5, 0.78));
  const spineGlowGeo = trackGeo(new THREE.BoxGeometry(0.08, 20.8, 0.1));
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const spineWrap = new THREE.Group();
    spineWrap.rotation.y = angle;

    const spineMesh = new THREE.Mesh(spineGeo, titaniumMat);
    spineMesh.position.set(0, 11.4, 3.65);
    spineMesh.castShadow = true;
    spineWrap.add(spineMesh);

    const glowStrip = new THREE.Mesh(spineGlowGeo, cyanGlowMat);
    glowStrip.position.set(0, 11.4, 4.06);
    spineWrap.add(glowStrip);

    // Structural diagonal knee brace anchoring spine to plinth
    const braceGeo = trackGeo(new THREE.BoxGeometry(0.32, 3.2, 0.42));
    const brace = new THREE.Mesh(braceGeo, anodizedNavyMat);
    brace.position.set(0, 2.2, 4.42);
    brace.rotation.x = 0.42;
    spineWrap.add(brace);

    monolithGroup.add(spineWrap);
  }

  // Inner Sapphire-Glass Supercomputer Containment Cylinder
  const innerGlassGeo = trackGeo(new THREE.CylinderGeometry(2.75, 2.75, 19.6, 6, 1, true));
  const innerGlass = new THREE.Mesh(innerGlassGeo, sapphireGlassMat);
  innerGlass.position.y = 11.0;
  innerGlass.renderOrder = 2;
  monolithGroup.add(innerGlass);

  // 10 Stacked Counter-Oscillating Liquid-Cooled Optical Compute Tiers inside the Monolith Core
  const computeTiers: THREE.Group[] = [];
  const tierPlateGeo = trackGeo(new THREE.CylinderGeometry(2.25, 2.25, 0.34, 6));
  const tierRingGeo = trackGeo(new THREE.TorusGeometry(2.34, 0.05, 8, 6));
  const tierFinGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.62, 0.65));

  for (let t = 0; t < 10; t++) {
    const tierGroup = new THREE.Group();
    tierGroup.position.y = 2.0 + t * 1.78;

    const plate = new THREE.Mesh(tierPlateGeo, t % 2 === 0 ? anodizedNavyMat : darkSlateMat);
    tierGroup.add(plate);

    const rim = new THREE.Mesh(tierRingGeo, t % 3 === 0 ? goldGlowMat : cyanGlowMat);
    rim.rotation.x = Math.PI / 2;
    tierGroup.add(rim);

    // 6 machined optical heat-sink fins per tier
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(tierFinGeo, titaniumMat);
      fin.position.set(Math.sin(a) * 1.85, 0.25, Math.cos(a) * 1.85);
      fin.rotation.y = a;
      tierGroup.add(fin);
    }

    monolithGroup.add(tierGroup);
    computeTiers.push(tierGroup);
  }

  // 6 Monumental Angled Live-Market Panoramic Screens wrapping the Monolith Crown (y = 6.3m)
  const screenW = 4.65;
  const screenH = 2.55;
  const screenFaceGeo = trackGeo(new THREE.PlaneGeometry(screenW, screenH));
  const screenFrameGeo = trackGeo(new THREE.BoxGeometry(screenW + 0.28, screenH + 0.28, 0.18));
  const screenTrimGeo = trackGeo(new THREE.BoxGeometry(screenW + 0.34, 0.09, 0.22));

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const mount = new THREE.Group();
    mount.rotation.y = angle;

    const screenRig = new THREE.Group();
    screenRig.position.set(0, 6.25, 4.35);
    screenRig.rotation.x = -0.11; // Slight ergonomic downward tilt for observatory viewing

    const frame = new THREE.Mesh(screenFrameGeo, darkSlateMat);
    screenRig.add(frame);

    const topTrim = new THREE.Mesh(screenTrimGeo, champagneGoldMat);
    topTrim.position.y = screenH * 0.5 + 0.14;
    screenRig.add(topTrim);

    const botTrim = new THREE.Mesh(screenTrimGeo, titaniumMat);
    botTrim.position.y = -(screenH * 0.5 + 0.14);
    screenRig.add(botTrim);

    const face = new THREE.Mesh(screenFaceGeo, monolithScreenMat);
    face.position.z = 0.1;
    screenRig.add(face);

    mount.add(screenRig);
    monolithGroup.add(mount);
  }

  // 2 Counter-Rotating Machined Platinum Telemetry Gimbal Rings encircling upper Monolith
  const telemetryRingLower = new THREE.Group();
  telemetryRingLower.position.y = 11.8;
  monolithGroup.add(telemetryRingLower);

  const ringLowerBody = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(6.1, 0.22, 14, 48)),
    titaniumMat,
  );
  ringLowerBody.rotation.x = Math.PI / 2;
  telemetryRingLower.add(ringLowerBody);

  const ringLowerGlow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(5.82, 0.06, 10, 48)),
    cyanGlowMat,
  );
  ringLowerGlow.rotation.x = Math.PI / 2;
  telemetryRingLower.add(ringLowerGlow);

  const nodeHousingGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.55, 0.85));
  const nodeAccentGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.14, 0.92));
  for (let n = 0; n < 6; n++) {
    const a = (n / 6) * Math.PI * 2;
    const node = new THREE.Group();
    node.position.set(Math.sin(a) * 6.1, 0, Math.cos(a) * 6.1);
    node.rotation.y = a;
    node.add(new THREE.Mesh(nodeHousingGeo, anodizedNavyMat));
    const accent = new THREE.Mesh(nodeAccentGeo, champagneGoldMat);
    accent.position.y = 0.22;
    node.add(accent);
    telemetryRingLower.add(node);
  }

  const telemetryRingUpper = new THREE.Group();
  telemetryRingUpper.position.y = 14.8;
  monolithGroup.add(telemetryRingUpper);

  const ringUpperBody = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(5.1, 0.18, 12, 48)),
    champagneGoldMat,
  );
  ringUpperBody.rotation.x = Math.PI / 2;
  telemetryRingUpper.add(ringUpperBody);

  const ringUpperInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.8, 0.05, 8, 48)),
    cyanGlowMat,
  );
  ringUpperInner.rotation.x = Math.PI / 2;
  telemetryRingUpper.add(ringUpperInner);

  // =========================================================================
  // 5. 360-DEGREE ELEVATED MEZZANINE GALLERY, VAULT RIBS & LIVE TICKER RING
  // =========================================================================
  const mezzRadius = 19.2;
  const mezzY = 8.4;

  // Brushed-titanium & slate structural mezzanine ring slab
  const mezzDeckGeo = trackGeo(new THREE.RingGeometry(mezzRadius - 0.1, mezzRadius + 4.8, 64));
  const mezzDeck = new THREE.Mesh(mezzDeckGeo, darkSlateMat);
  mezzDeck.rotation.x = -Math.PI / 2;
  mezzDeck.position.y = mezzY;
  root.add(mezzDeck);

  // Mezzanine outer edge soffit band
  const mezzFasciaGeo = trackGeo(new THREE.CylinderGeometry(mezzRadius, mezzRadius, 1.35, 64, 1, true));
  const mezzFascia = new THREE.Mesh(mezzFasciaGeo, titaniumMat);
  mezzFascia.position.y = mezzY - 0.68;
  root.add(mezzFascia);

  // Continuous 360-degree Inward-Facing Live Exchange Ticker Ribbon along the mezzanine fascia
  const tickerCylGeo = trackGeo(
    new THREE.CylinderGeometry(mezzRadius - 0.12, mezzRadius - 0.12, 1.15, 64, 1, true),
  );
  const tickerCyl = new THREE.Mesh(tickerCylGeo, tickerRibbonMat);
  tickerCyl.position.y = mezzY - 0.65;
  root.add(tickerCyl);

  // Curved Architectural Sapphire Glass Balustrade atop mezzanine rim
  const railGlassGeo = trackGeo(
    new THREE.CylinderGeometry(mezzRadius + 0.08, mezzRadius + 0.08, 1.25, 64, 1, true),
  );
  const railGlass = new THREE.Mesh(railGlassGeo, sapphireGlassMat);
  railGlass.position.y = mezzY + 0.66;
  railGlass.renderOrder = 3;
  root.add(railGlass);

  const handrailGeo = trackGeo(new THREE.TorusGeometry(mezzRadius + 0.08, 0.07, 10, 64));
  const handrail = new THREE.Mesh(handrailGeo, champagneGoldMat);
  handrail.rotation.x = Math.PI / 2;
  handrail.position.y = mezzY + 1.3;
  root.add(handrail);

  // 12 Sculptural Y-Columns + Cathedral Vaulted Dome Ribs arcing up to the Central Skylight Oculus
  const colShaftGeo = trackGeo(new THREE.BoxGeometry(0.62, 22.0, 0.92));
  const archRibGeo = trackGeo(new THREE.BoxGeometry(0.45, 16.5, 0.55));
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const ribGroup = new THREE.Group();
    ribGroup.rotation.y = angle;

    // Outer perimeter structural column
    const col = new THREE.Mesh(colShaftGeo, anodizedNavyMat);
    col.position.set(0, 11.0, 21.8);
    col.castShadow = true;
    ribGroup.add(col);

    // Titanium vertical inlay on column face
    const colTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 20.4, 0.12)),
      titaniumMat,
    );
    colTrim.position.set(0, 11.0, 21.32);
    ribGroup.add(colTrim);

    // Vaulted roof rib sweeping inward toward the zenithal skylight oculus
    const rib = new THREE.Mesh(archRibGeo, titaniumMat);
    rib.position.set(0, 21.2, 13.8);
    rib.rotation.x = -1.24;
    ribGroup.add(rib);

    root.add(ribGroup);
  }

  // Zenithal Skylight Oculus Ring overhead (y = 22.6m)
  const oculusOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(7.2, 0.38, 12, 48)),
    titaniumMat,
  );
  oculusOuter.rotation.x = Math.PI / 2;
  oculusOuter.position.y = 22.6;
  root.add(oculusOuter);

  const oculusGlow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(6.75, 0.1, 10, 48)),
    cyanGlowMat,
  );
  oculusGlow.rotation.x = Math.PI / 2;
  oculusGlow.position.y = 22.45;
  root.add(oculusGlow);

  // =========================================================================
  // 6. 12 RADIAL ENTERPRISE CRYPTO DATA VAULT BAYS (Outer Perimeter r = 24.5m)
  // =========================================================================
  const cabBodyGeo = trackGeo(new THREE.BoxGeometry(1.75, 5.4, 1.35));
  const cabFaceGeo = trackGeo(new THREE.PlaneGeometry(1.56, 5.1));
  const bayCanopyGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.34, 2.2));
  const bayPillarGeo = trackGeo(new THREE.BoxGeometry(0.24, 5.9, 0.34));
  const bayHeaderGlowGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.08, 0.1));

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const bay = new THREE.Group();
    bay.position.set(Math.sin(angle) * 24.5, 0, Math.cos(angle) * 24.5);
    bay.rotation.y = angle + Math.PI; // Face inward toward central monolith

    // Grounded architectural vault plinth
    const bayBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.5, 0.24, 2.15)),
      darkSlateMat,
    );
    bayBase.position.y = 0.12;
    bay.add(bayBase);

    // Dual Enterprise Data-Blade Cabinets inside each bay
    for (const dx of [-0.98, 0.98]) {
      const body = new THREE.Mesh(cabBodyGeo, anodizedNavyMat);
      body.position.set(dx, 2.94, 0);
      body.castShadow = true;
      bay.add(body);

      const face = new THREE.Mesh(cabFaceGeo, dataCabinetFrontMat);
      face.position.set(dx, 2.94, 0.69);
      bay.add(face);
    }

    // Left & right titanium framing pillars + brushed canopy bridge
    for (const px of [-2.05, 2.05]) {
      const pillar = new THREE.Mesh(bayPillarGeo, titaniumMat);
      pillar.position.set(px, 3.05, 0.72);
      bay.add(pillar);
    }

    const canopy = new THREE.Mesh(bayCanopyGeo, titaniumMat);
    canopy.position.set(0, 5.92, 0.1);
    bay.add(canopy);

    const headerStrip = new THREE.Mesh(
      bayHeaderGlowGeo,
      i % 3 === 0 ? goldGlowMat : cyanGlowMat,
    );
    headerStrip.position.set(0, 5.74, 1.18);
    bay.add(headerStrip);

    root.add(bay);
  }

  // =========================================================================
  // 7. 8 QUANTITATIVE CRYPTO TRADING CONSOLES (Inner Promenade r = 11.6m)
  // =========================================================================
  const deskBaseGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.16, 1.45));
  const deskLegGeo = trackGeo(new THREE.BoxGeometry(0.28, 1.05, 0.92));
  const deskTopGeo = trackGeo(new THREE.BoxGeometry(3.6, 0.12, 1.28));
  const monBodyGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.68, 0.08));
  const monFaceGeo = trackGeo(new THREE.PlaneGeometry(1.04, 0.6));
  const chairBaseGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.12, 12));
  const chairStemGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.56, 8));
  const chairSeatGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.12, 0.58));
  const chairBackGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.76, 0.1));
  const holoPlateGeo = trackGeo(new THREE.PlaneGeometry(0.92, 0.46));

  const holoPlates: THREE.Mesh[] = [];

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(Math.sin(angle) * 11.6, 0, Math.cos(angle) * 11.6);
    consoleGroup.rotation.y = angle + Math.PI; // Operator faces inward toward the Central Monolith

    // Plinth & angled twin architectural legs
    const base = new THREE.Mesh(deskBaseGeo, darkSlateMat);
    base.position.y = 0.08;
    consoleGroup.add(base);

    for (const lx of [-1.2, 1.2]) {
      const leg = new THREE.Mesh(deskLegGeo, titaniumMat);
      leg.position.set(lx, 0.62, 0.05);
      leg.castShadow = true;
      consoleGroup.add(leg);
    }

    // Sculpted brushed-slate & champagne-trimmed trading desk surface
    const deskTop = new THREE.Mesh(deskTopGeo, anodizedNavyMat);
    deskTop.position.set(0, 1.16, 0.05);
    deskTop.castShadow = true;
    consoleGroup.add(deskTop);

    const deskAccent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.64, 0.04, 0.06)),
      champagneGoldMat,
    );
    deskAccent.position.set(0, 1.18, 0.69);
    consoleGroup.add(deskAccent);

    // Triple Angled Ultrawide Quant Monitors
    const monitorOffsets: Array<[number, number, number]> = [
      [-1.14, 0.18, 0.24],
      [0, 0.34, 0],
      [1.14, 0.18, -0.24],
    ];
    for (const [mx, mz, myRot] of monitorOffsets) {
      const monRig = new THREE.Group();
      monRig.position.set(mx, 1.66, mz);
      monRig.rotation.y = myRot;
      monRig.rotation.x = -0.14;

      monRig.add(new THREE.Mesh(monBodyGeo, darkSlateMat));
      const face = new THREE.Mesh(monFaceGeo, quantScreenMat);
      face.position.z = -0.045;
      face.rotation.y = Math.PI; // Face toward operator seat (z < 0 side)
      monRig.add(face);

      // Forward-facing secondary live screen visible from the central observatory camera
      const backFace = new THREE.Mesh(monFaceGeo, quantScreenMat);
      backFace.position.z = 0.045;
      monRig.add(backFace);

      consoleGroup.add(monRig);
    }

    // Machined Optical Desk Telemetry Projector (clean angled glass market-depth plane)
    const projPlate = new THREE.Mesh(holoPlateGeo, sapphireGlassMat);
    projPlate.position.set(0, 2.38, 0.24);
    projPlate.rotation.x = -0.18;
    consoleGroup.add(projPlate);
    holoPlates.push(projPlate);

    // Ergonomic Anodized Executive Trading Chair
    const chair = new THREE.Group();
    chair.position.set(0, 0, -1.18);
    const cBase = new THREE.Mesh(chairBaseGeo, titaniumMat);
    cBase.position.y = 0.06;
    chair.add(cBase);
    const cStem = new THREE.Mesh(chairStemGeo, titaniumMat);
    cStem.position.y = 0.36;
    chair.add(cStem);
    const cSeat = new THREE.Mesh(chairSeatGeo, darkSlateMat);
    cSeat.position.y = 0.66;
    chair.add(cSeat);
    const cBack = new THREE.Mesh(chairBackGeo, anodizedNavyMat);
    cBack.position.set(0, 1.06, -0.26);
    cBack.rotation.x = -0.1;
    chair.add(cBack);
    consoleGroup.add(chair);

    root.add(consoleGroup);
  }

  // =========================================================================
  // 8. OVERHEAD CIRCULAR RAIL & 3 GLIDING AUTONOMOUS DATA-INSPECTION SHUTTLES
  // =========================================================================
  const railRadius = 15.2;
  const railY = 16.2;

  for (const dr of [-0.36, 0.36]) {
    const railTrack = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(railRadius + dr, 0.09, 10, 64)),
      titaniumMat,
    );
    railTrack.rotation.x = Math.PI / 2;
    railTrack.position.y = railY;
    root.add(railTrack);
  }

  const shuttles: ShuttleRig[] = [];
  const shuttleHullGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.52, 2.6));
  const shuttleNoseGeo = trackGeo(new THREE.ConeGeometry(0.46, 0.85, 6));
  const shuttleRailClawGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.28, 0.85));
  const shuttleBeaconGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.08, 1.85));

  for (let s = 0; s < 3; s++) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(shuttleHullGeo, titaniumMat);
    g.add(hull);

    const nose = new THREE.Mesh(shuttleNoseGeo, anodizedNavyMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 1.7;
    g.add(nose);

    const claw = new THREE.Mesh(shuttleRailClawGeo, champagneGoldMat);
    claw.position.y = 0.4;
    g.add(claw);

    const beacon = new THREE.Mesh(shuttleBeaconGeo, s === 0 ? goldGlowMat : cyanGlowMat);
    beacon.position.y = -0.28;
    g.add(beacon);

    root.add(g);
    shuttles.push({
      group: g,
      phase: (s / 3) * Math.PI * 2,
      speed: 0.22 + s * 0.03,
      radius: railRadius,
      altitude: railY - 0.56,
    });
  }

  // =========================================================================
  // 9. INSTANCED RADIAL & VERTICAL OPTICAL FIBER DATA PACKETS (Single Draw Call)
  // =========================================================================
  const packetSpecs: DataPacketSpec[] = [];
  // 12 radial floor lanes × 5 packets = 60 radial packets
  for (let lane = 0; lane < 12; lane++) {
    for (let k = 0; k < 5; k++) {
      packetSpecs.push({
        kind: 'radial',
        laneIndex: lane,
        phase: (k / 5 + lane * 0.13) % 1,
        speed: 0.18 + (lane % 3) * 0.04,
        isGold: (lane + k) % 4 === 0,
      });
    }
  }
  // 6 vertical monolith spines × 4 packets = 24 vertical upload packets
  for (let sp = 0; sp < 6; sp++) {
    for (let k = 0; k < 4; k++) {
      packetSpecs.push({
        kind: 'spine',
        laneIndex: sp,
        phase: (k / 4 + sp * 0.17) % 1,
        speed: 0.24 + (sp % 2) * 0.05,
        isGold: k % 2 === 0,
      });
    }
  }

  const cyanPacketGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.08, 1.05));
  const cyanPackets = packetSpecs.filter((p) => !p.isGold);
  const goldPackets = packetSpecs.filter((p) => p.isGold);

  const cyanPacketMesh = new THREE.InstancedMesh(cyanPacketGeo, cyanGlowMat, cyanPackets.length);
  cyanPacketMesh.frustumCulled = false;
  root.add(cyanPacketMesh);

  const goldPacketMesh = new THREE.InstancedMesh(cyanPacketGeo, goldGlowMat, goldPackets.length);
  goldPacketMesh.frustumCulled = false;
  root.add(goldPacketMesh);

  // =========================================================================
  // 10. ANIMATION LOOP (Zero Per-Frame GC Allocations)
  // =========================================================================
  const updatePacketBatch = (
    mesh: THREE.InstancedMesh,
    specs: readonly DataPacketSpec[],
    elapsed: number,
  ) => {
    for (let i = 0; i < specs.length; i++) {
      const p = specs[i];
      const u = (p.phase + elapsed * p.speed) % 1;
      if (p.kind === 'radial') {
        const angle = (p.laneIndex / 12) * Math.PI * 2;
        // Stream inward from outer Data Vault Bay (r=23.2) to Central Monolith (r=5.2)
        const r = 23.2 - u * 18.0;
        _dummy.position.set(Math.sin(angle) * r, 0.07, Math.cos(angle) * r);
        _dummy.rotation.set(0, angle, 0);
        _dummy.scale.set(1, 1, 1);
      } else {
        const angle = (p.laneIndex / 6) * Math.PI * 2;
        const y = 1.4 + u * 20.2;
        _dummy.position.set(Math.sin(angle) * 4.14, y, Math.cos(angle) * 4.14);
        _dummy.rotation.set(Math.PI / 2, angle, 0);
        _dummy.scale.set(0.85, 0.85, 1.1);
      }
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  return {
    key: 'world-06-crypto-data-trading',
    worldNumber: 6,
    title: 'Crypto Data & Trading World',
    root,
    fogColor: 0x060c1a,
    fogDensity: 0.0155,
    exposure: 1.16,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update: ({ elapsed, moodPhase, market }) => {
      // 1. Update live exchange walls, quant terminals & scrolling 360° mezzanine ticker
      textures.updateLiveScreens(market, elapsed);

      // 2. Smooth counter-rotation of the upper platinum telemetry gimbal rings
      telemetryRingLower.rotation.y = elapsed * 0.16;
      telemetryRingLower.rotation.z = Math.sin(elapsed * 0.35) * 0.04;
      telemetryRingUpper.rotation.y = -elapsed * 0.24;
      telemetryRingUpper.rotation.x = Math.cos(elapsed * 0.28) * 0.05;

      // 3. Harmonic micro-rotation of the 10 internal liquid-cooled compute tiers
      for (let t = 0; t < computeTiers.length; t++) {
        const dir = t % 2 === 0 ? 1 : -1;
        computeTiers[t].rotation.y = elapsed * (0.09 + (t % 3) * 0.03) * dir;
      }

      // 4. Gentle breathing float on the 8 quant desk optical depth planes
      for (let i = 0; i < holoPlates.length; i++) {
        holoPlates[i].position.y = 2.38 + Math.sin(elapsed * 1.4 + i * 0.8) * 0.05;
      }

      // 5. Orbit the 3 autonomous data-inspection shuttles along the overhead dual-track rail
      for (let s = 0; s < shuttles.length; s++) {
        const sh = shuttles[s];
        const a = sh.phase + elapsed * sh.speed;
        sh.group.position.set(
          Math.sin(a) * sh.radius,
          sh.altitude,
          Math.cos(a) * sh.radius,
        );
        sh.group.rotation.y = a + Math.PI / 2;
      }

      // 6. Stream optical fiber packets across the radial floor channels & monolith spines
      updatePacketBatch(cyanPacketMesh, cyanPackets, elapsed);
      updatePacketBatch(goldPacketMesh, goldPackets, elapsed);

      // 7. Gentle architectural lighting breath driven by moodPhase
      const breath = 0.5 + 0.5 * Math.sin(moodPhase * Math.PI * 2 + elapsed * 0.18);
      coreCyanLight.intensity = 2.55 + breath * 0.55;
      coreGoldLight.intensity = 1.65 + (1 - breath) * 0.45;
    },
    dispose: () => {
      scene.remove(root);
      textures.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
