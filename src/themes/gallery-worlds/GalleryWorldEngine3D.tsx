import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createUniverseTextures } from '../intelligence-universe/universeTextures';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import {
  GALLERY_WORLD_SPECS,
  sampleWorldCamera,
  type GalleryWorldDesignId,
} from './worldCatalog';
import { createSharedWorldMaterials, type BuiltGalleryWorld } from './worldPrimitives';
import { buildRoboticsEmpire } from './builders/buildRoboticsEmpire';
import { buildAutonomousTradingUniverse } from './builders/buildAutonomousTradingUniverse';
import { buildFutureTechMetropolis } from './builders/buildFutureTechMetropolis';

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

export interface GalleryWorldEngine3DProps {
  designId: GalleryWorldDesignId;
  scrollProgressRef: React.MutableRefObject<number>;
  marketRef: React.MutableRefObject<LiveUniverseMarketSnapshot>;
  reducedMotion?: boolean;
  onContextLost?: () => void;
}

export function GalleryWorldEngine3D({
  designId,
  scrollProgressRef,
  marketRef,
  reducedMotion = false,
  onContextLost,
}: GalleryWorldEngine3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reducedMotionRef = useRef(reducedMotion);
  const onContextLostRef = useRef(onContextLost);

  reducedMotionRef.current = reducedMotion;
  onContextLostRef.current = onContextLost;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const spec = GALLERY_WORLD_SPECS[designId];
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

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLostRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost, false);

    const scene = new THREE.Scene();

    // Mandatory studio PBR environment map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createUniverseTextures(maxAniso);
    const sharedMats = createSharedWorldMaterials(textures.brushedMetalBump);

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0x94c2ff, 0x0b0e14, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe6aa, 2.4);
    keyLight.position.set(16, 26, 20);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(spec.accentHex), 2.0);
    rimLight.position.set(-22, 14, -48);
    scene.add(rimLight);

    // Ground plane extending seamlessly into horizon fog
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
    floor.position.set(0, 0, -45);
    scene.add(floor);

    // Build selected 3D world
    let built: BuiltGalleryWorld;
    switch (designId) {
      case 'robotics-empire':
        built = buildRoboticsEmpire(scene, sharedMats, maxAniso, isSoftwareGl);
        break;
      case 'autonomous-trading-universe':
        built = buildAutonomousTradingUniverse(scene, sharedMats, maxAniso, isSoftwareGl);
        break;
      case 'future-tech-metropolis':
      default:
        built = buildFutureTechMetropolis(scene, sharedMats, maxAniso, isSoftwareGl);
        break;
    }

    scene.background = new THREE.Color(built.fogColor);
    scene.fog = new THREE.FogExp2(built.fogColor, built.fogDensity);
    renderer.setClearColor(built.fogColor, 1);

    const w0 = mount.clientWidth || window.innerWidth;
    const h0 = mount.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(46, w0 / Math.max(1, h0), 0.1, 260);
    const initFrames = w0 < h0 * 0.92 ? spec.mobileKeyframes : spec.desktopKeyframes;
    const initCam = sampleWorldCamera(initFrames, scrollProgressRef.current);
    camera.position.set(initCam.pos[0], initCam.pos[1], initCam.pos[2]);
    camera.fov = initCam.fov;
    camera.updateProjectionMatrix();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let targetPx = 0;
    let targetPy = 0;
    let smoothPx = 0;
    let smoothPy = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const rw = mount.clientWidth || window.innerWidth;
      const rh = mount.clientHeight || window.innerHeight;
      camera.aspect = rw / Math.max(1, rh);
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', onResize, { passive: true });

    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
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
    const currentLook = new THREE.Vector3(initCam.look[0], initCam.look[1], initCam.look[2]);
    let prevTs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) * 0.001));
      prevTs = now;
      if (!reducedMotionRef.current) {
        elapsed += dt;
      }

      const lambda = reducedMotionRef.current ? 18 : 6.0;
      smoothProgress = THREE.MathUtils.damp(smoothProgress, scrollProgressRef.current, lambda, dt);
      smoothPx = THREE.MathUtils.damp(smoothPx, targetPx, 4.5, dt);
      smoothPy = THREE.MathUtils.damp(smoothPy, targetPy, 4.5, dt);

      const rw = mount.clientWidth || window.innerWidth;
      const rh = mount.clientHeight || window.innerHeight;
      const isPortrait = rw < rh * 0.92;
      const frames = isPortrait ? spec.mobileKeyframes : spec.desktopKeyframes;
      const rig = sampleWorldCamera(frames, smoothProgress);
      const pxShift = reducedMotionRef.current ? 0 : smoothPx * (isPortrait ? 0.35 : 0.9);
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

      built.update(elapsed, smoothProgress, marketRef.current);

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
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      built.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      sharedMats.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [designId, scrollProgressRef, marketRef]);

  return (
    <div
      ref={mountRef}
      data-testid={`gallery-world-canvas-${designId}`}
      className="h-full w-full"
    />
  );
}
