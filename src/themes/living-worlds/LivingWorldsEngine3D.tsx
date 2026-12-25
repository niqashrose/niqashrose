import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import {
  sampleCameraTrack,
  type BuiltLivingWorld,
  type LivingWorldDescriptor,
  type LivingWorldKey,
} from './types';
import { buildWorld03RoboticTradingFloor } from './worlds/world03RoboticTradingFloor';
import { buildWorld04FutureTradingCity } from './worlds/world04FutureTradingCity';
import { buildWorld05CryptoTradingMining } from './worlds/world05CryptoTradingMining';
import { buildWorld06CryptoDataTrading } from './worlds/world06CryptoDataTrading';
import { buildWorld07CryptoAiRobotNexus } from './worlds/world07CryptoAiRobotNexus';
import { buildWorld08BtcEthForexTrading } from './worlds/world08BtcEthForexTrading';
import { buildWorld09AllCryptoTokensTrading } from './worlds/world09AllCryptoTokensTrading';
import { buildWorld10BtcCryptoAiRobotTrading } from './worlds/world10BtcCryptoAiRobotTrading';
import { buildWorld11LiveBtcRobotExchange } from './worlds/world11LiveBtcRobotExchange';
import { createLivingCommunityEcosystem } from '../experience-3d/livingCommunityEcosystem';

/**
 * Approved / Independently Saved Living 3D World Registry.
 * Each world lives in its own isolated file so later creations never overwrite earlier worlds.
 */
export const REGISTERED_LIVING_WORLDS: Record<LivingWorldKey, LivingWorldDescriptor> = {
  'world-03-robotic-trading-floor': {
    key: 'world-03-robotic-trading-floor',
    worldNumber: 3,
    title: 'Robotic Trading Floor',
    build: buildWorld03RoboticTradingFloor,
  },
  'world-04-future-trading-city': {
    key: 'world-04-future-trading-city',
    worldNumber: 4,
    title: 'Future Trading City',
    build: buildWorld04FutureTradingCity,
  },
  'world-05-crypto-trading-mining': {
    key: 'world-05-crypto-trading-mining',
    worldNumber: 5,
    title: 'Crypto Trading & Mining World',
    build: buildWorld05CryptoTradingMining,
  },
  'world-06-crypto-data-trading': {
    key: 'world-06-crypto-data-trading',
    worldNumber: 6,
    title: 'Crypto Data & Trading World',
    build: buildWorld06CryptoDataTrading,
  },
  'world-07-crypto-ai-robot-nexus': {
    key: 'world-07-crypto-ai-robot-nexus',
    worldNumber: 7,
    title: 'Crypto Trading, Mining, Data & AI Robot World',
    build: buildWorld07CryptoAiRobotNexus,
  },
  'world-08-btc-eth-forex-trading': {
    key: 'world-08-btc-eth-forex-trading',
    worldNumber: 8,
    title: 'Bitcoin, ETH & Forex Trading World',
    build: buildWorld08BtcEthForexTrading,
  },
  'world-09-all-crypto-tokens-trading': {
    key: 'world-09-all-crypto-tokens-trading',
    worldNumber: 9,
    title: 'All Crypto Trading & Token World',
    build: buildWorld09AllCryptoTokensTrading,
  },
  'world-10-btc-crypto-ai-robot-trading': {
    key: 'world-10-btc-crypto-ai-robot-trading',
    worldNumber: 10,
    title: 'Bitcoin & Crypto AI Robot Trading World',
    build: buildWorld10BtcCryptoAiRobotTrading,
  },
  'world-11-live-btc-robot-exchange': {
    key: 'world-11-live-btc-robot-exchange',
    worldNumber: 1,
    title: 'RoseAI Live Bitcoin & Robot Exchange',
    build: buildWorld11LiveBtcRobotExchange,
  },
};

export const REGISTERED_LIVING_WORLD_KEYS: readonly LivingWorldKey[] = [
  'world-11-live-btc-robot-exchange',
  'world-03-robotic-trading-floor',
  'world-04-future-trading-city',
  'world-05-crypto-trading-mining',
  'world-06-crypto-data-trading',
  'world-07-crypto-ai-robot-nexus',
  'world-08-btc-eth-forex-trading',
  'world-09-all-crypto-tokens-trading',
  'world-10-btc-crypto-ai-robot-trading',
] as const;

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

export interface LivingWorldsEngine3DProps {
  activeWorldKey: LivingWorldKey;
  scrollProgressRef: React.MutableRefObject<number>;
  transitionFadeRef: React.MutableRefObject<number>;
  moodPhaseRef: React.MutableRefObject<number>;
  marketRef: React.MutableRefObject<LiveUniverseMarketSnapshot>;
  reducedMotion?: boolean;
  forceMobileFraming?: boolean;
  onContextLost?: () => void;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _smoothPos = new THREE.Vector3();
const _smoothLook = new THREE.Vector3();

export function LivingWorldsEngine3D({
  activeWorldKey,
  scrollProgressRef,
  transitionFadeRef,
  moodPhaseRef,
  marketRef,
  reducedMotion = false,
  forceMobileFraming = false,
  onContextLost,
}: LivingWorldsEngine3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reducedMotionRef = useRef(reducedMotion);
  const forceMobileRef = useRef(forceMobileFraming);
  const onContextLostRef = useRef(onContextLost);

  reducedMotionRef.current = reducedMotion;
  forceMobileRef.current = forceMobileFraming;
  onContextLostRef.current = onContextLost;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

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

    const initialMobile = forceMobileRef.current || width < 768;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, initialMobile ? 1.25 : 1.5));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSoftwareGl && !initialMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Mandatory studio PBR environment reflections (RoomEnvironment + PMREMGenerator)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const descriptor =
      REGISTERED_LIVING_WORLDS[activeWorldKey] ||
      REGISTERED_LIVING_WORLDS['world-03-robotic-trading-floor'];

    const world: BuiltLivingWorld = descriptor.build({
      scene,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl,
    });

    const community = createLivingCommunityEcosystem({
      designId: activeWorldKey,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl,
    });
    scene.add(community.root);

    scene.background = new THREE.Color(world.fogColor);
    scene.fog = new THREE.FogExp2(world.fogColor, world.fogDensity);
    renderer.toneMappingExposure = world.exposure;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 340);

    // Initialize camera immediately at the current scroll position (zero jump on world swap!)
    const initFov = sampleCameraTrack(
      initialMobile ? world.mobileCameraTrack : world.desktopCameraTrack,
      scrollProgressRef.current,
      _smoothPos,
      _smoothLook,
    );
    camera.fov = initFov;
    camera.position.copy(_smoothPos);
    camera.lookAt(_smoothLook);
    camera.updateProjectionMatrix();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Gentle pointer parallax + optional touch/drag look offset
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointer.x = Math.max(-1, Math.min(1, nx));
      pointer.y = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onLost = (e: Event) => {
      e.preventDefault();
      onContextLostRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost, false);

    // ResizeObserver keeps desktop + mobile preview container perfectly crisp
    let viewWidth = width;
    let viewHeight = height;
    const handleResize = () => {
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      viewWidth = w;
      viewHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener('resize', handleResize, { passive: true });

    // Software-WebGL fenceSync frame pacing (never starves main thread)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.045, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dt = reducedMotionRef.current ? 0.001 : rawDt;
      elapsed += dt;

      const isMobile = forceMobileRef.current || viewWidth < 768;
      const track = isMobile ? world.mobileCameraTrack : world.desktopCameraTrack;
      const desiredFov = sampleCameraTrack(
        track,
        scrollProgressRef.current,
        _targetPos,
        _targetLook,
      );

      // Subtle living helicopter hover + smooth pointer parallax
      pointer.sx = THREE.MathUtils.damp(pointer.sx, pointer.x, 3.2, dt);
      pointer.sy = THREE.MathUtils.damp(pointer.sy, pointer.y, 3.2, dt);
      const hoverX = reducedMotionRef.current ? 0 : Math.sin(elapsed * 0.28) * 0.55;
      const hoverY = reducedMotionRef.current ? 0 : Math.cos(elapsed * 0.36) * 0.32;

      _targetPos.x += pointer.sx * (isMobile ? 1.1 : 2.1) + hoverX;
      _targetPos.y += -pointer.sy * (isMobile ? 0.6 : 1.1) + hoverY;

      _smoothPos.x = THREE.MathUtils.damp(_smoothPos.x, _targetPos.x, 4.5, dt);
      _smoothPos.y = THREE.MathUtils.damp(_smoothPos.y, _targetPos.y, 4.5, dt);
      _smoothPos.z = THREE.MathUtils.damp(_smoothPos.z, _targetPos.z, 4.5, dt);
      _smoothLook.x = THREE.MathUtils.damp(_smoothLook.x, _targetLook.x, 4.8, dt);
      _smoothLook.y = THREE.MathUtils.damp(_smoothLook.y, _targetLook.y, 4.8, dt);
      _smoothLook.z = THREE.MathUtils.damp(_smoothLook.z, _targetLook.z, 4.8, dt);

      camera.position.copy(_smoothPos);
      camera.lookAt(_smoothLook);
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 4.0, dt);
        camera.updateProjectionMatrix();
      }

      // Smooth exposure breath during world transitions
      const fade = transitionFadeRef.current;
      renderer.toneMappingExposure = world.exposure * (1 - fade * 0.72);

      world.update({
        elapsed,
        delta: dt,
        scrollProgress: scrollProgressRef.current,
        transitionFade: fade,
        moodPhase: moodPhaseRef.current,
        pointerX: pointer.sx,
        pointerY: pointer.sy,
        isMobileLayout: isMobile,
        market: marketRef.current,
      });
      community.update(elapsed, dt, marketRef.current);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      community.dispose();
      world.dispose();
      envTarget.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [activeWorldKey, marketRef, moodPhaseRef, scrollProgressRef, transitionFadeRef]);

  return (
    <div
      ref={mountRef}
      data-testid={`living-world-canvas-${activeWorldKey}`}
      className="h-full w-full"
    />
  );
}
