import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildBitcoinGroup(): THREE.Group {
  const group = new THREE.Group();

  const goldRimMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
  });

  const darkFaceMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.72,
    roughness: 0.42,
  });

  const emblemMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    metalness: 0.95,
    roughness: 0.12,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
  });

  // 1. Primary outer beveled coin disc
  const outerShape = new THREE.Shape();
  outerShape.absarc(0, 0, 1.35, 0, Math.PI * 2, false);
  const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 48,
  });
  outerGeo.center();
  const outerDisc = new THREE.Mesh(outerGeo, goldRimMat);
  group.add(outerDisc);

  // 2. Recessed dark obsidian inner dial face
  const faceGeo = new THREE.CylinderGeometry(1.08, 1.08, 0.22, 48);
  faceGeo.rotateX(Math.PI / 2);
  const faceMesh = new THREE.Mesh(faceGeo, darkFaceMat);
  group.add(faceMesh);

  // 3. Concentric inner gold chapter ring
  const ringGeo = new THREE.TorusGeometry(1.12, 0.035, 16, 64);
  const frontRing = new THREE.Mesh(ringGeo, goldRimMat);
  frontRing.position.z = 0.11;
  const backRing = new THREE.Mesh(ringGeo, goldRimMat);
  backRing.position.z = -0.11;
  group.add(frontRing, backRing);

  // 4. Sculpted 3D Bitcoin 'B' emblem (spine + two loops + vertical prongs)
  const emblemGroup = new THREE.Group();
  const spineGeo = new THREE.BoxGeometry(0.18, 0.96, 0.29);
  emblemGroup.add(new THREE.Mesh(spineGeo, emblemMat));

  const prongGeo = new THREE.BoxGeometry(0.1, 1.28, 0.27);
  const prongL = new THREE.Mesh(prongGeo, emblemMat);
  prongL.position.set(-0.08, 0, 0);
  const prongR = new THREE.Mesh(prongGeo, emblemMat);
  prongR.position.set(0.12, 0, 0);
  emblemGroup.add(prongL, prongR);

  const upperLoopGeo = new THREE.TorusGeometry(0.22, 0.085, 12, 24, Math.PI);
  upperLoopGeo.rotateZ(-Math.PI / 2);
  const upperLoop = new THREE.Mesh(upperLoopGeo, emblemMat);
  upperLoop.position.set(0.06, 0.22, 0);
  upperLoop.scale.set(1.15, 0.95, 1.4);

  const lowerLoopGeo = new THREE.TorusGeometry(0.25, 0.09, 12, 24, Math.PI);
  lowerLoopGeo.rotateZ(-Math.PI / 2);
  const lowerLoop = new THREE.Mesh(lowerLoopGeo, emblemMat);
  lowerLoop.position.set(0.08, -0.22, 0);
  lowerLoop.scale.set(1.22, 0.98, 1.4);

  emblemGroup.add(upperLoop, lowerLoop);
  group.add(emblemGroup);

  // 5. Outer orbital cyan liquidity halo
  const haloGeo = new THREE.TorusGeometry(1.75, 0.018, 12, 72);
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.8,
    metalness: 0.4,
    roughness: 0.25,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.rotation.x = Math.PI * 0.35;
  group.add(halo);

  return group;
}

function buildEthereumGroup(isSoftwareGl: boolean): THREE.Group {
  const group = new THREE.Group();

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    metalness: 0.25,
    roughness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.82 : 1,
    ior: 1.75,
    thickness: 1.2,
    clearcoat: 1.0,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.35,
  });

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.92,
    roughness: 0.22,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.4,
    metalness: 0.3,
    roughness: 0.2,
  });

  // 1. Upper crystal pyramid
  const topConeGeo = new THREE.ConeGeometry(0.95, 1.45, 4);
  topConeGeo.rotateY(Math.PI / 4);
  const topCone = new THREE.Mesh(topConeGeo, crystalMat);
  topCone.position.y = 0.85;
  group.add(topCone);

  // 2. Lower crystal pyramid
  const botConeGeo = new THREE.ConeGeometry(0.95, 1.25, 4);
  botConeGeo.rotateY(Math.PI / 4);
  botConeGeo.rotateX(Math.PI);
  const botCone = new THREE.Mesh(botConeGeo, crystalMat);
  botCone.position.y = -0.82;
  group.add(botCone);

  // 3. Equatorial silver-titanium collar frame
  const collarGeo = new THREE.CylinderGeometry(1.04, 1.04, 0.14, 4);
  collarGeo.rotateY(Math.PI / 4);
  const collar = new THREE.Mesh(collarGeo, titaniumMat);
  collar.position.y = 0.02;
  group.add(collar);

  // 4. Inner luminous energy octahedron core
  const innerCoreGeo = new THREE.OctahedronGeometry(0.38, 0);
  const innerCore = new THREE.Mesh(innerCoreGeo, coreMat);
  group.add(innerCore);

  // 5. Tilted orbital ring
  const orbitGeo = new THREE.TorusGeometry(1.55, 0.016, 12, 64);
  const orbitMat = new THREE.MeshStandardMaterial({
    color: 0x818cf8,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.7,
    metalness: 0.6,
    roughness: 0.2,
  });
  const orbit = new THREE.Mesh(orbitGeo, orbitMat);
  orbit.rotation.set(Math.PI * 0.4, Math.PI * 0.15, 0);
  group.add(orbit);

  return group;
}

export function HeroCryptoScene({
  fallbackImageUrl,
  reducedMotion,
  enableFloatingCoins = true,
  enableCandlesticks = true,
  animationSpeed = 'normal',
  animationIntensity = 'balanced',
}: {
  fallbackImageUrl: string;
  reducedMotion: boolean;
  enableFloatingCoins?: boolean;
  enableCandlesticks?: boolean;
  animationSpeed?: 'slow' | 'normal' | 'dynamic';
  animationIntensity?: 'subtle' | 'balanced' | 'cinematic';
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || reducedMotion) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 10.5);

    // Three-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x050b18, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(6, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 2.0);
    rimLight.position.set(-7, -3, -5);
    scene.add(rimLight);

    // Composite 3D Hero Subjects
    const btcGroup = buildBitcoinGroup();
    btcGroup.position.set(3.1, 0.55, 0.4);
    btcGroup.visible = enableFloatingCoins;
    scene.add(btcGroup);

    const ethGroup = buildEthereumGroup(isSoftwareGl);
    ethGroup.position.set(-3.25, -0.35, -0.6);
    ethGroup.visible = enableFloatingCoins;
    scene.add(ethGroup);

    // Instanced 3D Candlestick Pillars in the lower horizon
    const candleCount = 42;
    const candleGeo = new THREE.BoxGeometry(0.18, 1, 0.18);
    const candleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.45,
      roughness: 0.3,
    });
    const candles = new THREE.InstancedMesh(candleGeo, candleMat, candleCount);
    const candleMeta: Array<{ x: number; z: number; baseH: number; phase: number; bullish: boolean }> = [];
    const bullColor = new THREE.Color(0x06b6d4);
    const bearColor = new THREE.Color(0x2563eb);

    for (let i = 0; i < candleCount; i++) {
      const x = (i - candleCount / 2) * 0.48;
      const z = -3.8 + Math.sin(i * 0.45) * 1.4;
      const baseH = 0.5 + (Math.sin(i * 0.7) * 0.5 + 0.5) * 1.8;
      const bullish = i % 3 !== 0;
      candleMeta.push({ x, z, baseH, phase: i * 0.35, bullish });
      candles.setColorAt(i, bullish ? bullColor : bearColor);
      _dummy.position.set(x, -2.9 + baseH * 0.5, z);
      _dummy.scale.set(1, baseH, 1);
      _dummy.updateMatrix();
      candles.setMatrixAt(i, _dummy.matrix);
    }
    if (candles.instanceColor) candles.instanceColor.needsUpdate = true;
    candles.instanceMatrix.needsUpdate = true;
    candles.frustumCulled = false;
    candles.visible = enableCandlesticks;
    scene.add(candles);

    // Floating Particle Field
    const particleCount = 160;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.055,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const startTimeMs = performance.now();
    let prevTimeMs = startTimeMs;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const speedScale = animationSpeed === 'dynamic' ? 1.5 : animationSpeed === 'slow' ? 0.6 : 1.0;
    const motionAmp = animationIntensity === 'cinematic' ? 1.35 : animationIntensity === 'subtle' ? 0.65 : 1.0;

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevTimeMs) / 1000, 0.1);
      prevTimeMs = nowMs;
      const elapsed = ((nowMs - startTimeMs) / 1000) * speedScale;

      // Smooth damped camera parallax
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.65 * motionAmp, 4, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.4 + pointer.y * 0.35 * motionAmp, 4, delta);
      camera.lookAt(0, 0, 0);

      // Animate Bitcoin & Ethereum composite assemblies
      btcGroup.rotation.y = elapsed * 0.42;
      btcGroup.rotation.x = Math.sin(elapsed * 0.5) * 0.15 * motionAmp;
      btcGroup.position.y = 0.55 + Math.sin(elapsed * 0.85) * 0.22 * motionAmp;

      ethGroup.rotation.y = -elapsed * 0.36;
      ethGroup.rotation.z = Math.cos(elapsed * 0.45) * 0.12 * motionAmp;
      ethGroup.position.y = -0.35 + Math.cos(elapsed * 0.78) * 0.22 * motionAmp;

      // Animate candlestick liquidity wave
      for (let i = 0; i < candleCount; i++) {
        const m = candleMeta[i];
        const h = m.baseH + Math.sin(elapsed * 1.4 + m.phase) * 0.35 * motionAmp;
        _dummy.position.set(m.x, -3.1 + h * 0.5, m.z);
        _dummy.scale.set(1, Math.max(0.2, h), 1);
        _dummy.updateMatrix();
        candles.setMatrixAt(i, _dummy.matrix);
      }
      candles.instanceMatrix.needsUpdate = true;

      particles.rotation.y = elapsed * 0.035;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, enableFloatingCoins, enableCandlesticks, animationSpeed, animationIntensity]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <img
        src={fallbackImageUrl}
        alt="Trade With Rose futuristic crypto vault"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover opacity-30"
      />
      {!reducedMotion && !contextLost && (
        <div ref={mountRef} className="absolute inset-0 pointer-events-none" aria-hidden="true" />
      )}
      <div
        className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#030712]/75 via-[#030712]/25 to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}
