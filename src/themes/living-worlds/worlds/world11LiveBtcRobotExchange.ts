import * as THREE from 'three';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
  LivingWorldFrameState,
} from '../types';
import {
  createExchangeCeilingTexture,
  createExchangeShadowTexture,
  createRealBitcoinEmblemTexture,
  createRealExchangeFloorTexture,
  createRealExchangeTickerStrip,
  createRealMarketWatchMonitor,
  createRealOrderBookMonitor,
  createRealTradingViewChartWall,
  createRoseAiRotatingBannerTexture,
  createWaterDropletTexture,
} from '../liveBtcRobotExchangeTextures';

const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [0.0, 6.2, 23.0], lookAt: [0.0, 4.3, -3.5], fov: 45 },
  { t: 0.25, pos: [-14.0, 4.2, 12.8], lookAt: [0.0, 3.8, -2.5], fov: 44 },
  { t: 0.5, pos: [0.0, 10.8, 17.4], lookAt: [0.0, 3.8, -3.5], fov: 46 },
  { t: 0.75, pos: [14.2, 4.3, 12.2], lookAt: [0.0, 3.9, -3.0], fov: 44 },
  { t: 1.0, pos: [0.0, 7.9, 25.0], lookAt: [0.0, 4.7, -5.0], fov: 46 },
];

const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [0.0, 7.0, 26.8], lookAt: [0.0, 4.3, -3.5], fov: 50 },
  { t: 0.25, pos: [-14.4, 4.9, 16.5], lookAt: [0.0, 3.7, -2.5], fov: 50 },
  { t: 0.5, pos: [0.0, 11.6, 21.2], lookAt: [0.0, 3.8, -3.5], fov: 52 },
  { t: 0.75, pos: [14.4, 5.0, 15.8], lookAt: [0.0, 3.8, -3.0], fov: 50 },
  { t: 1.0, pos: [0.0, 8.6, 28.4], lookAt: [0.0, 4.7, -4.5], fov: 52 },
];

interface BipedalRobotRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  visorScan: THREE.Mesh;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  shadow: THREE.Mesh;
  phaseOffset: number;
}

interface MovingRobotActor {
  rig: BipedalRobotRig;
  mode: 'walk' | 'run';
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
  strideRate: number;
}

interface CandleSlot {
  body: THREE.Mesh;
  wick: THREE.Mesh;
}

interface FountainDropSeed {
  startX: number;
  startY: number;
  startZ: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  phase: number;
}

const _tmpPos = new THREE.Vector3();
const _tmpAhead = new THREE.Vector3();

/**
 * Builds a realistic 18-part articulated bipedal humanoid trading robot grounded at y=0
 * with full hip/knee leg hierarchy for lifelike walking, running, and seated desk trading.
 */
function buildBipedalRobot(
  mats: {
    shell: THREE.MeshPhysicalMaterial;
    joint: THREE.MeshStandardMaterial;
    accent: THREE.MeshPhysicalMaterial;
    visor: THREE.MeshPhysicalMaterial;
    led: THREE.MeshStandardMaterial;
    tabletScreen?: THREE.MeshBasicMaterial;
    shadowMat: THREE.MeshBasicMaterial;
  },
  options: {
    scale?: number;
    carryTablet?: boolean;
    phaseOffset: number;
  },
  geos: THREE.BufferGeometry[],
): BipedalRobotRig {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const root = new THREE.Group();
  const s = options.scale ?? 1.0;

  const shadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 1.15)), mats.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  const hips = new THREE.Group();
  hips.position.y = 1.02 * s;
  hips.scale.setScalar(s);
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.16, 0.26)), mats.joint);
  hips.add(pelvisMesh);

  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.072, 0.46, 12));
  const kneeGeo = trackGeo(new THREE.SphereGeometry(0.078, 10, 10));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.46, 12));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.08, 0.3));

  const buildLeg = (side: -1 | 1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.15, -0.06, 0);
    hips.add(hipJoint);

    const thigh = new THREE.Mesh(thighGeo, mats.shell);
    thigh.position.y = -0.23;
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.y = -0.46;
    hipJoint.add(kneeJoint);

    const kneeCap = new THREE.Mesh(kneeGeo, mats.accent);
    kneeJoint.add(kneeCap);

    const shin = new THREE.Mesh(shinGeo, mats.shell);
    shin.position.y = -0.23;
    shin.castShadow = true;
    kneeJoint.add(shin);

    const foot = new THREE.Mesh(footGeo, mats.joint);
    foot.position.set(0, -0.46, 0.06);
    foot.castShadow = true;
    kneeJoint.add(foot);

    return { hipJoint, kneeJoint };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);

  const waist = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.2, 12)), mats.joint);
  waist.position.y = 0.1;
  torso.add(waist);

  const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.4, 0.28)), mats.shell);
  chest.position.y = 0.38;
  chest.castShadow = true;
  torso.add(chest);

  const chestPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.04)), mats.joint);
  chestPlate.position.set(0, 0.4, 0.145);
  torso.add(chestPlate);

  const chestLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.02)), mats.led);
  chestLed.position.set(0, 0.41, 0.168);
  torso.add(chestLed);

  const head = new THREE.Group();
  head.position.y = 0.62;
  torso.add(head);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 10)), mats.joint);
  neck.position.y = 0.04;
  head.add(neck);

  const skull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 0.27, 0.27)), mats.shell);
  skull.position.y = 0.21;
  skull.castShadow = true;
  head.add(skull);

  const headStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.28)), mats.accent);
  headStripe.position.set(0, 0.35, 0);
  head.add(headStripe);

  const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.23, 0.1, 0.06)), mats.visor);
  visor.position.set(0, 0.22, 0.125);
  head.add(visor);

  const visorScan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.025, 0.02)), mats.led);
  visorScan.position.set(0, 0.22, 0.158);
  head.add(visorScan);

  const pauldronGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.16, 0.24));
  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.055, 0.34, 10));
  const elbowGeo = trackGeo(new THREE.SphereGeometry(0.062, 10, 10));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.046, 0.32, 10));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.05, 0.13));

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.36, 0.52, 0);
    torso.add(shoulder);

    const pauldron = new THREE.Mesh(pauldronGeo, mats.accent);
    pauldron.position.y = 0.02;
    shoulder.add(pauldron);

    const upper = new THREE.Mesh(upperArmGeo, mats.joint);
    upper.position.y = -0.17;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    shoulder.add(elbow);

    const elbowBall = new THREE.Mesh(elbowGeo, mats.accent);
    elbow.add(elbowBall);

    const forearm = new THREE.Mesh(forearmGeo, mats.shell);
    forearm.position.y = -0.16;
    elbow.add(forearm);

    const hand = new THREE.Mesh(handGeo, mats.joint);
    hand.position.set(0, -0.34, 0.04);
    elbow.add(hand);

    if (options.carryTablet && side === 1 && mats.tabletScreen) {
      const tabletFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.03, 0.24)), mats.joint);
      tabletFrame.position.set(-0.04, -0.32, 0.18);
      tabletFrame.rotation.x = 0.42;
      elbow.add(tabletFrame);

      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.28, 0.2)), mats.tabletScreen);
      screen.rotation.x = -Math.PI / 2;
      screen.position.y = 0.018;
      tabletFrame.add(screen);
    }

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  return {
    root,
    hips,
    torso,
    head,
    visorScan,
    leftHip: leftLeg.hipJoint,
    leftKnee: leftLeg.kneeJoint,
    rightHip: rightLeg.hipJoint,
    rightKnee: rightLeg.kneeJoint,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    shadow,
    phaseOffset: options.phaseOffset,
  };
}

/**
 * Builds sculpted 3D beveled solid-gold Bitcoin (₿) relief for the giant central monument.
 */
function buildBitcoinRelief(
  goldMat: THREE.MeshPhysicalMaterial,
  geos: THREE.BufferGeometry[],
): THREE.Group {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const g = new THREE.Group();
  const barGeo = trackGeo(new THREE.BoxGeometry(0.11, 1.84, 0.12));
  const barL = new THREE.Mesh(barGeo, goldMat);
  barL.position.x = -0.18;
  const barR = new THREE.Mesh(barGeo, goldMat);
  barR.position.x = 0.14;
  const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.4, 0.13)), goldMat);
  spine.position.x = -0.36;
  const upperBowl = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.095, 10, 24, Math.PI * 1.15)),
    goldMat,
  );
  upperBowl.rotation.z = -Math.PI * 0.57;
  upperBowl.position.set(0.04, 0.32, 0);
  const lowerBowl = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.37, 0.1, 10, 24, Math.PI * 1.15)),
    goldMat,
  );
  lowerBowl.rotation.z = -Math.PI * 0.57;
  lowerBowl.position.set(0.09, -0.32, 0);
  g.add(barL, barR, spine, upperBowl, lowerBowl);
  return g;
}

/**
 * Custom GLSL animated fountain pool surface shader with concentric expanding splash ripples,
 * luminous turquoise-sapphire underwater pool glow, and golden BTC monument reflections.
 */
function createFountainWaterShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vLocalPos;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        // Concentric expanding fountain splash ripples from center + outer nozzle impact ring
        float centerRipple = sin(r * 34.0 - uTime * 5.2) * 0.5 + 0.5;
        float impactRing = abs(r - 0.52);
        float splashRipple = sin(impactRing * 48.0 - uTime * 6.8) * exp(-impactRing * 4.5);

        float angle = atan(p.y, p.x + 0.0001);
        float angularShimmer = sin(angle * 12.0 + uTime * 2.4) * 0.5 + 0.5;

        // Deep illuminated fountain pool base -> luminous aqua near nozzles -> warm gold reflection center
        vec3 deepWater = vec3(0.03, 0.19, 0.34);
        vec3 aquaGlow = vec3(0.14, 0.68, 0.92);
        vec3 goldReflect = vec3(0.98, 0.80, 0.28);

        vec3 col = mix(aquaGlow, deepWater, smoothstep(0.12, 0.95, r));
        col += aquaGlow * (centerRipple * 0.18 + max(0.0, splashRipple) * 0.36);

        // Warm golden specular reflections shimmering off ripples from the giant BTC coin above
        float goldMask = exp(-r * 2.1) * (0.45 + 0.55 * centerRipple * angularShimmer);
        col = mix(col, goldReflect, clamp(goldMask * 0.65, 0.0, 0.72));

        // Bright foaming white-cyan water crest around the 12 nozzle landing ring
        float foam = exp(-impactRing * 12.0) * (0.45 + 0.55 * sin(angle * 12.0 + uTime * 3.0) * 0.5 + 0.5);
        col += vec3(0.75, 0.95, 1.0) * foam * 0.38;

        // Subtle rim glow at outer granite basin edge
        float edgeGlow = smoothstep(0.86, 0.99, r);
        col += vec3(0.22, 0.80, 1.0) * edgeGlow * 0.35;

        gl_FragColor = vec4(col, 0.88);
      }
    `,
  });
}

export function buildWorld11LiveBtcRobotExchange(
  opts: LivingWorldBuildOptions,
): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'World01_RoseAiLiveBtcRobotExchange';
  scene.add(root);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // --- Procedural Architectural, Rotating Banner, Water Droplet & Live Color-Changing Exchange Textures ---
  const floorTex = trackTex(createRealExchangeFloorTexture(maxAnisoOrSafe(maxAnisotropy)));
  const ceilingTex = trackTex(createExchangeCeilingTexture(maxAnisoOrSafe(maxAnisotropy)));
  const btcFaceTex = trackTex(createRealBitcoinEmblemTexture(maxAnisoOrSafe(maxAnisotropy)));
  const roseAiBannerTex = trackTex(createRoseAiRotatingBannerTexture(maxAnisoOrSafe(maxAnisotropy)));
  const dropletTex = trackTex(createWaterDropletTexture());
  const shadowTex = trackTex(createExchangeShadowTexture());

  const mainChartHandle = createRealTradingViewChartWall(maxAnisoOrSafe(maxAnisotropy));
  const marketWatchHandle = createRealMarketWatchMonitor(maxAnisoOrSafe(maxAnisotropy));
  const orderBookHandle = createRealOrderBookMonitor(maxAnisoOrSafe(maxAnisotropy));
  const tickerStripHandle = createRealExchangeTickerStrip(maxAnisoOrSafe(maxAnisotropy));

  // --- Realistic Architectural PBR Materials ---
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.26,
      metalness: 0.34,
    }),
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: ceilingTex,
      emissive: 0x3b4860,
      emissiveMap: ceilingTex,
      emissiveIntensity: 0.65,
      roughness: 0.72,
      metalness: 0.15,
    }),
  );

  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x141b28,
      roughness: 0.52,
      metalness: 0.38,
    }),
  );

  const brushedAlumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa4b2c8,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.45,
    }),
  );

  const walnutDeskMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2534,
      roughness: 0.42,
      metalness: 0.24,
    }),
  );

  const goldBullionMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffcc42,
      roughness: 0.16,
      metalness: 0.96,
      clearcoat: 0.82,
      emissive: 0x4a2c04,
      emissiveIntensity: 0.28,
    }),
  );

  const obsidianBezelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c1018,
      roughness: 0.16,
      metalness: 0.86,
      clearcoat: 0.9,
    }),
  );

  const btcFaceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: btcFaceTex,
      roughness: 0.18,
      metalness: 0.92,
      clearcoat: 0.78,
    }),
  );

  // --- Robot Armor Liveries (including Sleek Matte-Black / Obsidian-Black Stealth Robots!) ---
  const obsidianBlackRobotMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x10141d,
      roughness: 0.26,
      metalness: 0.74,
      clearcoat: 0.9,
      clearcoatRoughness: 0.16,
    }),
  );

  const matteCarbonBlackMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0e14,
      roughness: 0.42,
      metalness: 0.58,
      clearcoat: 0.45,
    }),
  );

  const pearlRobotMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8effa,
      roughness: 0.22,
      metalness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
  );

  const runnerRobotMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.5,
      clearcoat: 0.8,
    }),
  );

  const graphiteJointMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2636,
      roughness: 0.6,
      metalness: 0.64,
    }),
  );

  const amberAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7b924,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.68,
    }),
  );

  const blueAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.26,
      metalness: 0.72,
      clearcoat: 0.65,
    }),
  );

  const emeraldAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      roughness: 0.24,
      metalness: 0.72,
      clearcoat: 0.7,
    }),
  );

  const visorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x070c16,
      roughness: 0.06,
      metalness: 0.92,
      clearcoat: 1.0,
    }),
  );

  const cyanLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.9,
      roughness: 0.15,
    }),
  );

  const goldLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd84d,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.1,
      roughness: 0.14,
    }),
  );

  const emeraldLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 2.0,
      roughness: 0.14,
    }),
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb8dcff,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const waterJetMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc8f4ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );

  const fountainWaterMat = trackMat(createFountainWaterShaderMaterial());

  const bullCandleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26a69a,
      emissive: 0x26a69a,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.25,
    }),
  );

  const bearCandleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef5350,
      emissive: 0xef5350,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.25,
    }),
  );

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );

  const mainChartScreenMat = trackMat(new THREE.MeshBasicMaterial({ map: mainChartHandle.texture }));
  const marketWatchScreenMat = trackMat(new THREE.MeshBasicMaterial({ map: marketWatchHandle.texture }));
  const orderBookScreenMat = trackMat(new THREE.MeshBasicMaterial({ map: orderBookHandle.texture }));
  const tickerScreenMat = trackMat(
    new THREE.MeshBasicMaterial({ map: tickerStripHandle.texture, side: THREE.DoubleSide }),
  );
  const roseAiBannerMat = trackMat(
    new THREE.MeshBasicMaterial({ map: roseAiBannerTex, side: THREE.DoubleSide }),
  );

  // --- Daylight-Balanced Real Institutional Exchange Hall Lighting + Fountain Uplights ---
  const hemiLight = new THREE.HemisphereLight(0xdcebff, 0x222634, 1.15);
  hemiLight.position.set(0, 24, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff3de, 2.3);
  keyLight.position.set(14, 24, 18);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 64;
    const d = 24;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x9ec5ff, 1.18);
  fillLight.position.set(-18, 16, -14);
  root.add(fillLight);

  const pitZ = -2.5;
  const btcWarmLight = new THREE.PointLight(0xffd466, 18, 24, 1.5);
  btcWarmLight.position.set(0, 6.8, pitZ + 1.5);
  root.add(btcWarmLight);

  const fountainAquaLight = new THREE.PointLight(0x38bdf8, 14, 16, 1.6);
  fountainAquaLight.position.set(0, 1.6, pitZ);
  root.add(fountainAquaLight);

  // --- 1. Architectural Exchange Floor & Coffered Skylight Ceiling ---
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(92, 92)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(78, 78)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 18.0;
  root.add(ceiling);

  const colGeo = trackGeo(new THREE.BoxGeometry(1.1, 18.0, 1.1));
  const mezzFloorGeo = trackGeo(new THREE.BoxGeometry(6.0, 0.45, 42.0));
  const mezzRailGeo = trackGeo(new THREE.PlaneGeometry(42.0, 1.25));
  for (const side of [-1, 1]) {
    const mx = side * 22.0;
    const mezz = new THREE.Mesh(mezzFloorGeo, darkSlateMat);
    mezz.position.set(mx, 7.6, -2.0);
    root.add(mezz);

    const rail = new THREE.Mesh(mezzRailGeo, glassMat);
    rail.rotation.y = (side * -Math.PI) / 2;
    rail.position.set(mx - side * 2.95, 8.45, -2.0);
    rail.renderOrder = 3;
    root.add(rail);

    const railCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 42.0)), brushedAlumMat);
    railCap.position.set(mx - side * 2.95, 9.08, -2.0);
    root.add(railCap);

    for (const cz of [-16, -6, 4, 14]) {
      const col = new THREE.Mesh(colGeo, brushedAlumMat);
      col.position.set(mx - side * 2.4, 9.0, cz);
      col.castShadow = true;
      root.add(col);
    }
  }

  // --- 2. CENTRAL LUXURY WATER FOUNTAIN + ROTATING "ROSEAI TRADING WORLD" RING + GIANT BTC MONUMENT ---
  const pitGroup = new THREE.Group();
  pitGroup.position.set(0, 0, pitZ);
  root.add(pitGroup);

  const pitShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14.0, 14.0)), shadowMat);
  pitShadow.rotation.x = -Math.PI / 2;
  pitShadow.position.y = 0.015;
  pitGroup.add(pitShadow);

  // Outer stepped circular granite fountain curb wall (recessed pool basin inside!)
  const outerBasinWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(5.35, 5.6, 0.96, 48, 1, true)),
    darkSlateMat,
  );
  outerBasinWall.position.y = 0.48;
  pitGroup.add(outerBasinWall);

  // Thick circular marble/granite basin coping ring (leaves open pool interior!)
  const basinCoping = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(4.42, 5.42, 48)),
    darkSlateMat,
  );
  basinCoping.rotation.x = -Math.PI / 2;
  basinCoping.position.y = 0.96;
  pitGroup.add(basinCoping);

  // Inner dark pool floor below water surface
  const poolFloor = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(4.48, 48)),
    obsidianBezelMat,
  );
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.y = 0.25;
  pitGroup.add(poolFloor);

  // Brushed gold fountain rim trim + glowing aquamarine underwater LED halo
  const pitRimOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(5.36, 0.09, 10, 56)),
    goldBullionMat,
  );
  pitRimOuter.rotation.x = Math.PI / 2;
  pitRimOuter.position.y = 0.98;
  pitGroup.add(pitRimOuter);

  const pitRimInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.42, 0.075, 10, 56)),
    brushedAlumMat,
  );
  pitRimInner.rotation.x = Math.PI / 2;
  pitRimInner.position.y = 0.95;
  pitGroup.add(pitRimInner);

  const poolUnderwaterHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.25, 0.045, 8, 48)),
    cyanLedMat,
  );
  poolUnderwaterHalo.rotation.x = Math.PI / 2;
  poolUnderwaterHalo.position.y = 0.68;
  pitGroup.add(poolUnderwaterHalo);

  // Wraparound live scrolling color-changing LED exchange ticker around the outer fountain wall
  const pitTickerBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(5.48, 5.48, 0.42, 56, 1, true)),
    tickerScreenMat,
  );
  pitTickerBand.position.y = 0.56;
  pitGroup.add(pitTickerBand);

  // Shimmering animated rippled water surface inside the main basin (GLSL shader!)
  const fountainWaterMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(4.44, 56)),
    fountainWaterMat,
  );
  fountainWaterMesh.rotation.x = -Math.PI / 2;
  fountainWaterMesh.position.y = 0.86;
  fountainWaterMesh.renderOrder = 2;
  pitGroup.add(fountainWaterMesh);

  // Tier 2 Elevated Fountain Bowl & Illuminated Pedestal Core directly under the giant BTC coin
  const centerStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.15, 1.55, 1.65, 32)),
    obsidianBezelMat,
  );
  centerStem.position.y = 0.95;
  pitGroup.add(centerStem);

  const tier2Bowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.15, 1.35, 0.42, 36)),
    brushedAlumMat,
  );
  tier2Bowl.position.y = 1.52;
  pitGroup.add(tier2Bowl);

  const tier2Rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.16, 0.065, 10, 44)),
    goldBullionMat,
  );
  tier2Rim.rotation.x = Math.PI / 2;
  tier2Rim.position.y = 1.73;
  pitGroup.add(tier2Rim);

  const tier2Water = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.08, 36)),
    fountainWaterMat,
  );
  tier2Water.rotation.x = -Math.PI / 2;
  tier2Water.position.y = 1.7;
  tier2Water.renderOrder = 2;
  pitGroup.add(tier2Water);

  // Shimmering overflow waterfall curtain cascading from Tier 2 bowl down into the main basin
  const waterfallCurtain = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.14, 2.32, 0.84, 36, 1, true)),
    waterJetMat,
  );
  waterfallCurtain.position.y = 1.28;
  waterfallCurtain.renderOrder = 3;
  pitGroup.add(waterfallCurtain);

  // 12 Polished Brass Fountain Nozzles + Graceful Parabolic Water Jet Arcs curving inward!
  const nozzleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.08, 0.24, 10));
  const fountainJetStreams: THREE.Mesh[] = [];
  const dropSeeds: FountainDropSeed[] = [];
  const nozzleCount = 12;

  for (let i = 0; i < nozzleCount; i++) {
    const a = (i / nozzleCount) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const rStart = 4.02;
    const rEnd = 1.65;
    const sx = cosA * rStart;
    const sz = sinA * rStart;
    const ex = cosA * rEnd;
    const ez = sinA * rEnd;

    const nozzle = new THREE.Mesh(nozzleGeo, goldBullionMat);
    nozzle.position.set(sx, 0.94, sz);
    nozzle.lookAt(0, 2.4, 0);
    pitGroup.add(nozzle);

    // Smooth parabolic water arc tube from outer nozzle up toward central pedestal
    const arcPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const f = s / 12;
      const px = THREE.MathUtils.lerp(sx, ex, f);
      const pz = THREE.MathUtils.lerp(sz, ez, f);
      const py = 0.98 + Math.sin(f * Math.PI) * 1.92 + f * 0.72;
      arcPts.push(new THREE.Vector3(px, py, pz));
    }
    const arcCurve = new THREE.CatmullRomCurve3(arcPts);
    const streamMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(arcCurve, 18, 0.042, 6, false)),
      waterJetMat,
    );
    streamMesh.renderOrder = 3;
    pitGroup.add(streamMesh);
    fountainJetStreams.push(streamMesh);

    // Seed animated parabolic sparkling water droplets for this nozzle jet
    const dropsPerNozzle = isSoftwareGl ? 18 : 44;
    for (let d = 0; d < dropsPerNozzle; d++) {
      const life = 1.05 + ((d * 17 + i * 7) % 10) * 0.03;
      const vx = (ex - sx) / life + (Math.sin(d * 3.1 + i) * 0.14);
      const vz = (ez - sz) / life + (Math.cos(d * 2.7 + i) * 0.14);
      const vy = 4.95 + ((d * 13) % 9) * 0.11;
      dropSeeds.push({
        startX: sx,
        startY: 0.98,
        startZ: sz,
        vx,
        vy,
        vz,
        life,
        phase: (d / dropsPerNozzle) + (i * 0.07),
      });
    }
  }

  // 8 High-Pressure Central Vertical Fountain Plumes rising beneath the ROSEAI TRADING WORLD ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rx = Math.cos(a) * 1.48;
    const rz = Math.sin(a) * 1.48;
    const plumePts = [
      new THREE.Vector3(rx, 1.72, rz),
      new THREE.Vector3(rx * 1.15, 2.55, rz * 1.15),
      new THREE.Vector3(rx * 1.48, 2.05, rz * 1.48),
      new THREE.Vector3(rx * 1.78, 0.9, rz * 1.78),
    ];
    const plumeMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(plumePts), 14, 0.036, 6, false)),
      waterJetMat,
    );
    plumeMesh.renderOrder = 3;
    pitGroup.add(plumeMesh);
    fountainJetStreams.push(plumeMesh);

    const centralDrops = isSoftwareGl ? 14 : 34;
    for (let d = 0; d < centralDrops; d++) {
      const life = 0.95 + ((d * 11 + i) % 8) * 0.035;
      dropSeeds.push({
        startX: rx,
        startY: 1.74,
        startZ: rz,
        vx: Math.cos(a) * (1.25 + ((d % 5) * 0.12)),
        vy: 3.45 + ((d % 7) * 0.14),
        vz: Math.sin(a) * (1.25 + ((d % 5) * 0.12)),
        life,
        phase: d / centralDrops + i * 0.11,
      });
    }
  }

  // Animated Sparkling Fountain Water Droplet Particle System
  const dropPositions = new Float32Array(dropSeeds.length * 3);
  const dropGeo = trackGeo(new THREE.BufferGeometry());
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPositions, 3));
  const dropMat = trackMat(
    new THREE.PointsMaterial({
      map: dropletTex,
      color: 0xdff7ff,
      size: 0.24,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  );
  const fountainParticles = new THREE.Points(dropGeo, dropMat);
  fountainParticles.renderOrder = 4;
  pitGroup.add(fountainParticles);

  // Expanding translucent splash rings on the fountain water surface
  const splashRings: THREE.Mesh[] = [];
  const splashRingGeo = trackGeo(new THREE.RingGeometry(0.18, 0.26, 24));
  const splashRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbaf2ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sr = new THREE.Mesh(splashRingGeo, splashRingMat);
    sr.rotation.x = -Math.PI / 2;
    sr.position.set(Math.cos(a) * 2.45, 0.89, Math.sin(a) * 2.45);
    sr.renderOrder = 3;
    pitGroup.add(sr);
    splashRings.push(sr);
  }

  // --- Revolving 3D "ROSEAI TRADING WORLD" Marquee Halo Ring Directly Beneath the Giant BTC Coin ---
  const roseAiMarqueeGroup = new THREE.Group();
  roseAiMarqueeGroup.position.y = 2.66;
  pitGroup.add(roseAiMarqueeGroup);

  const marqueeCylinder = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.26, 3.26, 0.64, 64, 1, true)),
    roseAiBannerMat,
  );
  roseAiMarqueeGroup.add(marqueeCylinder);

  const marqueeRimGeo = trackGeo(new THREE.TorusGeometry(3.27, 0.048, 10, 64));
  const marqueeRimTop = new THREE.Mesh(marqueeRimGeo, goldBullionMat);
  marqueeRimTop.rotation.x = Math.PI / 2;
  marqueeRimTop.position.y = 0.33;
  const marqueeRimBot = marqueeRimTop.clone();
  marqueeRimBot.position.y = -0.33;
  roseAiMarqueeGroup.add(marqueeRimTop, marqueeRimBot);

  // --- ENLARGED & ORNATELY SCULPTED SOLID-GOLD BITCOIN MONUMENT (Hero Centerpiece!) ---
  const btcMonument = new THREE.Group();
  btcMonument.position.y = 5.45;
  pitGroup.add(btcMonument);

  const coinRadius = 2.38;
  const coinThickness = 0.36;

  // Solid 24K gold coin core + double-beveled stepped rim
  const coinBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(coinRadius, coinRadius, coinThickness, 56)),
    goldBullionMat,
  );
  coinBody.rotation.x = Math.PI / 2;
  coinBody.castShadow = true;
  btcMonument.add(coinBody);

  const outerBevelRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(coinRadius + 0.04, 0.095, 12, 64)),
    goldBullionMat,
  );
  btcMonument.add(outerBevelRing);

  const obsidianCrownRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(coinRadius - 0.14, 0.055, 10, 56)),
    obsidianBezelMat,
  );
  obsidianCrownRing.position.z = coinThickness * 0.5 + 0.01;
  const obsidianCrownRingB = obsidianCrownRing.clone();
  obsidianCrownRingB.position.z = -(coinThickness * 0.5 + 0.01);
  btcMonument.add(obsidianCrownRing, obsidianCrownRingB);

  // 36 precision-milled gold coin edge notches around perimeter for realistic luxury bullion glint
  const reedGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.12, coinThickness + 0.06));
  const reedCount = 36;
  const reedMesh = new THREE.InstancedMesh(reedGeo, goldBullionMat, reedCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < reedCount; i++) {
    const a = (i / reedCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * (coinRadius + 0.03), Math.sin(a) * (coinRadius + 0.03), 0);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.updateMatrix();
    reedMesh.setMatrixAt(i, dummy.matrix);
  }
  reedMesh.instanceMatrix.needsUpdate = true;
  btcMonument.add(reedMesh);

  // High-resolution minted coin emblem discs on front & back faces
  const discGeo = trackGeo(new THREE.CircleGeometry(coinRadius - 0.12, 56));
  const fDisc = new THREE.Mesh(discGeo, btcFaceMat);
  fDisc.position.z = coinThickness * 0.5 + 0.008;
  const bDisc = new THREE.Mesh(discGeo, btcFaceMat);
  bDisc.position.z = -(coinThickness * 0.5 + 0.008);
  bDisc.rotation.y = Math.PI;
  btcMonument.add(fDisc, bDisc);

  // Scaled-up 3D sculpted solid-gold ₿ relief on both coin faces
  const reliefF = buildBitcoinRelief(goldBullionMat, geometries);
  reliefF.scale.setScalar(1.48);
  reliefF.position.z = coinThickness * 0.5 + 0.04;
  const reliefB = buildBitcoinRelief(goldBullionMat, geometries);
  reliefB.scale.setScalar(1.48);
  reliefB.position.z = -(coinThickness * 0.5 + 0.04);
  reliefB.rotation.y = Math.PI;
  btcMonument.add(reliefF, reliefB);

  // 2 Counter-Rotating Luxury Orbital Gyro Rings framing the Giant BTC Monument
  const outerGyro = new THREE.Group();
  outerGyro.position.y = 5.45;
  pitGroup.add(outerGyro);

  const goldGyroRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.05, 0.045, 10, 64)),
    goldBullionMat,
  );
  outerGyro.add(goldGyroRing);

  const jewelGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const jewel = new THREE.Mesh(jewelGeo, i % 2 === 0 ? goldLedMat : cyanLedMat);
    jewel.position.set(Math.cos(a) * 3.05, Math.sin(a) * 3.05, 0);
    outerGyro.add(jewel);
  }

  const innerGyro = new THREE.Group();
  innerGyro.position.y = 5.45;
  pitGroup.add(innerGyro);
  const cyanGyroRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.74, 0.032, 8, 56)),
    cyanLedMat,
  );
  cyanGyroRing.rotation.x = Math.PI * 0.28;
  innerGyro.add(cyanGyroRing);

  // 28 Live 3D Physical Candlesticks framing the outer perimeter rim of the fountain basin
  const candleSlots: CandleSlot[] = [];
  const candleBodyGeo = trackGeo(new THREE.BoxGeometry(0.21, 1.0, 0.21));
  const candleWickGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6));
  const candleR = 4.9;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 - Math.PI * 0.5;
    const cx = Math.cos(a) * candleR;
    const cz = Math.sin(a) * candleR;
    const body = new THREE.Mesh(candleBodyGeo, i % 2 === 0 ? bullCandleMat : bearCandleMat);
    body.position.set(cx, 1.45, cz);
    body.rotation.y = -a;
    const wick = new THREE.Mesh(candleWickGeo, brushedAlumMat);
    wick.position.set(cx, 1.45, cz);
    pitGroup.add(body, wick);
    candleSlots.push({ body, wick });
  }

  // --- 3. Monumental Wall-to-Wall Institutional Live Color-Changing Exchange Media Walls ---
  const wallZ = -18.8;
  const mediaWallGroup = new THREE.Group();
  mediaWallGroup.position.set(0, 0, wallZ);
  root.add(mediaWallGroup);

  const mainBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.4, 9.5, 0.65)), darkSlateMat);
  mainBezel.position.set(0, 6.2, 0);
  mediaWallGroup.add(mainBezel);

  const mainTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.6, 0.18, 0.78)), goldBullionMat);
  mainTrim.position.set(0, 11.0, 0);
  const mainTrimB = mainTrim.clone();
  mainTrimB.position.y = 1.4;
  mediaWallGroup.add(mainTrim, mainTrimB);

  const mainScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(15.8, 8.9)), mainChartScreenMat);
  mainScreen.position.set(0, 6.2, 0.36);
  mediaWallGroup.add(mainScreen);

  const leftWing = new THREE.Group();
  leftWing.position.set(-12.3, 5.9, 2.5);
  leftWing.rotation.y = 0.34;
  mediaWallGroup.add(leftWing);

  const sideBezelGeo = trackGeo(new THREE.BoxGeometry(9.0, 7.3, 0.55));
  const sideScreenGeo = trackGeo(new THREE.PlaneGeometry(8.5, 6.8));
  leftWing.add(new THREE.Mesh(sideBezelGeo, darkSlateMat));
  const leftScreen = new THREE.Mesh(sideScreenGeo, marketWatchScreenMat);
  leftScreen.position.z = 0.3;
  leftWing.add(leftScreen);

  const rightWing = new THREE.Group();
  rightWing.position.set(12.3, 5.9, 2.5);
  rightWing.rotation.y = -0.34;
  mediaWallGroup.add(rightWing);

  rightWing.add(new THREE.Mesh(sideBezelGeo, darkSlateMat));
  const rightScreen = new THREE.Mesh(sideScreenGeo, orderBookScreenMat);
  rightScreen.position.z = 0.3;
  rightWing.add(rightScreen);

  // Suspended Overhead Live Exchange Ticker Gantry hanging from ceiling trusses
  const overheadTicker = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.8, 11.8, 0.96, 64, 1, true)),
    tickerScreenMat,
  );
  overheadTicker.position.set(0, 12.3, pitZ);
  root.add(overheadTicker);

  const tickerRimGeo = trackGeo(new THREE.TorusGeometry(11.82, 0.08, 10, 64));
  const tRimTop = new THREE.Mesh(tickerRimGeo, goldBullionMat);
  tRimTop.rotation.x = Math.PI / 2;
  tRimTop.position.set(0, 12.8, pitZ);
  const tRimBot = tRimTop.clone();
  tRimBot.position.y = 11.8;
  root.add(tRimTop, tRimBot);

  // --- 4. 6 Multi-Monitor Institutional Trading Desks + 6 Active Seated Robots (3 Black + 3 White) ---
  const deskTraders: BipedalRobotRig[] = [];
  const deskPositions: Array<{ x: number; z: number; lookX: number; lookZ: number; black: boolean }> = [
    { x: -11.0, z: -8.6, lookX: -2.0, lookZ: -16.5, black: true },
    { x: 11.0, z: -8.6, lookX: 2.0, lookZ: -16.5, black: false },
    { x: -11.4, z: -0.6, lookX: 0.0, lookZ: -3.0, black: false },
    { x: 11.4, z: -0.6, lookX: 0.0, lookZ: -3.0, black: true },
    { x: -10.8, z: 6.4, lookX: 0.0, lookZ: -2.5, black: true },
    { x: 10.8, z: 6.4, lookX: 0.0, lookZ: -2.5, black: false },
  ];

  const deskSurfaceGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.12, 1.25));
  const deskLegGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.78, 1.05));
  const monitorBezelGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.56, 0.05));
  const monitorPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.86, 0.5));
  const monitorStandGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.06, 0.34, 8));
  const keyboardGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.025, 0.2));
  const monitorMats = [mainChartScreenMat, marketWatchScreenMat, orderBookScreenMat, mainChartScreenMat];

  deskPositions.forEach((dp, idx) => {
    const pod = new THREE.Group();
    pod.position.set(dp.x, 0, dp.z);
    pod.lookAt(dp.lookX, 0, dp.lookZ);
    root.add(pod);

    const podShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 3.4)), shadowMat);
    podShadow.rotation.x = -Math.PI / 2;
    podShadow.position.y = 0.015;
    pod.add(podShadow);

    const top = new THREE.Mesh(deskSurfaceGeo, walnutDeskMat);
    top.position.set(0, 0.82, 0.35);
    top.castShadow = true;
    top.receiveShadow = true;
    pod.add(top);

    for (const sx of [-1.72, 1.72]) {
      const leg = new THREE.Mesh(deskLegGeo, brushedAlumMat);
      leg.position.set(sx, 0.39, 0.35);
      pod.add(leg);
    }

    const monitorAngles = [-0.34, -0.11, 0.11, 0.34];
    const monitorXs = [-1.32, -0.45, 0.45, 1.32];
    const monitorZs = [0.62, 0.76, 0.76, 0.62];
    for (let m = 0; m < 4; m++) {
      const mGroup = new THREE.Group();
      mGroup.position.set(monitorXs[m], 1.24, monitorZs[m]);
      mGroup.rotation.y = monitorAngles[m];
      pod.add(mGroup);

      const stand = new THREE.Mesh(monitorStandGeo, brushedAlumMat);
      stand.position.y = -0.25;
      mGroup.add(stand);

      const bezel = new THREE.Mesh(monitorBezelGeo, darkSlateMat);
      bezel.castShadow = true;
      mGroup.add(bezel);

      const screen = new THREE.Mesh(monitorPlaneGeo, monitorMats[(m + idx) % monitorMats.length]);
      screen.position.z = -0.028;
      screen.rotation.y = Math.PI;
      mGroup.add(screen);
    }

    const kb = new THREE.Mesh(keyboardGeo, darkSlateMat);
    kb.position.set(0, 0.895, 0.18);
    pod.add(kb);
    const kbGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.5, 0.14)),
      dp.black ? goldLedMat : cyanLedMat,
    );
    kbGlow.rotation.x = -Math.PI / 2;
    kbGlow.position.set(0, 0.91, 0.18);
    pod.add(kbGlow);

    const trader = buildBipedalRobot(
      {
        shell: dp.black ? obsidianBlackRobotMat : pearlRobotMat,
        joint: graphiteJointMat,
        accent: dp.black ? amberAccentMat : blueAccentMat,
        visor: visorMat,
        led: dp.black ? goldLedMat : cyanLedMat,
        shadowMat,
      },
      { scale: 1.03, phaseOffset: idx * 1.45 },
      geometries,
    );
    trader.root.position.set(0, 0, -0.42);
    trader.hips.position.y = 0.78;
    trader.leftHip.rotation.x = -1.25;
    trader.rightHip.rotation.x = -1.25;
    trader.leftKnee.rotation.x = 1.25;
    trader.rightKnee.rotation.x = 1.25;
    trader.torso.rotation.x = 0.12;
    pod.add(trader.root);
    deskTraders.push(trader);
  });

  // --- 5. 2 Standing Obsidian-Black VIP Commander Robots Flanking the BTC Water Fountain ---
  const standingCommanders: BipedalRobotRig[] = [];
  [
    { x: -5.4, z: pitZ + 5.6, lookX: 0, lookZ: -12, accent: amberAccentMat, led: goldLedMat },
    { x: 5.4, z: pitZ + 5.6, lookX: 0, lookZ: -12, accent: emeraldAccentMat, led: emeraldLedMat },
  ].forEach((cfg, idx) => {
    const cmd = buildBipedalRobot(
      {
        shell: matteCarbonBlackMat,
        joint: graphiteJointMat,
        accent: cfg.accent,
        visor: visorMat,
        led: cfg.led,
        tabletScreen: idx === 0 ? mainChartScreenMat : orderBookScreenMat,
        shadowMat,
      },
      { scale: 1.12, carryTablet: true, phaseOffset: idx * 2.1 },
      geometries,
    );
    cmd.root.position.set(cfg.x, 0, cfg.z);
    cmd.root.lookAt(cfg.lookX, 0, cfg.lookZ);
    root.add(cmd.root);
    standingCommanders.push(cmd);
  });

  // --- 6. 10 WALKING & RUNNING BIPEDAL ROBOTS (Mix of Obsidian-Black Stealth + Pearl-White + Chrome Runners!) ---
  const movingActors: MovingRobotActor[] = [];

  // Inner Fountain Plaza Concourse (6 Walking Robots — 3 Obsidian-Black + 3 Pearl-White)
  const walkLoop = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-7.6, 0, pitZ - 5.4),
      new THREE.Vector3(0.0, 0, pitZ - 7.5),
      new THREE.Vector3(7.6, 0, pitZ - 5.4),
      new THREE.Vector3(7.9, 0, pitZ + 2.4),
      new THREE.Vector3(5.0, 0, pitZ + 7.4),
      new THREE.Vector3(-5.0, 0, pitZ + 7.4),
      new THREE.Vector3(-7.9, 0, pitZ + 2.4),
    ],
    true,
    'catmullrom',
    0.5,
  );

  // Outer Express Track (4 Energetic Floor-Runner Robots — 2 Obsidian-Black + 2 Brushed-Chrome)
  const runLoop = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-15.0, 0, -11.8),
      new THREE.Vector3(0.0, 0, -13.6),
      new THREE.Vector3(15.0, 0, -11.8),
      new THREE.Vector3(15.8, 0, 2.6),
      new THREE.Vector3(11.8, 0, 10.9),
      new THREE.Vector3(0.0, 0, 11.8),
      new THREE.Vector3(-11.8, 0, 10.9),
      new THREE.Vector3(-15.8, 0, 2.6),
    ],
    true,
    'catmullrom',
    0.5,
  );

  // Spawn 6 Walking Executive Robots (alternating Obsidian-Black & Pearl-White around fountain)
  [0.02, 0.19, 0.36, 0.53, 0.70, 0.86].forEach((offset, idx) => {
    const isBlack = idx % 2 === 0;
    const rig = buildBipedalRobot(
      {
        shell: isBlack ? obsidianBlackRobotMat : pearlRobotMat,
        joint: graphiteJointMat,
        accent: isBlack ? (idx % 4 === 0 ? amberAccentMat : emeraldAccentMat) : blueAccentMat,
        visor: visorMat,
        led: isBlack ? (idx % 4 === 0 ? goldLedMat : emeraldLedMat) : cyanLedMat,
        tabletScreen: idx % 2 === 0 ? mainChartScreenMat : marketWatchScreenMat,
        shadowMat,
      },
      { scale: isBlack ? 1.08 : 1.05, carryTablet: true, phaseOffset: idx * 1.15 },
      geometries,
    );
    root.add(rig.root);
    movingActors.push({
      rig,
      mode: 'walk',
      curve: walkLoop,
      speed: 0.038 + (idx % 2) * 0.006,
      offset,
      strideRate: 5.2 + (idx % 2) * 0.4,
    });
  });

  // Spawn 4 Fast-Running Floor-Runner Robots (2 Obsidian-Black Gold Runners + 2 Chrome Runners)
  [0.10, 0.35, 0.60, 0.85].forEach((offset, idx) => {
    const isBlack = idx % 2 === 0;
    const rig = buildBipedalRobot(
      {
        shell: isBlack ? matteCarbonBlackMat : runnerRobotMat,
        joint: graphiteJointMat,
        accent: isBlack ? amberAccentMat : emeraldAccentMat,
        visor: visorMat,
        led: isBlack ? goldLedMat : cyanLedMat,
        shadowMat,
      },
      { scale: 1.07, carryTablet: false, phaseOffset: idx * 1.6 + 0.4 },
      geometries,
    );
    root.add(rig.root);
    movingActors.push({
      rig,
      mode: 'run',
      curve: runLoop,
      speed: 0.064 + (idx % 2) * 0.008,
      offset,
      strideRate: 9.6 + (idx % 2) * 0.6,
    });
  });

  let lastCandleSig = '';
  const gravity = 9.4;

  const update = (frame: LivingWorldFrameState) => {
    const { elapsed, market } = frame;

    // 1. Refresh all real live color-changing exchange walls & scrolling LED ticker ribbons
    mainChartHandle.update(market, elapsed);
    marketWatchHandle.update(market, elapsed);
    orderBookHandle.update(market, elapsed);
    tickerStripHandle.update(market, elapsed);
    tickerStripHandle.texture.offset.x = (elapsed * 0.055) % 1;

    // 2. Rotate Giant Ornate 24K Bitcoin Monument + Counter-Rotating Gyro Rings + "ROSEAI TRADING WORLD" Banner
    btcMonument.rotation.y = elapsed * 0.46;
    btcMonument.position.y = 5.45 + Math.sin(elapsed * 1.15) * 0.1;

    outerGyro.rotation.y = -elapsed * 0.55;
    outerGyro.rotation.x = Math.sin(elapsed * 0.42) * 0.22;
    outerGyro.position.y = btcMonument.position.y;

    innerGyro.rotation.y = elapsed * 0.82;
    innerGyro.rotation.z = Math.cos(elapsed * 0.5) * 0.25;
    innerGyro.position.y = btcMonument.position.y;

    // Smoothly revolve "ROSEAI TRADING WORLD" directly beneath the giant BTC coin
    roseAiMarqueeGroup.rotation.y = -elapsed * 0.36;
    roseAiBannerTex.offset.x = (elapsed * 0.065) % 1;

    // 3. Animate the Real Multi-Tiered Water Fountain (Shader Ripples, Arc Jets, Droplet Gravity & Splash Rings)
    fountainWaterMat.uniforms.uTime.value = elapsed;
    fountainAquaLight.intensity = 12.5 + Math.sin(elapsed * 3.2) * 2.2;
    btcWarmLight.intensity = 17.0 + Math.cos(elapsed * 2.1) * 2.0;

    for (let i = 0; i < fountainJetStreams.length; i++) {
      const pulse = 0.94 + Math.sin(elapsed * 6.0 + i * 0.8) * 0.07;
      fountainJetStreams[i].scale.set(1, pulse, 1);
    }

    const posAttr = dropGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < dropSeeds.length; i++) {
      const s = dropSeeds[i];
      const u = (elapsed / s.life + s.phase) % 1;
      const t = u * s.life;
      arr[i * 3] = s.startX + s.vx * t;
      arr[i * 3 + 1] = Math.max(0.86, s.startY + s.vy * t - 0.5 * gravity * t * t);
      arr[i * 3 + 2] = s.startZ + s.vz * t;
    }
    posAttr.needsUpdate = true;

    for (let i = 0; i < splashRings.length; i++) {
      const rPhase = (elapsed * 0.9 + i / splashRings.length) % 1;
      const sc = 0.6 + rPhase * 3.1;
      splashRings[i].scale.setScalar(sc);
    }

    // 4. Synchronize 28 physical 3D Candlesticks strictly to real live BTC/USDT candles
    const candles = market.candles;
    if (candles.length > 0) {
      const sig = `${candles.length}|${candles[candles.length - 1].close}|${candles[0].open}`;
      if (sig !== lastCandleSig) {
        lastCandleSig = sig;
        let minP = Infinity;
        let maxP = -Infinity;
        for (const c of candles) {
          if (c.low < minP) minP = c.low;
          if (c.high > maxP) maxP = c.high;
        }
        const span = Math.max(0.0001, maxP - minP);
        for (let i = 0; i < candleSlots.length; i++) {
          const c = candles[i % candles.length];
          const bull = c.close >= c.open;
          const bodyN = Math.max(0.07, Math.abs(c.close - c.open) / span);
          const wickN = Math.max(bodyN + 0.08, (c.high - c.low) / span);
          const midN = ((c.open + c.close) * 0.5 - minP) / span;
          const slot = candleSlots[i];
          slot.body.material = bull ? bullCandleMat : bearCandleMat;
          slot.body.scale.y = Math.max(0.18, bodyN * 1.85);
          slot.body.position.y = 1.15 + midN * 1.38;
          slot.wick.scale.y = Math.max(0.32, wickN * 2.05);
          slot.wick.position.y = 1.15 + (((c.high + c.low) * 0.5 - minP) / span) * 1.38;
        }
      }
    } else {
      for (let i = 0; i < candleSlots.length; i++) {
        const h = 0.4 + 0.22 * Math.sin(elapsed * 1.5 + i * 0.45);
        candleSlots[i].body.scale.y = h;
        candleSlots[i].body.position.y = 1.18 + h * 0.5;
        candleSlots[i].wick.scale.y = h + 0.26;
        candleSlots[i].wick.position.y = 1.18 + h * 0.5;
      }
    }

    // 5. Animate the 6 Seated Desk-Trading Humanoid Robots (Obsidian-Black & Pearl-White)
    for (let i = 0; i < deskTraders.length; i++) {
      const r = deskTraders[i];
      const t = elapsed + r.phaseOffset;
      r.head.rotation.y = Math.sin(t * 0.85) * 0.42;
      r.head.rotation.x = -0.08 + Math.sin(t * 0.55) * 0.14;
      r.visorScan.position.x = Math.sin(t * 2.4) * 0.06;

      r.leftShoulder.rotation.x = -0.78 + Math.sin(t * 4.2) * 0.06;
      r.rightShoulder.rotation.x = -0.82 + Math.cos(t * 4.6) * 0.06;
      r.leftElbow.rotation.x = -0.95 + Math.sin(t * 6.2) * 0.1;
      r.rightElbow.rotation.x = -0.92 + Math.cos(t * 6.8) * 0.1;
      r.torso.rotation.y = Math.sin(t * 0.5) * 0.07;
    }

    // 6. Animate the 2 Standing Obsidian-Black VIP Commander Robots
    for (let i = 0; i < standingCommanders.length; i++) {
      const c = standingCommanders[i];
      const t = elapsed + c.phaseOffset;
      c.torso.rotation.y = Math.sin(t * 0.55) * 0.16;
      c.head.rotation.y = Math.sin(t * 0.9) * 0.34;
      c.head.rotation.x = -0.06 + Math.sin(t * 0.6) * 0.1;
      c.leftShoulder.rotation.x = -0.22 + Math.sin(t * 1.1) * 0.14;
      c.leftElbow.rotation.x = -0.55 + Math.cos(t * 1.3) * 0.15;
      c.rightShoulder.rotation.x = -0.5;
      c.rightElbow.rotation.x = -0.92;
      c.visorScan.position.x = Math.sin(t * 2.8) * 0.06;
    }

    // 7. Animate all 10 WALKING & RUNNING Bipedal Humanoid Robots with lifelike kinematics
    for (let i = 0; i < movingActors.length; i++) {
      const actor = movingActors[i];
      const u = (actor.offset + elapsed * actor.speed) % 1;
      const uAhead = (u + 0.008) % 1;

      actor.curve.getPointAt(u, _tmpPos);
      actor.curve.getPointAt(uAhead, _tmpAhead);
      actor.rig.root.position.copy(_tmpPos);
      actor.rig.root.lookAt(_tmpAhead.x, _tmpPos.y, _tmpAhead.z);

      const phase = elapsed * actor.strideRate + actor.rig.phaseOffset;
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);

      if (actor.mode === 'run') {
        actor.rig.hips.position.y = 1.01 + Math.abs(sinP) * 0.11;
        actor.rig.torso.rotation.x = 0.24;
        actor.rig.torso.rotation.y = -sinP * 0.16;

        actor.rig.leftHip.rotation.x = sinP * 0.78;
        actor.rig.rightHip.rotation.x = -sinP * 0.78;
        actor.rig.leftKnee.rotation.x = Math.max(0.08, -cosP * 0.95 + 0.25);
        actor.rig.rightKnee.rotation.x = Math.max(0.08, cosP * 0.95 + 0.25);

        actor.rig.leftShoulder.rotation.x = -sinP * 0.85;
        actor.rig.rightShoulder.rotation.x = sinP * 0.85;
        actor.rig.leftElbow.rotation.x = -1.25 - Math.max(0, -sinP) * 0.35;
        actor.rig.rightElbow.rotation.x = -1.25 - Math.max(0, sinP) * 0.35;

        actor.rig.head.rotation.x = -0.14;
        actor.rig.head.rotation.y = Math.sin(elapsed * 1.4 + i) * 0.18;
      } else {
        actor.rig.hips.position.y = 1.03 + Math.abs(sinP) * 0.05;
        actor.rig.torso.rotation.x = 0.06;
        actor.rig.torso.rotation.y = -sinP * 0.09;

        actor.rig.leftHip.rotation.x = sinP * 0.44;
        actor.rig.rightHip.rotation.x = -sinP * 0.44;
        actor.rig.leftKnee.rotation.x = Math.max(0.04, -cosP * 0.62 + 0.12);
        actor.rig.rightKnee.rotation.x = Math.max(0.04, cosP * 0.62 + 0.12);

        actor.rig.leftShoulder.rotation.x = -sinP * 0.42;
        actor.rig.leftElbow.rotation.x = -0.35 - Math.max(0, -sinP) * 0.2;
        actor.rig.rightShoulder.rotation.x = -0.45 + sinP * 0.06;
        actor.rig.rightElbow.rotation.x = -0.95;

        actor.rig.head.rotation.y = Math.sin(elapsed * 0.95 + i * 2) * 0.28;
        actor.rig.head.rotation.x = 0.06 + Math.sin(elapsed * 0.7 + i) * 0.12;
      }

      actor.rig.visorScan.position.x = Math.sin(elapsed * 2.6 + i) * 0.06;
    }
  };

  const dispose = () => {
    scene.remove(root);
    mainChartHandle.dispose();
    marketWatchHandle.dispose();
    orderBookHandle.dispose();
    tickerStripHandle.dispose();
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    key: 'world-11-live-btc-robot-exchange',
    worldNumber: 1,
    title: 'RoseAI Live Bitcoin & Robot Exchange',
    root,
    fogColor: 0x0c1220,
    fogDensity: 0.0082,
    exposure: 1.2,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update,
    dispose,
  };
}

function maxAnisoOrSafe(maxAnisotropy: number): number {
  return Number.isFinite(maxAnisotropy) && maxAnisotropy > 0 ? maxAnisotropy : 4;
}
