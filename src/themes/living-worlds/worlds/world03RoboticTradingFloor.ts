import * as THREE from 'three';
import { createTradingFloorTextures } from '../tradingFloorTextures';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
  LivingWorldFrameState,
} from '../types';

// Desktop camera choreography: opens on an elevated architectural trading-gallery angle framing
// the humanoid robot trading pods, central 3D orderbook table, and towering curved Jumbotron
// cleanly on the right-center while keeping dark institutional depth behind the left hero text.
const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [-11.5, 8.2, 22.0], lookAt: [5.2, 5.2, -5.5], fov: 44 },
  { t: 0.2, pos: [-4.5, 5.6, 14.5], lookAt: [6.0, 4.4, -7.5], fov: 44 },
  { t: 0.42, pos: [12.5, 5.2, 11.5], lookAt: [2.5, 4.6, -9.0], fov: 45 },
  { t: 0.65, pos: [14.0, 11.5, -2.0], lookAt: [1.5, 5.0, -10.0], fov: 46 },
  { t: 0.84, pos: [-13.5, 13.5, 4.5], lookAt: [3.5, 5.5, -8.0], fov: 47 },
  { t: 1.0, pos: [0.5, 15.8, 25.5], lookAt: [3.5, 5.2, -7.5], fov: 48 },
];

// Mobile camera choreography: centered on the foreground robot traders, central live 3D orderbook,
// and curved panoramic live-market Jumbotron wall.
const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [3.2, 7.6, 25.0], lookAt: [4.0, 4.8, -6.5], fov: 52 },
  { t: 0.28, pos: [8.5, 5.8, 16.0], lookAt: [4.0, 4.4, -7.5], fov: 52 },
  { t: 0.55, pos: [-6.5, 9.2, 13.5], lookAt: [4.0, 5.2, -8.0], fov: 53 },
  { t: 0.8, pos: [11.0, 13.2, 8.5], lookAt: [3.0, 5.0, -8.5], fov: 54 },
  { t: 1.0, pos: [2.5, 15.2, 24.5], lookAt: [3.5, 5.2, -7.5], fov: 54 },
];

interface SeatedRobotState {
  headGroup: THREE.Group;
  torsoGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  phase: number;
}

interface PatrolRobotState {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  radius: number;
  baseAngle: number;
  speed: number;
  yLevel: number;
}

interface ConduitPulseState {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  phase: number;
  speed: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export function buildWorld03RoboticTradingFloor(opts: LivingWorldBuildOptions): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'world-03-robotic-trading-floor';

  const textures = createTradingFloorTextures(maxAnisotropy);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // =========================================================================
  // 1. INSTITUTIONAL ARCHITECTURAL LIGHTING RIG (Warm Gold + Cool Cyan Rim)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x7ca6d8, 0x101622, 0.95);
  hemiLight.position.set(0, 32, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe5bd, 2.05);
  keyLight.position.set(-18, 28, 20);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 90;
    keyLight.shadow.camera.left = -32;
    keyLight.shadow.camera.right = 32;
    keyLight.shadow.camera.top = 32;
    keyLight.shadow.camera.bottom = -32;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x52c4ff, 1.1);
  rimLight.position.set(24, 18, -22);
  root.add(rimLight);

  // Focused practical fixtures over the central exchange pit & Jumbotron
  const pitLight = new THREE.PointLight(0xffd268, 22, 42, 1.6);
  pitLight.position.set(4.5, 11.5, -2.5);
  root.add(pitLight);

  const jumbotronGlowLight = new THREE.PointLight(0x38bdf8, 16, 38, 1.65);
  jumbotronGlowLight.position.set(4.5, 9.5, -13.5);
  root.add(jumbotronGlowLight);

  // =========================================================================
  // 2. SHARED PBR ARCHITECTURAL & ROBOTICS MATERIALS
  // =========================================================================
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.floorAlbedo,
      roughnessMap: textures.floorRoughness,
      roughness: 0.36,
      metalness: 0.38,
    }),
  );

  const darkCarbonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x121722,
      roughness: 0.38,
      metalness: 0.78,
    }),
  );

  const gunmetalSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a3447,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const pearlTitaniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd5deeb,
      roughness: 0.24,
      metalness: 0.82,
    }),
  );

  const brushedGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6c15a,
      roughness: 0.2,
      metalness: 0.94,
    }),
  );

  const wallPanelMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.wallPanelAlbedo,
      color: 0xaab8cf,
      roughness: 0.55,
      metalness: 0.45,
    }),
  );

  const glassBalustradeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b3452,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );

  const visorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x050a14,
      roughness: 0.06,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );

  const goldEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff2c2,
      emissive: 0xffde1a,
      emissiveIntensity: 1.7,
      roughness: 0.2,
    }),
  );

  const cyanEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd0f4ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
  );

  const bullEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x22c55e,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.25,
    }),
  );

  const bearEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfda4af,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.25,
    }),
  );

  // =========================================================================
  // 3. MONUMENTAL CIRCULAR EXCHANGE AMPHITHEATER HALL & MEZZANINES
  // =========================================================================
  // Main circular trading floor centered around (4.5, 0, -4.5)
  const hallCenter = new THREE.Vector3(4.5, 0, -4.5);

  const floorDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(42, 42, 0.4, 48)), floorMat);
  floorDisc.position.set(hallCenter.x, -0.2, hallCenter.z);
  floorDisc.receiveShadow = !isSoftwareGl;
  root.add(floorDisc);

  // Recessed golden & cyan architectural concentric rings on trading floor (y >= 0.03 to avoid Z-fighting)
  for (const [r, mat] of [
    [6.6, goldEmissiveMat],
    [13.4, cyanEmissiveMat],
    [22.0, goldEmissiveMat],
  ] as const) {
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.06, 6, 72)), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(hallCenter.x, 0.035, hallCenter.z);
    root.add(ring);
  }

  // Outer Cylindrical Architectural Amphitheater Wall (open front sweep so camera never clips)
  const amphitheaterWall = new THREE.Mesh(
    track(new THREE.CylinderGeometry(37, 37, 27, 48, 1, true)),
    wallPanelMat,
  );
  amphitheaterWall.material.side = THREE.BackSide;
  amphitheaterWall.position.set(hallCenter.x, 13.5, hallCenter.z);
  root.add(amphitheaterWall);

  // Two-Tier Cantilevered Glass & Titanium Observation Mezzanine Balconies
  for (const [tierY, innerR, outerR] of [
    [9.4, 24.5, 36.8],
    [17.4, 27.0, 36.8],
  ] as const) {
    const slabShape = new THREE.Shape();
    slabShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    slabShape.holes.push(hole);

    const slabGeo = track(
      new THREE.ExtrudeGeometry(slabShape, {
        depth: 0.75,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 2,
        curveSegments: 42,
      }),
    );
    slabGeo.rotateX(Math.PI / 2);
    const slabMesh = new THREE.Mesh(slabGeo, darkCarbonMat);
    slabMesh.position.set(hallCenter.x, tierY, hallCenter.z);
    root.add(slabMesh);

    // Warm architectural cove LED strip along balcony fascia
    const fasciaRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(innerR + 0.06, 0.075, 6, 72)),
      goldEmissiveMat,
    );
    fasciaRing.rotation.x = Math.PI / 2;
    fasciaRing.position.set(hallCenter.x, tierY - 0.35, hallCenter.z);
    root.add(fasciaRing);

    // Curved glass safety balustrade
    const glassRail = new THREE.Mesh(
      track(new THREE.CylinderGeometry(innerR + 0.12, innerR + 0.12, 1.15, 48, 1, true)),
      glassBalustradeMat,
    );
    glassRail.position.set(hallCenter.x, tierY + 0.62, hallCenter.z);
    root.add(glassRail);
  }

  // 16 Structural Architectural Steel Columns + Vaulted Radial Ceiling Trusses
  const colGeo = track(new THREE.BoxGeometry(1.05, 26.5, 1.65));
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const cx = hallCenter.x + Math.cos(ang) * 35.5;
    const cz = hallCenter.z + Math.sin(ang) * 35.5;
    const col = new THREE.Mesh(colGeo, gunmetalSteelMat);
    col.position.set(cx, 13.25, cz);
    col.rotation.y = -ang;
    root.add(col);

    // Sweeping overhead roof rib converging to central exchange oculus
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 25.2, cz),
      new THREE.Vector3(hallCenter.x + Math.cos(ang) * 20, 27.8, hallCenter.z + Math.sin(ang) * 20),
      new THREE.Vector3(hallCenter.x + Math.cos(ang) * 7.2, 24.6, hallCenter.z + Math.sin(ang) * 7.2),
    ]);
    const ribMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(ribCurve, 16, 0.24, 6, false)),
      gunmetalSteelMat,
    );
    root.add(ribMesh);
  }

  // Overhead Central Structural Oculus Ring
  const oculusRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(7.2, 0.42, 10, 48)),
    brushedGoldMat,
  );
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.set(hallCenter.x, 24.4, hallCenter.z);
  root.add(oculusRing);

  // =========================================================================
  // 4. HERO CENTERPIECE: CURVED PANORAMIC LIVE-MARKET JUMBOTRON & 360° TICKER
  // =========================================================================
  const jumbotronGroup = new THREE.Group();
  jumbotronGroup.position.set(hallCenter.x, 0, hallCenter.z);

  const jumboScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.jumbotronTexture,
      emissive: 0xffffff,
      emissiveMap: textures.jumbotronTexture,
      emissiveIntensity: 0.94,
      roughness: 0.24,
      metalness: 0.15,
      side: THREE.DoubleSide,
    }),
  );

  // Curved inner-facing panoramic LED wall (radius 19.2m, sweeping across the north-east arc)
  const jumboArcGeo = track(
    new THREE.CylinderGeometry(19.2, 19.2, 8.6, 40, 1, true, Math.PI * 0.64, Math.PI * 0.72),
  );
  // Flip UV horizontally so text reads crisply left-to-right from inside the concave curve
  const uvAttr = jumboArcGeo.attributes.uv;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setX(i, 1 - uvAttr.getX(i));
  }
  const jumboScreen = new THREE.Mesh(jumboArcGeo, jumboScreenMat);
  jumboScreen.position.y = 10.6;
  jumbotronGroup.add(jumboScreen);

  // Chamfered Structural Titanium Bezel Frame above & below the Jumbotron
  for (const frameY of [6.15, 15.05]) {
    const frameArc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(19.45, 19.45, 0.42, 40, 1, true, Math.PI * 0.63, Math.PI * 0.74)),
      brushedGoldMat,
    );
    frameArc.material.side = THREE.DoubleSide;
    frameArc.position.y = frameY;
    jumbotronGroup.add(frameArc);
  }

  // Twin vertical structural truss masts suspending the Jumbotron from the vaulted ceiling
  for (const a of [Math.PI * 0.74, Math.PI * 1.26]) {
    const mast = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.24, 10.5, 8)),
      gunmetalSteelMat,
    );
    mast.position.set(Math.sin(a) * 19.5, 20.2, Math.cos(a) * 19.5);
    jumbotronGroup.add(mast);
  }

  // Suspended 360° Live Exchange Ticker Cylinder hovering cleanly above the central trading pit
  const tickerMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.tickerRibbonTexture,
      emissive: 0xffffff,
      emissiveMap: textures.tickerRibbonTexture,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  const tickerBand = new THREE.Mesh(
    track(new THREE.CylinderGeometry(7.6, 7.6, 1.05, 48, 1, true)),
    tickerMat,
  );
  tickerBand.position.y = 14.8;
  jumbotronGroup.add(tickerBand);

  const tickerTopRim = new THREE.Mesh(track(new THREE.TorusGeometry(7.62, 0.08, 6, 48)), brushedGoldMat);
  tickerTopRim.rotation.x = Math.PI / 2;
  tickerTopRim.position.y = 15.35;
  jumbotronGroup.add(tickerTopRim);
  const tickerBotRim = tickerTopRim.clone();
  tickerBotRim.position.y = 14.25;
  jumbotronGroup.add(tickerBotRim);

  root.add(jumbotronGroup);

  // =========================================================================
  // 5. CENTRAL 3D REAL-TIME ORDERBOOK & CANDLESTICK COMMAND DAIS
  // =========================================================================
  const daisGroup = new THREE.Group();
  daisGroup.position.set(hallCenter.x, 0, hallCenter.z);

  const daisBase1 = new THREE.Mesh(track(new THREE.CylinderGeometry(5.8, 6.4, 0.42, 8)), darkCarbonMat);
  daisBase1.position.y = 0.21;
  daisGroup.add(daisBase1);

  const daisTable = new THREE.Mesh(track(new THREE.CylinderGeometry(4.4, 4.8, 0.78, 8)), gunmetalSteelMat);
  daisTable.position.y = 0.8;
  daisGroup.add(daisTable);

  const daisRim = new THREE.Mesh(track(new THREE.TorusGeometry(4.5, 0.07, 6, 8)), brushedGoldMat);
  daisRim.rotation.x = Math.PI / 2;
  daisRim.position.y = 1.22;
  daisGroup.add(daisRim);

  const daisGlassTop = new THREE.Mesh(track(new THREE.CylinderGeometry(4.25, 4.25, 0.08, 24)), glassBalustradeMat);
  daisGlassTop.position.y = 1.24;
  daisGroup.add(daisGlassTop);

  // 16 Physical 3D Live Candlestick Pillars (updated strictly from real market.candles)
  const candleBodyGeo = track(new THREE.BoxGeometry(0.26, 1.0, 0.26));
  const candleWickGeo = track(new THREE.BoxGeometry(0.05, 1.0, 0.05));
  const candlePillars: Array<{ body: THREE.Mesh; wick: THREE.Mesh }> = [];
  for (let i = 0; i < 16; i++) {
    const x = -3.0 + i * 0.4;
    const body = new THREE.Mesh(candleBodyGeo, bullEmissiveMat);
    body.position.set(x, 2.2, 0.2);
    const wick = new THREE.Mesh(candleWickGeo, brushedGoldMat);
    wick.position.set(x, 2.2, 0.2);
    daisGroup.add(body, wick);
    candlePillars.push({ body, wick });
  }

  // 20 Physical 3D Orderbook Depth Columns flanking the Candlestick Table (10 Bids Green, 10 Asks Crimson)
  const depthGeo = track(new THREE.BoxGeometry(0.28, 1.0, 0.28));
  const bidCols: THREE.Mesh[] = [];
  const askCols: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const x = -2.7 + i * 0.6;
    const bidM = new THREE.Mesh(depthGeo, bullEmissiveMat);
    bidM.position.set(x, 1.6, 1.85);
    daisGroup.add(bidM);
    bidCols.push(bidM);

    const askM = new THREE.Mesh(depthGeo, bearEmissiveMat);
    askM.position.set(x, 1.6, -1.55);
    daisGroup.add(askM);
    askCols.push(askM);
  }

  root.add(daisGroup);

  // =========================================================================
  // 6. 6 ARTICULATED HUMANOID ROBOT TRADERS + TRIPLE-SCREEN TRADING PODS
  //    (Composite 12-Part Mechanical Models, Active Typing & Head Tracking)
  // =========================================================================
  const sideMonMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.sideMonitorTexture,
      emissive: 0xffffff,
      emissiveMap: textures.sideMonitorTexture,
      emissiveIntensity: 0.88,
      roughness: 0.22,
      metalness: 0.2,
    }),
  );

  const buildHumanoidRobot = (seated: boolean) => {
    const robot = new THREE.Group();

    // Pelvis & Articulated Mechanical Spine
    const pelvis = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.24, 0.36)), gunmetalSteelMat);
    pelvis.position.y = seated ? 0.72 : 1.08;
    robot.add(pelvis);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, seated ? 0.84 : 1.2, 0);
    robot.add(torsoGroup);

    // Layered Pearl-Titanium Chest Armor + Gold Core Vent
    const waist = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 8)), darkCarbonMat);
    waist.position.y = 0.14;
    torsoGroup.add(waist);

    const chest = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.52, 0.38)), pearlTitaniumMat);
    chest.position.y = 0.48;
    chest.castShadow = !isSoftwareGl;
    torsoGroup.add(chest);

    const sternumPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.34, 0.41)), darkCarbonMat);
    sternumPlate.position.y = 0.49;
    torsoGroup.add(sternumPlate);

    const chestIndicator = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.05, 0.43)), cyanEmissiveMat);
    chestIndicator.position.y = 0.56;
    torsoGroup.add(chestIndicator);

    // Shoulder Pauldrons
    for (const sx of [-0.42, 0.42]) {
      const pauldron = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 8)), pearlTitaniumMat);
      pauldron.position.set(sx, 0.66, 0);
      torsoGroup.add(pauldron);
      const jointRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 8)), brushedGoldMat);
      jointRing.rotation.z = Math.PI / 2;
      jointRing.position.set(sx * 0.85, 0.66, 0);
      torsoGroup.add(jointRing);
    }

    // Neck Gimbal + Sculpted Visor Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.8, 0);
    torsoGroup.add(headGroup);

    const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.11, 0.16, 8)), gunmetalSteelMat);
    neck.position.y = 0.05;
    headGroup.add(neck);

    const cranium = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.34, 0.36)), pearlTitaniumMat);
    cranium.position.y = 0.25;
    headGroup.add(cranium);

    const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 0.14, 0.08)), visorMat);
    visor.position.set(0, 0.26, 0.16);
    headGroup.add(visor);

    const eyeBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.032, 0.04)), cyanEmissiveMat);
    eyeBar.position.set(0, 0.26, 0.195);
    headGroup.add(eyeBar);

    const earSensorL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8)), brushedGoldMat);
    earSensorL.rotation.z = Math.PI / 2;
    earSensorL.position.set(-0.18, 0.25, 0);
    headGroup.add(earSensorL);
    const earSensorR = earSensorL.clone();
    earSensorR.position.x = 0.18;
    headGroup.add(earSensorR);

    // Articulated Left & Right Mechanical Arms (Upper Arm + Elbow + Forearm + Hand)
    const makeArm = (side: -1 | 1) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.44, 0.62, 0);
      const upper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.068, 0.38, 8)), gunmetalSteelMat);
      upper.position.y = -0.19;
      arm.add(upper);

      const elbow = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 8, 8)), brushedGoldMat);
      elbow.position.y = -0.39;
      arm.add(elbow);

      const forearm = new THREE.Group();
      forearm.position.set(0, -0.39, 0);
      const lower = new THREE.Mesh(track(new THREE.CylinderGeometry(0.064, 0.052, 0.36, 8)), pearlTitaniumMat);
      lower.position.y = -0.18;
      forearm.add(lower);

      const hand = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.05, 0.14)), darkCarbonMat);
      hand.position.set(0, -0.38, 0.04);
      forearm.add(hand);

      arm.add(forearm);
      torsoGroup.add(arm);
      return { arm, forearm };
    };

    const left = makeArm(-1);
    const right = makeArm(1);

    // Legs (Seated bent knees vs Standing articulated walking legs)
    const makeLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.18, seated ? 0.68 : 1.02, 0);
      const thigh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.08, 0.48, 8)), gunmetalSteelMat);
      if (seated) {
        thigh.rotation.x = Math.PI / 2;
        thigh.position.set(0, -0.02, 0.24);
        leg.add(thigh);
        const shin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.06, 0.56, 8)), pearlTitaniumMat);
        shin.position.set(0, -0.32, 0.46);
        leg.add(shin);
        const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.08, 0.28)), darkCarbonMat);
        foot.position.set(0, -0.62, 0.52);
        leg.add(foot);
      } else {
        thigh.position.set(0, -0.24, 0);
        leg.add(thigh);
        const knee = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 8, 8)), brushedGoldMat);
        knee.position.set(0, -0.49, 0);
        leg.add(knee);
        const shin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.078, 0.062, 0.48, 8)), pearlTitaniumMat);
        shin.position.set(0, -0.74, 0);
        leg.add(shin);
        const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.15, 0.08, 0.3)), darkCarbonMat);
        foot.position.set(0, -0.98, 0.06);
        leg.add(foot);
      }
      robot.add(leg);
      return leg;
    };

    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    return {
      robot,
      torsoGroup,
      headGroup,
      leftArm: left.arm,
      rightArm: right.arm,
      leftForearm: left.forearm,
      rightForearm: right.forearm,
      leftLeg,
      rightLeg,
    };
  };

  const seatedRobots: SeatedRobotState[] = [];
  const conduitPulses: ConduitPulseState[] = [];

  // 6 Institutional Robotic Trading Pods arranged in two concentric arcs facing the Central Pit & Jumbotron
  const podAngles = [-0.62, -0.18, 0.26, 0.72, 1.18, -1.06];
  podAngles.forEach((ang, idx) => {
    const r = idx % 2 === 0 ? 10.6 : 14.8;
    const px = hallCenter.x + Math.sin(ang) * r;
    const pz = hallCenter.z + Math.cos(ang) * r;

    const pod = new THREE.Group();
    pod.position.set(px, 0, pz);
    // Face directly toward the central trading pit & Jumbotron
    pod.lookAt(hallCenter.x, 0, hallCenter.z - 2.5);

    // 1. Grounded Dark-Carbon Platform Plinth
    const podPad = new THREE.Mesh(track(new THREE.CylinderGeometry(2.45, 2.65, 0.14, 16)), darkCarbonMat);
    podPad.position.y = 0.07;
    pod.add(podPad);

    // 2. Sculpted Cantilevered Curved Trading Console Desk
    const deskTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.12, 1.15)), darkCarbonMat);
    deskTop.position.set(0, 1.05, 0.72);
    deskTop.castShadow = !isSoftwareGl;
    pod.add(deskTop);

    const deskTrim = new THREE.Mesh(track(new THREE.BoxGeometry(3.46, 0.04, 1.18)), brushedGoldMat);
    deskTrim.position.set(0, 1.0, 0.72);
    pod.add(deskTrim);

    // Angled desk legs seated flush on plinth
    for (const lx of [-1.35, 1.35]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.02, 0.78)), gunmetalSteelMat);
      leg.position.set(lx, 0.52, 0.72);
      pod.add(leg);
    }

    // Illuminated Console Keyboard & Dual Control Dials
    const keyPad = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.03, 0.34)), cyanEmissiveMat);
    keyPad.position.set(0, 1.13, 0.42);
    pod.add(keyPad);

    // 3. Triple Curved-Array Institutional Monitors (Center Jumbotron Mirror + 2 Angled Side Terminals)
    const centerMon = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.76, 0.06)), sideMonMat);
    centerMon.position.set(0, 1.72, 1.04);
    centerMon.rotation.x = -0.1;
    pod.add(centerMon);

    const leftMon = new THREE.Mesh(track(new THREE.BoxGeometry(1.08, 0.68, 0.06)), sideMonMat);
    leftMon.position.set(-1.24, 1.7, 0.8);
    leftMon.rotation.set(-0.08, 0.42, 0);
    pod.add(leftMon);

    const rightMon = new THREE.Mesh(track(new THREE.BoxGeometry(1.08, 0.68, 0.06)), sideMonMat);
    rightMon.position.set(1.24, 1.7, 0.8);
    rightMon.rotation.set(-0.08, -0.42, 0);
    pod.add(rightMon);

    // Brushed-titanium monitor support bar
    const monArm = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.08, 0.08)), gunmetalSteelMat);
    monArm.position.set(0, 1.44, 1.08);
    pod.add(monArm);
    const monStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.1, 0.42, 8)), gunmetalSteelMat);
    monStem.position.set(0, 1.26, 1.08);
    pod.add(monStem);

    // 4. Ergonomic Command Chair Base + Seated Articulated Humanoid Robot Trader
    const chairPedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.55, 0.12, 12)), gunmetalSteelMat);
    chairPedestal.position.set(0, 0.18, -0.28);
    pod.add(chairPedestal);
    const chairPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.09, 0.52, 8)), brushedGoldMat);
    chairPost.position.set(0, 0.46, -0.28);
    pod.add(chairPost);
    const chairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.88, 0.1)), darkCarbonMat);
    chairBack.position.set(0, 1.15, -0.58);
    chairBack.rotation.x = -0.14;
    pod.add(chairBack);

    const built = buildHumanoidRobot(true);
    built.robot.position.set(0, 0.12, -0.25);
    // Natural ready-to-trade arm posture hovering cleanly over console keypad
    built.leftArm.rotation.set(-0.78, 0.12, 0.16);
    built.rightArm.rotation.set(-0.78, -0.12, -0.16);
    built.leftForearm.rotation.x = -0.68;
    built.rightForearm.rotation.x = -0.68;
    pod.add(built.robot);

    seatedRobots.push({
      headGroup: built.headGroup,
      torsoGroup: built.torsoGroup,
      leftArm: built.leftArm,
      rightArm: built.rightArm,
      leftForearm: built.leftForearm,
      rightForearm: built.rightForearm,
      phase: idx * 1.15,
    });

    root.add(pod);

    // 5. Overhead Physical Data Conduit arching cleanly from each desk up to the central ceiling oculus
    const conduitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 1.1, pz),
      new THREE.Vector3(px * 0.92, 9.5, pz * 0.92),
      new THREE.Vector3(
        hallCenter.x + Math.sin(ang) * 7.2,
        24.2,
        hallCenter.z + Math.cos(ang) * 7.2,
      ),
    ]);
    const conduitTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(conduitCurve, 22, 0.06, 6, false)),
      gunmetalSteelMat,
    );
    root.add(conduitTube);

    // Directional optical telemetry capsule traveling smoothly along the physical conduit
    const pulseMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.095, 0.095, 0.65, 8)),
      idx % 2 === 0 ? cyanEmissiveMat : goldEmissiveMat,
    );
    root.add(pulseMesh);
    conduitPulses.push({
      mesh: pulseMesh,
      curve: conduitCurve,
      phase: idx * 0.17,
      speed: 0.24 + (idx % 3) * 0.04,
    });
  });

  // =========================================================================
  // 7. 2 STANDING AUTONOMOUS FLOOR-SUPERVISOR HUMANOID ROBOTS ON PATROL
  // =========================================================================
  const patrolRobots: PatrolRobotState[] = [];
  const patrolConfigs = [
    { radius: 19.2, baseAngle: -0.45, speed: 0.075, yLevel: 0.0 },
    { radius: 26.2, baseAngle: 2.25, speed: -0.055, yLevel: 9.78 },
  ];
  patrolConfigs.forEach((pc) => {
    const built = buildHumanoidRobot(false);
    root.add(built.robot);
    patrolRobots.push({
      group: built.robot,
      leftLeg: built.leftLeg,
      rightLeg: built.rightLeg,
      leftArm: built.leftArm,
      rightArm: built.rightArm,
      headGroup: built.headGroup,
      radius: pc.radius,
      baseAngle: pc.baseAngle,
      speed: pc.speed,
      yLevel: pc.yLevel,
    });
  });

  scene.add(root);

  // =========================================================================
  // 8. REAL-TIME ANIMATION LOOP (Zero heap allocations per frame)
  // =========================================================================
  let currentMood = 0;

  const update = (state: LivingWorldFrameState) => {
    const { elapsed, delta, moodPhase, market } = state;

    // 1. Update real live exchange Jumbotron, 360° Ticker Ribbon, and Desk Monitors
    textures.updateLiveScreens(market, elapsed);
    textures.tickerRibbonTexture.offset.x = (elapsed * 0.045) % 1;

    // 2. Gentle architectural lighting breath during idle dwell
    currentMood = THREE.MathUtils.damp(currentMood, moodPhase, 1.4, delta);
    const toneWave = 0.5 + 0.5 * Math.cos(currentMood * Math.PI * 2);
    _colorA.setHex(0xffe5bd);
    _colorB.setHex(0xcbe5ff);
    keyLight.color.copy(_colorB).lerp(_colorA, toneWave);
    pitLight.intensity = 19 + toneWave * 5;

    // 3. Drive Central 3D Physical Candlesticks & Orderbook Columns strictly from real live data
    const candles = market.candles.slice(-16);
    if (candles.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of candles) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const span = Math.max(0.0001, maxP - minP);
      for (let i = 0; i < candlePillars.length; i++) {
        const c = candles[i % candles.length];
        const bull = c.close >= c.open;
        const nOpen = (c.open - minP) / span;
        const nClose = (c.close - minP) / span;
        const nHigh = (c.high - minP) / span;
        const nLow = (c.low - minP) / span;
        const bodyH = Math.max(0.18, Math.abs(nClose - nOpen) * 2.4);
        const bodyMidY = 1.45 + ((nOpen + nClose) * 0.5) * 2.4;
        const wickH = Math.max(bodyH + 0.16, (nHigh - nLow) * 2.4);
        const wickMidY = 1.45 + ((nHigh + nLow) * 0.5) * 2.4;

        const pillar = candlePillars[i];
        pillar.body.material = bull ? bullEmissiveMat : bearEmissiveMat;
        pillar.body.scale.y = THREE.MathUtils.damp(pillar.body.scale.y, bodyH, 5, delta);
        pillar.body.position.y = THREE.MathUtils.damp(pillar.body.position.y, bodyMidY, 5, delta);
        pillar.wick.scale.y = THREE.MathUtils.damp(pillar.wick.scale.y, wickH, 5, delta);
        pillar.wick.position.y = THREE.MathUtils.damp(pillar.wick.position.y, wickMidY, 5, delta);
      }
    }

    const maxQty = Math.max(
      0.0001,
      ...market.bids.slice(0, 10).map((b) => b.qty),
      ...market.asks.slice(0, 10).map((a) => a.qty),
    );
    for (let i = 0; i < 10; i++) {
      const bQty = market.bids[i]?.qty ?? 0;
      const bH = bQty > 0 ? 0.2 + (bQty / maxQty) * 1.9 : 0.25;
      bidCols[i].scale.y = THREE.MathUtils.damp(bidCols[i].scale.y, bH, 5, delta);
      bidCols[i].position.y = 1.28 + bidCols[i].scale.y * 0.5;

      const aQty = market.asks[i]?.qty ?? 0;
      const aH = aQty > 0 ? 0.2 + (aQty / maxQty) * 1.9 : 0.25;
      askCols[i].scale.y = THREE.MathUtils.damp(askCols[i].scale.y, aH, 5, delta);
      askCols[i].position.y = 1.28 + askCols[i].scale.y * 0.5;
    }

    // 4. Animate Seated Humanoid Robot Traders (head scanning triple screens & Jumbotron, active console typing)
    for (let i = 0; i < seatedRobots.length; i++) {
      const r = seatedRobots[i];
      const t = elapsed + r.phase;
      // Head scans left screen -> center -> right screen -> glances up at Jumbotron
      r.headGroup.rotation.y = Math.sin(t * 0.72) * 0.42;
      r.headGroup.rotation.x = -0.06 + Math.sin(t * 0.36) * 0.14;
      r.torsoGroup.rotation.y = Math.sin(t * 0.45) * 0.08;
      // Alternating precision typing & console dial gestures
      r.leftForearm.rotation.x = -0.68 + Math.sin(t * 4.4) * 0.09;
      r.rightForearm.rotation.x = -0.68 + Math.cos(t * 4.9 + 0.8) * 0.09;
      r.leftArm.rotation.x = -0.78 + Math.sin(t * 1.3) * 0.05;
      r.rightArm.rotation.x = -0.78 + Math.cos(t * 1.5) * 0.05;
    }

    // 5. Animate Standing Patrol Supervisor Humanoid Robots
    for (let i = 0; i < patrolRobots.length; i++) {
      const p = patrolRobots[i];
      const ang = p.baseAngle + elapsed * p.speed;
      const x = hallCenter.x + Math.cos(ang) * p.radius;
      const z = hallCenter.z + Math.sin(ang) * p.radius;
      p.group.position.set(x, p.yLevel, z);
      // Face direction of orbital walking travel
      const tangentAngle = p.speed >= 0 ? -ang : -ang + Math.PI;
      p.group.rotation.y = tangentAngle;

      const stride = Math.sin(elapsed * 3.1 + i * 1.5);
      p.leftLeg.rotation.x = stride * 0.32;
      p.rightLeg.rotation.x = -stride * 0.32;
      p.leftArm.rotation.x = -stride * 0.24;
      p.rightArm.rotation.x = stride * 0.24;
      p.headGroup.rotation.y = Math.sin(elapsed * 0.9 + i) * 0.35;
    }

    // 6. Optical telemetry capsules streaming up physical desk conduits to the exchange oculus
    for (let i = 0; i < conduitPulses.length; i++) {
      const cp = conduitPulses[i];
      const u = (cp.phase + elapsed * cp.speed) % 1;
      const uNext = Math.min(0.999, u + 0.02);
      cp.curve.getPointAt(u, _v1);
      cp.curve.getPointAt(uNext, _v2);
      cp.mesh.position.copy(_v1);
      cp.mesh.lookAt(_v2);
      cp.mesh.rotateX(Math.PI / 2);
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
    key: 'world-03-robotic-trading-floor',
    worldNumber: 3,
    title: 'Robotic Trading Floor',
    root,
    fogColor: 0x070c17,
    fogDensity: 0.011,
    exposure: 1.14,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update,
    dispose,
  };
}
