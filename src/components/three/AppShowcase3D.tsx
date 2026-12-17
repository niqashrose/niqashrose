import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type ShowcaseAppId = 'signals' | 'trading-bot' | 'academy';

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

function createAppScreenTexture(appId: ShowcaseAppId, version: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#040a18');
  grad.addColorStop(0.55, '#07142b');
  grad.addColorStop(1, '#030712');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle top glow
  const glow = ctx.createRadialGradient(256, 120, 10, 256, 120, 280);
  glow.addColorStop(0, appId === 'trading-bot' ? 'rgba(37, 99, 235, 0.35)' : 'rgba(6, 182, 212, 0.32)');
  glow.addColorStop(1, 'rgba(3, 7, 18, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 520);

  // Header
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('TRADE WITH ROSE', 42, 82);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 15px monospace';
  ctx.fillText(`v${version || '1.0.0'}`, 400, 82);

  // App Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px sans-serif';
  const headline =
    appId === 'signals'
      ? 'SIGNALS ENGINE'
      : appId === 'trading-bot'
        ? 'TRADING BOT CORE'
        : 'CRYPTO ACADEMY';
  ctx.fillText(headline, 42, 134);

  // Status line
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(42, 158, 428, 2);

  // Animated-style candlestick illustration on screen
  const bars = [
    { o: 360, c: 310, h: 285, l: 380, bull: true },
    { o: 310, c: 335, h: 295, l: 350, bull: false },
    { o: 335, c: 270, h: 250, l: 345, bull: true },
    { o: 270, c: 295, h: 255, l: 315, bull: false },
    { o: 295, c: 220, h: 198, l: 310, bull: true },
    { o: 220, c: 242, h: 205, l: 260, bull: false },
    { o: 242, c: 192, h: 175, l: 255, bull: true },
    { o: 192, c: 208, h: 182, l: 225, bull: false },
    { o: 208, c: 165, h: 150, l: 218, bull: true },
  ];

  // Chart card background
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 184, 432, 260, 18);
  ctx.fill();
  ctx.stroke();

  bars.forEach((b, idx) => {
    const x = 76 + idx * 44;
    const color = b.bull ? '#06b6d4' : '#3b82f6';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, b.h + 24);
    ctx.lineTo(x, b.l + 24);
    ctx.stroke();

    ctx.fillStyle = color;
    const top = Math.min(b.o, b.c) + 24;
    const height = Math.max(12, Math.abs(b.c - b.o));
    ctx.fillRect(x - 9, top, 18, height);
  });

  // Info Cards
  const cards =
    appId === 'signals'
      ? [
          { title: 'BTC / USDT · 4H STRUCTURE', value: 'Entry Zone · Invalidation SL · 3 Targets', tone: '#06b6d4' },
          { title: 'ETH / USDT · LIQUIDITY SWEEP', value: 'Multi-Timeframe Confirmation Active', tone: '#3b82f6' },
          { title: 'RISK FRAMEWORK', value: 'Pre-Defined R-Multiple Guidance', tone: '#818cf8' },
        ]
      : appId === 'trading-bot'
        ? [
            { title: 'API ARCHITECTURE', value: 'Non-Custodial Exchange Keys Only', tone: '#06b6d4' },
            { title: 'RISK GUARDRAILS', value: 'Daily Drawdown Circuit Breaker Ready', tone: '#3b82f6' },
            { title: 'EXECUTION MODE', value: 'User-Defined Rule Automation', tone: '#818cf8' },
          ]
        : [
            { title: 'MODULE 01 · FOUNDATIONS', value: 'Spot, Derivatives & Order Flow Basics', tone: '#06b6d4' },
            { title: 'MODULE 02 · STRUCTURE', value: 'BOS, CHoCH & HTF Alignment', tone: '#3b82f6' },
            { title: 'MODULE 03 · LIQUIDITY & FVG', value: 'Order Blocks & Risk Math Playbooks', tone: '#818cf8' },
          ];

  cards.forEach((c, i) => {
    const y = 478 + i * 140;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(40, y, 432, 114, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.tone;
    ctx.font = '600 15px monospace';
    ctx.fillText(c.title, 64, y + 42);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 19px sans-serif';
    ctx.fillText(c.value, 64, y + 80);
  });

  // Footer strip
  ctx.fillStyle = '#64748b';
  ctx.font = '500 14px sans-serif';
  ctx.fillText('OFFICIAL TRADE WITH ROSE MOBILE SUITE', 98, 955);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMiniBitcoin(): THREE.Group {
  const g = new THREE.Group();
  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.5,
  });
  const core = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.7,
    roughness: 0.35,
  });
  const rimGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.11, 36);
  rimGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(rimGeo, gold));

  const dialGeo = new THREE.CylinderGeometry(0.49, 0.49, 0.125, 36);
  dialGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(dialGeo, core));

  const ringGeo = new THREE.TorusGeometry(0.52, 0.02, 10, 36);
  const front = new THREE.Mesh(ringGeo, gold);
  front.position.z = 0.062;
  g.add(front);

  const barGeo = new THREE.BoxGeometry(0.11, 0.52, 0.14);
  g.add(new THREE.Mesh(barGeo, gold));

  return g;
}

function buildMiniEthereum(isSoftwareGl: boolean): THREE.Group {
  const g = new THREE.Group();
  const crystal = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    metalness: 0.25,
    roughness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.85 : 1,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.35,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.9,
    roughness: 0.2,
  });

  const top = new THREE.ConeGeometry(0.46, 0.72, 4);
  top.rotateY(Math.PI / 4);
  const topMesh = new THREE.Mesh(top, crystal);
  topMesh.position.y = 0.41;
  g.add(topMesh);

  const bot = new THREE.ConeGeometry(0.46, 0.62, 4);
  bot.rotateY(Math.PI / 4);
  bot.rotateX(Math.PI);
  const botMesh = new THREE.Mesh(bot, crystal);
  botMesh.position.y = -0.38;
  g.add(botMesh);

  const collarGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.07, 4);
  collarGeo.rotateY(Math.PI / 4);
  g.add(new THREE.Mesh(collarGeo, collarMat));

  return g;
}

export function AppShowcase3D({
  appId,
  version,
  fallbackImageUrl,
  reducedMotion,
}: {
  appId: ShowcaseAppId;
  version: string;
  fallbackImageUrl: string;
  reducedMotion: boolean;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || reducedMotion) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 520;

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

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.2, 6.6);

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x050b18, 0.9);
    const key = new THREE.DirectionalLight(0xfff5e4, 2.2);
    key.position.set(5, 6, 6);
    const rim = new THREE.DirectionalLight(0x06b6d4, 2.0);
    rim.position.set(-5, -2, -4);
    scene.add(hemi, key, rim);

    // 3D Titanium Smartphone Composite Assembly
    const phoneGroup = new THREE.Group();

    const chassisMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.7,
    });
    const cyanTrimMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.6,
      metalness: 0.6,
      roughness: 0.2,
    });

    // Phone body (width 1.9, height 3.85, depth 0.18)
    const bodyGeo = new THREE.BoxGeometry(1.94, 3.88, 0.16);
    const bodyMesh = new THREE.Mesh(bodyGeo, chassisMat);
    phoneGroup.add(bodyMesh);

    // Side rails highlight
    const railGeo = new THREE.BoxGeometry(1.98, 3.92, 0.08);
    const railMesh = new THREE.Mesh(railGeo, cyanTrimMat);
    phoneGroup.add(railMesh);

    // Front glass screen
    const screenTex = createAppScreenTexture(appId, version);
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      roughness: 0.18,
      metalness: 0.1,
      emissive: 0x0f172a,
      emissiveIntensity: 0.25,
    });
    const screenGeo = new THREE.PlaneGeometry(1.76, 3.66);
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = 0.085;
    phoneGroup.add(screenMesh);

    // Top speaker island
    const islandGeo = new THREE.BoxGeometry(0.42, 0.09, 0.02);
    const islandMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.2 });
    const island = new THREE.Mesh(islandGeo, islandMat);
    island.position.set(0, 1.69, 0.092);
    phoneGroup.add(island);

    // Rear camera array
    const camHousingGeo = new THREE.BoxGeometry(0.65, 0.68, 0.06);
    const camHousing = new THREE.Mesh(camHousingGeo, chassisMat);
    camHousing.position.set(-0.48, 1.32, -0.095);
    phoneGroup.add(camHousing);

    const lensGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 24);
    lensGeo.rotateX(Math.PI / 2);
    const lens1 = new THREE.Mesh(lensGeo, islandMat);
    lens1.position.set(-0.6, 1.44, -0.125);
    const lens2 = new THREE.Mesh(lensGeo, islandMat);
    lens2.position.set(-0.36, 1.2, -0.125);
    phoneGroup.add(lens1, lens2);

    // Orbital halo around phone
    const haloGeo = new THREE.TorusGeometry(2.35, 0.015, 10, 72);
    const halo = new THREE.Mesh(haloGeo, cyanTrimMat);
    halo.rotation.x = Math.PI * 0.42;
    halo.rotation.y = Math.PI * 0.12;
    scene.add(halo);

    scene.add(phoneGroup);

    // Flanking Floating BTC & ETH Emblems
    const miniBtc = buildMiniBitcoin();
    miniBtc.position.set(2.05, 0.85, -0.35);
    scene.add(miniBtc);

    const miniEth = buildMiniEthereum(isSoftwareGl);
    miniEth.position.set(-2.05, -0.7, -0.25);
    scene.add(miniEth);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 520;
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
        frameId = window.setTimeout(cb, 85);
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
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevTimeMs) / 1000, 0.1);
      prevTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;

      phoneGroup.rotation.y = THREE.MathUtils.damp(
        phoneGroup.rotation.y,
        Math.sin(elapsed * 0.55) * 0.28 + pointer.x * 0.35,
        4,
        delta,
      );
      phoneGroup.rotation.x = THREE.MathUtils.damp(
        phoneGroup.rotation.x,
        -pointer.y * 0.18 + Math.cos(elapsed * 0.45) * 0.06,
        4,
        delta,
      );
      phoneGroup.position.y = Math.sin(elapsed * 0.9) * 0.12;

      miniBtc.rotation.y = elapsed * 0.7;
      miniBtc.position.y = 0.85 + Math.cos(elapsed * 1.1) * 0.16;

      miniEth.rotation.y = -elapsed * 0.65;
      miniEth.position.y = -0.7 + Math.sin(elapsed * 1.0) * 0.16;

      halo.rotation.z = elapsed * 0.12;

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
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      screenTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [appId, version, reducedMotion]);

  if (reducedMotion || contextLost) {
    return (
      <div className="relative h-[420px] sm:h-[480px] overflow-hidden rounded-3xl border border-slate-800 bg-[#071124]">
        <img
          src={fallbackImageUrl}
          alt={`Trade With Rose ${appId} preview`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="relative h-[420px] sm:h-[500px] w-full rounded-3xl border border-slate-800/80 bg-gradient-to-b from-[#08132B]/70 to-[#030712]/90 overflow-hidden"
      aria-label={`Interactive 3D mobile mockup for ${appId}`}
    />
  );
}
