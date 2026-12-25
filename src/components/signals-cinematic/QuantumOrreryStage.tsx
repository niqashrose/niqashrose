import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, Film, Layers, Volume2, VolumeX } from 'lucide-react';
import { createLuxuryMaterialPack } from './pbrMaterialLibrary';
import { buildQuantumOrrery3D } from './buildQuantumOrrery3D';
import { QuantumOrreryAudio } from './quantumOrreryAudio';
import type { LiveBubbleEntry, LiveMarketCandle } from './liveHoloScreenPainter';

type MoodId = 'gold' | 'emerald' | 'platinum' | 'rose';

interface MoodPreset {
  id: MoodId;
  label: string;
  swatch: string;
  bg: number;
  hemiSky: number;
  keyColor: number;
  rimColor: number;
  accent: number;
  gold: number;
  crystal: number;
}

const MOODS: MoodPreset[] = [
  {
    id: 'gold',
    label: 'Obsidian Gold',
    swatch: '#e6c166',
    bg: 0x040706,
    hemiSky: 0x8ef7ce,
    keyColor: 0xffebc2,
    rimColor: 0x10b981,
    accent: 0x34d399,
    gold: 0xe6c166,
    crystal: 0xd1fae5,
  },
  {
    id: 'emerald',
    label: 'Emerald Vault',
    swatch: '#10b981',
    bg: 0x020c08,
    hemiSky: 0x6ee7b7,
    keyColor: 0xd1fae5,
    rimColor: 0x059669,
    accent: 0x10b981,
    gold: 0xa7f3d0,
    crystal: 0x6ee7b7,
  },
  {
    id: 'platinum',
    label: 'Arctic Silver',
    swatch: '#cbd5e1',
    bg: 0x050911,
    hemiSky: 0x93c5fd,
    keyColor: 0xf1f5f9,
    rimColor: 0x38bdf8,
    accent: 0x38bdf8,
    gold: 0xdbeafe,
    crystal: 0xbae6fd,
  },
  {
    id: 'rose',
    label: 'Rose Dusk',
    swatch: '#f4a798',
    bg: 0x0c0508,
    hemiSky: 0xfecdd3,
    keyColor: 0xffedd5,
    rimColor: 0xf43f5e,
    accent: 0xfb7185,
    gold: 0xf4c29f,
    crystal: 0xfde2e8,
  },
];

function safeNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export interface QuantumOrreryStageProps {
  appTitle?: string;
  reducedMotion: boolean;
  interactive: boolean;
  onEnterPage: () => void;
  onPlayCommercial: () => void;
}

const _bgColor = new THREE.Color();
const _targetBg = new THREE.Color();
const _targetHemi = new THREE.Color();
const _targetKey = new THREE.Color();
const _targetRim = new THREE.Color();

/**
 * Interactive ChronoRose Quantum Orrery 3D Showcase strictly for `/app/signals`.
 * Features 360° OrbitControls, exploded horology mechanism slider, 4 studio lighting
 * moods, real live `/api/market/*` orbiting crypto planets & candlestick crown,
 * muted-by-default gentle escapement soundscape, and one-tap switch to the 6-Act Film.
 */
export function QuantumOrreryStage({
  appTitle = 'Trade With Rose',
  reducedMotion,
  interactive,
  onEnterPage,
  onPlayCommercial,
}: QuantumOrreryStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<QuantumOrreryAudio | null>(null);

  const [moodId, setMoodId] = useState<MoodId>('gold');
  const [explodePct, setExplodePct] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);

  const moodRef = useRef<MoodPreset>(MOODS[0]);
  const explodeRef = useRef(0);
  const interactiveRef = useRef(interactive);
  const marketRef = useRef<{ bubbles: LiveBubbleEntry[]; candles: LiveMarketCandle[] }>({
    bubbles: [],
    candles: [],
  });

  useEffect(() => {
    moodRef.current = MOODS.find((m) => m.id === moodId) || MOODS[0];
  }, [moodId]);

  useEffect(() => {
    explodeRef.current = explodePct / 100;
  }, [explodePct]);

  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);

  useEffect(() => {
    const a = new QuantumOrreryAudio();
    audioRef.current = a;
    return () => {
      a.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setMuted(!soundEnabled);
  }, [soundEnabled]);

  // Poll strictly real backend market endpoints for orbiting planets & 360° candle crown
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [bubbleRes, klineRes] = await Promise.allSettled([
          fetch('/api/market/futures/bubbles?exchange=all&timeframe=24h&limit=16', { cache: 'no-store' }),
          fetch('/api/market/klines?exchange=binance&marketType=spot&symbol=BTCUSDT&interval=15m&limit=24', {
            cache: 'no-store',
          }),
        ]);
        let bubbles: LiveBubbleEntry[] = [];
        let candles: LiveMarketCandle[] = [];

        if (bubbleRes.status === 'fulfilled' && bubbleRes.value.ok) {
          const j = (await bubbleRes.value.json()) as {
            items?: Array<{ canonicalSymbol?: string; baseSymbol?: string; lastPrice?: number; changes?: Record<string, number | null> }>;
          };
          if (Array.isArray(j.items)) {
            bubbles = j.items
              .map((b) => ({
                symbol: String(b.canonicalSymbol || b.baseSymbol || '').toUpperCase(),
                lastPrice: safeNum(b.lastPrice),
                change24h: safeNum(b.changes?.['24h']),
              }))
              .filter((b) => b.symbol && b.lastPrice > 0)
              .sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h))
              .slice(0, 8);
          }
        }

        if (klineRes.status === 'fulfilled' && klineRes.value.ok) {
          const j = (await klineRes.value.json()) as { candles?: Array<Record<string, unknown>> };
          if (Array.isArray(j.candles)) {
            candles = j.candles
              .slice(-24)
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

        if (!active) return;
        marketRef.current = {
          bubbles: bubbles.length > 0 ? bubbles : marketRef.current.bubbles,
          candles: candles.length > 0 ? candles : marketRef.current.candles,
        };
      } catch {
        // preserve previous live snapshot
      }
    };
    void load();
    const id = window.setInterval(() => {
      if (!document.hidden) void load();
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

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    _bgColor.setHex(MOODS[0].bg);
    scene.background = _bgColor;
    const sceneFog = new THREE.FogExp2(MOODS[0].bg, 0.038);
    scene.fog = sceneFog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      90,
    );
    camera.position.set(0.4, 3.35, 10.6);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 2.55, 0);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.autoRotate = !isSoftwareGl && !reducedMotion;
    controls.autoRotateSpeed = 0.55;
    controls.minDistance = 5.2;
    controls.maxDistance = 17.5;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minPolarAngle = 0.32;
    controls.update();

    // Balanced studio 3-point rig + warm/cool contrast + softboxes
    const hemi = new THREE.HemisphereLight(MOODS[0].hemiSky, 0x120f0a, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(MOODS[0].keyColor, 2.75);
    keyLight.position.set(-4.8, 9.2, 7.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 7.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(MOODS[0].rimColor, 2.45);
    rimLight.position.set(6.8, 4.6, -6.2);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0x34d399, 18, 12, 2);
    coreLight.position.set(0, 2.65, 0);
    scene.add(coreLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const sbA = new THREE.RectAreaLight(0xffe7b3, 3.2, 3.4, 5.6);
      sbA.position.set(-5.0, 4.0, 5.5);
      sbA.lookAt(0, 2.6, 0);
      scene.add(sbA);
      const sbB = new THREE.RectAreaLight(0x34d399, 3.0, 3.6, 5.0);
      sbB.position.set(5.4, 3.6, 3.2);
      sbB.lookAt(0, 2.6, 0);
      scene.add(sbB);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const mats = createLuxuryMaterialPack(maxAniso, isSoftwareGl);

    // Reflective obsidian studio floor extending seamlessly into horizon fog
    const floorGeo = new THREE.CircleGeometry(36, 72);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(floorGeo, mats.obsidianFloor);
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle floating star/dust field around the timepiece
    const moteCount = 140;
    const moteGeo = new THREE.SphereGeometry(0.024, 6, 6);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xf5d77f,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const moteMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    moteMesh.frustumCulled = false;
    const moteSeeds = new Float32Array(moteCount * 4);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < moteCount; i++) {
      moteSeeds[i * 4] = 3.2 + Math.random() * 8.5;
      moteSeeds[i * 4 + 1] = Math.random() * Math.PI * 2;
      moteSeeds[i * 4 + 2] = 0.4 + Math.random() * 6.0;
      moteSeeds[i * 4 + 3] = 0.16 + Math.random() * 0.35;
    }
    scene.add(moteMesh);

    const orrery = buildQuantumOrrery3D(mats, isSoftwareGl);
    scene.add(orrery.root);

    const resize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      const portrait = w / h < 0.85;
      camera.aspect = w / h;
      camera.fov = portrait ? 54 : 40;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const startTs = performance.now();
    let prevElapsed = 0;
    let lastDataSync = -1;
    let lastMoodId: MoodId = 'gold';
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

    const tick = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startTs) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, elapsed - prevElapsed));
      prevElapsed = elapsed;

      controls.enabled = interactiveRef.current;
      controls.update();

      // Smoothly interpolate studio lighting moods
      const m = moodRef.current;
      _targetBg.setHex(m.bg);
      _bgColor.lerp(_targetBg, Math.min(1, dt * 4.0));
      sceneFog.color.copy(_bgColor);

      _targetHemi.setHex(m.hemiSky);
      hemi.color.lerp(_targetHemi, Math.min(1, dt * 4.0));

      _targetKey.setHex(m.keyColor);
      keyLight.color.lerp(_targetKey, Math.min(1, dt * 4.0));

      _targetRim.setHex(m.rimColor);
      rimLight.color.lerp(_targetRim, Math.min(1, dt * 4.0));
      coreLight.color.lerp(_targetRim, Math.min(1, dt * 4.0));

      if (m.id !== lastMoodId) {
        lastMoodId = m.id;
        orrery.setMoodAccent(m.accent, m.gold, m.crystal);
      }

      if (elapsed - lastDataSync >= 0.4) {
        lastDataSync = elapsed;
        orrery.setMarketData(marketRef.current.bubbles, marketRef.current.candles);
      }

      orrery.update(elapsed, dt, explodeRef.current, camera.position);

      for (let i = 0; i < moteCount; i++) {
        const r = moteSeeds[i * 4];
        const a0 = moteSeeds[i * 4 + 1];
        const y0 = moteSeeds[i * 4 + 2];
        const sp = moteSeeds[i * 4 + 3];
        const a = a0 + elapsed * sp * 0.14;
        dummy.position.set(Math.cos(a) * r, y0 + Math.sin(elapsed * 0.55 + i) * 0.22, Math.sin(a) * r);
        dummy.scale.setScalar(0.75 + 0.3 * Math.sin(elapsed * 1.4 + i));
        dummy.updateMatrix();
        moteMesh.setMatrixAt(i, dummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', resize);
      controls.dispose();

      floorGeo.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      orrery.geometries.forEach((g) => g.dispose());
      orrery.materials.forEach((m) => m.dispose());
      orrery.disposeDynamic();
      mats.materials.forEach((m) => m.dispose());
      mats.textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === mount) {
        mount.removeChild(canvas);
      }
    };
  }, [reducedMotion]);

  return (
    <>
      {/* Isolated Full-Viewport WebGL Mount (interactive drag-to-orbit when in showcase mode) */}
      <div
        ref={mountRef}
        aria-hidden={!interactive}
        className={`fixed inset-0 z-0 bg-[#040706] ${interactive ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
      />

      {interactive && (
        <>
          {/* Minimal Top-Left Luxury Spec Badge (zero clutter, zero center occlusion) */}
          <div className="pointer-events-none fixed left-4 top-20 z-30 sm:left-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#f5d77f]">
              {appTitle} · Live 3D Vault
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              ChronoRose Quantum Orrery
            </h2>
            <p className="mt-0.5 text-[11px] text-[#a7c4b8]">
              Drag to orbit 360° · Pinch/scroll to zoom
            </p>
          </div>

          {/* Collapsible Sleek Bottom Control Dock (no backdrop-blur over WebGL) */}
          <div className="pointer-events-auto fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[min(920px,94vw)] -translate-x-1/2 flex-col items-center">
            <button
              type="button"
              onClick={() => setDockOpen((p) => !p)}
              className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/45 bg-[#050b09]/92 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f5d77f] cursor-pointer hover:border-[#34d399]"
            >
              {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
              <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
            </button>

            {dockOpen && (
              <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#34d399]/30 bg-[#050b09]/92 px-4 py-3 shadow-2xl">
                {/* Exploded Horology Slider */}
                <label className="flex min-w-[160px] flex-1 items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#cfe8dc]">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-[#f5d77f]" />
                  <span>Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={explodePct}
                    onChange={(e) => setExplodePct(Number(e.target.value))}
                    className="h-1 flex-1 cursor-pointer accent-[#34d399]"
                  />
                  <span className="w-8 text-right font-mono-tabular text-[#f5d77f]">{explodePct}%</span>
                </label>

                {/* Lighting Mood Swatches */}
                <div className="flex items-center gap-1.5" role="group" aria-label="Lighting mood">
                  {MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      title={m.label}
                      aria-label={m.label}
                      onClick={() => setMoodId(m.id)}
                      className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                        moodId === m.id ? 'scale-110 border-white' : 'border-white/25 hover:border-white/70'
                      }`}
                      style={{ backgroundColor: m.swatch }}
                    />
                  ))}
                </div>

                {/* Audio, 6-Act Film & Enter Signals Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((p) => !p)}
                    aria-label={soundEnabled ? 'Mute soundscape' : 'Enable soundscape'}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#34d399]/40 bg-[#08130f] px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#dff7ec] cursor-pointer hover:border-[#f5d77f]"
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 text-[#34d399]" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-[#9bb8aa]" />
                    )}
                    <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Sound'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSoundEnabled(false);
                      onPlayCommercial();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#d4af37]/55 bg-[#120e07] px-3.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f5d77f] cursor-pointer hover:border-[#34d399] hover:text-white"
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>6-Act Film</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSoundEnabled(false);
                      onEnterPage();
                    }}
                    className="inline-flex h-9 items-center rounded-full bg-[#10b981] px-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#03120c] cursor-pointer hover:bg-[#34d399]"
                  >
                    Enter Signals
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
