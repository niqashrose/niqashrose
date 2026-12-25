import * as THREE from 'three';
import { createCryptoMiningTextures } from '../cryptoMiningTextures';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
  LivingWorldFrameState,
} from '../types';

// Desktop camera choreography: opens on an elevated industrial gallery vantage looking down
// the liquid-immersion ASIC mining hall toward the rotating Gold Cryptographic Block Forge
// and cantilevered Glass Crypto Trading Command Bridge on the right-center — leaving calm
// dark industrial depth behind the left-aligned Hero typography & untouched buttons.
const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [-11.5, 7.8, 22.5], lookAt: [7.5, 6.2, -9.5], fov: 45 },
  { t: 0.22, pos: [-2.8, 5.2, 13.5], lookAt: [8.5, 6.0, -10.5], fov: 45 },
  { t: 0.44, pos: [14.0, 5.8, 7.0], lookAt: [5.5, 6.5, -14.0], fov: 46 },
  { t: 0.66, pos: [12.5, 11.2, -4.5], lookAt: [6.0, 8.8, -19.5], fov: 46 },
  { t: 0.85, pos: [-12.0, 13.0, 2.5], lookAt: [7.5, 7.5, -12.0], fov: 47 },
  { t: 1.0, pos: [-4.5, 15.5, 24.0], lookAt: [6.5, 6.5, -11.0], fov: 48 },
];

// Mobile camera choreography: centered straight down the ASIC mining aisle toward the Gold Block Forge
// and elevated Crypto Trading Command Bridge & live BTC/USDT trading wall.
const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [4.2, 7.6, 25.5], lookAt: [7.2, 6.0, -10.0], fov: 53 },
  { t: 0.28, pos: [8.5, 5.6, 15.0], lookAt: [7.0, 6.0, -11.0], fov: 53 },
  { t: 0.56, pos: [-4.0, 9.8, 10.5], lookAt: [7.0, 7.8, -15.0], fov: 54 },
  { t: 0.8, pos: [11.5, 12.8, 4.0], lookAt: [6.0, 7.8, -16.0], fov: 54 },
  { t: 1.0, pos: [3.0, 15.0, 23.5], lookAt: [6.5, 6.5, -11.0], fov: 54 },
];

interface PowerPulse {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  phase: number;
  speed: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export function buildWorld05CryptoTradingMining(opts: LivingWorldBuildOptions): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'world-05-crypto-trading-mining';

  const textures = createCryptoMiningTextures(maxAnisotropy);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Hall architectural anchor shifted slightly right (+7.0 on X) so Desktop Hero left copy stays calm
  const hallX = 7.0;

  // =========================================================================
  // 1. WARM COPPER-POWER + CHILLED CRYO-BLUE INDUSTRIAL LIGHTING RIG
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x64b5f6, 0x1a140e, 0.96);
  hemiLight.position.set(0, 30, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffd699, 2.15);
  keyLight.position.set(-16, 26, 22);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 95;
    keyLight.shadow.camera.left = -35;
    keyLight.shadow.camera.right = 35;
    keyLight.shadow.camera.top = 35;
    keyLight.shadow.camera.bottom = -35;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
  rimLight.position.set(28, 18, -26);
  root.add(rimLight);

  // Focal practical lights: Golden Forge glow + Cryo Coolant Aisle light + Trading Bridge screen bounce
  const forgeLight = new THREE.PointLight(0xffcf55, 24, 38, 1.65);
  forgeLight.position.set(hallX, 7.5, -5.5);
  root.add(forgeLight);

  const cryoLight = new THREE.PointLight(0x22d3ee, 16, 40, 1.7);
  cryoLight.position.set(hallX, 4.5, 8.0);
  root.add(cryoLight);

  const bridgeLight = new THREE.PointLight(0x60a5fa, 18, 42, 1.65);
  bridgeLight.position.set(hallX, 11.5, -18.0);
  root.add(bridgeLight);

  // =========================================================================
  // 2. SHARED INDUSTRIAL METALLIC & LIQUID-COOLANT PBR MATERIALS
  // =========================================================================
  const gratingFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.gratingFloorAlbedo,
      roughnessMap: textures.gratingFloorRoughness,
      roughness: 0.42,
      metalness: 0.62,
    }),
  );

  const heavySteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      roughness: 0.38,
      metalness: 0.85,
    }),
  );

  const darkConcreteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x121824,
      roughness: 0.82,
      metalness: 0.14,
    }),
  );

  const brushedCopperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc97b3e,
      roughness: 0.24,
      metalness: 0.92,
    }),
  );

  const forgedGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xebc656,
      roughness: 0.18,
      metalness: 0.95,
    }),
  );

  const brushedTitaniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb6c4d8,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  const cryoFluidMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b4c7a,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );

  const glassWallMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x14304d,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );

  const goldGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff2c2,
      emissive: 0xffde1a,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
  );

  const cyanGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd2f5ff,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
  );

  const asicFaceMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.asicRackAlbedo,
      emissive: 0xffffff,
      emissiveMap: textures.asicRackEmissive,
      emissiveIntensity: 1.15,
      roughness: 0.42,
      metalness: 0.68,
    }),
  );

  const tradingWallMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.tradingWallTexture,
      emissive: 0xffffff,
      emissiveMap: textures.tradingWallTexture,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.16,
    }),
  );

  const miningTelMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.miningTelemetryTexture,
      emissive: 0xffffff,
      emissiveMap: textures.miningTelemetryTexture,
      emissiveIntensity: 0.9,
      roughness: 0.24,
      metalness: 0.18,
    }),
  );

  // =========================================================================
  // 3. INDUSTRIAL MINING CITADEL SHELL, GRATED FLOOR & SUB-FLOOR CRYO CHANNELS
  // =========================================================================
  const floorMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(84, 96)), gratingFloorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(hallX, 0, -10);
  floorMesh.receiveShadow = !isSoftwareGl;
  root.add(floorMesh);

  // Illuminated Under-Floor Cryo-Coolant & Copper Power Channels (cleanly offset y = 0.03)
  for (const chX of [hallX - 5.2, hallX + 5.2]) {
    const channel = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.05, 64)), cryoFluidMat);
    channel.position.set(chX, 0.03, -6);
    root.add(channel);
    const edgeL = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.07, 64)), cyanGlowMat);
    edgeL.position.set(chX - 0.58, 0.04, -6);
    root.add(edgeL);
    const edgeR = edgeL.clone();
    edgeR.position.x = chX + 0.58;
    root.add(edgeR);
  }

  // Monumental Ribbed Industrial Vault Arches spanning the entire Mining Citadel
  for (let i = 0; i < 8; i++) {
    const z = 24 - i * 9.5;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hallX - 24, 0, z),
      new THREE.Vector3(hallX - 23.5, 16.5, z),
      new THREE.Vector3(hallX - 12, 23.2, z),
      new THREE.Vector3(hallX, 24.4, z),
      new THREE.Vector3(hallX + 12, 23.2, z),
      new THREE.Vector3(hallX + 23.5, 16.5, z),
      new THREE.Vector3(hallX + 24, 0, z),
    ]);
    const archRib = new THREE.Mesh(
      track(new THREE.TubeGeometry(archCurve, 28, 0.55, 8, false)),
      heavySteelMat,
    );
    root.add(archRib);

    // Overhead high-voltage copper busbar lighting accent under each rib apex
    const ceilingBar = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 0.16, 0.22)), goldGlowMat);
    ceilingBar.position.set(hallX, 23.4, z);
    root.add(ceilingBar);
  }

  // Outer industrial concrete containment sidewalls & rear bulkhead
  const sideWallGeo = track(new THREE.BoxGeometry(1.2, 24, 86));
  const leftWall = new THREE.Mesh(sideWallGeo, darkConcreteMat);
  leftWall.position.set(hallX - 25.0, 12, -10);
  root.add(leftWall);
  const rightWall = new THREE.Mesh(sideWallGeo, darkConcreteMat);
  rightWall.position.set(hallX + 25.0, 12, -10);
  root.add(rightWall);
  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(52, 25, 1.5)), darkConcreteMat);
  backWall.position.set(hallX, 12.5, -42);
  root.add(backWall);

  // Giant Spinning Cryo-Exhaust Turbine Fans mounted on the East & West upper ventilation galleries
  const turbineBlades: THREE.Group[] = [];
  const shroudGeo = track(new THREE.CylinderGeometry(2.8, 2.8, 1.2, 20, 1, true));
  shroudGeo.rotateZ(Math.PI / 2);
  const bladeGeo = track(new THREE.BoxGeometry(0.18, 2.35, 0.45));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 10 - i * 14;
      const fanGroup = new THREE.Group();
      fanGroup.position.set(hallX + side * 23.2, 13.5, z);
      const shroud = new THREE.Mesh(shroudGeo, brushedTitaniumMat);
      shroud.material.side = THREE.DoubleSide;
      fanGroup.add(shroud);
      const rim = new THREE.Mesh(track(new THREE.TorusGeometry(2.82, 0.12, 8, 24)), brushedCopperMat);
      rim.rotation.y = Math.PI / 2;
      rim.position.x = -side * 0.55;
      fanGroup.add(rim);

      const hub = new THREE.Group();
      const centerCone = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 10)), brushedCopperMat);
      centerCone.rotation.z = Math.PI / 2;
      hub.add(centerCone);
      for (let b = 0; b < 6; b++) {
        const blade = new THREE.Mesh(bladeGeo, heavySteelMat);
        const a = (b / 6) * Math.PI * 2;
        blade.position.set(0, Math.cos(a) * 1.35, Math.sin(a) * 1.35);
        blade.rotation.x = a;
        blade.rotation.y = 0.28;
        hub.add(blade);
      }
      fanGroup.add(hub);
      root.add(fanGroup);
      turbineBlades.push(hub);
    }
  }

  // =========================================================================
  // 4. 16 COMPOSITE LIQUID-IMMERSION ASIC MINING SUPER-RACKS + COPPER BUSBARS
  // =========================================================================
  const powerPulses: PowerPulse[] = [];
  const rackFans: THREE.Group[] = [];
  const smallFanGeo = track(new THREE.BoxGeometry(0.06, 0.72, 0.14));

  const rackRows = [
    { x: hallX - 10.2, faceDir: 1 },
    { x: hallX + 10.2, faceDir: -1 },
  ];

  rackRows.forEach((row, rowIdx) => {
    for (let i = 0; i < 8; i++) {
      const z = 17.5 - i * 4.4;
      const rack = new THREE.Group();
      rack.position.set(row.x, 0, z);

      // 1. Grounded Heavy Steel Cabinet Frame
      const cabinet = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 5.4, 3.2)), heavySteelMat);
      cabinet.position.y = 2.7;
      cabinet.castShadow = !isSoftwareGl;
      rack.add(cabinet);

      // 2. High-Density ASIC Miner Blade Face facing the central aisle
      const frontFace = new THREE.Mesh(track(new THREE.PlaneGeometry(2.9, 5.0)), asicFaceMat);
      frontFace.position.set(row.faceDir * 1.42, 2.75, 0);
      frontFace.rotation.y = row.faceDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      rack.add(frontFace);

      // 3. Liquid-Immersion Dielectric Cooling Tank Sleeve on top of each rack
      const tankGlass = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 1.35, 2.8)), cryoFluidMat);
      tankGlass.position.y = 6.1;
      rack.add(tankGlass);
      const tankCap = new THREE.Mesh(track(new THREE.BoxGeometry(2.7, 0.24, 3.0)), brushedCopperMat);
      tankCap.position.y = 6.85;
      rack.add(tankCap);

      // 4. Vertical Copper Cooling Manifold Pipe & Exhaust Fan Rotor
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 6.8, 8)), brushedCopperMat);
      pipe.position.set(row.faceDir * 1.55, 3.4, 1.45);
      rack.add(pipe);

      const fanRotor = new THREE.Group();
      fanRotor.position.set(row.faceDir * 1.48, 4.6, -0.95);
      for (let f = 0; f < 4; f++) {
        const b = new THREE.Mesh(smallFanGeo, brushedTitaniumMat);
        b.rotation.x = (f * Math.PI) / 2;
        fanRotor.add(b);
      }
      rack.add(fanRotor);
      rackFans.push(fanRotor);

      // 5. Base Cryo Strip
      const baseLed = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.14, 3.0)), cyanGlowMat);
      baseLed.position.set(row.faceDir * 1.45, 0.12, 0);
      rack.add(baseLed);

      root.add(rack);

      // 6. Overhead High-Voltage Copper Power Conduit curving from every other rack into the Central Block Forge
      if (i % 2 === 0) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(row.x, 6.9, z),
          new THREE.Vector3(row.x + row.faceDir * 2.5, 11.4, z * 0.7),
          new THREE.Vector3(hallX + row.faceDir * -1.4, 12.2, -5.5),
          new THREE.Vector3(hallX, 9.8, -5.5),
        ]);
        const conduit = new THREE.Mesh(
          track(new THREE.TubeGeometry(curve, 20, 0.085, 6, false)),
          brushedCopperMat,
        );
        root.add(conduit);

        const pulse = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.13, 0.13, 0.72, 8)),
          goldGlowMat,
        );
        root.add(pulse);
        powerPulses.push({
          mesh: pulse,
          curve,
          phase: (i * 0.17 + rowIdx * 0.45) % 1,
          speed: 0.28 + (i % 3) * 0.05,
        });
      }
    }
  });

  // =========================================================================
  // 5. HERO CENTERPIECE: GOLD & TITANIUM CRYPTOGRAPHIC BLOCK FORGE TOWER
  //    (Center-Right Axis at (hallX, 0, -5.5))
  // =========================================================================
  const forgeGroup = new THREE.Group();
  forgeGroup.position.set(hallX, 0, -5.5);

  // Heavy Octagonal Industrial Pedestal Base
  const forgeBase1 = new THREE.Mesh(track(new THREE.CylinderGeometry(4.6, 5.2, 0.65, 8)), heavySteelMat);
  forgeBase1.position.y = 0.32;
  forgeGroup.add(forgeBase1);
  const forgeBase2 = new THREE.Mesh(track(new THREE.CylinderGeometry(3.6, 4.1, 0.55, 8)), brushedCopperMat);
  forgeBase2.position.y = 0.92;
  forgeGroup.add(forgeBase2);
  const forgeRingLed = new THREE.Mesh(track(new THREE.TorusGeometry(4.15, 0.08, 6, 8)), goldGlowMat);
  forgeRingLed.rotation.x = Math.PI / 2;
  forgeRingLed.position.y = 1.24;
  forgeGroup.add(forgeRingLed);

  // 4 Vertical Structural Titanium Containment Columns
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 11.4, 0.42)), brushedTitaniumMat);
    col.position.set(Math.cos(a) * 3.1, 6.8, Math.sin(a) * 3.1);
    forgeGroup.add(col);
  }

  // Clear Cylindrical Containment Glass Vessel
  const vesselGlass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.75, 2.75, 10.6, 24, 1, true)),
    glassWallMat,
  );
  vesselGlass.position.y = 6.6;
  forgeGroup.add(vesselGlass);

  // Upper Crown Collector Manifold
  const crownCap = new THREE.Mesh(track(new THREE.CylinderGeometry(3.7, 3.2, 1.1, 8)), heavySteelMat);
  crownCap.position.y = 12.6;
  forgeGroup.add(crownCap);

  // 3 Counter-Rotating Precision Machined Titanium & Gold Hash-Ring Gimbals
  const gimbalOuter = new THREE.Group();
  gimbalOuter.position.y = 6.6;
  const ring1 = new THREE.Mesh(track(new THREE.TorusGeometry(3.45, 0.14, 10, 36)), forgedGoldMat);
  gimbalOuter.add(ring1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.55, 0.24)), brushedCopperMat);
    fin.position.set(Math.cos(a) * 3.45, Math.sin(a) * 3.45, 0);
    fin.rotation.z = a;
    gimbalOuter.add(fin);
  }
  forgeGroup.add(gimbalOuter);

  const gimbalInner = new THREE.Group();
  gimbalInner.position.y = 6.6;
  const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(2.35, 0.11, 10, 32)), brushedTitaniumMat);
  ring2.rotation.x = Math.PI / 2;
  gimbalInner.add(ring2);
  forgeGroup.add(gimbalInner);

  // Physical Sculpted Golden & Obsidian Cryptographic Block Spine rising inside the Forge
  const blockSpine = new THREE.Group();
  blockSpine.position.y = 2.4;
  const blockNodes: THREE.Group[] = [];
  const coreRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 8.8, 8)), goldGlowMat);
  coreRod.position.y = 4.2;
  blockSpine.add(coreRod);

  for (let b = 0; b < 6; b++) {
    const blk = new THREE.Group();
    blk.position.y = b * 1.45;
    const cube = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 0.88, 1.05)), heavySteelMat);
    blk.add(cube);
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.16, 1.12)), forgedGoldMat);
    frame.position.y = 0.38;
    blk.add(frame);
    const frameBot = frame.clone();
    frameBot.position.y = -0.38;
    blk.add(frameBot);
    const seam = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.08, 1.1)), cyanGlowMat);
    blk.add(seam);
    blockSpine.add(blk);
    blockNodes.push(blk);
  }
  forgeGroup.add(blockSpine);

  root.add(forgeGroup);

  // =========================================================================
  // 6. CANTILEVERED GLASS CRYPTO TRADING COMMAND BRIDGE & LIVE MARKET WALL
  //    (Elevated Overlook at (hallX, 7.6, -21.5) facing the Hero camera!)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(hallX, 0, -21.5);

  // Twin Heavy Structural Steel A-Frame Support Piers seated flush at y = 0
  for (const sx of [-9.5, 9.5]) {
    const pier = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 8.2, 2.2)), heavySteelMat);
    pier.position.set(sx, 4.1, 0);
    bridgeGroup.add(pier);
    const brace = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 9.4, 0.65)), brushedCopperMat);
    brace.position.set(sx * 0.72, 4.2, 1.2);
    brace.rotation.z = sx > 0 ? 0.34 : -0.34;
    bridgeGroup.add(brace);
  }

  // Elevated Command Bridge Deck Slab & Roof Canopy
  const deckSlab = new THREE.Mesh(track(new THREE.BoxGeometry(24.0, 0.75, 7.2)), heavySteelMat);
  deckSlab.position.y = 8.2;
  bridgeGroup.add(deckSlab);

  const deckEdgeLed = new THREE.Mesh(track(new THREE.BoxGeometry(24.2, 0.16, 0.18)), goldGlowMat);
  deckEdgeLed.position.set(0, 8.2, 3.66);
  bridgeGroup.add(deckEdgeLed);

  const roofSlab = new THREE.Mesh(track(new THREE.BoxGeometry(24.4, 0.65, 7.6)), heavySteelMat);
  roofSlab.position.y = 14.8;
  bridgeGroup.add(roofSlab);

  // Panoramic Front Glass Curtain Wall of the Trading Bridge
  const bridgeGlass = new THREE.Mesh(track(new THREE.BoxGeometry(23.2, 5.8, 0.18)), glassWallMat);
  bridgeGlass.position.set(0, 11.5, 3.4);
  bridgeGroup.add(bridgeGlass);

  // GIANT LIVE CRYPTO TRADING COMMAND SCREEN mounted prominently on the Bridge Back Wall (crystal clear through glass!)
  const mainScreenFrame = new THREE.Mesh(track(new THREE.BoxGeometry(14.8, 6.2, 0.45)), brushedCopperMat);
  mainScreenFrame.position.set(0, 11.4, -2.5);
  bridgeGroup.add(mainScreenFrame);
  const mainScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(14.2, 5.75)), tradingWallMat);
  mainScreen.position.set(0, 11.4, -2.22);
  bridgeGroup.add(mainScreen);

  // Flanking Mining Cooling & Architecture Telemetry Screens on Left & Right Wings of the Command Bridge
  for (const sx of [-9.4, 9.4]) {
    const sideScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, 2.2)), miningTelMat);
    sideScreen.position.set(sx, 11.4, -1.6);
    sideScreen.rotation.y = sx < 0 ? 0.32 : -0.32;
    bridgeGroup.add(sideScreen);
  }

  // 3 Trading Desks inside the Command Bridge with glowing dual monitors
  for (const dx of [-5.2, 0, 5.2]) {
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.95, 1.2)), heavySteelMat);
    desk.position.set(dx, 9.05, 1.4);
    bridgeGroup.add(desk);
    const mon = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.65, 0.08)), miningTelMat);
    mon.position.set(dx, 9.95, 1.75);
    bridgeGroup.add(mon);
  }

  // Secondary Lower Live Crypto Market Display mounted directly under the Command Bridge facing the Mining Aisle!
  const lowerWallFrame = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 5.2, 0.4)), forgedGoldMat);
  lowerWallFrame.position.set(0, 4.2, 1.8);
  bridgeGroup.add(lowerWallFrame);
  const lowerWallScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(11.1, 4.75)), tradingWallMat);
  lowerWallScreen.position.set(0, 4.2, 2.04);
  bridgeGroup.add(lowerWallScreen);

  root.add(bridgeGroup);

  // =========================================================================
  // 7. AUTONOMOUS OVERHEAD GANTRY RAIL MAINTENANCE DRONE
  // =========================================================================
  const railBeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 0.35, 58)), brushedTitaniumMat);
  railBeam.position.set(hallX, 18.8, -4);
  root.add(railBeam);

  const gantryDrone = new THREE.Group();
  gantryDrone.position.set(hallX, 17.8, 6);
  const droneChassis = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.85, 1.8)), heavySteelMat);
  gantryDrone.add(droneChassis);
  const droneAccent = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.16, 1.85)), forgedGoldMat);
  droneAccent.position.y = -0.25;
  gantryDrone.add(droneAccent);
  const scanCone = new THREE.Mesh(
    track(new THREE.ConeGeometry(2.2, 5.8, 16, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.11,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  scanCone.position.y = -3.35;
  gantryDrone.add(scanCone);
  root.add(gantryDrone);

  scene.add(root);

  // =========================================================================
  // 8. REAL-TIME ANIMATION LOOP (Zero per-frame allocations)
  // =========================================================================
  let currentMood = 0;

  const update = (state: LivingWorldFrameState) => {
    const { elapsed, delta, moodPhase, market } = state;

    // 1. Update genuine live crypto trading wall & cooling telemetry screens
    textures.updateLiveScreens(market, elapsed);

    // 2. Smooth copper-amber <-> cryo-blue atmospheric shift during idle dwell
    currentMood = THREE.MathUtils.damp(currentMood, moodPhase, 1.4, delta);
    const wave = 0.5 + 0.5 * Math.cos(currentMood * Math.PI * 2);
    _colorA.setHex(0xffd699);
    _colorB.setHex(0xa8dcff);
    keyLight.color.copy(_colorB).lerp(_colorA, wave);
    forgeLight.intensity = 21 + wave * 6;

    // 3. Spin giant Cryo-Exhaust Wall Turbines & ASIC Rack Cooling Fans
    for (let i = 0; i < turbineBlades.length; i++) {
      turbineBlades[i].rotation.x += delta * (2.6 + (i % 2) * 0.45);
    }
    for (let i = 0; i < rackFans.length; i++) {
      rackFans[i].rotation.x += delta * (9.5 + (i % 3) * 1.4);
    }

    // 4. Counter-rotate the Gold Cryptographic Block Forge Gimbals & sculpted Blockchain Blocks
    gimbalOuter.rotation.y = elapsed * 0.42;
    gimbalOuter.rotation.x = Math.sin(elapsed * 0.35) * 0.24;
    gimbalInner.rotation.y = -elapsed * 0.65;
    gimbalInner.rotation.z = Math.cos(elapsed * 0.45) * 0.3;

    for (let b = 0; b < blockNodes.length; b++) {
      const node = blockNodes[b];
      node.rotation.y = elapsed * 0.55 * (b % 2 === 0 ? 1 : -1) + b * 0.45;
      node.position.y = b * 1.45 + Math.sin(elapsed * 1.4 + b * 0.7) * 0.1;
    }

    // 5. Stream golden high-voltage hash pulses along physical copper conduits into the Block Forge
    for (let i = 0; i < powerPulses.length; i++) {
      const p = powerPulses[i];
      const u = (p.phase + elapsed * p.speed) % 1;
      const uNext = Math.min(0.999, u + 0.02);
      p.curve.getPointAt(u, _v1);
      p.curve.getPointAt(uNext, _v2);
      p.mesh.position.copy(_v1);
      p.mesh.lookAt(_v2);
      p.mesh.rotateX(Math.PI / 2);
    }

    // 6. Glide Overhead Gantry Inspection Drone smoothly along the ASIC mining hall rail
    gantryDrone.position.z = -2.0 + Math.sin(elapsed * 0.24) * 16.5;
  };

  const dispose = () => {
    scene.remove(root);
    textures.dispose();
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    key: 'world-05-crypto-trading-mining',
    worldNumber: 5,
    title: 'Crypto Trading & Mining World',
    root,
    fogColor: 0x070c16,
    fogDensity: 0.0115,
    exposure: 1.15,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update,
    dispose,
  };
}
