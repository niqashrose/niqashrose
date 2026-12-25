import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  WORLD_POSITIONS_Z,
  getWorldActivityWeight,
  sampleCameraRig,
  sampleLightingState,
  type UniverseWorldId,
} from './universeMath';
import { createUniverseTextures } from './universeTextures';
import type { LiveUniverseMarketSnapshot } from './useLiveUniverseMarket';

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/** Procedural toothed gear ExtrudeGeometry for Robotics Engineering bay */
function createGearGeometry(
  teeth: number,
  outerRadius: number,
  innerRadius: number,
  holeRadius: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.74;

    const p0x = Math.cos(a0) * innerRadius;
    const p0y = Math.sin(a0) * innerRadius;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * innerRadius, Math.sin(a1) * innerRadius);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * innerRadius, Math.sin(a4) * innerRadius);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.14,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/** Composite multi-axis articulated robotic engineering arm (pivot at base bottom-center) */
function createRoboticArm(
  side: -1 | 1,
  mats: {
    gunmetal: THREE.MeshStandardMaterial;
    titanium: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
    chrome: THREE.MeshStandardMaterial;
    obsidian: THREE.MeshStandardMaterial;
    emitter: THREE.MeshBasicMaterial;
  },
) {
  const root = new THREE.Group();
  root.position.set(side * 3.15, 0.52, 0);

  // Heavy circular mounting flange
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.28, 24), mats.obsidian);
  basePlate.position.y = 0.14;
  root.add(basePlate);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.045, 12, 32), mats.gold);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.29;
  root.add(collarRing);

  // Turret yaw joint
  const turret = new THREE.Group();
  turret.position.y = 0.28;
  root.add(turret);

  const turretCore = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.58, 20), mats.gunmetal);
  turretCore.position.y = 0.29;
  turret.add(turretCore);

  // Dual shoulder clevis ears
  for (const offset of [-0.38, 0.38]) {
    const ear = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.92, 0.56, 3, 0.04), mats.titanium);
    ear.position.set(0, 0.78, offset);
    turret.add(ear);
  }

  // Shoulder pitch pivot
  const shoulder = new THREE.Group();
  shoulder.position.set(0, 0.92, 0);
  turret.add(shoulder);

  const shoulderAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.12, 20), mats.gold);
  shoulderAxle.rotation.x = Math.PI / 2;
  shoulder.add(shoulderAxle);

  // Lower boom arm
  const lowerBoom = new THREE.Mesh(new RoundedBoxGeometry(0.46, 2.35, 0.42, 3, 0.06), mats.titanium);
  lowerBoom.position.y = 1.12;
  shoulder.add(lowerBoom);

  const lowerSpine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.5), mats.obsidian);
  lowerSpine.position.y = 1.1;
  shoulder.add(lowerSpine);

  // Hydraulic cylinder + chrome piston flanking lower boom
  const cylHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.05, 12), mats.obsidian);
  cylHousing.position.set(-side * 0.34, 0.62, 0);
  cylHousing.rotation.z = side * 0.14;
  shoulder.add(cylHousing);

  const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.15, 12), mats.chrome);
  pistonRod.position.set(-side * 0.27, 1.38, 0);
  pistonRod.rotation.z = side * 0.14;
  shoulder.add(pistonRod);

  // Elbow pitch pivot
  const elbow = new THREE.Group();
  elbow.position.set(0, 2.25, 0);
  shoulder.add(elbow);

  const elbowDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 22), mats.gunmetal);
  elbowDrum.rotation.x = Math.PI / 2;
  elbow.add(elbowDrum);

  const elbowRing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 10, 28), mats.gold);
  elbowRing.position.z = 0.37;
  elbow.add(elbowRing);
  const elbowRingBack = elbowRing.clone();
  elbowRingBack.position.z = -0.37;
  elbow.add(elbowRingBack);

  // Upper forearm
  const forearm = new THREE.Mesh(new RoundedBoxGeometry(0.34, 1.85, 0.32, 3, 0.05), mats.titanium);
  forearm.position.y = 0.92;
  elbow.add(forearm);

  const forearmPlate = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.7, 0.18), mats.obsidian);
  forearmPlate.position.y = 0.75;
  elbow.add(forearmPlate);

  // Wrist gimbal + optical scanner head
  const wrist = new THREE.Group();
  wrist.position.set(0, 1.88, 0);
  elbow.add(wrist);

  const wristHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.38, 18), mats.gunmetal);
  wristHub.position.y = 0.14;
  wrist.add(wristHub);

  const headHousing = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.28, 0.42, 2, 0.04), mats.obsidian);
  headHousing.position.y = 0.42;
  wrist.add(headHousing);

  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 10, 24), mats.gold);
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.y = 0.56;
  wrist.add(lensRing);

  const lensCore = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16), mats.emitter);
  lensCore.position.y = 0.56;
  wrist.add(lensCore);

  // Dual precision caliper claws
  for (const clawOffset of [-0.14, 0.14]) {
    const claw = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.46, 0.08, 2, 0.015), mats.chrome);
    claw.position.set(clawOffset, 0.74, 0);
    claw.rotation.z = clawOffset < 0 ? 0.18 : -0.18;
    wrist.add(claw);
  }

  return { root, turret, shoulder, elbow, wrist };
}

export interface UniverseEngine3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  marketRef: React.MutableRefObject<LiveUniverseMarketSnapshot>;
  reducedMotion?: boolean;
  onSelectWorld?: (worldId: UniverseWorldId) => void;
  onContextLost?: () => void;
}

export function UniverseEngine3D({
  scrollProgressRef,
  marketRef,
  reducedMotion = false,
  onSelectWorld,
  onContextLost,
}: UniverseEngine3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reducedMotionRef = useRef(reducedMotion);
  const onSelectWorldRef = useRef(onSelectWorld);
  const onContextLostRef = useRef(onContextLost);

  reducedMotionRef.current = reducedMotion;
  onSelectWorldRef.current = onSelectWorld;
  onContextLostRef.current = onContextLost;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onContextLostRef.current?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x04050a, 1);

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLostRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost, false);

    // Scene & horizon-matched fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04050a);
    const fog = new THREE.FogExp2(0x04050a, 0.024);
    scene.fog = fog;

    // Mandatory studio PBR environment map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createUniverseTextures(maxAniso);

    // Camera
    const w0 = mount.clientWidth || window.innerWidth;
    const h0 = mount.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(44, w0 / Math.max(1, h0), 0.1, 220);
    const initRig = sampleCameraRig(scrollProgressRef.current, w0 < h0 * 0.92);
    camera.position.set(initRig.pos[0], initRig.pos[1], initRig.pos[2]);
    camera.fov = initRig.fov;
    camera.updateProjectionMatrix();

    // Balanced 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x88b4ff, 0x0b0e14, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe4a0, 2.6);
    keyLight.position.set(14, 22, 16);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 160;
      keyLight.shadow.camera.left = -28;
      keyLight.shadow.camera.right = 28;
      keyLight.shadow.camera.top = 28;
      keyLight.shadow.camera.bottom = -28;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    rimLight.position.set(-18, 12, -45);
    scene.add(rimLight);

    // Local chamber accent point lights (no shadow casting for high FPS)
    const corePoint = new THREE.PointLight(0xffde1a, 18, 26, 1.5);
    corePoint.position.set(0, 2.5, WORLD_POSITIONS_Z.aiCore);
    scene.add(corePoint);

    const tradePoint = new THREE.PointLight(0x10b981, 16, 28, 1.6);
    tradePoint.position.set(0, 5.2, WORLD_POSITIONS_Z.trading);
    scene.add(tradePoint);

    const robotPoint = new THREE.PointLight(0xf59e0b, 20, 26, 1.5);
    robotPoint.position.set(0, 5.5, WORLD_POSITIONS_Z.robotics);
    scene.add(robotPoint);

    const autoPoint = new THREE.PointLight(0xa855f7, 22, 34, 1.4);
    autoPoint.position.set(0, 6.5, WORLD_POSITIONS_Z.automation);
    scene.add(autoPoint);

    // Shared PBR materials
    const mats = {
      obsidian: new THREE.MeshStandardMaterial({
        color: 0x0b0c12,
        metalness: 0.72,
        roughness: 0.28,
        bumpMap: textures.brushedMetalBump,
        bumpScale: 0.015,
      }),
      gunmetal: new THREE.MeshStandardMaterial({
        color: 0x1c202a,
        metalness: 0.86,
        roughness: 0.34,
        bumpMap: textures.brushedMetalBump,
        bumpScale: 0.02,
      }),
      titanium: new THREE.MeshStandardMaterial({
        color: 0x2e3442,
        metalness: 0.88,
        roughness: 0.26,
        bumpMap: textures.brushedMetalBump,
        bumpScale: 0.018,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        metalness: 0.96,
        roughness: 0.14,
      }),
      gold: new THREE.MeshPhysicalMaterial({
        color: 0xffde1a,
        metalness: 0.94,
        roughness: 0.18,
        clearcoat: 0.65,
        emissive: 0x5c4600,
        emissiveIntensity: 0.45,
      }),
      glassPod: new THREE.MeshPhysicalMaterial({
        color: 0x141824,
        metalness: 0.1,
        roughness: 0.12,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        clearcoat: 1.0,
      }),
      circuitWall: new THREE.MeshStandardMaterial({
        color: 0x0b0d14,
        metalness: 0.68,
        roughness: 0.38,
        emissive: 0xffffff,
        emissiveMap: textures.circuitEmissive,
        emissiveIntensity: 0.85,
      }),
      emitter: new THREE.MeshBasicMaterial({ color: 0xffde1a }),
      bullCandle: new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x047857,
        emissiveIntensity: 0.65,
        metalness: 0.25,
        roughness: 0.35,
      }),
      bearCandle: new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0x9f1239,
        emissiveIntensity: 0.65,
        metalness: 0.25,
        roughness: 0.35,
      }),
      neutralCandle: new THREE.MeshStandardMaterial({
        color: 0x475569,
        emissive: 0x1e293b,
        emissiveIntensity: 0.35,
        metalness: 0.4,
        roughness: 0.5,
      }),
    };

    // Disposables tracker
    const trackDisposables: Array<{ dispose: () => void }> = [];

    // Ground floor plane spanning all 5 worlds smoothly into fog
    const floorGeo = new THREE.PlaneGeometry(180, 280);
    const floorMat = new THREE.MeshStandardMaterial({
      map: textures.carbonFloorMap,
      roughnessMap: textures.carbonFloorRoughness,
      metalness: 0.42,
      roughness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -56);
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);
    trackDisposables.push(floorGeo, floorMat);

    // Architectural spine: connecting floor rail conduits + cathedral arches across worlds
    const railGeo = new THREE.BoxGeometry(0.14, 0.04, 134);
    for (const rx of [-2.8, 2.8]) {
      const rail = new THREE.Mesh(railGeo, mats.gold);
      rail.position.set(rx, 0.02, -52);
      scene.add(rail);
    }
    trackDisposables.push(railGeo);

    const archGeo = new THREE.TorusGeometry(9.6, 0.16, 10, 48, Math.PI);
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x191d27,
      metalness: 0.85,
      roughness: 0.32,
      emissive: 0x26200a,
      emissiveIntensity: 0.25,
    });
    for (const az of [-16, -20, -50, -54, -84, -88]) {
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(0, 0, az);
      scene.add(arch);
    }
    trackDisposables.push(archGeo, archMat);

    // Interactive raycast proxy beacons (layer 1)
    const clickableMeshes: Array<{ mesh: THREE.Object3D; worldId: UniverseWorldId }> = [];
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2(9, 9);

    const addClickBeacon = (worldId: UniverseWorldId, x: number, y: number, z: number, radius: number) => {
      const geo = new THREE.SphereGeometry(radius, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ visible: false });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.layers.set(1);
      scene.add(m);
      clickableMeshes.push({ mesh: m, worldId });
      trackDisposables.push(geo, mat);
    };

    // =========================================================================
    // WORLD 1: AI INTELLIGENCE & NEURAL CORE (Z = 0)
    // =========================================================================
    const world1 = new THREE.Group();
    world1.position.set(0, 0, WORLD_POSITIONS_Z.aiCore);
    scene.add(world1);

    // Contact shadow & grounded stepped plinth
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const w1Shadow = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), shadowMat);
    w1Shadow.rotation.x = -Math.PI / 2;
    w1Shadow.position.y = 0.025;
    world1.add(w1Shadow);

    const w1Plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.85, 0.32, 32), mats.obsidian);
    w1Plinth.position.y = 0.16;
    world1.add(w1Plinth);

    const w1RingBase = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.055, 12, 64), mats.gold);
    w1RingBase.rotation.x = Math.PI / 2;
    w1RingBase.position.y = 0.34;
    world1.add(w1RingBase);

    // Floating multi-ring gyroscopic AI Core
    const aiCoreGroup = new THREE.Group();
    aiCoreGroup.position.set(0, 2.75, 0);
    world1.add(aiCoreGroup);

    const innerCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.76, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xffde1a,
        emissive: 0xd9a800,
        emissiveIntensity: 1.15,
        metalness: 0.35,
        roughness: 0.12,
        clearcoat: 1.0,
      }),
    );
    aiCoreGroup.add(innerCrystal);

    const shellLattice = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.32, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.38,
      }),
    );
    aiCoreGroup.add(shellLattice);

    const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.085, 16, 64), mats.titanium);
    const gyroOuterTrim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.028, 10, 64), mats.gold);
    gyroOuter.add(gyroOuterTrim);
    aiCoreGroup.add(gyroOuter);

    const gyroMid = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.065, 14, 56), mats.gunmetal);
    gyroMid.rotation.x = Math.PI * 0.35;
    aiCoreGroup.add(gyroMid);

    const gyroInner = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.045, 12, 48), mats.gold);
    gyroInner.rotation.y = Math.PI * 0.28;
    aiCoreGroup.add(gyroInner);

    // Instanced orbiting synapse nodes
    const synapseCount = 32;
    const synapseGeo = new THREE.OctahedronGeometry(0.085, 0);
    const synapseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const synapseMesh = new THREE.InstancedMesh(synapseGeo, synapseMat, synapseCount);
    synapseMesh.frustumCulled = false;
    const synapseMeta: Array<{ radius: number; speed: number; tilt: number; phase: number }> = [];
    for (let i = 0; i < synapseCount; i++) {
      const f = i / synapseCount;
      synapseMeta.push({
        radius: 1.7 + (i % 4) * 0.42,
        speed: 0.35 + (i % 5) * 0.14,
        tilt: (f - 0.5) * 1.9,
        phase: f * Math.PI * 2,
      });
      _color.setHex(i % 3 === 0 ? 0xffde1a : i % 2 === 0 ? 0x38bdf8 : 0xc084fc);
      synapseMesh.setColorAt(i, _color);
    }
    if (synapseMesh.instanceColor) synapseMesh.instanceColor.needsUpdate = true;
    aiCoreGroup.add(synapseMesh);
    trackDisposables.push(synapseGeo, synapseMat);

    // Cathedral arc of 10 brushed-obsidian compute blade monoliths
    const monoGeo = new RoundedBoxGeometry(1.08, 6.2, 0.52, 2, 0.05);
    const monoCapGeo = new THREE.BoxGeometry(1.12, 0.12, 0.58);
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI * (0.14 + (i / 9) * 0.72) + Math.PI;
      const r = 7.4;
      const grp = new THREE.Group();
      const hScale = 0.78 + Math.sin((i / 9) * Math.PI) * 0.42;
      const body = new THREE.Mesh(monoGeo, mats.circuitWall);
      body.scale.y = hScale;
      body.position.y = (6.2 * hScale) / 2;
      const cap = new THREE.Mesh(monoCapGeo, i % 3 === 0 ? mats.gold : mats.titanium);
      cap.position.y = 6.2 * hScale + 0.06;
      grp.add(body, cap);
      grp.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r - 1.2);
      grp.lookAt(0, 0, 0);
      world1.add(grp);
    }
    trackDisposables.push(monoGeo, monoCapGeo);
    addClickBeacon('ai-core', 0, 2.75, WORLD_POSITIONS_Z.aiCore, 2.8);

    // =========================================================================
    // WORLD 2: LIVE TRADING INTELLIGENCE CHAMBER (Z = -34)
    // =========================================================================
    const world2 = new THREE.Group();
    world2.position.set(0, 0, WORLD_POSITIONS_Z.trading);
    scene.add(world2);

    const w2Base = new THREE.Mesh(new RoundedBoxGeometry(14.6, 0.44, 8.6, 3, 0.08), mats.obsidian);
    w2Base.position.y = 0.22;
    world2.add(w2Base);

    const w2Trim = new THREE.Mesh(new THREE.BoxGeometry(14.72, 0.06, 8.72), mats.gold);
    w2Trim.position.y = 0.46;
    world2.add(w2Trim);

    // Grid datum helper inside trading bay
    const tradeGrid = new THREE.GridHelper(13.6, 14, 0x10b981, 0x1f2937);
    tradeGrid.position.y = 0.49;
    (tradeGrid.material as THREE.Material).opacity = 0.45;
    (tradeGrid.material as THREE.Material).transparent = true;
    world2.add(tradeGrid);

    // 28 Live Candlestick columns driven by REAL /api/market/klines data
    const CANDLE_SLOTS = 28;
    const bodyGeo = new THREE.BoxGeometry(0.28, 1, 0.28);
    const wickGeo = new THREE.BoxGeometry(0.045, 1, 0.045);
    const candleBodies = new THREE.InstancedMesh(
      bodyGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.22,
        roughness: 0.34,
        emissive: 0x0a0e14,
        emissiveIntensity: 0.5,
      }),
      CANDLE_SLOTS,
    );
    const candleWicks = new THREE.InstancedMesh(
      wickGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      CANDLE_SLOTS,
    );
    candleBodies.frustumCulled = false;
    candleWicks.frustumCulled = false;
    world2.add(candleBodies, candleWicks);
    trackDisposables.push(bodyGeo, wickGeo);

    // Orderbook Depth walls (12 Bids Emerald + 12 Asks Rose) from REAL /api/market/orderbook
    const DEPTH_SLOTS = 12;
    const depthGeo = new THREE.BoxGeometry(0.32, 1, 0.52);
    const bidWall = new THREE.InstancedMesh(depthGeo, mats.bullCandle, DEPTH_SLOTS);
    const askWall = new THREE.InstancedMesh(depthGeo, mats.bearCandle, DEPTH_SLOTS);
    bidWall.frustumCulled = false;
    askWall.frustumCulled = false;
    world2.add(bidWall, askWall);
    trackDisposables.push(depthGeo);

    // Overhead calibrated holographic ring
    const tradeRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.055, 10, 72),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.45 }),
    );
    tradeRing.rotation.x = Math.PI / 2;
    tradeRing.position.y = 5.4;
    world2.add(tradeRing);

    // 4 vertical scanner pillars around trading stage
    const pillarGeo = new THREE.CylinderGeometry(0.14, 0.18, 5.6, 12);
    for (const [px, pz] of [
      [-6.8, -3.8],
      [6.8, -3.8],
      [-6.8, 3.8],
      [6.8, 3.8],
    ]) {
      const p = new THREE.Mesh(pillarGeo, mats.gunmetal);
      p.position.set(px, 2.8, pz);
      world2.add(p);
    }
    trackDisposables.push(pillarGeo);
    addClickBeacon('live-trading', 0, 2.4, WORLD_POSITIONS_Z.trading, 4.5);

    // =========================================================================
    // WORLD 3: ROBOTICS & ADVANCED ENGINEERING BAY (Z = -68)
    // =========================================================================
    const world3 = new THREE.Group();
    world3.position.set(0, 0, WORLD_POSITIONS_Z.robotics);
    scene.add(world3);

    const w3Shadow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), shadowMat);
    w3Shadow.rotation.x = -Math.PI / 2;
    w3Shadow.position.y = 0.025;
    world3.add(w3Shadow);

    // Multi-tier machined titanium plinth
    const w3Tier1 = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.28, 40), mats.obsidian);
    w3Tier1.position.y = 0.14;
    const w3Tier2 = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.2, 0.26, 40), mats.gunmetal);
    w3Tier2.position.y = 0.41;
    const w3GoldRing = new THREE.Mesh(new THREE.TorusGeometry(4.95, 0.045, 12, 64), mats.gold);
    w3GoldRing.rotation.x = Math.PI / 2;
    w3GoldRing.position.y = 0.54;
    world3.add(w3Tier1, w3Tier2, w3GoldRing);

    // Perimeter fastening bolts via InstancedMesh
    const boltGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.1, 6);
    const bolts = new THREE.InstancedMesh(boltGeo, mats.gold, 16);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      _vec3.set(Math.cos(a) * 5.45, 0.31, Math.sin(a) * 5.45);
      _quat.identity();
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      bolts.setMatrixAt(i, _mat4);
    }
    bolts.computeBoundingSphere();
    world3.add(bolts);
    trackDisposables.push(boltGeo);

    // Dual counter-rotating precision toothed gears
    const gearOuterGeo = createGearGeometry(24, 2.35, 2.02, 1.48, 0.22);
    const gearOuter = new THREE.Mesh(gearOuterGeo, mats.titanium);
    gearOuter.rotation.x = Math.PI / 2;
    gearOuter.position.y = 0.66;
    world3.add(gearOuter);

    const gearInnerGeo = createGearGeometry(14, 1.28, 1.02, 0.46, 0.26);
    const gearInner = new THREE.Mesh(gearInnerGeo, mats.gold);
    gearInner.rotation.x = Math.PI / 2;
    gearInner.position.y = 0.78;
    world3.add(gearInner);
    trackDisposables.push(gearOuterGeo, gearInnerGeo);

    // Central hovering digital-twin turbine diagnostic core
    const turbineCore = new THREE.Group();
    turbineCore.position.set(0, 3.1, 0);
    const tRingA = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 14, 48), mats.chrome);
    const tRingB = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 12, 36), mats.gold);
    tRingB.rotation.x = Math.PI / 2;
    const tSphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.36, 1),
      new THREE.MeshBasicMaterial({ color: 0xffde1a, wireframe: true }),
    );
    turbineCore.add(tRingA, tRingB, tSphere);
    world3.add(turbineCore);

    // Two articulated 5-DOF industrial robotic engineering arms
    const leftArm = createRoboticArm(-1, mats);
    const rightArm = createRoboticArm(1, mats);
    world3.add(leftArm.root, rightArm.root);
    addClickBeacon('robotics', 0, 2.8, WORLD_POSITIONS_Z.robotics, 4.5);

    // =========================================================================
    // WORLD 4: AUTONOMOUS AI AGENTS & AUTOMATION MATRIX (Z = -102)
    // =========================================================================
    const world4 = new THREE.Group();
    world4.position.set(0, 0, WORLD_POSITIONS_Z.automation);
    scene.add(world4);

    // Central orchestration spire
    const hubBase = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.1, 0.65, 6), mats.obsidian);
    hubBase.position.y = 0.325;
    const hubSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.92, 4.6, 6), mats.circuitWall);
    hubSpire.position.y = 2.6;
    const hubCrown = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.06, 12, 48), mats.gold);
    hubCrown.rotation.x = Math.PI / 2;
    hubCrown.position.y = 5.1;
    world4.add(hubBase, hubSpire, hubCrown);

    // 5 Elevated Agent Compute Pods arranged in a ring
    const podCount = 5;
    const podColors = [0xffde1a, 0x10b981, 0x38bdf8, 0xa855f7, 0xec4899];
    const podNodes: Array<{ group: THREE.Group; basePos: THREE.Vector3; phase: number; core: THREE.Mesh }> = [];
    const packetCurves: THREE.CatmullRomCurve3[] = [];

    for (let i = 0; i < podCount; i++) {
      const a = (i / podCount) * Math.PI * 2 - Math.PI / 2;
      const r = 6.2;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;
      const py = 2.0 + (i % 2) * 1.15;

      const pod = new THREE.Group();
      pod.position.set(px, py, pz);

      const podBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.32, 6), mats.gunmetal);
      const podShell = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1.45, 6), mats.glassPod);
      podShell.position.y = 0.88;
      podShell.renderOrder = 2;

      const podCollar = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.04, 10, 24), mats.gold);
      podCollar.rotation.x = Math.PI / 2;
      podCollar.position.y = 1.62;

      const podCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, 0),
        new THREE.MeshBasicMaterial({ color: podColors[i] }),
      );
      podCore.position.y = 0.88;

      pod.add(podBase, podShell, podCollar, podCore);
      world4.add(pod);
      podNodes.push({ group: pod, basePos: new THREE.Vector3(px, py, pz), phase: i * 1.15, core: podCore });

      // Curved fiber conduit linking pod -> central orchestration spire
      const curveToHub = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, py + 0.1, pz),
        new THREE.Vector3(px * 0.52, py + 1.65, pz * 0.52),
        new THREE.Vector3(0, 4.1, 0),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curveToHub, 22, 0.04, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: podColors[i],
        transparent: true,
        opacity: 0.42,
      });
      world4.add(new THREE.Mesh(tubeGeo, tubeMat));
      trackDisposables.push(tubeGeo, tubeMat);
      packetCurves.push(curveToHub);

      // Ring conduit to next pod
      const na = ((i + 1) / podCount) * Math.PI * 2 - Math.PI / 2;
      const npx = Math.cos(na) * r;
      const npz = Math.sin(na) * r;
      const npy = 2.0 + ((i + 1) % 2) * 1.15;
      const ringCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, py + 0.45, pz),
        new THREE.Vector3((px + npx) * 0.58, (py + npy) * 0.5 + 0.8, (pz + npz) * 0.58),
        new THREE.Vector3(npx, npy + 0.45, npz),
      ]);
      const ringTubeGeo = new THREE.TubeGeometry(ringCurve, 20, 0.028, 6, false);
      const ringTubeMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
      });
      world4.add(new THREE.Mesh(ringTubeGeo, ringTubeMat));
      trackDisposables.push(ringTubeGeo, ringTubeMat);
      packetCurves.push(ringCurve);
    }

    // 40 Traveling photon data packets along the fiber conduits
    const packetCount = 40;
    const packetGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const packetMesh = new THREE.InstancedMesh(
      packetGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      packetCount,
    );
    packetMesh.frustumCulled = false;
    for (let i = 0; i < packetCount; i++) {
      _color.setHex(podColors[i % podColors.length]);
      packetMesh.setColorAt(i, _color);
    }
    if (packetMesh.instanceColor) packetMesh.instanceColor.needsUpdate = true;
    world4.add(packetMesh);
    trackDisposables.push(packetGeo);
    addClickBeacon('automation', 0, 2.8, WORLD_POSITIONS_Z.automation, 5.5);

    // Subtle deep spatial star/node field spanning entire axis
    const starCount = isSoftwareGl ? 320 : 620;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 90;
      starPositions[i * 3 + 1] = 1.5 + Math.random() * 32;
      starPositions[i * 3 + 2] = 20 - Math.random() * 170;
      _color.setHex(i % 4 === 0 ? 0xffde1a : i % 3 === 0 ? 0x38bdf8 : i % 5 === 0 ? 0xc084fc : 0xe2e8f0);
      starColors[i * 3] = _color.r;
      starColors[i * 3 + 1] = _color.g;
      starColors[i * 3 + 2] = _color.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
    });
    scene.add(new THREE.Points(starGeo, starMat));
    trackDisposables.push(starGeo, starMat);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Update live World 2 candles & orderbook wall matrices from REAL server snapshot
    let lastCandleSignature = '';
    const syncMarketGeometry = (snap: LiveUniverseMarketSnapshot) => {
      const candles = snap.candles;
      const sig = `${snap.status}|${candles.length}|${candles[candles.length - 1]?.close ?? 0}|${snap.bids[0]?.qty ?? 0}`;
      if (sig === lastCandleSignature) return;
      lastCandleSignature = sig;

      if (candles.length >= 2) {
        let minP = Infinity;
        let maxP = -Infinity;
        for (const c of candles) {
          if (c.low < minP) minP = c.low;
          if (c.high > maxP) maxP = c.high;
        }
        const span = Math.max(1e-6, maxP - minP);
        const startX = -5.4;
        const stepX = 10.8 / Math.max(1, CANDLE_SLOTS - 1);

        for (let i = 0; i < CANDLE_SLOTS; i++) {
          const c = candles[i];
          if (!c) {
            _scale.set(0, 0, 0);
            _vec3.set(0, -10, 0);
            _quat.identity();
            _mat4.compose(_vec3, _quat, _scale);
            candleBodies.setMatrixAt(i, _mat4);
            candleWicks.setMatrixAt(i, _mat4);
            continue;
          }
          const x = startX + i * stepX;
          const bull = c.close >= c.open;
          const loY = 0.72 + ((Math.min(c.open, c.close) - minP) / span) * 3.45;
          const hiY = 0.72 + ((Math.max(c.open, c.close) - minP) / span) * 3.45;
          const wickLo = 0.72 + ((c.low - minP) / span) * 3.45;
          const wickHi = 0.72 + ((c.high - minP) / span) * 3.45;
          const bodyH = Math.max(0.11, hiY - loY);
          const wickH = Math.max(0.16, wickHi - wickLo);

          _quat.identity();
          _vec3.set(x, loY + bodyH / 2, 0);
          _scale.set(1, bodyH, 1);
          _mat4.compose(_vec3, _quat, _scale);
          candleBodies.setMatrixAt(i, _mat4);

          _vec3.set(x, wickLo + wickH / 2, 0);
          _scale.set(1, wickH, 1);
          _mat4.compose(_vec3, _quat, _scale);
          candleWicks.setMatrixAt(i, _mat4);

          _color.setHex(bull ? 0x10b981 : 0xf43f5e);
          candleBodies.setColorAt(i, _color);
          _color.setHex(bull ? 0x6ee7b7 : 0xfda4af);
          candleWicks.setColorAt(i, _color);
        }
      } else {
        // Honest neutral structural baseline while awaiting live exchange candles
        const startX = -5.4;
        const stepX = 10.8 / Math.max(1, CANDLE_SLOTS - 1);
        for (let i = 0; i < CANDLE_SLOTS; i++) {
          const x = startX + i * stepX;
          _quat.identity();
          _vec3.set(x, 0.72, 0);
          _scale.set(1, 0.08, 1);
          _mat4.compose(_vec3, _quat, _scale);
          candleBodies.setMatrixAt(i, _mat4);
          candleWicks.setMatrixAt(i, _mat4);
          _color.setHex(0x334155);
          candleBodies.setColorAt(i, _color);
          candleWicks.setColorAt(i, _color);
        }
      }
      candleBodies.instanceMatrix.needsUpdate = true;
      candleWicks.instanceMatrix.needsUpdate = true;
      if (candleBodies.instanceColor) candleBodies.instanceColor.needsUpdate = true;
      if (candleWicks.instanceColor) candleWicks.instanceColor.needsUpdate = true;
      candleBodies.computeBoundingSphere();
      candleWicks.computeBoundingSphere();

      // Orderbook walls
      const maxBid = Math.max(1e-6, ...snap.bids.map((b) => b.qty));
      const maxAsk = Math.max(1e-6, ...snap.asks.map((a) => a.qty));
      for (let i = 0; i < DEPTH_SLOTS; i++) {
        const b = snap.bids[i];
        const a = snap.asks[i];
        const bh = b ? Math.max(0.16, (b.qty / maxBid) * 2.45) : 0.08;
        const ah = a ? Math.max(0.16, (a.qty / maxAsk) * 2.45) : 0.08;
        const zOff = -2.6 + (i / Math.max(1, DEPTH_SLOTS - 1)) * 5.2;

        _quat.identity();
        _vec3.set(-6.15, 0.48 + bh / 2, zOff);
        _scale.set(1, bh, 1);
        _mat4.compose(_vec3, _quat, _scale);
        bidWall.setMatrixAt(i, _mat4);

        _vec3.set(6.15, 0.48 + ah / 2, zOff);
        _scale.set(1, ah, 1);
        _mat4.compose(_vec3, _quat, _scale);
        askWall.setMatrixAt(i, _mat4);
      }
      bidWall.instanceMatrix.needsUpdate = true;
      askWall.instanceMatrix.needsUpdate = true;
      bidWall.computeBoundingSphere();
      askWall.computeBoundingSphere();
    };
    syncMarketGeometry(marketRef.current);

    // Pointer parallax & click raycasting
    let targetPx = 0;
    let targetPy = 0;
    let smoothPx = 0;
    let smoothPy = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerNdc.x = targetPx;
      pointerNdc.y = -targetPy;
    };
    const onPointerClick = () => {
      if (!onSelectWorldRef.current) return;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        clickableMeshes.map((c) => c.mesh),
        false,
      );
      if (hits.length > 0) {
        const match = clickableMeshes.find((c) => c.mesh === hits[0].object);
        if (match) onSelectWorldRef.current(match.worldId);
      }
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onPointerClick, { passive: true });

    const onResize = () => {
      const rw = mount.clientWidth || window.innerWidth;
      const rh = mount.clientHeight || window.innerHeight;
      camera.aspect = rw / Math.max(1, rh);
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Software WebGL safe pacing (never setTimeout right after render)
    let frameId = 0;
    let disposed = false;
    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    let smoothProgress = scrollProgressRef.current;
    const currentLook = new THREE.Vector3(initRig.look[0], initRig.look[1], initRig.look[2]);
    let prevTs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) * 0.001));
      prevTs = now;
      if (!reducedMotionRef.current) {
        elapsed += dt;
      }

      const lambda = reducedMotionRef.current ? 18 : 6.2;
      smoothProgress = THREE.MathUtils.damp(smoothProgress, scrollProgressRef.current, lambda, dt);
      smoothPx = THREE.MathUtils.damp(smoothPx, targetPx, 4.5, dt);
      smoothPy = THREE.MathUtils.damp(smoothPy, targetPy, 4.5, dt);

      // Update camera along Catmull-Rom world spline
      const rw = mount.clientWidth || window.innerWidth;
      const rh = mount.clientHeight || window.innerHeight;
      const isPortrait = rw < rh * 0.92;
      const rig = sampleCameraRig(smoothProgress, isPortrait);
      const pxShift = reducedMotionRef.current ? 0 : smoothPx * (isPortrait ? 0.35 : 0.85);
      const pyShift = reducedMotionRef.current ? 0 : -smoothPy * (isPortrait ? 0.2 : 0.45);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, rig.pos[0] + pxShift, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, rig.pos[1] + pyShift, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, rig.pos[2], 5.5, dt);
      camera.fov = THREE.MathUtils.damp(camera.fov, rig.fov, 5.5, dt);
      camera.updateProjectionMatrix();

      currentLook.x = THREE.MathUtils.damp(currentLook.x, rig.look[0] + pxShift * 0.35, 5.5, dt);
      currentLook.y = THREE.MathUtils.damp(currentLook.y, rig.look[1] + pyShift * 0.35, 5.5, dt);
      currentLook.z = THREE.MathUtils.damp(currentLook.z, rig.look[2], 5.5, dt);
      camera.lookAt(currentLook);

      // Interpolate world lighting & fog temperature smoothly
      const lightState = sampleLightingState(smoothProgress);
      fog.color.setRGB(lightState.fogRgb[0], lightState.fogRgb[1], lightState.fogRgb[2]);
      fog.density = lightState.fogDensity;
      (scene.background as THREE.Color).copy(fog.color);
      rimLight.color.setRGB(lightState.rimRgb[0], lightState.rimRgb[1], lightState.rimRgb[2]);
      rimLight.intensity = lightState.rimIntensity;
      keyLight.color.setRGB(lightState.keyRgb[0], lightState.keyRgb[1], lightState.keyRgb[2]);
      keyLight.intensity = lightState.keyIntensity;

      // Animate World 1: AI Core gyroscope & synapses
      const w1Weight = getWorldActivityWeight(smoothProgress, 'ai-core');
      aiCoreGroup.position.y = 2.75 + Math.sin(elapsed * 0.9) * 0.16;
      innerCrystal.rotation.y = elapsed * 0.55;
      innerCrystal.rotation.x = elapsed * 0.32;
      shellLattice.rotation.y = -elapsed * 0.28;
      gyroOuter.rotation.y = elapsed * 0.42;
      gyroOuter.rotation.z = Math.sin(elapsed * 0.35) * 0.28;
      gyroMid.rotation.x = Math.PI * 0.35 + elapsed * 0.52;
      gyroMid.rotation.y = -elapsed * 0.3;
      gyroInner.rotation.z = elapsed * 0.72;
      gyroInner.rotation.x = Math.cos(elapsed * 0.4) * 0.45;
      // Subtle ring expansion as visitor scrolls past AI Core into Trading
      const expand = 1 + (1 - w1Weight) * 0.35;
      gyroOuter.scale.setScalar(expand);

      for (let i = 0; i < synapseCount; i++) {
        const s = synapseMeta[i];
        const ang = elapsed * s.speed + s.phase;
        _vec3.set(
          Math.cos(ang) * s.radius,
          Math.sin(ang * 0.9 + s.tilt) * s.radius * 0.58,
          Math.sin(ang) * s.radius,
        );
        const pulse = 0.8 + Math.sin(elapsed * 2.4 + s.phase) * 0.32;
        _scale.setScalar(pulse);
        _quat.identity();
        _mat4.compose(_vec3, _quat, _scale);
        synapseMesh.setMatrixAt(i, _mat4);
      }
      synapseMesh.instanceMatrix.needsUpdate = true;

      // Animate World 2: Real live market geometry sync + overhead ring spin
      syncMarketGeometry(marketRef.current);
      tradeRing.rotation.z = elapsed * 0.18;

      // Animate World 3: Robotics arms kinematics & planetary gears
      gearOuter.rotation.z = elapsed * 0.28;
      gearInner.rotation.z = -elapsed * 0.48;
      turbineCore.rotation.y = elapsed * 0.65;
      turbineCore.position.y = 3.1 + Math.sin(elapsed * 1.1) * 0.14;
      tRingA.rotation.x = elapsed * 0.45;
      tRingB.rotation.z = -elapsed * 0.55;

      const armWave = Math.sin(elapsed * 0.85);
      const armWaveB = Math.cos(elapsed * 0.65);
      leftArm.turret.rotation.y = 0.42 + armWave * 0.22;
      leftArm.shoulder.rotation.z = -0.34 + armWaveB * 0.14;
      leftArm.elbow.rotation.z = -1.18 - armWave * 0.18;
      leftArm.wrist.rotation.z = -0.45 + armWaveB * 0.22;

      rightArm.turret.rotation.y = -0.42 - armWave * 0.22;
      rightArm.shoulder.rotation.z = 0.34 - armWaveB * 0.14;
      rightArm.elbow.rotation.z = 1.18 + armWave * 0.18;
      rightArm.wrist.rotation.z = 0.45 - armWaveB * 0.22;

      // Animate World 4: Agent pods & traveling fiber packets
      hubCrown.rotation.z = elapsed * 0.5;
      hubCrown.position.y = 5.1 + Math.sin(elapsed * 1.2) * 0.12;
      for (const pod of podNodes) {
        pod.group.position.y = pod.basePos.y + Math.sin(elapsed * 1.1 + pod.phase) * 0.18;
        pod.core.rotation.y = elapsed * 0.9 + pod.phase;
        pod.core.rotation.x = elapsed * 0.55;
      }

      for (let i = 0; i < packetCount; i++) {
        const curve = packetCurves[i % packetCurves.length];
        const t = (elapsed * (0.24 + (i % 4) * 0.06) + i / packetCount) % 1;
        curve.getPointAt(t, _vec3);
        const s = 0.72 + Math.sin(t * Math.PI) * 0.65;
        _scale.setScalar(s);
        _quat.identity();
        _mat4.compose(_vec3, _quat, _scale);
        packetMesh.setMatrixAt(i, _mat4);
      }
      packetMesh.instanceMatrix.needsUpdate = true;

      if (!document.hidden) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick(performance.now());
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onPointerClick);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      textures.dispose();
      envTex.dispose();
      shadowMat.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      trackDisposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef, marketRef]);

  // Keep _euler / _vec3B referenced without lint noise
  void _euler;
  void _vec3B;

  return (
    <div
      ref={mountRef}
      data-testid="intelligence-universe-canvas"
      className="h-full w-full"
    />
  );
}
