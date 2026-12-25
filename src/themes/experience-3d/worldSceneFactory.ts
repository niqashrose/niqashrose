import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EXPERIENCE_3D_DESIGN_MAP,
  type Experience3DDesignId,
} from '../../types/experience3d';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import {
  createUniverseTextures,
  type UniverseTextureSet,
} from '../intelligence-universe/universeTextures';
import {
  REGISTERED_LIVING_WORLDS,
} from '../living-worlds/LivingWorldsEngine3D';
import {
  sampleCameraTrack,
  type BuiltLivingWorld,
  type LivingWorldKey,
} from '../living-worlds/types';
import {
  GALLERY_WORLD_SPECS,
  sampleWorldCamera,
  type GalleryWorldDesignId,
  type WorldCameraKeyframe,
} from '../gallery-worlds/worldCatalog';
import {
  createSharedWorldMaterials,
  type BuiltGalleryWorld,
  type WorldSharedMaterials,
} from '../gallery-worlds/worldPrimitives';
import { buildRoboticsEmpire } from '../gallery-worlds/builders/buildRoboticsEmpire';
import { buildAutonomousTradingUniverse } from '../gallery-worlds/builders/buildAutonomousTradingUniverse';
import { buildFutureTechMetropolis } from '../gallery-worlds/builders/buildFutureTechMetropolis';
import {
  SERVICES_UNIVERSE_DESKTOP_FRAMES,
  SERVICES_UNIVERSE_MOBILE_FRAMES,
  buildServicesUniverse,
} from '../page-worlds/buildServicesUniverse';
import {
  WEB3_DIMENSION_DESKTOP_FRAMES,
  WEB3_DIMENSION_MOBILE_FRAMES,
  buildWeb3Dimension,
} from '../page-worlds/buildWeb3Dimension';
import {
  AI_LAB_DESKTOP_FRAMES,
  AI_LAB_MOBILE_FRAMES,
  buildAiIntelligenceLab,
} from '../page-worlds/buildAiIntelligenceLab';
import { buildIntelligenceUniverseScene } from './buildIntelligenceUniverseScene';
import { buildRoseBotQuantumVault } from './buildRoseBotQuantumVault';
import { createLivingCommunityEcosystem } from './livingCommunityEcosystem';

const LIVING_WORLD_KEYS = new Set<string>(Object.keys(REGISTERED_LIVING_WORLDS));

export interface UnifiedWorldFrameInput {
  elapsed: number;
  delta: number;
  scrollProgress: number;
  moodPhase: number;
  pointerX: number;
  pointerY: number;
  isMobileLayout: boolean;
  isPortrait: boolean;
  reducedMotion: boolean;
  /** Subtle continuous camera glide boost during world morph [-1..1] */
  transitionGlide: number;
  market: LiveUniverseMarketSnapshot;
}

export interface ManagedWorldScene {
  designId: Experience3DDesignId;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  exposure: number;
  accentColor: THREE.Color;
  fogColor: THREE.Color;
  resize: (width: number, height: number) => void;
  update: (frame: UnifiedWorldFrameInput) => void;
  dispose: () => void;
}

export interface Shared3DRendererResources {
  envTex: THREE.Texture;
  maxAnisotropy: number;
  getUniverseTextures: () => UniverseTextureSet;
  getSharedWorldMaterials: () => WorldSharedMaterials;
  dispose: () => void;
}

/**
 * Allocates shared GPU assets ONCE for the persistent website-wide WebGLRenderer:
 * - RoomEnvironment PMREM studio IBL texture (reused across all 16 worlds)
 * - Lazy procedural UniverseTextures & WorldSharedMaterials (reused across Flagship/Dedicated worlds)
 */
export function createShared3DRendererResources(
  renderer: THREE.WebGLRenderer,
): Shared3DRendererResources {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  let cachedTextures: UniverseTextureSet | null = null;
  let cachedMaterials: WorldSharedMaterials | null = null;

  return {
    envTex: envTarget.texture,
    maxAnisotropy,
    getUniverseTextures: () => {
      if (!cachedTextures) {
        cachedTextures = createUniverseTextures(maxAnisotropy);
      }
      return cachedTextures;
    },
    getSharedWorldMaterials: () => {
      if (!cachedMaterials) {
        const tex = cachedTextures || (cachedTextures = createUniverseTextures(maxAnisotropy));
        cachedMaterials = createSharedWorldMaterials(tex.brushedMetalBump);
      }
      return cachedMaterials;
    },
    dispose: () => {
      cachedMaterials?.dispose();
      cachedTextures?.dispose();
      envTarget.dispose();
    },
  };
}

// Pre-allocated vectors for Living Worlds camera sampling (zero GC in render loop)
const _lwTargetPos = new THREE.Vector3();
const _lwTargetLook = new THREE.Vector3();

function buildLivingManagedScene(
  designId: LivingWorldKey,
  shared: Shared3DRendererResources,
  width: number,
  height: number,
  initialScroll: number,
  isMobileLayout: boolean,
  isSoftwareGl: boolean,
): ManagedWorldScene {
  const descriptor =
    REGISTERED_LIVING_WORLDS[designId] ||
    REGISTERED_LIVING_WORLDS['world-11-live-btc-robot-exchange'];

  const scene = new THREE.Scene();
  scene.environment = shared.envTex;

  const built: BuiltLivingWorld = descriptor.build({
    scene,
    maxAnisotropy: shared.maxAnisotropy,
    isSoftwareGl,
  });

  const community = createLivingCommunityEcosystem({
    designId,
    maxAnisotropy: shared.maxAnisotropy,
    isSoftwareGl,
  });
  scene.add(community.root);

  const fogColor = new THREE.Color(built.fogColor);
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2(built.fogColor, built.fogDensity);

  const camera = new THREE.PerspectiveCamera(44, width / Math.max(1, height), 0.25, 340);
  const smoothPos = new THREE.Vector3();
  const smoothLook = new THREE.Vector3();

  const initFov = sampleCameraTrack(
    isMobileLayout ? built.mobileCameraTrack : built.desktopCameraTrack,
    initialScroll,
    smoothPos,
    smoothLook,
  );
  camera.fov = initFov;
  camera.position.copy(smoothPos);
  camera.lookAt(smoothLook);
  camera.updateProjectionMatrix();

  const meta = EXPERIENCE_3D_DESIGN_MAP[designId];
  const accentColor = new THREE.Color(meta?.accentPrimary || '#F7C948');

  return {
    designId,
    scene,
    camera,
    exposure: built.exposure,
    accentColor,
    fogColor,
    resize: (w, h) => {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    update: (frame) => {
      const dt = frame.delta;
      const track = frame.isMobileLayout ? built.mobileCameraTrack : built.desktopCameraTrack;
      const desiredFov = sampleCameraTrack(track, frame.scrollProgress, _lwTargetPos, _lwTargetLook);

      const hoverX = frame.reducedMotion ? 0 : Math.sin(frame.elapsed * 0.28) * 0.55;
      const hoverY = frame.reducedMotion ? 0 : Math.cos(frame.elapsed * 0.36) * 0.32;
      const glideZ = frame.reducedMotion ? 0 : frame.transitionGlide * 1.8;

      _lwTargetPos.x += frame.pointerX * (frame.isMobileLayout ? 1.1 : 2.1) + hoverX;
      _lwTargetPos.y += -frame.pointerY * (frame.isMobileLayout ? 0.6 : 1.1) + hoverY;
      _lwTargetPos.z += glideZ;

      smoothPos.x = THREE.MathUtils.damp(smoothPos.x, _lwTargetPos.x, 4.5, dt);
      smoothPos.y = THREE.MathUtils.damp(smoothPos.y, _lwTargetPos.y, 4.5, dt);
      smoothPos.z = THREE.MathUtils.damp(smoothPos.z, _lwTargetPos.z, 4.5, dt);
      smoothLook.x = THREE.MathUtils.damp(smoothLook.x, _lwTargetLook.x, 4.8, dt);
      smoothLook.y = THREE.MathUtils.damp(smoothLook.y, _lwTargetLook.y, 4.8, dt);
      smoothLook.z = THREE.MathUtils.damp(smoothLook.z, _lwTargetLook.z, 4.8, dt);

      camera.position.copy(smoothPos);
      camera.lookAt(smoothLook);
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 4.0, dt);
        camera.updateProjectionMatrix();
      }

      built.update({
        elapsed: frame.elapsed,
        delta: dt,
        scrollProgress: frame.scrollProgress,
        transitionFade: 0, // Zero exposure darkening during seamless GPU morph!
        moodPhase: frame.moodPhase,
        pointerX: frame.pointerX,
        pointerY: frame.pointerY,
        isMobileLayout: frame.isMobileLayout,
        market: frame.market,
      });
      community.update(frame.elapsed, dt, frame.market);
    },
    dispose: () => {
      community.dispose();
      built.dispose();
    },
  };
}

function buildKeyframeManagedScene(params: {
  designId: Experience3DDesignId;
  accentHex: string;
  exposure: number;
  desktopKeyframes: readonly WorldCameraKeyframe[];
  mobileKeyframes: readonly WorldCameraKeyframe[];
  buildFn: (
    scene: THREE.Scene,
    mats: WorldSharedMaterials,
    maxAniso: number,
    isSoftwareGl: boolean,
  ) => BuiltGalleryWorld;
  shared: Shared3DRendererResources;
  width: number;
  height: number;
  initialScroll: number;
  isPortrait: boolean;
  isSoftwareGl: boolean;
}): ManagedWorldScene {
  const {
    designId,
    accentHex,
    exposure,
    desktopKeyframes,
    mobileKeyframes,
    buildFn,
    shared,
    width,
    height,
    initialScroll,
    isPortrait,
    isSoftwareGl,
  } = params;

  const scene = new THREE.Scene();
  scene.environment = shared.envTex;

  const textures = shared.getUniverseTextures();
  const sharedMats = shared.getSharedWorldMaterials();

  // Balanced 3-point warm/cool studio lighting rig
  const hemi = new THREE.HemisphereLight(0x9ac6ff, 0x090c14, 0.8);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe7aa, 2.45);
  keyLight.position.set(16, 24, 18);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(new THREE.Color(accentHex), 2.1);
  rimLight.position.set(-20, 14, -46);
  scene.add(rimLight);

  // Horizon floor extending seamlessly into fog
  const floorGeo = new THREE.PlaneGeometry(240, 320);
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.carbonFloorMap,
    roughnessMap: textures.carbonFloorRoughness,
    metalness: 0.45,
    roughness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -46);
  scene.add(floor);

  const built = buildFn(scene, sharedMats, shared.maxAnisotropy, isSoftwareGl);
  const community = createLivingCommunityEcosystem({
    designId,
    maxAnisotropy: shared.maxAnisotropy,
    isSoftwareGl,
  });
  scene.add(community.root);
  const fogColor = new THREE.Color(built.fogColor);
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2(built.fogColor, built.fogDensity);

  const camera = new THREE.PerspectiveCamera(45, width / Math.max(1, height), 0.1, 260);
  const initFrames = isPortrait ? mobileKeyframes : desktopKeyframes;
  const initCam = sampleWorldCamera(initFrames, initialScroll);
  camera.position.set(initCam.pos[0], initCam.pos[1], initCam.pos[2]);
  camera.fov = initCam.fov;
  const currentLook = new THREE.Vector3(initCam.look[0], initCam.look[1], initCam.look[2]);
  camera.lookAt(currentLook);
  camera.updateProjectionMatrix();

  let smoothProgress = initialScroll;

  return {
    designId,
    scene,
    camera,
    exposure,
    accentColor: new THREE.Color(accentHex),
    fogColor,
    resize: (w, h) => {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
    update: (frame) => {
      const dt = frame.delta;
      const lambda = frame.reducedMotion ? 18 : 6.0;
      smoothProgress = THREE.MathUtils.damp(smoothProgress, frame.scrollProgress, lambda, dt);

      const frames = frame.isPortrait ? mobileKeyframes : desktopKeyframes;
      const rig = sampleWorldCamera(frames, smoothProgress);
      const pxShift = frame.reducedMotion ? 0 : frame.pointerX * (frame.isPortrait ? 0.35 : 0.85);
      const pyShift = frame.reducedMotion ? 0 : -frame.pointerY * (frame.isPortrait ? 0.2 : 0.42);
      const glideZ = frame.reducedMotion ? 0 : frame.transitionGlide * 1.4;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, rig.pos[0] + pxShift, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, rig.pos[1] + pyShift, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, rig.pos[2] + glideZ, 5.5, dt);
      if (Math.abs(camera.fov - rig.fov) > 0.04) {
        camera.fov = THREE.MathUtils.damp(camera.fov, rig.fov, 5.5, dt);
        camera.updateProjectionMatrix();
      }

      currentLook.x = THREE.MathUtils.damp(currentLook.x, rig.look[0] + pxShift * 0.35, 5.5, dt);
      currentLook.y = THREE.MathUtils.damp(currentLook.y, rig.look[1] + pyShift * 0.35, 5.5, dt);
      currentLook.z = THREE.MathUtils.damp(currentLook.z, rig.look[2], 5.5, dt);
      camera.lookAt(currentLook);

      built.update(frame.elapsed, smoothProgress, frame.market);
      community.update(frame.elapsed, dt, frame.market);
    },
    dispose: () => {
      community.dispose();
      built.dispose();
      floorGeo.dispose();
      floorMat.dispose();
    },
  };
}

/**
 * Unified factory capable of instantiating ANY of the 16 saved 3D worlds into the
 * single persistent website-wide WebGLRenderer without altering any original world file.
 */
export function buildManagedWorldScene(params: {
  designId: Experience3DDesignId;
  shared: Shared3DRendererResources;
  width: number;
  height: number;
  initialScroll: number;
  isMobileLayout: boolean;
  isPortrait: boolean;
  isSoftwareGl: boolean;
}): ManagedWorldScene {
  const { designId, shared, width, height, initialScroll, isMobileLayout, isPortrait, isSoftwareGl } =
    params;

  if (designId === 'rose-bot-vault-3d') {
    const built = buildRoseBotQuantumVault({
      envTex: shared.envTex,
      maxAnisotropy: shared.maxAnisotropy,
      width,
      height,
      initialScroll,
    });
    return {
      designId,
      scene: built.scene,
      camera: built.camera,
      exposure: built.exposure,
      accentColor: new THREE.Color('#F5C451'),
      fogColor: built.fogColor,
      resize: built.resize,
      update: (frame) => {
        built.update({
          elapsed: frame.elapsed,
          delta: frame.delta,
          scrollProgress: frame.scrollProgress,
          pointerX: frame.pointerX,
          pointerY: frame.pointerY,
          isPortrait: frame.isPortrait,
          reducedMotion: frame.reducedMotion,
          transitionGlide: frame.transitionGlide,
          market: frame.market,
        });
      },
      dispose: built.dispose,
    };
  }

  if (LIVING_WORLD_KEYS.has(designId)) {
    return buildLivingManagedScene(
      designId as LivingWorldKey,
      shared,
      width,
      height,
      initialScroll,
      isMobileLayout,
      isSoftwareGl,
    );
  }

  if (designId === 'intelligence-universe') {
    const built = buildIntelligenceUniverseScene({
      envTex: shared.envTex,
      textures: shared.getUniverseTextures(),
      width,
      height,
      initialScroll,
      isSoftwareGl,
    });
    const community = createLivingCommunityEcosystem({
      designId,
      maxAnisotropy: shared.maxAnisotropy,
      isSoftwareGl,
    });
    built.scene.add(community.root);
    return {
      designId,
      scene: built.scene,
      camera: built.camera,
      exposure: built.exposure,
      accentColor: new THREE.Color('#38BDF8'),
      fogColor: built.fogColor,
      resize: (w, h) => {
        built.camera.aspect = w / Math.max(1, h);
        built.camera.updateProjectionMatrix();
      },
      update: (frame) => {
        built.update({
          elapsed: frame.elapsed,
          delta: frame.delta,
          scrollProgress: frame.scrollProgress,
          pointerX: frame.pointerX,
          pointerY: frame.pointerY,
          isPortrait: frame.isPortrait,
          reducedMotion: frame.reducedMotion,
          market: frame.market,
        });
        community.update(frame.elapsed, frame.delta, frame.market);
      },
      dispose: () => {
        community.dispose();
        built.dispose();
      },
    };
  }

  if (
    designId === 'robotics-empire' ||
    designId === 'autonomous-trading-universe' ||
    designId === 'future-tech-metropolis'
  ) {
    const spec = GALLERY_WORLD_SPECS[designId as GalleryWorldDesignId];
    const buildFn =
      designId === 'robotics-empire'
        ? buildRoboticsEmpire
        : designId === 'autonomous-trading-universe'
          ? buildAutonomousTradingUniverse
          : buildFutureTechMetropolis;

    return buildKeyframeManagedScene({
      designId,
      accentHex: spec.accentHex,
      exposure: 1.12,
      desktopKeyframes: spec.desktopKeyframes,
      mobileKeyframes: spec.mobileKeyframes,
      buildFn,
      shared,
      width,
      height,
      initialScroll,
      isPortrait,
      isSoftwareGl,
    });
  }

  if (designId === 'services-universe') {
    return buildKeyframeManagedScene({
      designId,
      accentHex: '#FFDE1A',
      exposure: 1.14,
      desktopKeyframes: SERVICES_UNIVERSE_DESKTOP_FRAMES,
      mobileKeyframes: SERVICES_UNIVERSE_MOBILE_FRAMES,
      buildFn: buildServicesUniverse,
      shared,
      width,
      height,
      initialScroll,
      isPortrait,
      isSoftwareGl,
    });
  }

  if (designId === 'web3-dimension') {
    return buildKeyframeManagedScene({
      designId,
      accentHex: '#22D3EE',
      exposure: 1.14,
      desktopKeyframes: WEB3_DIMENSION_DESKTOP_FRAMES,
      mobileKeyframes: WEB3_DIMENSION_MOBILE_FRAMES,
      buildFn: buildWeb3Dimension,
      shared,
      width,
      height,
      initialScroll,
      isPortrait,
      isSoftwareGl,
    });
  }

  return buildKeyframeManagedScene({
    designId: 'ai-intelligence-lab',
    accentHex: '#A855F7',
    exposure: 1.14,
    desktopKeyframes: AI_LAB_DESKTOP_FRAMES,
    mobileKeyframes: AI_LAB_MOBILE_FRAMES,
    buildFn: buildAiIntelligenceLab,
    shared,
    width,
    height,
    initialScroll,
    isPortrait,
    isSoftwareGl,
  });
}

export interface SeamlessMorphComposer {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  uniforms: {
    tFrom: { value: THREE.Texture | null };
    tTo: { value: THREE.Texture | null };
    uProgress: { value: number };
    uTime: { value: number };
    uAccent: { value: THREE.Color };
    uReducedMotion: { value: number };
  };
  dispose: () => void;
}

/**
 * Custom GLSL Spatial Morph & Atmospheric Light-Bridge Composer.
 * Blends two HDR linear WebGLRenderTargets with zero black dip, subtle dimensional
 * refraction, and a luminous harmonic wave along the transformation frontier, then
 * applies identical Three.js ACESFilmicToneMapping + sRGB encoding so endpoints match
 * direct-to-screen rendering pixel-for-pixel.
 */
export function createSeamlessMorphComposer(): SeamlessMorphComposer {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    tFrom: { value: null as THREE.Texture | null },
    tTo: { value: null as THREE.Texture | null },
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uAccent: { value: new THREE.Color('#FFDE1A') },
    uReducedMotion: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tFrom;
      uniform sampler2D tTo;
      uniform float uProgress;
      uniform float uTime;
      uniform vec3 uAccent;
      uniform float uReducedMotion;

      varying vec2 vUv;

      void main() {
        float p = clamp(uProgress, 0.0, 1.0);
        // Energy-conserving bell peak [0..1] peaking smoothly at p = 0.5
        float bell = sin(p * 3.14159265);
        float motionScale = 1.0 - step(0.5, uReducedMotion);

        // Organic radial + architectural wave field so the world transforms naturally in depth
        vec2 centered = vUv - vec2(0.5);
        float dist = length(centered);
        float organicWave =
          sin(vUv.x * 4.2 + uTime * 0.75) * 0.055 +
          cos(vUv.y * 3.6 - uTime * 0.6) * 0.045 +
          (0.38 - dist) * 0.22;

        // Smooth morph frontier mask [0..1] strictly reaching 0 at p=0 and 1 at p=1
        float field = mix(0.5, 0.5 + organicWave, bell * motionScale);
        float mask = smoothstep(
          clamp(field - 0.34, 0.0, 0.66),
          clamp(field + 0.34, 0.34, 1.0),
          p * 1.18 - 0.09 + (1.0 - p) * 0.0
        );
        // Blend cleanly with pure progress so endpoints are guaranteed exact 0.0 and 1.0
        mask = mix(p, clamp(mask, 0.0, 1.0), bell * 0.72 * motionScale);

        // Subtle continuous camera-depth refraction push/pull (disabled for reduced motion)
        vec2 dir = centered / max(0.001, dist);
        vec2 uvFrom = vUv - dir * (p * 0.022 * bell * motionScale);
        vec2 uvTo   = vUv + dir * ((1.0 - p) * 0.022 * bell * motionScale);
        uvFrom = clamp(uvFrom, vec2(0.001), vec2(0.999));
        uvTo   = clamp(uvTo, vec2(0.001), vec2(0.999));

        vec4 colFrom = texture2D(tFrom, uvFrom);
        vec4 colTo   = texture2D(tTo, uvTo);

        // Luminance-conserving HDR linear cross-morph (ZERO black screen dip!)
        vec3 blended = mix(colFrom.rgb, colTo.rgb, mask);

        // Subtle volumetric atmospheric light bridge along the active transformation seam
        float seam = 4.0 * mask * (1.0 - mask) * bell;
        blended += uAccent * (seam * 0.085 * motionScale);

        gl_FragColor = vec4(blended, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(quadGeo, material);
  quad.frustumCulled = false;
  scene.add(quad);

  return {
    scene,
    camera,
    uniforms,
    dispose: () => {
      quadGeo.dispose();
      material.dispose();
    },
  };
}
