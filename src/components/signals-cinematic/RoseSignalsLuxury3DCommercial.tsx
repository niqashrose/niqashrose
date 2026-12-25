import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Volume2, VolumeX } from 'lucide-react';
import { SignalsCommercialAudio } from './signalsCommercialAudio';
import { createLuxuryMaterialPack } from './pbrMaterialLibrary';
import {
  createLiveScreenCanvasSet,
  paintHoloPanels,
  paintPhoneScreen,
  type RealMarketState,
} from './liveHoloScreenPainter';
import {
  PERCH_POS_X,
  PERCH_POS_Z,
  PERCH_TOP_Y,
  buildLuxuryCommandStage,
} from './buildLuxuryCommandStage';
import { buildSentinelRobot3D } from './buildSentinelRobot3D';
import { buildGoldenEagle3D } from './buildGoldenEagle3D';
import { buildIPhone17Pro3D } from './buildIPhone17Pro3D';
import { buildHypercarAndTunnel } from './buildHypercar3D';
import { buildTradingWorld3D } from './buildTradingWorld3D';
import { QuantumOrreryStage } from './QuantumOrreryStage';

export interface RoseSignalsLuxury3DCommercialProps {
  appTitle?: string;
  reducedMotion: boolean;
  introActive: boolean;
  onIntroComplete?: () => void;
  onSkipIntro: () => void;
}

const INTRO_DURATION_S = 18.8;

// Reusable module-scope math objects (zero GC allocations inside render loop)
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _eaglePos = new THREE.Vector3();
const _eagleAhead = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-6, e1 - e0)));
  return t * t * (3 - 2 * t);
}

function safeNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * 6-Act Epic Luxury 3D Commercial exclusively for the Rose AI Signals page (`/app/signals`):
 * 1. Supercar Speed (0.0 – 3.4s)
 * 2. Live 3D Trading World (3.4 – 6.6s) — extruded real-data candles, EMA ribbons & bubbles
 * 3. AI Robots Command Formation (6.6 – 9.8s) — 3 articulated Sentinel robots
 * 4. Living Golden Eagle Flight & Landing (9.8 – 13.0s)
 * 5. Rose AI Experience Climax (13.0 – 14.8s)
 * 6. Dramatic Slowdown & Hero iPhone 17 Pro Reveal (14.8 – 18.8s)
 */
function SixActCommercialPlayer({
  appTitle = 'Trade With Rose',
  reducedMotion,
  introActive,
  onIntroComplete,
  onSkipIntro,
  onOpenVault,
}: RoseSignalsLuxury3DCommercialProps & { onOpenVault: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<SignalsCommercialAudio | null>(null);
  const introActiveRef = useRef(introActive);
  const onIntroCompleteRef = useRef(onIntroComplete);
  const appTitleRef = useRef(appTitle);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const marketRef = useRef<RealMarketState>({
    status: 'loading',
    coins: [],
    candles: [],
    bubbles: [],
    signals: [],
  });

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    introActiveRef.current = introActive;
  }, [introActive]);

  useEffect(() => {
    onIntroCompleteRef.current = onIntroComplete;
  }, [onIntroComplete]);

  useEffect(() => {
    appTitleRef.current = appTitle;
  }, [appTitle]);

  useEffect(() => {
    const engine = new SignalsCommercialAudio();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setMuted(!soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerRef.current.ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Poll strictly real authorized backend market feeds
  useEffect(() => {
    let active = true;
    const loadMarket = async () => {
      try {
        const [liveRes, klineRes, bubbleRes, fvgRes] = await Promise.allSettled([
          fetch('/api/market/live', { cache: 'no-store' }),
          fetch('/api/market/klines?exchange=binance&marketType=spot&symbol=BTCUSDT&interval=15m&limit=26', {
            cache: 'no-store',
          }),
          fetch('/api/market/futures/bubbles?exchange=all&timeframe=24h&limit=18', {
            cache: 'no-store',
          }),
          fetch('/api/market/futures/fvg-scanner?exchange=binance&timeframe=1h&limit=36', {
            cache: 'no-store',
          }),
        ]);

        const next: RealMarketState = {
          status: 'unavailable',
          coins: [],
          candles: [],
          bubbles: [],
          signals: [],
        };

        if (liveRes.status === 'fulfilled' && liveRes.value.ok) {
          const j = (await liveRes.value.json()) as { coins?: Array<Record<string, unknown>> };
          if (Array.isArray(j.coins)) {
            next.coins = j.coins
              .slice(0, 8)
              .map((c) => ({
                symbol: String(c.symbol || '').toUpperCase(),
                name: String(c.name || c.symbol || ''),
                price: safeNum(c.price ?? c.current_price),
                change24h: safeNum(c.change24h ?? c.price_change_percentage_24h),
              }))
              .filter((c) => c.symbol && c.price > 0);
          }
        }

        if (klineRes.status === 'fulfilled' && klineRes.value.ok) {
          const j = (await klineRes.value.json()) as { candles?: Array<Record<string, unknown>> };
          if (Array.isArray(j.candles)) {
            next.candles = j.candles
              .slice(-26)
              .map((k) => ({
                time: safeNum(k.time ?? k.openTime),
                open: safeNum(k.open),
                high: safeNum(k.high),
                low: safeNum(k.low),
                close: safeNum(k.close),
                volume: safeNum(k.volume),
              }))
              .filter((k) => k.high > 0 && k.low > 0);
          }
        }

        if (bubbleRes.status === 'fulfilled' && bubbleRes.value.ok) {
          const j = (await bubbleRes.value.json()) as {
            items?: Array<{ canonicalSymbol?: string; baseSymbol?: string; lastPrice?: number; changes?: Record<string, number | null> }>;
          };
          if (Array.isArray(j.items)) {
            next.bubbles = j.items
              .map((b) => ({
                symbol: String(b.canonicalSymbol || b.baseSymbol || '').toUpperCase(),
                lastPrice: safeNum(b.lastPrice),
                change24h: safeNum(b.changes?.['24h']),
              }))
              .filter((b) => b.symbol && b.lastPrice > 0)
              .sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h))
              .slice(0, 10);
          }
        }

        if (fvgRes.status === 'fulfilled' && fvgRes.value.ok) {
          const j = (await fvgRes.value.json()) as {
            bullish?: Array<Record<string, unknown>>;
            bearish?: Array<Record<string, unknown>>;
          };
          const mapDir = (rows: Array<Record<string, unknown>> | undefined, dir: 'bullish' | 'bearish') =>
            Array.isArray(rows)
              ? rows.slice(0, 3).map((r) => ({
                  displayPair: String(r.displayPair || `${r.symbol}/USDT`),
                  direction: dir,
                  gapBottom: safeNum(r.gapBottom),
                  gapTop: safeNum(r.gapTop),
                  gapPct: safeNum(r.gapPct),
                }))
              : [];
          const bulls = mapDir(j.bullish, 'bullish');
          const bears = mapDir(j.bearish, 'bearish');
          for (let i = 0; i < Math.max(bulls.length, bears.length); i++) {
            if (bulls[i]) next.signals.push(bulls[i]);
            if (bears[i]) next.signals.push(bears[i]);
          }
          next.signals = next.signals.slice(0, 6);
        }

        if (!active) return;
        const hasAny =
          next.coins.length > 0 || next.candles.length > 0 || next.bubbles.length > 0 || next.signals.length > 0;
        marketRef.current = {
          status: hasAny ? 'live' : marketRef.current.coins.length > 0 ? 'live' : 'unavailable',
          coins: next.coins.length > 0 ? next.coins : marketRef.current.coins,
          candles: next.candles.length > 0 ? next.candles : marketRef.current.candles,
          bubbles: next.bubbles.length > 0 ? next.bubbles : marketRef.current.bubbles,
          signals: next.signals.length > 0 ? next.signals : marketRef.current.signals,
        };
      } catch {
        // leave previous live snapshot intact
      }
    };

    void loadMarket();
    const id = window.setInterval(() => {
      if (!document.hidden) void loadMarket();
    }, 20000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x030706, 1);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.pointerEvents = 'none';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030706);
    const sceneFog = new THREE.FogExp2(0x030706, 0.036);
    scene.fog = sceneFog;

    // Studio reflection environment map (RoomEnvironment PMREM)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      140,
    );
    _camPos.set(1.6, 0.9, 10.5);
    _camTarget.set(0, 0.65, -8);
    camera.position.copy(_camPos);
    camera.lookAt(_camTarget);

    // Studio 3-point lighting rig + warm/cool contrast + softboxes (<= 1 shadow caster)
    const hemi = new THREE.HemisphereLight(0x88f7cc, 0x16120c, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffebc2, 2.7);
    keyLight.position.set(-5.2, 9.2, 6.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    const d = 9.0;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimEmerald = new THREE.DirectionalLight(0x10b981, 2.4);
    rimEmerald.position.set(7.2, 5.2, -6.5);
    scene.add(rimEmerald);

    const goldAccent = new THREE.PointLight(0xf5d77f, 24, 18, 2);
    goldAccent.position.set(-3.2, 3.8, 3.4);
    scene.add(goldAccent);

    const centerGlow = new THREE.PointLight(0x10b981, 22, 16, 2);
    centerGlow.position.set(0.2, 2.6, -0.4);
    scene.add(centerGlow);

    const phoneSpot = new THREE.PointLight(0xffefc7, 0, 14, 2);
    phoneSpot.position.set(0.8, 3.2, 7.6);
    scene.add(phoneSpot);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxGold = new THREE.RectAreaLight(0xffe7b3, 3.6, 3.8, 6.0);
      softboxGold.position.set(-4.6, 3.8, 5.4);
      softboxGold.lookAt(0, 1.8, 0);
      scene.add(softboxGold);

      const softboxEmerald = new THREE.RectAreaLight(0x34d399, 3.4, 4.2, 5.2);
      softboxEmerald.position.set(5.4, 3.6, 3.4);
      softboxEmerald.lookAt(0, 1.8, 0);
      scene.add(softboxEmerald);
    }

    // Build modular 3D assemblies & procedural PBR material library
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const mats = createLuxuryMaterialPack(maxAniso, isSoftwareGl);
    const screens = createLiveScreenCanvasSet(maxAniso);
    paintPhoneScreen(screens, marketRef.current, 0, appTitleRef.current);
    paintHoloPanels(screens, marketRef.current, 0);

    // ACT 1 GROUP: High-Speed Futuristic Tunnel & Sculpted Luxury Hypercar
    const hypercar = buildHypercarAndTunnel(mats);
    const carSceneGroup = new THREE.Group();
    carSceneGroup.add(hypercar.tunnelGroup, hypercar.root);
    scene.add(carSceneGroup);

    // ACTS 2–6 MAIN ARENA: Command Rotunda + 3D Trading World + 3 Sentinel Robots + Eagle + iPhone
    const arenaGroup = new THREE.Group();
    scene.add(arenaGroup);

    const stage = buildLuxuryCommandStage(mats, screens);
    arenaGroup.add(stage.group);

    const tradingWorld = buildTradingWorld3D(mats, appTitleRef.current);
    arenaGroup.add(tradingWorld.group);

    // 3 Sculpted Articulated Sentinel AI Robots in Dramatic V-Formation
    const robotCenter = buildSentinelRobot3D(mats);
    robotCenter.root.position.set(0.08, 0.22, -0.05);
    robotCenter.root.scale.setScalar(1.18);
    arenaGroup.add(robotCenter.root);

    const robotLeft = buildSentinelRobot3D(mats);
    robotLeft.root.position.set(-1.62, 0.22, -1.05);
    robotLeft.root.rotation.y = 0.28;
    robotLeft.root.scale.setScalar(1.06);
    arenaGroup.add(robotLeft.root);

    const robotRight = buildSentinelRobot3D(mats);
    robotRight.root.position.set(1.75, 0.22, -1.05);
    robotRight.root.rotation.y = -0.32;
    robotRight.root.scale.setScalar(1.06);
    arenaGroup.add(robotRight.root);

    // Living Sculpted Golden Eagle
    const eagle = buildGoldenEagle3D(mats);
    eagle.root.scale.setScalar(1.04);
    arenaGroup.add(eagle.root);

    // Machined Brushed-Gold Titanium Hero iPhone 17 Pro
    const iphone = buildIPhone17Pro3D(mats, screens.phoneTex);
    iphone.root.scale.setScalar(1.0);
    arenaGroup.add(iphone.root);

    // Dramatic sweeping 3D Golden Eagle arrival flight path right through the rotunda
    const flightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(8.4, 5.4, -3.6),
      new THREE.Vector3(4.5, 4.4, 0.8),
      new THREE.Vector3(0.6, 3.8, 3.8),
      new THREE.Vector3(-2.1, 3.1, 3.1),
      new THREE.Vector3(PERCH_POS_X, PERCH_TOP_Y + 0.04, PERCH_POS_Z),
    ]);

    const roadMat = hypercar.tunnelGroup.children[0] as THREE.Mesh;
    const roadTex = (roadMat?.material as THREE.MeshPhysicalMaterial | undefined)?.map || null;

    // Locate crest plane material for smooth Scene 5 fade-in
    const crestPlane = tradingWorld.brandCrestGroup.children[0] as THREE.Mesh;
    const crestMat = crestPlane.material as THREE.MeshBasicMaterial;

    // GPU-only luxury cinema bloom (skipped on software WebGL per Three.js guideline)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2))),
        0.46, // restrained luxury glow
        0.42,
        0.86, // only true emissives & bright highlights bloom
      );
      composer.addPass(bloomPass);
    }

    let isPortrait = false;
    let baseFov = 42;
    const resize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      const aspect = w / h;
      isPortrait = aspect < 0.85;
      baseFov = isPortrait ? 56 : 42;
      camera.aspect = aspect;
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const startTs = performance.now();
    let prevElapsed = 0;
    let lastPaintTime = -1;
    let lastProgressUpdate = 0;
    let introReported = !introActiveRef.current || reducedMotion;
    let disposed = false;
    let frameId = 0;
    let timerId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 5);
    }

    const animateRobot = (
      rig: ReturnType<typeof buildSentinelRobot3D>,
      elapsed: number,
      wake: number,
      phaseOffset: number,
      ptrX: number,
      armRaiseScale = 1.0,
    ) => {
      rig.torsoPivot.rotation.y = Math.sin(elapsed * 0.45 + phaseOffset) * 0.16 * wake + ptrX * 0.08;
      rig.headPivot.rotation.y = Math.sin(elapsed * 0.7 + phaseOffset) * 0.28 * wake + ptrX * 0.12;
      rig.headPivot.rotation.x = Math.sin(elapsed * 0.5 + phaseOffset) * 0.08 * wake - 0.04;
      rig.torsoPivot.position.y = 1.12 + Math.sin(elapsed * 1.6 + phaseOffset) * 0.016;
      rig.leftShoulder.rotation.x = (-0.22 * wake + Math.sin(elapsed * 0.9 + phaseOffset) * 0.1) * armRaiseScale;
      rig.leftShoulder.rotation.z = -0.18;
      rig.leftElbow.rotation.x = -0.38 * wake * armRaiseScale;
      rig.rightShoulder.rotation.x = (-0.48 * wake + Math.cos(elapsed * 0.8 + phaseOffset) * 0.12) * armRaiseScale;
      rig.rightShoulder.rotation.z = 0.22;
      rig.rightElbow.rotation.x = -0.62 * wake * armRaiseScale;
      rig.eyeSlitMat.emissiveIntensity = 1.7 + 1.05 * Math.sin(elapsed * 2.4 + phaseOffset) * wake;
    };

    const tick = () => {
      if (disposed) return;

      const elapsed = (performance.now() - startTs) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, elapsed - prevElapsed));
      prevElapsed = elapsed;

      const stillInIntro = introActiveRef.current && !reducedMotion && elapsed < INTRO_DURATION_S;
      audioRef.current?.syncTimeline(elapsed, stillInIntro);

      if (stillInIntro && elapsed - lastProgressUpdate > 0.08) {
        lastProgressUpdate = elapsed;
        setProgressPct(Math.min(100, (elapsed / INTRO_DURATION_S) * 100));
      }

      if (introActiveRef.current && !stillInIntro && !introReported) {
        introReported = true;
        setProgressPct(100);
        onIntroCompleteRef.current?.();
      }

      // Smooth pointer parallax damping
      const ptr = pointerRef.current;
      ptr.x = THREE.MathUtils.damp(ptr.x, ptr.tx, 3.0, dt);
      ptr.y = THREE.MathUtils.damp(ptr.y, ptr.ty, 3.0, dt);

      // Update live real-data screen CanvasTextures & 3D trading sculptures (~8 Hz)
      if (elapsed - lastPaintTime >= 0.12) {
        lastPaintTime = elapsed;
        // During Scene 6 hero iPhone reveal, cycle briskly through all 6 real app screens
        const phoneClock = stillInIntro && elapsed >= 14.8 ? (elapsed - 14.8) * 1.45 : elapsed;
        paintPhoneScreen(screens, marketRef.current, phoneClock, appTitleRef.current);
        paintHoloPanels(screens, marketRef.current, elapsed);
        tradingWorld.updateMarketData(
          marketRef.current.candles,
          marketRef.current.bubbles,
          marketRef.current.coins,
          appTitleRef.current,
        );
      }

      // Subtle transition light-flash pulses between major cuts (direct DOM mutation — zero React re-render)
      if (flashRef.current) {
        let flashAlpha = 0;
        if (stillInIntro) {
          // Hypercar rush-past cut (3.32s), Trading->Robots whip (6.52s), Climax burst (14.72s)
          const f1 = Math.max(0, 1 - Math.abs(elapsed - 3.36) / 0.22);
          const f2 = Math.max(0, 1 - Math.abs(elapsed - 6.56) / 0.18);
          const f3 = Math.max(0, 1 - Math.abs(elapsed - 14.76) / 0.24);
          flashAlpha = Math.max(f1 * 0.72, f2 * 0.35, f3 * 0.44);
        }
        flashRef.current.style.opacity = String(flashAlpha.toFixed(3));
      }

      // =========================================================================
      // ACT 1 (0.0 – 3.4s): HIGH-SPEED SUPERCAR TUNNEL
      // =========================================================================
      const inCarAct = stillInIntro && elapsed < 3.45;
      carSceneGroup.visible = inCarAct;
      arenaGroup.visible = !inCarAct;

      if (inCarAct) {
        sceneFog.density = 0.022;
        const u = Math.min(1, elapsed / 3.4);
        const carZ = THREE.MathUtils.lerp(-34, 18, Math.pow(u, 1.32));
        hypercar.root.position.set(0, 0, carZ);
        // Subtle aggressive acceleration squat + high-speed lane micro-vibration
        hypercar.bodyGroup.rotation.x = -0.022 * Math.sin(u * Math.PI);
        hypercar.bodyGroup.position.y = Math.sin(elapsed * 42) * 0.008;

        // Spin all 4 forged multi-spoke wheels at realistic high RPM
        const wheelAngle = elapsed * 38.0;
        hypercar.wheels.forEach((w) => {
          w.spinGroup.rotation.x = wheelAngle;
        });

        // Scroll wet asphalt highway fast beneath car
        if (roadTex) {
          roadTex.offset.y = -(elapsed * 9.5) % 1;
        }

        // Rocket speed-streak light particles past the viewer
        const scount = hypercar.streakSeeds.length / 4;
        for (let i = 0; i < scount; i++) {
          const sx = hypercar.streakSeeds[i * 4];
          const sy = hypercar.streakSeeds[i * 4 + 1];
          const z0 = hypercar.streakSeeds[i * 4 + 2];
          const sp = hypercar.streakSeeds[i * 4 + 3];
          const sz = (((z0 - elapsed * 62 * sp) % 140) + 140) % 140 - 70;
          _dummy.position.set(sx, sy, sz);
          _dummy.scale.set(1, 1, 1.2 + sp * 1.4);
          _dummy.updateMatrix();
          hypercar.speedStreaks.setMatrixAt(i, _dummy.matrix);
        }
        hypercar.speedStreaks.instanceMatrix.needsUpdate = true;

        // Dynamic low-slung tracking camera whipping from dead-ahead into a dramatic rush-past!
        const jitterX = Math.sin(elapsed * 37) * 0.025 * u;
        const jitterY = Math.cos(elapsed * 44) * 0.02 * u;
        if (elapsed < 2.05) {
          const p = smoothstep(0, 2.05, elapsed);
          _desiredPos.set(
            THREE.MathUtils.lerp(2.4, -2.55, p) + jitterX,
            THREE.MathUtils.lerp(1.05, 0.72, p) + jitterY,
            carZ + THREE.MathUtils.lerp(8.2, 5.2, p),
          );
          _desiredTarget.set(0, 0.62, carZ + 0.6);
        } else {
          // Camera locks low near road shoulder while hypercar BLOWS past at extreme speed!
          const passT = smoothstep(2.05, 3.4, elapsed);
          _desiredPos.set(-3.1 + jitterX, 0.76 + jitterY, THREE.MathUtils.lerp(4.0, 2.2, passT));
          _desiredTarget.set(0, 0.68, carZ - 0.8);
        }

        // Dynamic IMAX wide-angle speed surge as the hypercar tears past camera
        const surgeFov = baseFov + Math.sin(u * Math.PI) * 18;
        if (Math.abs(camera.fov - surgeFov) > 0.15) {
          camera.fov = surgeFov;
          camera.updateProjectionMatrix();
        }

        camera.position.copy(_desiredPos);
        camera.lookAt(_desiredTarget);
        if (composer) composer.render();
        else renderer.render(scene, camera);

        if (isSoftwareGl) afterDraw(tick);
        else frameId = window.requestAnimationFrame(tick);
        return;
      }

      // Restore crisp telephoto/luxury FOV after leaving tunnel
      if (Math.abs(camera.fov - baseFov) > 0.15) {
        camera.fov = THREE.MathUtils.damp(camera.fov, baseFov, 5.5, dt);
        camera.updateProjectionMatrix();
      }

      // =========================================================================
      // ACTS 2 – 6: COMMAND ROTUNDA, 3D TRADING WORLD, 3 ROBOTS, EAGLE & iPHONE
      // =========================================================================
      sceneFog.density = 0.036;

      // Rotating brass/emerald overhead halos & living dust motes
      stage.haloTop.rotation.z = elapsed * 0.1;
      stage.haloMid.rotation.z = -elapsed * 0.16;
      stage.holoGroup.position.y = 2.35 + Math.sin(elapsed * 0.65) * 0.05;

      // Floating 3D Crypto Bubble gentle drift-free buoyancy
      tradingWorld.bubblesGroup.children.forEach((child, i) => {
        if (typeof child.userData.baseY !== 'number') {
          child.userData.baseY = child.position.y;
        }
        child.position.y = (child.userData.baseY as number) + Math.sin(elapsed * 1.35 + i) * 0.08;
        child.lookAt(camera.position);
      });
      tradingWorld.tickerMesh.rotation.y = Math.sin(elapsed * 0.25) * 0.14;

      // Show luminous brand crest prominently in Scene 5 Climax & gently behind page after intro
      const crestAlpha = stillInIntro
        ? elapsed >= 12.6 && elapsed < 15.2
          ? smoothstep(12.6, 13.4, elapsed) * (1 - smoothstep(14.7, 15.2, elapsed))
          : 0
        : 0.72;
      crestMat.opacity = crestAlpha;

      // Show 3D trading candlestick sculpture boldly in Scene 2 & subtly integrated thereafter
      tradingWorld.candlesGroup.visible = !stillInIntro || elapsed < 15.2;
      const tradingBoost = stillInIntro && elapsed < 6.8 ? 1.15 : 0.78;
      tradingWorld.candlesGroup.scale.setScalar(tradingBoost);
      tradingWorld.candlesGroup.position.set(
        0,
        stillInIntro && elapsed < 6.8 ? 0.65 : 1.35,
        stillInIntro && elapsed < 6.8 ? -0.4 : -3.2,
      );

      // Show holograms prominently from Scene 3 onward
      stage.holoGroup.visible = !stillInIntro || elapsed >= 5.8;

      // Dust motes
      const dcount = stage.dustSeeds.length / 4;
      for (let i = 0; i < dcount; i++) {
        const r = stage.dustSeeds[i * 4];
        const a0 = stage.dustSeeds[i * 4 + 1];
        const y0 = stage.dustSeeds[i * 4 + 2];
        const sp = stage.dustSeeds[i * 4 + 3];
        const a = a0 + elapsed * 0.06 * sp;
        _dummy.position.set(Math.cos(a) * r, y0 + Math.sin(elapsed * 0.55 * sp + i) * 0.25, Math.sin(a) * r - 0.8);
        _dummy.scale.setScalar(0.75 + 0.35 * Math.sin(elapsed * 1.6 + i));
        _dummy.updateMatrix();
        stage.dustMesh.setMatrixAt(i, _dummy.matrix);
      }
      stage.dustMesh.instanceMatrix.needsUpdate = true;

      // 3 Sentinel AI Robots in synchronized cinematic formation
      const robotWake = reducedMotion ? 1 : smoothstep(6.2, 8.2, elapsed);
      const showRobots = !stillInIntro || elapsed >= 6.0;
      robotCenter.root.visible = showRobots;
      robotLeft.root.visible = showRobots;
      robotRight.root.visible = showRobots;
      animateRobot(robotCenter, elapsed, robotWake, 0.0, ptr.x, 1.05);
      animateRobot(robotLeft, elapsed, robotWake, 1.8, ptr.x, 0.8);
      animateRobot(robotRight, elapsed, robotWake, 3.4, ptr.x, 0.85);

      // Living Golden Eagle — Flight in Act 4 (9.8–12.7s) -> Flush perch landing & blinking
      const flightStart = 9.75;
      const flightEnd = 12.65;
      const isFlying = !reducedMotion && elapsed >= flightStart && elapsed < flightEnd;
      const isWaiting = !reducedMotion && elapsed < flightStart;

      if (isWaiting) {
        eagle.root.visible = false;
      } else if (isFlying) {
        eagle.root.visible = true;
        const u = (elapsed - flightStart) / (flightEnd - flightStart);
        const eased = smoothstep(0, 1, u);
        flightCurve.getPointAt(eased, _eaglePos);
        flightCurve.getPointAt(Math.min(1, eased + 0.02), _eagleAhead);
        eagle.root.position.copy(_eaglePos);
        eagle.root.lookAt(_eagleAhead);

        const flare = smoothstep(0.72, 1.0, u);
        eagle.bodyGroup.rotation.z = Math.sin(u * Math.PI * 1.8) * 0.38 * (1 - flare);
        eagle.bodyGroup.rotation.x = -flare * 0.44;

        const beatFreq = THREE.MathUtils.lerp(6.4, 9.2, flare);
        const beat = Math.sin(elapsed * beatFreq);
        const shoulderFlap = beat * (0.62 + flare * 0.22);
        const elbowLag = Math.sin(elapsed * beatFreq - 0.55) * 0.44;
        const wristLag = Math.sin(elapsed * beatFreq - 1.05) * 0.36;

        eagle.leftWing.shoulder.rotation.set(0, 0, -shoulderFlap);
        eagle.leftWing.elbow.rotation.set(0, 0, -elbowLag);
        eagle.leftWing.wrist.rotation.set(0, 0.14, -wristLag);

        eagle.rightWing.shoulder.rotation.set(0, 0, shoulderFlap);
        eagle.rightWing.elbow.rotation.set(0, 0, elbowLag);
        eagle.rightWing.wrist.rotation.set(0, -0.14, wristLag);

        eagle.tailGroup.rotation.x = 0.2 + flare * 0.45;
        eagle.tailGroup.scale.setScalar(1.0 + flare * 0.22);
        eagle.legsGroup.position.y = THREE.MathUtils.lerp(0.18, 0.0, flare);
        eagle.headGroup.rotation.set(flare * 0.12, 0, 0);
      } else {
        eagle.root.visible = true;
        const fold = reducedMotion ? 1 : smoothstep(flightEnd, flightEnd + 0.85, elapsed);
        eagle.root.position.set(PERCH_POS_X, PERCH_TOP_Y + 0.02, PERCH_POS_Z);
        eagle.root.rotation.set(0, 0.62 + ptr.x * 0.12, 0);

        eagle.bodyGroup.rotation.set(THREE.MathUtils.lerp(-0.32, 0.06, fold), 0, 0);
        eagle.bodyGroup.position.y = Math.sin(elapsed * 1.4) * 0.015;
        eagle.headGroup.rotation.y = reducedMotion ? 0 : Math.sin(elapsed * 0.52) * 0.46 + ptr.x * 0.18;
        eagle.headGroup.rotation.x = reducedMotion ? 0 : Math.sin(elapsed * 0.38) * 0.08;

        const sZ = THREE.MathUtils.lerp(0.1, 1.18, fold);
        const sY = THREE.MathUtils.lerp(0.0, 1.05, fold);
        const eZ = THREE.MathUtils.lerp(0.05, 0.38, fold);
        const wZ = THREE.MathUtils.lerp(0.0, 0.35, fold);

        eagle.leftWing.shoulder.rotation.set(0.32 * fold, sY, sZ);
        eagle.leftWing.elbow.rotation.set(0.15 * fold, 0.42 * fold, eZ);
        eagle.leftWing.wrist.rotation.set(0, 0.25 * fold, wZ);

        eagle.rightWing.shoulder.rotation.set(0.32 * fold, -sY, -sZ);
        eagle.rightWing.elbow.rotation.set(0.15 * fold, -0.42 * fold, -eZ);
        eagle.rightWing.wrist.rotation.set(0, -0.25 * fold, -wZ);

        eagle.tailGroup.rotation.x = 0.56;
        eagle.tailGroup.scale.setScalar(0.86);
        eagle.legsGroup.position.y = 0;
      }

      // Natural raptor blink cycle
      let lidClose = 0;
      if (!reducedMotion) {
        const bMod = elapsed % 4.3;
        if (bMod > 3.85 && bMod < 4.15) {
          lidClose = Math.sin(((bMod - 3.85) / 0.3) * Math.PI);
        }
      }
      for (const lid of eagle.upperLids) lid.rotation.x = THREE.MathUtils.lerp(-0.85, 0.14, lidClose);
      for (const lid of eagle.lowerLids) lid.rotation.x = THREE.MathUtils.lerp(Math.PI + 0.95, Math.PI - 0.12, lidClose);

      // =========================================================================
      // ACT 6 (14.8 – 18.8s): DRAMATIC SLOWDOWN & HERO iPHONE 17 PRO REVEAL
      // =========================================================================
      if (stillInIntro && elapsed >= 14.75) {
        const reveal = smoothstep(14.75, 16.45, elapsed);
        const settleSpin = 1 - smoothstep(14.9, 17.0, elapsed);
        iphone.root.visible = true;
        iphone.root.position.set(
          THREE.MathUtils.lerp(0.65, 0.0, reveal),
          THREE.MathUtils.lerp(2.55, 2.02, reveal) + Math.sin(elapsed * 0.9) * 0.035,
          THREE.MathUtils.lerp(-1.2, 4.95, reveal),
        );
        iphone.root.scale.setScalar(THREE.MathUtils.lerp(0.55, isPortrait ? 0.95 : 1.06, reveal));
        // Graceful slow-motion 3/4 spin showcasing triple sapphire rear cameras -> live OLED screen
        iphone.root.rotation.set(
          -0.04 * settleSpin,
          settleSpin * Math.PI * 1.18 + Math.sin(elapsed * 0.6) * 0.05,
          0.03 * settleSpin,
        );
        phoneSpot.intensity = THREE.MathUtils.lerp(0, 32, reveal);
      } else {
        // Hide intro 3D phone once intro finishes so zero duplicate clashes with IPhone17VideoShowcase
        iphone.root.visible = false;
        phoneSpot.intensity = 0;
      }

      // =========================================================================
      // 6-ACT HOLLYWOOD CAMERA CHOREOGRAPHY
      // =========================================================================
      if (stillInIntro) {
        if (elapsed < 6.6) {
          // ACT 2: Fast dynamic dolly sweep right through the 3D live trading candlestick world!
          const p = smoothstep(3.4, 6.6, elapsed);
          _desiredPos.set(
            THREE.MathUtils.lerp(-4.8, 4.4, p),
            THREE.MathUtils.lerp(2.1, 3.0, p),
            THREE.MathUtils.lerp(6.8, 5.2, p),
          );
          _desiredTarget.set(0, 2.1, -0.8);
        } else if (elapsed < 9.8) {
          // ACT 3: Low heroic arc unveiling the 3 Sentinel AI Robots inside the Command Rotunda
          const p = smoothstep(6.6, 9.8, elapsed);
          _desiredPos.set(
            THREE.MathUtils.lerp(4.4, -0.6, p),
            THREE.MathUtils.lerp(1.5, 2.25, p),
            THREE.MathUtils.lerp(6.4, 6.9, p),
          );
          _desiredTarget.set(0.05, 1.95, -0.45);
        } else if (elapsed < 13.0) {
          // ACT 4: Tracking the living Golden Eagle swooping between halos & landing on gold monolith
          const p = smoothstep(9.8, 13.0, elapsed);
          _desiredPos.set(
            THREE.MathUtils.lerp(2.8, -0.35, p),
            THREE.MathUtils.lerp(2.6, 2.75, p),
            THREE.MathUtils.lerp(7.6, 8.3, p),
          );
          _desiredTarget.set(
            THREE.MathUtils.lerp(0.9, PERCH_POS_X * 0.72, p),
            THREE.MathUtils.lerp(3.1, 2.15, p),
            THREE.MathUtils.lerp(0.6, PERCH_POS_Z * 0.72, p),
          );
        } else if (elapsed < 14.8) {
          // ACT 5: Grand Rose AI Experience Climax wide hero shot
          const p = smoothstep(13.0, 14.8, elapsed);
          _desiredPos.set(
            THREE.MathUtils.lerp(-0.35, 0.25, p),
            THREE.MathUtils.lerp(2.75, 2.42, p),
            THREE.MathUtils.lerp(8.3, isPortrait ? 12.2 : 10.6, p),
          );
          _desiredTarget.set(0, 2.45, -0.6);
        } else {
          // ACT 6: Sudden silky slowdown framing the brushed-gold titanium iPhone 17 Pro dead-center!
          const p = smoothstep(14.8, 17.0, elapsed);
          _desiredPos.set(
            THREE.MathUtils.lerp(0.25, 0.0, p),
            THREE.MathUtils.lerp(2.42, 2.02, p),
            THREE.MathUtils.lerp(isPortrait ? 12.2 : 10.6, isPortrait ? 10.6 : 9.4, p),
          );
          _desiredTarget.set(0, 2.02, 4.95);
        }
      } else {
        // Calm signature background stage behind the Rose AI Signals page with subtle parallax
        _desiredPos.set(-0.55 + ptr.x * 0.75, 2.48 - ptr.y * 0.35, isPortrait ? 11.8 : 10.2);
        _desiredTarget.set(-0.45, 2.15, 0.0);
      }

      const dampSpeed = stillInIntro && elapsed >= 14.8 ? 2.4 : 4.2;
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredPos.x, dampSpeed, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredPos.y, dampSpeed, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredPos.z, dampSpeed, dt);
      _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredTarget.x, dampSpeed, dt);
      _camTarget.y = THREE.MathUtils.damp(_camTarget.y, _desiredTarget.y, dampSpeed, dt);
      _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _desiredTarget.z, dampSpeed, dt);

      // Sweeping champagne studio rim glint across brushed-gold iPhone bevels in Act 6
      if (stillInIntro && elapsed >= 14.75) {
        phoneSpot.position.set(
          Math.sin((elapsed - 14.75) * 1.15) * 4.2,
          3.1,
          7.6,
        );
      }

      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);

      if (composer) composer.render();
      else renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', resize);

      [
        ...stage.geometries,
        ...robotCenter.geometries,
        ...robotLeft.geometries,
        ...robotRight.geometries,
        ...eagle.geometries,
        ...iphone.geometries,
        ...hypercar.geometries,
        ...tradingWorld.geometries,
      ].forEach((g) => g.dispose());

      [
        ...stage.materials,
        ...robotCenter.materials,
        ...robotLeft.materials,
        ...robotRight.materials,
        ...eagle.materials,
        ...iphone.materials,
        ...hypercar.materials,
        ...tradingWorld.materials,
        ...mats.materials,
      ].forEach((m) => m.dispose());

      [...mats.textures, ...hypercar.textures].forEach((t) => t.dispose());
      tradingWorld.disposeDynamic();
      screens.dispose();
      envTarget.dispose();
      if (bloomPass) bloomPass.dispose();
      if (composer) composer.dispose();
      renderer.dispose();
      if (canvas.parentNode === mount) {
        mount.removeChild(canvas);
      }
    };
  }, [reducedMotion]);

  return (
    <>
      <div
        ref={mountRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#030706]"
      />

      {/* Cinematic cut-flash impact layer (zero layout cost, direct opacity ref) */}
      <div
        ref={flashRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          background: 'radial-gradient(circle at 50% 50%, rgba(209,250,229,0.92), rgba(16,185,129,0.35) 52%, transparent 80%)',
        }}
        className="pointer-events-none fixed inset-0 z-10"
      />

      {/* Minimal Cinema Controls (Hoisted cleanly at z-40 so clicks are always reliable) */}
      {introActive && !reducedMotion && (
        <>
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-[2px] bg-white/10">
            <div
              className="h-full"
              style={{
                width: `${progressPct}%`,
                background: 'linear-gradient(90deg, #10b981 0%, #34d399 65%, #f5d77f 100%)',
              }}
            />
          </div>

          <div className="pointer-events-auto fixed inset-x-3 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 flex flex-wrap items-center justify-center gap-2 sm:inset-x-auto sm:right-8 sm:bottom-7 sm:justify-end sm:gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSoundEnabled(false);
                onOpenVault();
              }}
              className="inline-flex min-h-[42px] items-center rounded-full border border-white/25 bg-[#030907]/92 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#dff7ec] transition hover:border-[#34d399] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] sm:px-4 sm:text-[11px] sm:tracking-[0.16em]"
            >
              3D Vault
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute commercial sound' : 'Enable commercial sound'}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#34d399]/45 bg-[#030907]/92 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#dff7ec] transition hover:border-[#f5d77f] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] sm:gap-2 sm:px-4 sm:text-[11px] sm:tracking-[0.16em]"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 shrink-0 text-[#9bb8aa]" />
              )}
              <span className="sm:hidden">{soundEnabled ? 'On' : 'Sound'}</span>
              <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Enable Sound'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSoundEnabled(false);
                onSkipIntro();
              }}
              className="inline-flex min-h-[42px] items-center rounded-full border border-[#d4af37]/55 bg-[#030907]/92 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f5d77f] transition hover:border-[#34d399] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] sm:px-5 sm:text-[11px] sm:tracking-[0.18em]"
            >
              Skip Intro
            </button>
          </div>
        </>
      )}
    </>
  );
}

/**
 * Unified 3D Experience controller exclusively for `/app/signals`.
 * Launches directly into the interactive ChronoRose Quantum Orrery (Swiss tourbillon
 * fused with live orbiting crypto planets, 4 lighting moods & exploded view slider),
 * with one-click switching to the full 6-Act Supercar→Trading→Robots→Eagle→iPhone Film.
 * Only ONE WebGL context is ever mounted at a time for optimal mobile Android performance.
 */
export function RoseSignalsLuxury3DCommercial(props: RoseSignalsLuxury3DCommercialProps) {
  const [mode, setMode] = useState<'orrery' | 'commercial'>('commercial');
  const [filmRunKey, setFilmRunKey] = useState(0);

  if (mode === 'commercial') {
    return (
      <SixActCommercialPlayer
        key={filmRunKey}
        {...props}
        onOpenVault={() => setMode('orrery')}
      />
    );
  }

  return (
    <QuantumOrreryStage
      appTitle={props.appTitle}
      reducedMotion={props.reducedMotion}
      interactive={props.introActive && !props.reducedMotion}
      onEnterPage={props.onSkipIntro}
      onPlayCommercial={() => {
        setFilmRunKey((k) => k + 1);
        setMode('commercial');
      }}
    />
  );
}
