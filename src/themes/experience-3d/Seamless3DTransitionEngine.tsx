import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Experience3DDesignId } from '../../types/experience3d';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import {
  MIN_WARMUP_FRAMES,
  canBeginSeamlessMorph,
  computeSmootherstep,
  resolveSafePixelRatio,
  resolveTransitionDurationMs,
} from './transitionController';
import {
  buildManagedWorldScene,
  createSeamlessMorphComposer,
  createShared3DRendererResources,
  type ManagedWorldScene,
} from './worldSceneFactory';

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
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

export interface Seamless3DTransitionEngineProps {
  /** The world that should be actively displayed right now (or morphed into seamlessly). */
  targetDesignId: Experience3DDesignId;
  /** Optional next upcoming world to intelligently preload in GPU memory before rotation begins. */
  preloadDesignId: Experience3DDesignId | null;
  scrollProgressRef: React.MutableRefObject<number>;
  moodPhaseRef: React.MutableRefObject<number>;
  marketRef: React.MutableRefObject<LiveUniverseMarketSnapshot>;
  reducedMotion?: boolean;
  forceMobileFraming?: boolean;
  onTransitionStateChange?: (info: {
    displayedDesignId: Experience3DDesignId;
    isTransitioning: boolean;
  }) => void;
  onStagingFailed?: (failedDesignId: Experience3DDesignId) => void;
  onContextLost?: () => void;
}

interface StagingSlot {
  designId: Experience3DDesignId;
  world: ManagedWorldScene | null;
  warmupFrames: number;
  failed: boolean;
  building: boolean;
}

const _blendAccent = new THREE.Color();

/**
 * Website-Wide Persistent Single-Renderer Seamless 3D World Transition Engine.
 *
 * Guarantees across EVERY page of the website:
 * 1. ONE persistent WebGLRenderer + shared RoomEnvironment IBL (never tears down WebGL on swaps).
 * 2. Intelligent preloading & offscreen warm-up of ONLY the next single scene (bounded VRAM).
 * 3. Hard zero-black-screen gate: current world remains 100% live & visible until next world has
 *    compiled shaders and rendered warm-up frames into its offscreen HDR RenderTarget.
 * 4. Dual-scene HDR GLSL spatial morph & luminous atmospheric blend (and frozen-live-frame to
 *    live-incoming shader morph on Software WebGL — zero black screen anywhere!).
 * 5. Immediate GPU disposal of outgoing world geometry/materials/textures once morph completes.
 */
export function Seamless3DTransitionEngine({
  targetDesignId,
  preloadDesignId,
  scrollProgressRef,
  moodPhaseRef,
  marketRef,
  reducedMotion = false,
  forceMobileFraming = false,
  onTransitionStateChange,
  onStagingFailed,
  onContextLost,
}: Seamless3DTransitionEngineProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  const targetDesignRef = useRef<Experience3DDesignId>(targetDesignId);
  const preloadDesignRef = useRef<Experience3DDesignId | null>(preloadDesignId);
  const reducedMotionRef = useRef(reducedMotion);
  const forceMobileRef = useRef(forceMobileFraming);
  const onTransitionChangeRef = useRef(onTransitionStateChange);
  const onStagingFailedRef = useRef(onStagingFailed);
  const onContextLostRef = useRef(onContextLost);

  targetDesignRef.current = targetDesignId;
  preloadDesignRef.current = preloadDesignId;
  reducedMotionRef.current = reducedMotion;
  forceMobileRef.current = forceMobileFraming;
  onTransitionChangeRef.current = onTransitionStateChange;
  onStagingFailedRef.current = onStagingFailed;
  onContextLostRef.current = onContextLost;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let viewWidth = Math.max(1, container.clientWidth || window.innerWidth);
    let viewHeight = Math.max(1, container.clientHeight || window.innerHeight);

    const computeIsMobile = () => forceMobileRef.current || viewWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !computeIsMobile(),
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onContextLostRef.current?.();
      return;
    }
    const initDpr = resolveSafePixelRatio({
      devicePixelRatio: window.devicePixelRatio || 1,
      isSoftwareGl,
      isMobile: computeIsMobile(),
      isMorphing: false,
    });

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(initDpr.canvasDpr);
    renderer.setSize(viewWidth, viewHeight, false);
    renderer.shadowMap.enabled = !isSoftwareGl && !computeIsMobile();
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const shared = createShared3DRendererResources(renderer);
    const morphComposer = createSeamlessMorphComposer();

    // Choose HDR HalfFloat render targets when supported by WebGL2 GPU so ACESFilmicToneMapping
    // in our composite shader matches direct-to-screen rendering identically with zero pop.
    const gl = renderer.getContext();
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const supportsHalfFloat = isWebGL2
      ? Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
      : Boolean(gl.getExtension('OES_texture_half_float') && gl.getExtension('EXT_color_buffer_half_float'));

    const rtOptions: THREE.RenderTargetOptions = {
      type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    };

    const rtWidth = Math.max(1, Math.round(viewWidth * initDpr.targetDpr));
    const rtHeight = Math.max(1, Math.round(viewHeight * initDpr.targetDpr));
    const rtFrom = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtOptions);
    const rtTo = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtOptions);
    rtFrom.texture.colorSpace = THREE.NoColorSpace;
    rtTo.texture.colorSpace = THREE.NoColorSpace;

    // Active visible world + optional single staging world (max 2 worlds in VRAM ever!)
    let activeWorld: ManagedWorldScene | null = null;
    let staging: StagingSlot | null = null;

    // Active morph state
    let isMorphing = false;
    let morphStartTs = 0;
    let morphDurationMs = 2800;
    let softwareFrozeOutgoing = false;
    let preloadTimer: number | null = null;
    let lastReportedDesign: Experience3DDesignId | null = null;
    let lastReportedTransitioning = false;

    const reportStatus = (designId: Experience3DDesignId, transitioning: boolean) => {
      if (lastReportedDesign === designId && lastReportedTransitioning === transitioning) return;
      lastReportedDesign = designId;
      lastReportedTransitioning = transitioning;
      onTransitionChangeRef.current?.({
        displayedDesignId: designId,
        isTransitioning: transitioning,
      });
    };

    const disposeStaging = () => {
      if (preloadTimer !== null) {
        window.clearTimeout(preloadTimer);
        preloadTimer = null;
      }
      if (staging?.world) {
        staging.world.dispose();
      }
      staging = null;
    };

    const buildWorldSafe = (designId: Experience3DDesignId): ManagedWorldScene | null => {
      try {
        return buildManagedWorldScene({
          designId,
          shared,
          width: viewWidth,
          height: viewHeight,
          initialScroll: scrollProgressRef.current,
          isMobileLayout: computeIsMobile(),
          isPortrait: viewWidth < viewHeight * 0.92,
          isSoftwareGl,
        });
      } catch (err) {
        console.warn('[3D Stage] Failed to build 3D world:', designId, err);
        return null;
      }
    };

    // Build initial active world immediately on mount so frame 1 is live and non-black
    activeWorld =
      buildWorldSafe(targetDesignRef.current) ||
      (targetDesignRef.current !== 'world-10-btc-crypto-ai-robot-trading'
        ? buildWorldSafe('world-10-btc-crypto-ai-robot-trading')
        : null);
    if (activeWorld) {
      renderer.toneMappingExposure = activeWorld.exposure;
      if (!isSoftwareGl) {
        try {
          renderer.compile(activeWorld.scene, activeWorld.camera);
        } catch {
          // Proceed directly into live render loop
        }
      }
      reportStatus(activeWorld.designId, false);
    } else {
      onContextLostRef.current?.();
    }

    const scheduleStagingBuild = (desiredId: Experience3DDesignId) => {
      if (activeWorld && activeWorld.designId === desiredId) return;
      if (staging && staging.designId === desiredId) return;

      // Replace stale unused staging slot before allocating new one (strict VRAM bound)
      disposeStaging();

      const slot: StagingSlot = {
        designId: desiredId,
        world: null,
        warmupFrames: 0,
        failed: false,
        building: true,
      };
      staging = slot;

      // Build asynchronously on the next clean idle slice so activeWorld keeps painting smoothly
      preloadTimer = window.setTimeout(() => {
        preloadTimer = null;
        if (disposed || staging !== slot) return;
        const built = buildWorldSafe(desiredId);
        if (disposed || staging !== slot) {
          built?.dispose();
          return;
        }
        if (!built) {
          slot.failed = true;
          slot.building = false;
          onStagingFailedRef.current?.(desiredId);
          return;
        }
        if (!isSoftwareGl) {
          try {
            renderer.compile(built.scene, built.camera);
          } catch {
            // Safe to proceed into warm-up render
          }
        }
        slot.world = built;
        slot.building = false;
      }, 16);
    };

    // Pointer parallax shared continuously across outgoing & incoming worlds (zero jump!)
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

    const handleResize = () => {
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      if (w === viewWidth && h === viewHeight) return;
      viewWidth = w;
      viewHeight = h;

      const dpr = resolveSafePixelRatio({
        devicePixelRatio: window.devicePixelRatio || 1,
        isSoftwareGl,
        isMobile: computeIsMobile(),
        isMorphing,
      });
      renderer.setPixelRatio(dpr.canvasDpr);
      renderer.setSize(w, h, false);
      rtFrom.setSize(
        Math.max(1, Math.round(w * dpr.targetDpr)),
        Math.max(1, Math.round(h * dpr.targetDpr)),
      );
      rtTo.setSize(
        Math.max(1, Math.round(w * dpr.targetDpr)),
        Math.max(1, Math.round(h * dpr.targetDpr)),
      );
      activeWorld?.resize(w, h);
      staging?.world?.resize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener('resize', handleResize, { passive: true });

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const ctx = renderer.getContext() as WebGL2RenderingContext;
      if (ctx && typeof ctx.fenceSync === 'function') {
        const sync = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0);
        ctx.flush();
        const poll = () => {
          if (disposed) {
            if (sync) ctx.deleteSync(sync);
            return;
          }
          const st = sync && ctx.getSyncParameter(sync, ctx.SYNC_STATUS);
          if (st === ctx.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) ctx.deleteSync(sync);
            frameId = window.setTimeout(cb, 75);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 75);
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.min(0.045, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dt = reducedMotionRef.current ? 0.001 : rawDt;
      elapsed += dt;

      const isMobile = computeIsMobile();
      const isPortrait = viewWidth < viewHeight * 0.92;
      pointer.sx = THREE.MathUtils.damp(pointer.sx, pointer.x, 3.4, dt);
      pointer.sy = THREE.MathUtils.damp(pointer.sy, pointer.y, 3.4, dt);

      const desiredTarget = targetDesignRef.current;
      const desiredPreload = preloadDesignRef.current;

      // 1. Determine what should be staged in the background slot (at most 1 world)
      if (!isMorphing) {
        if (!activeWorld) {
          activeWorld = buildWorldSafe(desiredTarget);
          if (activeWorld) {
            renderer.toneMappingExposure = activeWorld.exposure;
            reportStatus(activeWorld.designId, false);
          }
        } else if (desiredTarget !== activeWorld.designId) {
          // Target changed -> stage it immediately if not already staged
          if (!staging || staging.designId !== desiredTarget) {
            scheduleStagingBuild(desiredTarget);
          }
        } else if (desiredPreload && desiredPreload !== activeWorld.designId) {
          // Intelligent ahead-of-time preload of ONLY the next upcoming world
          if (!staging || staging.designId !== desiredPreload) {
            scheduleStagingBuild(desiredPreload);
          }
        }
      }

      // 2. Warm-up staged world offscreen (1 frame per tick so active world stays silky smooth)
      if (staging && staging.world && !staging.failed && staging.warmupFrames < MIN_WARMUP_FRAMES) {
        staging.world.update({
          elapsed,
          delta: dt,
          scrollProgress: scrollProgressRef.current,
          moodPhase: moodPhaseRef.current,
          pointerX: pointer.sx,
          pointerY: pointer.sy,
          isMobileLayout: isMobile,
          isPortrait,
          reducedMotion: reducedMotionRef.current,
          transitionGlide: 0,
          market: marketRef.current,
        });
        if (!document.hidden) {
          renderer.setRenderTarget(rtTo);
          renderer.render(staging.world.scene, staging.world.camera);
          renderer.setRenderTarget(null);
          staging.warmupFrames += 1;
        }
      }

      // 3. Ready-gated morph initiation (NEVER starts until staging warm-up guarantees non-black!)
      if (
        !isMorphing &&
        activeWorld &&
        staging &&
        canBeginSeamlessMorph({
          activeDesignId: activeWorld.designId,
          targetDesignId: desiredTarget,
          stagingDesignId: staging.designId,
          stagingWarmupFrames: staging.warmupFrames,
          stagingFailed: staging.failed,
        })
      ) {
        isMorphing = true;
        morphStartTs = now;
        morphDurationMs = resolveTransitionDurationMs({
          isSoftwareGl,
          isMobile,
          reducedMotion: reducedMotionRef.current,
        });
        softwareFrozeOutgoing = false;

        // Resize render targets for morphing pixel ratio (keeps mobile devices cool & fluid)
        const morphDpr = resolveSafePixelRatio({
          devicePixelRatio: window.devicePixelRatio || 1,
          isSoftwareGl,
          isMobile,
          isMorphing: true,
        });
        const tw = Math.max(1, Math.round(viewWidth * morphDpr.targetDpr));
        const th = Math.max(1, Math.round(viewHeight * morphDpr.targetDpr));
        if (rtFrom.width !== tw || rtFrom.height !== th) {
          rtFrom.setSize(tw, th);
          rtTo.setSize(tw, th);
        }

        reportStatus(staging.designId, true);
      }

      // 4. Render Frame: either Dual-World HDR Seamless Morph OR Native Direct Single-World Render
      if (isMorphing && activeWorld && staging?.world) {
        const rawP = Math.min(1, (now - morphStartTs) / Math.max(200, morphDurationMs));
        const eased = computeSmootherstep(rawP);

        // Smoothly interpolate exposure between outgoing and incoming worlds (zero dip!)
        renderer.toneMappingExposure = THREE.MathUtils.lerp(
          activeWorld.exposure,
          staging.world.exposure,
          eased,
        );

        // Continuous cinematic camera glide across both worlds
        const outgoingGlide = -eased;
        const incomingGlide = 1 - eased;

        if (!isSoftwareGl || !softwareFrozeOutgoing) {
          activeWorld.update({
            elapsed,
            delta: dt,
            scrollProgress: scrollProgressRef.current,
            moodPhase: moodPhaseRef.current,
            pointerX: pointer.sx,
            pointerY: pointer.sy,
            isMobileLayout: isMobile,
            isPortrait,
            reducedMotion: reducedMotionRef.current,
            transitionGlide: outgoingGlide,
            market: marketRef.current,
          });
        }

        staging.world.update({
          elapsed,
          delta: dt,
          scrollProgress: scrollProgressRef.current,
          moodPhase: moodPhaseRef.current,
          pointerX: pointer.sx,
          pointerY: pointer.sy,
          isMobileLayout: isMobile,
          isPortrait,
          reducedMotion: reducedMotionRef.current,
          transitionGlide: incomingGlide,
          market: marketRef.current,
        });

        if (!document.hidden) {
          // On GPU: render BOTH worlds live every frame.
          // On Software WebGL: capture outgoing live world once into rtFrom (zero black veil & fast!).
          if (!isSoftwareGl || !softwareFrozeOutgoing) {
            renderer.setRenderTarget(rtFrom);
            renderer.render(activeWorld.scene, activeWorld.camera);
            softwareFrozeOutgoing = true;
          }

          renderer.setRenderTarget(rtTo);
          renderer.render(staging.world.scene, staging.world.camera);

          // Composite HDR rtFrom -> rtTo seamlessly onto screen
          _blendAccent.copy(activeWorld.accentColor).lerp(staging.world.accentColor, eased);
          morphComposer.uniforms.tFrom.value = rtFrom.texture;
          morphComposer.uniforms.tTo.value = rtTo.texture;
          morphComposer.uniforms.uProgress.value = eased;
          morphComposer.uniforms.uTime.value = elapsed;
          morphComposer.uniforms.uAccent.value.copy(_blendAccent);
          morphComposer.uniforms.uReducedMotion.value = reducedMotionRef.current ? 1.0 : 0.0;

          renderer.setRenderTarget(null);
          renderer.render(morphComposer.scene, morphComposer.camera);
        }

        // Complete handoff & immediately reclaim outgoing GPU memory
        if (rawP >= 1) {
          const oldWorld = activeWorld;
          const promotedWorld = staging.world;
          activeWorld = promotedWorld;
          staging = null;
          isMorphing = false;
          softwareFrozeOutgoing = false;
          renderer.toneMappingExposure = activeWorld.exposure;
          oldWorld.dispose();
          reportStatus(activeWorld.designId, false);
        }
      } else if (activeWorld) {
        activeWorld.update({
          elapsed,
          delta: dt,
          scrollProgress: scrollProgressRef.current,
          moodPhase: moodPhaseRef.current,
          pointerX: pointer.sx,
          pointerY: pointer.sy,
          isMobileLayout: isMobile,
          isPortrait,
          reducedMotion: reducedMotionRef.current,
          transitionGlide: 0,
          market: marketRef.current,
        });

        renderer.toneMappingExposure = activeWorld.exposure;
        if (!document.hidden) {
          renderer.setRenderTarget(null);
          renderer.render(activeWorld.scene, activeWorld.camera);
        }
      }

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
      disposeStaging();
      activeWorld?.dispose();
      activeWorld = null;
      rtFrom.dispose();
      rtTo.dispose();
      morphComposer.dispose();
      shared.dispose();
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [marketRef, moodPhaseRef, scrollProgressRef]);

  return (
    <div
      ref={mountRef}
      data-testid="seamless-3d-transition-canvas"
      className="h-full w-full"
    />
  );
}
