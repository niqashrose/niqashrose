import * as THREE from 'three';
import { createFutureTradingCityTextures } from '../futureTradingCityTextures';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
  LivingWorldFrameState,
} from '../types';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

// Desktop camera choreography: opens looking down the rain-slick Financial Exchange Canyon toward
// the Grand Exchange Flagship Tower (with 3 giant live-market billboards), the Ticker Rotunda,
// and glass ticker skybridges framed on the right-center — leaving calm dark depth behind left hero copy.
const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [-10.5, 9.2, 29.5], lookAt: [8.5, 13.5, -12.0], fov: 45 },
  { t: 0.2, pos: [-3.5, 12.0, 16.5], lookAt: [10.0, 16.0, -16.0], fov: 45 },
  { t: 0.42, pos: [14.0, 16.5, 9.5], lookAt: [2.0, 14.5, -24.0], fov: 46 },
  { t: 0.64, pos: [-11.0, 22.0, -8.0], lookAt: [8.0, 18.0, -24.0], fov: 46 },
  { t: 0.84, pos: [20.5, 27.5, -14.0], lookAt: [2.0, 15.0, -18.0], fov: 47 },
  { t: 1.0, pos: [-15.0, 35.0, 24.0], lookAt: [6.0, 14.0, -16.0], fov: 48 },
];

// Mobile camera choreography: centered cleanly down the Exchange Canyon toward the Exchange Rotunda,
// flagship live-market billboards, skybridge ticker ribbons, and aerial shuttle lanes.
const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [3.0, 11.5, 34.5], lookAt: [7.5, 13.0, -12.0], fov: 53 },
  { t: 0.28, pos: [8.5, 14.5, 20.5], lookAt: [6.5, 15.5, -16.0], fov: 53 },
  { t: 0.54, pos: [-5.5, 19.5, 8.5], lookAt: [6.0, 16.5, -20.0], fov: 54 },
  { t: 0.8, pos: [14.5, 25.0, 2.0], lookAt: [4.0, 15.0, -18.0], fov: 54 },
  { t: 1.0, pos: [-6.5, 32.5, 26.5], lookAt: [6.0, 14.0, -16.0], fov: 54 },
];

interface GroundCar {
  axis: 'z' | 'x';
  lane: number;
  pos: number;
  dir: 1 | -1;
  speed: number;
  lenScale: number;
}

interface SkyShuttle {
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  phase: number;
  speed: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export function buildWorld04FutureTradingCity(opts: LivingWorldBuildOptions): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'world-04-future-trading-city';

  const textures = createFutureTradingCityTextures(maxAnisotropy);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // =========================================================================
  // 1. NOCTURNAL STORM-INDIGO SKY DOME & FINANCIAL DISTRICT LIGHTING RIG
  // =========================================================================
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(250, 32, 20)),
    track(
      new THREE.MeshBasicMaterial({
        map: textures.skyDomeMap,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  skyDome.renderOrder = -10;
  root.add(skyDome);

  const hemiLight = new THREE.HemisphereLight(0x6ba6e8, 0x16222c, 0.96);
  hemiLight.position.set(0, 90, 0);
  root.add(hemiLight);

  // Crisp silver-blue nocturnal moonlight key casting highlights onto steel & wet asphalt
  const keyLight = new THREE.DirectionalLight(0xc2e0ff, 2.05);
  keyLight.position.set(-44, 58, 36);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 165;
    keyLight.shadow.camera.left = -56;
    keyLight.shadow.camera.right = 56;
    keyLight.shadow.camera.top = 56;
    keyLight.shadow.camera.bottom = -56;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
  }
  root.add(keyLight);

  // Warm golden-amber financial plaza rim light
  const rimLight = new THREE.DirectionalLight(0xffd27a, 1.15);
  rimLight.position.set(45, 30, -35);
  root.add(rimLight);

  const plazaLight = new THREE.PointLight(0xffde6a, 24, 55, 1.65);
  plazaLight.position.set(11, 14, -4);
  root.add(plazaLight);

  const emeraldLight = new THREE.PointLight(0x10b981, 16, 46, 1.7);
  emeraldLight.position.set(10, 8, 8);
  root.add(emeraldLight);

  // =========================================================================
  // 2. SHARED ARCHITECTURAL PBR MATERIALS
  // =========================================================================
  const darkSlateGroundMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0b1019,
      roughness: 0.42,
      metalness: 0.36,
    }),
  );

  const obsidianSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x151c29,
      roughness: 0.3,
      metalness: 0.88,
    }),
  );

  const brushedSilverMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9aa8bd,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const exchangeGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xebc656,
      roughness: 0.2,
      metalness: 0.94,
    }),
  );

  const smokedGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x142c47,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.78,
    }),
  );

  const goldLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffde1a,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
  );

  const emeraldLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb7f7dc,
      emissive: 0x10b981,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }),
  );

  const cyanLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcff4ff,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }),
  );

  const crimsonLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffb3be,
      emissive: 0xf43f5e,
      emissiveIntensity: 2.1,
      roughness: 0.2,
    }),
  );

  const makeTowerCurtainMat = (rx: number, ry: number, tint: number, emPow: number) => {
    const a = track(textures.facadeAlbedo.clone());
    a.needsUpdate = true;
    a.repeat.set(rx, ry);
    const e = track(textures.facadeEmissive.clone());
    e.needsUpdate = true;
    e.repeat.set(rx, ry);
    const r = track(textures.facadeRoughness.clone());
    r.needsUpdate = true;
    r.repeat.set(rx, ry);
    return track(
      new THREE.MeshStandardMaterial({
        color: tint,
        map: a,
        emissive: 0xffffff,
        emissiveMap: e,
        emissiveIntensity: emPow,
        roughness: 0.55,
        roughnessMap: r,
        metalness: 0.78,
      }),
    );
  };

  const towerMatA = makeTowerCurtainMat(1.2, 2.5, 0xbcd4f0, 1.15);
  const towerMatB = makeTowerCurtainMat(1.0, 2.0, 0xacc4dc, 1.0);
  const towerMatC = makeTowerCurtainMat(0.9, 1.8, 0xcfd2c8, 1.05);

  const mainBillboardMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.mainBillboardTexture,
      emissive: 0xffffff,
      emissiveMap: textures.mainBillboardTexture,
      emissiveIntensity: 0.96,
      roughness: 0.22,
      metalness: 0.16,
    }),
  );

  const verticalScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.verticalScreenTexture,
      emissive: 0xffffff,
      emissiveMap: textures.verticalScreenTexture,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.16,
    }),
  );

  const tickerRibbonMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.tickerRibbonTexture,
      emissive: 0xffffff,
      emissiveMap: textures.tickerRibbonTexture,
      emissiveIntensity: 0.96,
      roughness: 0.2,
      metalness: 0.18,
      side: THREE.DoubleSide,
    }),
  );

  // =========================================================================
  // 3. RAIN-SLICK FINANCIAL CROSSROADS & INTERSECTING BOULEVARDS
  // =========================================================================
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(360, 360)), darkSlateGroundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = !isSoftwareGl;
  root.add(ground);

  const makeRoadMat = (repeatY: number) => {
    const a = track(textures.wetRoadAlbedo.clone());
    a.needsUpdate = true;
    a.repeat.set(1, repeatY);
    const r = track(textures.wetRoadRoughness.clone());
    r.needsUpdate = true;
    r.repeat.set(1, repeatY);
    return track(
      new THREE.MeshStandardMaterial({
        map: a,
        roughnessMap: r,
        roughness: 0.22,
        metalness: 0.52,
      }),
    );
  };

  // North-South Exchange Avenue (y = 0.04)
  const nsRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(14.5, 200)), makeRoadMat(15));
  nsRoad.rotation.x = -Math.PI / 2;
  nsRoad.position.set(-2.5, 0.04, -34);
  nsRoad.receiveShadow = !isSoftwareGl;
  root.add(nsRoad);

  // East-West Market Crossing Boulevard (y = 0.06 so clean layering at intersection)
  const ewRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(14.0, 200)), makeRoadMat(15));
  ewRoad.rotation.x = -Math.PI / 2;
  ewRoad.rotation.z = Math.PI / 2;
  ewRoad.position.set(12, 0.06, -3.5);
  ewRoad.receiveShadow = !isSoftwareGl;
  root.add(ewRoad);

  // Architectural curb medians & streetlamp portals along Exchange Avenue
  const lampCount = 22;
  const lampPostInst = new THREE.InstancedMesh(
    track(new THREE.BoxGeometry(0.16, 5.2, 0.16)),
    obsidianSteelMat,
    lampCount,
  );
  const lampBarInst = new THREE.InstancedMesh(
    track(new THREE.BoxGeometry(1.1, 0.12, 0.22)),
    cyanLightMat,
    lampCount,
  );
  for (let i = 0; i < lampCount; i++) {
    const left = i % 2 === 0;
    const row = Math.floor(i / 2);
    const z = 36 - row * 12;
    if (Math.abs(z - -3.5) < 8) continue;
    const x = left ? -10.6 : 5.6;
    _dummy.position.set(x, 2.6, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    lampPostInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(left ? x + 0.55 : x - 0.55, 5.15, z);
    _dummy.updateMatrix();
    lampBarInst.setMatrixAt(i, _dummy.matrix);
  }
  lampPostInst.computeBoundingSphere();
  lampBarInst.computeBoundingSphere();
  root.add(lampPostInst, lampBarInst);

  // =========================================================================
  // 4. HERO CENTERPIECE 1: GRAND EXCHANGE FLAGSHIP TOWER WITH 3 GIANT LIVE BILLBOARDS
  // =========================================================================
  const flagship = new THREE.Group();
  flagship.position.set(14.5, 0, -18.5);

  // Sculpted Granite & Glass Base Arcade
  const baseArcade = new THREE.Mesh(track(new THREE.BoxGeometry(14.5, 6.2, 13.5)), obsidianSteelMat);
  baseArcade.position.y = 3.1;
  flagship.add(baseArcade);

  // Tier 1 Main Exchange Shaft
  const shaft1 = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 26.0, 11.4)), towerMatA);
  shaft1.position.y = 19.2;
  shaft1.castShadow = !isSoftwareGl;
  flagship.add(shaft1);

  // Tier 2 Setback Crown Tower
  const shaft2 = new THREE.Mesh(track(new THREE.BoxGeometry(9.4, 17.5, 8.8)), towerMatA);
  shaft2.position.y = 40.95;
  flagship.add(shaft2);

  // Tier 3 Beveled Crown Fin Vault + Twin Communications Spires
  const crownBox = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 6.5, 6.2)), obsidianSteelMat);
  crownBox.position.y = 52.95;
  flagship.add(crownBox);

  const crownHalo = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.38, 6.6)), goldLightMat);
  crownHalo.position.y = 56.3;
  flagship.add(crownHalo);

  for (const sx of [-1.8, 1.8]) {
    const spire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.34, 12.5, 8)), brushedSilverMat);
    spire.position.set(sx, 62.2, 0);
    flagship.add(spire);
    const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 8, 8)), crimsonLightMat);
    beacon.position.set(sx, 68.5, 0);
    flagship.add(beacon);
  }

  // Brushed-Gold Diagonal Corner Buttress Blades
  for (const sx of [-6.25, 6.25]) {
    for (const sz of [-5.85, 5.85]) {
      const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 46, 0.36)), exchangeGoldMat);
      blade.position.set(sx, 26.5, sz);
      flagship.add(blade);
    }
  }

  // GIANT LIVE BILLBOARD 1: Main Wide Panoramic Exchange Screen on Front Facade (facing Hero camera!)
  const bbFrame1 = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 5.9, 0.55)), obsidianSteelMat);
  bbFrame1.position.set(0, 12.8, 5.95);
  flagship.add(bbFrame1);
  const bbScreen1 = new THREE.Mesh(track(new THREE.PlaneGeometry(11.1, 5.45)), mainBillboardMat);
  bbScreen1.position.set(0, 12.8, 6.26);
  flagship.add(bbScreen1);

  // GIANT LIVE BILLBOARD 2: Tall Vertical Market Matrix Pillar on Left Corner Facade
  const bbFrame2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 16.5, 6.4)), obsidianSteelMat);
  bbFrame2.position.set(-6.28, 22.0, 0.8);
  flagship.add(bbFrame2);
  const bbScreen2 = new THREE.Mesh(track(new THREE.PlaneGeometry(6.0, 15.8)), verticalScreenMat);
  bbScreen2.position.set(-6.59, 22.0, 0.8);
  bbScreen2.rotation.y = -Math.PI / 2;
  flagship.add(bbScreen2);

  // GIANT LIVE BILLBOARD 3: Upper Setback Executive Ticker Wall
  const bbFrame3 = new THREE.Mesh(track(new THREE.BoxGeometry(8.8, 4.4, 0.45)), exchangeGoldMat);
  bbFrame3.position.set(0, 36.2, 4.65);
  flagship.add(bbFrame3);
  const bbScreen3 = new THREE.Mesh(track(new THREE.PlaneGeometry(8.4, 4.05)), mainBillboardMat);
  bbScreen3.position.set(0, 36.2, 4.92);
  flagship.add(bbScreen3);

  // Cantilevered Glass Sky-Exchange Observation Deck jutting out at y = 21.5m
  const skyDeck = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.5, 3.6)), obsidianSteelMat);
  skyDeck.position.set(0, 21.2, 7.2);
  flagship.add(skyDeck);
  const skyDeckGlass = new THREE.Mesh(track(new THREE.BoxGeometry(7.9, 2.2, 3.3)), smokedGlassMat);
  skyDeckGlass.position.set(0, 22.5, 7.2);
  flagship.add(skyDeckGlass);
  const skyDeckGlow = new THREE.Mesh(track(new THREE.BoxGeometry(7.6, 0.14, 0.2)), goldLightMat);
  skyDeckGlow.position.set(0, 21.0, 9.02);
  flagship.add(skyDeckGlow);

  root.add(flagship);

  // =========================================================================
  // 5. HERO CENTERPIECE 2: CIRCULAR EXCHANGE TICKER ROTUNDA & KINETIC MOMENTUM SPIRE
  //    (Foreground Right Plaza at (12.8, 0, 10.2) — dramatic foreground landmark)
  // =========================================================================
  const rotunda = new THREE.Group();
  rotunda.position.set(12.8, 0, 10.2);

  // Stepped dark-granite amphitheater plaza plinth
  const rStep1 = new THREE.Mesh(track(new THREE.CylinderGeometry(7.8, 8.4, 0.5, 32)), obsidianSteelMat);
  rStep1.position.y = 0.25;
  rotunda.add(rStep1);
  const rStep2 = new THREE.Mesh(track(new THREE.CylinderGeometry(6.4, 6.9, 0.45, 32)), obsidianSteelMat);
  rStep2.position.y = 0.72;
  rotunda.add(rStep2);

  // 8 Curved Architectural Glass & Steel Colonnade Pillars
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.28, 5.4, 8)), brushedSilverMat);
    p.position.set(Math.cos(a) * 5.8, 3.6, Math.sin(a) * 5.8);
    rotunda.add(p);
  }

  // Elevated 360° Live Exchange Ticker Crown Ring on the Rotunda
  const rotundaTicker = new THREE.Mesh(
    track(new THREE.CylinderGeometry(6.15, 6.15, 1.25, 48, 1, true)),
    tickerRibbonMat,
  );
  rotundaTicker.position.y = 6.2;
  rotunda.add(rotundaTicker);

  const rotundaRimTop = new THREE.Mesh(track(new THREE.TorusGeometry(6.2, 0.1, 6, 48)), exchangeGoldMat);
  rotundaRimTop.rotation.x = Math.PI / 2;
  rotundaRimTop.position.y = 6.86;
  rotunda.add(rotundaRimTop);
  const rotundaRimBot = rotundaRimTop.clone();
  rotundaRimBot.position.y = 5.54;
  rotunda.add(rotundaRimBot);

  // Central Sculptural Brushed-Gold & Titanium Kinetic Candlestick Momentum Monument
  const monumentCore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 1.2, 9.2, 8)), exchangeGoldMat);
  monumentCore.position.y = 5.4;
  rotunda.add(monumentCore);

  const momentumBars: THREE.Mesh[] = [];
  const barGeo = track(new THREE.BoxGeometry(0.45, 1.0, 0.45));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bar = new THREE.Mesh(barGeo, i % 2 === 0 ? emeraldLightMat : goldLightMat);
    bar.position.set(Math.cos(a) * 3.1, 2.0, Math.sin(a) * 3.1);
    rotunda.add(bar);
    momentumBars.push(bar);
  }

  root.add(rotunda);

  // =========================================================================
  // 6. DOUBLE-DECK GLASS TICKER SKYBRIDGES SPANNING EXCHANGE AVENUE
  // =========================================================================
  const buildTickerSkybridge = (x1: number, z1: number, x2: number, z2: number, y: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const sb = new THREE.Group();
    sb.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5);
    sb.rotation.y = Math.atan2(dx, dz);

    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.48, len)), obsidianSteelMat);
    floor.position.y = -1.25;
    sb.add(floor);
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.42, len)), obsidianSteelMat);
    roof.position.y = 1.35;
    sb.add(roof);
    const glass = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 2.2, len - 0.4)), smokedGlassMat);
    sb.add(glass);

    // Live scrolling exchange ticker strip mounted cleanly on BOTH outer truss faces
    const tickerStripGeo = track(new THREE.PlaneGeometry(len - 0.6, 0.68));
    const leftStrip = new THREE.Mesh(tickerStripGeo, tickerRibbonMat);
    leftStrip.position.set(-1.94, 1.35, 0);
    leftStrip.rotation.y = -Math.PI / 2;
    sb.add(leftStrip);
    const rightStrip = new THREE.Mesh(tickerStripGeo, tickerRibbonMat);
    rightStrip.position.set(1.94, 1.35, 0);
    rightStrip.rotation.y = Math.PI / 2;
    sb.add(rightStrip);

    // Architectural steel ribs
    const ribs = Math.max(4, Math.floor(len / 3.5));
    for (let i = 0; i <= ribs; i++) {
      const zOff = -len * 0.48 + (i / ribs) * (len * 0.96);
      const rib = new THREE.Mesh(track(new THREE.BoxGeometry(3.95, 2.9, 0.22)), brushedSilverMat);
      rib.position.z = zOff;
      sb.add(rib);
    }

    root.add(sb);
  };

  buildTickerSkybridge(-15.5, -18.5, 8.5, -18.5, 16.5);
  buildTickerSkybridge(-15.5, -33.5, 13.5, -33.5, 24.5);

  // =========================================================================
  // 7. 30 COMPOSITE FINANCIAL CANYON SKYSCRAPERS + ARCHITECTURAL SKY-BEAMS
  // =========================================================================
  const buildFinancialTower = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    mat: THREE.Material,
    accentMat: THREE.Material,
    hasBillboard: boolean,
  ) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);

    // Podium base
    const podH = Math.min(5.2, h * 0.14);
    const pod = new THREE.Mesh(track(new THREE.BoxGeometry(w * 1.12, podH, d * 1.12)), obsidianSteelMat);
    pod.position.y = podH * 0.5;
    t.add(pod);

    // Main corporate glass tower
    const mainH = h * 0.76;
    const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(w, mainH, d)), mat);
    shaft.position.y = podH + mainH * 0.5;
    shaft.castShadow = !isSoftwareGl;
    t.add(shaft);

    // Stepped upper crown
    const topH = h - podH - mainH;
    const upper = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.74, topH, d * 0.74)), mat);
    upper.position.y = podH + mainH + topH * 0.5;
    t.add(upper);

    // Illuminated corporate crown light band
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.78, 0.3, d * 0.78)), accentMat);
    band.position.y = h + 0.16;
    t.add(band);

    // Rooftop mechanical penthouse + mast
    const ph = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.42, 2.4, d * 0.42)), obsidianSteelMat);
    ph.position.y = h + 1.3;
    t.add(ph);

    if (h > 32) {
      const antenna = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.16, 7.0, 6)), brushedSilverMat);
      antenna.position.y = h + 5.8;
      t.add(antenna);
    }

    // Optional live vertical market LED screen on select prime financial canyon towers
    if (hasBillboard) {
      const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(w * 0.62, Math.min(13, mainH * 0.42))), verticalScreenMat);
      screen.position.set(0, podH + mainH * 0.45, d * 0.5 + 0.08);
      t.add(screen);
    }

    root.add(t);
  };

  const canyonTowers: Array<[number, number, number, number, number, number, boolean]> = [
    // East Exchange Quarter
    [30.5, -16.0, 9.2, 8.8, 44, 0, true],
    [29.5, -34.0, 9.6, 9.2, 50, 1, false],
    [18.5, -36.5, 9.0, 8.5, 42, 2, true],
    [32.0, 8.5, 8.4, 8.2, 34, 1, false],
    [42.0, -4.5, 9.5, 9.0, 40, 0, false],
    [44.0, -24.5, 10.0, 9.5, 48, 2, false],
    [39.0, 22.0, 8.8, 8.2, 28, 1, false],
    // West Financial Bank Quarter (recessed behind left hero text for crisp readability)
    [-20.5, -18.5, 9.4, 9.0, 42, 1, true],
    [-21.0, -34.5, 9.6, 9.0, 46, 0, false],
    [-23.5, 10.5, 8.2, 8.0, 26, 2, false],
    [-33.5, -8.5, 9.2, 8.8, 38, 0, false],
    [-35.0, -26.0, 10.0, 9.5, 48, 1, false],
    [-34.0, -46.0, 10.0, 9.5, 44, 2, false],
    // Deep North Financial Megacity Skyline
    [-7.5, -49.0, 10.0, 9.5, 56, 0, true],
    [9.5, -51.0, 10.5, 9.5, 54, 1, false],
    [25.5, -52.0, 10.0, 9.5, 49, 2, false],
    [-22.0, -56.0, 10.5, 9.5, 52, 1, false],
    [-2.0, -68.0, 11.5, 10.5, 64, 0, false],
    [16.5, -69.0, 11.0, 10.0, 58, 2, false],
    [-20.0, -72.0, 11.0, 10.5, 54, 1, false],
    [38.0, -56.0, 11.0, 10.0, 46, 0, false],
    [-40.0, -58.0, 11.0, 10.0, 44, 1, false],
    // Outer Horizon Silhouette Framing
    [-52.0, -34.0, 11.0, 10.0, 38, 2, false],
    [-50.0, -10.0, 10.0, 9.5, 30, 0, false],
    [54.0, -18.0, 11.0, 10.0, 42, 1, false],
    [56.0, -40.0, 11.5, 10.5, 50, 0, false],
    [-12.0, -88.0, 12.5, 11.5, 60, 1, false],
    [14.0, -89.0, 12.5, 11.5, 58, 0, false],
    [36.0, -84.0, 11.5, 10.5, 48, 2, false],
    [-36.0, -82.0, 11.5, 10.5, 46, 0, false],
  ];

  const tMats = [towerMatA, towerMatB, towerMatC];
  const aMats = [goldLightMat, emeraldLightMat, cyanLightMat];
  canyonTowers.forEach(([x, z, w, d, h, idx, hasBb]) => {
    buildFinancialTower(x, z, w, d, h, tMats[idx % 3], aMats[idx % 3], hasBb);
  });

  // Subtle Vertical Architectural Sky-Beams from 4 Skyline Megatowers
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beamGeo = track(new THREE.CylinderGeometry(0.4, 1.1, 72, 10, 1, true));
  for (const [bx, by, bz] of [
    [14.5, 92, -18.5],
    [-7.5, 92, -49.0],
    [29.5, 86, -34.0],
    [-21.0, 82, -34.5],
  ]) {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(bx, by, bz);
    root.add(beam);
  }

  // =========================================================================
  // 8. 32 AUTONOMOUS FINANCIAL AVENUE VEHICLES (Intersecting N-S & E-W Lanes)
  // =========================================================================
  const randC = seeded(5109);
  const cars: GroundCar[] = [];
  const nsLanes: Array<{ lane: number; dir: 1 | -1 }> = [
    { lane: -6.9, dir: 1 },
    { lane: -4.4, dir: 1 },
    { lane: -0.6, dir: -1 },
    { lane: 1.9, dir: -1 },
  ];
  const ewLanes: Array<{ lane: number; dir: 1 | -1 }> = [
    { lane: -7.5, dir: 1 },
    { lane: -5.2, dir: 1 },
    { lane: -1.8, dir: -1 },
    { lane: 0.5, dir: -1 },
  ];

  for (let i = 0; i < 20; i++) {
    const l = nsLanes[i % nsLanes.length];
    cars.push({
      axis: 'z',
      lane: l.lane,
      pos: -110 + randC() * 160,
      dir: l.dir,
      speed: 7.0 + randC() * 5.0,
      lenScale: 0.92 + randC() * 0.35,
    });
  }
  for (let i = 0; i < 12; i++) {
    const l = ewLanes[i % ewLanes.length];
    cars.push({
      axis: 'x',
      lane: l.lane,
      pos: -65 + randC() * 145,
      dir: l.dir,
      speed: 6.5 + randC() * 4.5,
      lenScale: 0.92 + randC() * 0.35,
    });
  }

  const carBodyInst = new THREE.InstancedMesh(
    track(new THREE.BoxGeometry(1.15, 0.46, 2.45)),
    obsidianSteelMat,
    cars.length,
  );
  const carRoofInst = new THREE.InstancedMesh(
    track(new THREE.BoxGeometry(0.96, 0.32, 1.32)),
    brushedSilverMat,
    cars.length,
  );
  const carHeadInst = new THREE.InstancedMesh(
    track(new THREE.BoxGeometry(0.92, 0.11, 0.12)),
    goldLightMat,
    cars.length,
  );
  const carTailInst = new THREE.InstancedMesh(
    track(new THREE.BoxGeometry(0.92, 0.11, 0.12)),
    crimsonLightMat,
    cars.length,
  );
  carBodyInst.frustumCulled = false;
  carRoofInst.frustumCulled = false;
  carHeadInst.frustumCulled = false;
  carTailInst.frustumCulled = false;
  root.add(carBodyInst, carRoofInst, carHeadInst, carTailInst);

  // =========================================================================
  // 9. 10 HIGH-SPEED EXECUTIVE AERIAL SKY-SHUTTLES CRUISING CANYON CORRIDORS
  // =========================================================================
  const shuttleCorridors: Array<Array<[number, number, number]>> = [
    [
      [-36, 20.5, 16],
      [-4, 20.5, 10],
      [24, 20.5, -2],
      [38, 20.5, -24],
      [6, 20.5, -44],
      [-30, 20.5, -26],
    ],
    [
      [40, 28.0, 12],
      [14, 28.0, -4],
      [-12, 28.0, -12],
      [-34, 28.0, -30],
      [-4, 28.0, -52],
      [30, 28.0, -34],
    ],
    [
      [-2.5, 34.5, 32],
      [-2.5, 34.5, -8],
      [-2.5, 34.5, -56],
      [22.0, 34.5, -58],
      [22.0, 34.5, -8],
      [22.0, 34.5, 30],
    ],
  ];

  const shuttles: SkyShuttle[] = [];
  const shuttleBodyGeo = track(new THREE.BoxGeometry(0.95, 0.42, 2.65));
  const shuttlePodGeo = track(new THREE.BoxGeometry(0.28, 0.22, 1.45));
  for (let i = 0; i < 10; i++) {
    const pts = shuttleCorridors[i % shuttleCorridors.length];
    const curve = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(p[0], p[1] + (i >= 5 ? 2.4 : 0), p[2])),
      true,
    );
    const g = new THREE.Group();
    const hull = new THREE.Mesh(shuttleBodyGeo, obsidianSteelMat);
    g.add(hull);
    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.22, 1.35)), smokedGlassMat);
    canopy.position.set(0, 0.22, 0.15);
    g.add(canopy);
    for (const sx of [-0.62, 0.62]) {
      const pod = new THREE.Mesh(shuttlePodGeo, brushedSilverMat);
      pod.position.set(sx, -0.02, -0.15);
      g.add(pod);
    }
    const frontLight = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.1, 0.08)), cyanLightMat);
    frontLight.position.set(0, 0.0, 1.34);
    g.add(frontLight);
    const rearLight = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.1, 0.08)), crimsonLightMat);
    rearLight.position.set(0, 0.02, -1.34);
    g.add(rearLight);

    root.add(g);
    shuttles.push({
      group: g,
      curve,
      phase: (i * 0.19) % 1,
      speed: 0.032 + (i % 4) * 0.006,
    });
  }

  scene.add(root);

  // =========================================================================
  // 10. REAL-TIME ANIMATION LOOP (Zero per-frame allocations)
  // =========================================================================
  let currentMood = 0;

  const update = (state: LivingWorldFrameState) => {
    const { elapsed, delta, moodPhase, market } = state;

    // 1. Update live-market exchange billboards & scrolling skybridge/rotunda ticker ribbons
    textures.updateLiveBillboards(market, elapsed);
    textures.tickerRibbonTexture.offset.x = (elapsed * 0.055) % 1;

    // 2. Smooth nocturnal atmosphere shift during idle dwell
    currentMood = THREE.MathUtils.damp(currentMood, moodPhase, 1.4, delta);
    const wave = 0.5 + 0.5 * Math.cos(currentMood * Math.PI * 2);
    _colorA.setHex(0xc2e0ff);
    _colorB.setHex(0x88f0d4);
    keyLight.color.copy(_colorB).lerp(_colorA, wave);
    plazaLight.intensity = 20 + wave * 6;

    // 3. Drive Kinetic Rotunda Momentum Bars from real 24h changes in market.coins
    for (let i = 0; i < momentumBars.length; i++) {
      const bar = momentumBars[i];
      const coin = market.coins.length > 0 ? market.coins[i % market.coins.length] : null;
      const targetH = coin
        ? Math.min(4.8, Math.max(0.85, 1.6 + Math.abs(coin.change24h) * 0.35))
        : 1.5 + Math.sin(elapsed * 0.9 + i * 0.6) * 0.35;
      if (coin) {
        bar.material = coin.change24h >= 0 ? emeraldLightMat : crimsonLightMat;
      }
      bar.scale.y = THREE.MathUtils.damp(bar.scale.y, targetH, 4.5, delta);
      bar.position.y = 0.98 + bar.scale.y * 0.5;
    }

    // 4. Animate Autonomous Ground Vehicles along both intersecting avenues
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      c.pos += c.dir * c.speed * delta;
      if (c.axis === 'z') {
        if (c.dir > 0 && c.pos > 52) c.pos = -114;
        if (c.dir < 0 && c.pos < -114) c.pos = 52;
        const rotY = c.dir > 0 ? 0 : Math.PI;
        _dummy.position.set(c.lane, 0.3, c.pos);
        _dummy.rotation.set(0, rotY, 0);
        _dummy.scale.set(1, 1, c.lenScale);
        _dummy.updateMatrix();
        carBodyInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(c.lane, 0.66, c.pos - c.dir * 0.14);
        _dummy.updateMatrix();
        carRoofInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(c.lane, 0.32, c.pos + c.dir * 1.24 * c.lenScale);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        carHeadInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(c.lane, 0.34, c.pos - c.dir * 1.24 * c.lenScale);
        _dummy.updateMatrix();
        carTailInst.setMatrixAt(i, _dummy.matrix);
      } else {
        if (c.dir > 0 && c.pos > 82) c.pos = -68;
        if (c.dir < 0 && c.pos < -68) c.pos = 82;
        const rotY = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        _dummy.position.set(c.pos, 0.32, c.lane);
        _dummy.rotation.set(0, rotY, 0);
        _dummy.scale.set(1, 1, c.lenScale);
        _dummy.updateMatrix();
        carBodyInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(c.pos - c.dir * 0.14, 0.68, c.lane);
        _dummy.updateMatrix();
        carRoofInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(c.pos + c.dir * 1.24 * c.lenScale, 0.34, c.lane);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        carHeadInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(c.pos - c.dir * 1.24 * c.lenScale, 0.36, c.lane);
        _dummy.updateMatrix();
        carTailInst.setMatrixAt(i, _dummy.matrix);
      }
    }
    carBodyInst.instanceMatrix.needsUpdate = true;
    carRoofInst.instanceMatrix.needsUpdate = true;
    carHeadInst.instanceMatrix.needsUpdate = true;
    carTailInst.instanceMatrix.needsUpdate = true;

    // 5. Animate High-Speed Executive Sky-Shuttles along multi-altitude canyon corridors
    for (let i = 0; i < shuttles.length; i++) {
      const sh = shuttles[i];
      const u = (sh.phase + elapsed * sh.speed) % 1;
      const uNext = (u + 0.015) % 1;
      sh.curve.getPointAt(u, _v1);
      sh.curve.getPointAt(uNext, _v2);
      sh.group.position.copy(_v1);
      sh.group.lookAt(_v2);
    }
  };

  const dispose = () => {
    scene.remove(root);
    textures.dispose();
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    key: 'world-04-future-trading-city',
    worldNumber: 4,
    title: 'Future Trading City',
    root,
    fogColor: 0x060b16,
    fogDensity: 0.0082,
    exposure: 1.15,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update,
    dispose,
  };
}
