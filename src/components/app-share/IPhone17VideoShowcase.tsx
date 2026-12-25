import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Pause, Play, Volume2, VolumeX, Wifi } from 'lucide-react';
import type { AppCatalogEntry } from '../../utils/appCatalog';
import { RoseSignalsLivePhoneDemo } from './RoseSignalsLivePhoneDemo';

interface ResolvedVideoAsset {
  src: string;
  poster: string;
}

export function resolveAppShowcaseVideo(app: AppCatalogEntry): ResolvedVideoAsset | null {
  if (app.demoVideoUrl && app.demoVideoUrl.trim()) {
    return {
      src: app.demoVideoUrl.trim(),
      poster: app.coverImage,
    };
  }
  if (app.backgroundVideoUrl && app.backgroundVideoUrl.trim()) {
    return {
      src: app.backgroundVideoUrl.trim(),
      poster: app.coverImage,
    };
  }
  if (app.id === 'signals' || app.slug === 'signals' || app.id === 'academy' || app.slug === 'academy') {
    return {
      src: '/assets/rose-signals-app-showcase.mp4?v=2',
      poster: '/assets/rose-signals-app-poster.jpg?v=2',
    };
  }
  if (app.id === 'trading-bot' || app.slug === 'trading-bot') {
    return {
      src: '/assets/rose-bot-showcase.mp4',
      poster: '/assets/rose-bot-stage.jpg',
    };
  }
  return null;
}

interface IPhone17VideoShowcaseProps {
  app: AppCatalogEntry;
  version?: string;
  reducedMotion?: boolean;
  onDownloadClick?: () => void;
  canDownload?: boolean;
  accentColor?: string;
  cinematic3DReveal?: boolean;
  cinematic3DActive?: boolean;
}

export function IPhone17VideoShowcase({
  app,
  version,
  reducedMotion = false,
  onDownloadClick,
  canDownload = false,
  accentColor = '#F5D77F',
  cinematic3DReveal = false,
  cinematic3DActive = false,
}: IPhone17VideoShowcaseProps) {
  const videoAsset = resolveAppShowcaseVideo(app);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [isPortrait, setIsPortrait] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [coverFailed, setCoverFailed] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [spinComplete, setSpinComplete] = useState(false);

  const enable3D = cinematic3DReveal && !reducedMotion;

  useEffect(() => {
    if (!enable3D || !cinematic3DActive) {
      setSpinComplete(false);
      return;
    }
    const timer = window.setTimeout(() => setSpinComplete(true), 4600);
    return () => window.clearTimeout(timer);
  }, [enable3D, cinematic3DActive]);

  useEffect(() => {
    setVideoFailed(false);
    setCoverFailed(false);
    setIconFailed(false);
    setIsPortrait(false);
    setIsPlaying(true);
  }, [app.id, videoAsset?.src]);

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.videoWidth > 0 && el.videoHeight > 0) {
      setIsPortrait(el.videoHeight >= el.videoWidth * 0.95);
    }
  };

  const togglePlay = () => {
    const main = videoRef.current;
    if (!main) return;
    if (main.paused) {
      void main.play().catch(() => {});
      setIsPlaying(true);
    } else {
      main.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const main = videoRef.current;
    if (!main) return;
    const nextMuted = !isMuted;
    main.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const showLiveSignalsDemo = Boolean(cinematic3DReveal && (app.id === 'signals' || app.slug === 'signals'));
  const showVideo = Boolean(!showLiveSignalsDemo && videoAsset && !videoFailed);

  const handlePointerMove3D = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enable3D || !spinComplete || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({ rx: ny * -9, ry: nx * 13 });
  };

  const resetTilt3D = () => {
    if (tilt.rx !== 0 || tilt.ry !== 0) setTilt({ rx: 0, ry: 0 });
  };

  const depthSlices = enable3D ? [-2, -4, -6, -8, -10, -12, -14, -16] : [];

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove3D}
      onPointerLeave={resetTilt3D}
      style={enable3D ? { perspective: '1350px' } : undefined}
      className="relative flex w-full items-center justify-center py-2 sm:py-3"
    >
      {/* Subtle Dynamic App Accent Halo behind the iPhone 17 */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(ellipse at center, ${accentColor}38 0%, ${accentColor}14 48%, transparent 72%)`,
        }}
        className="pointer-events-none absolute h-[86%] w-[78%] max-w-[320px] rounded-full"
      />

      {/* iPhone 17 Pro Titanium Frame — Exact Existing Smartphone Becoming Solid 3D */}
      <motion.div
        initial={
          reducedMotion
            ? false
            : enable3D
              ? { opacity: 1, z: 0, scale: 1, rotateY: 0, rotateX: 0 }
              : { opacity: 0, y: 18, scale: 0.97 }
        }
        animate={
          enable3D
            ? cinematic3DActive
              ? spinComplete
                ? {
                    opacity: 1,
                    y: 0,
                    z: 18,
                    scale: 1,
                    rotateY: tilt.ry,
                    rotateX: tilt.rx,
                  }
                : {
                    opacity: 1,
                    y: [0, -12, -16, -6, 0],
                    z: [0, 88, 118, 76, 18],
                    scale: [1, 1.06, 1.09, 1.04, 1],
                    rotateY: [0, 115, 235, 360, 360],
                    rotateX: [0, 7, -4, 3, 0],
                  }
              : { opacity: 1, z: 0, scale: 1, rotateY: 0, rotateX: 0 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={
          enable3D && !spinComplete
            ? { duration: 4.5, times: [0, 0.25, 0.55, 0.85, 1], ease: [0.22, 1, 0.36, 1] }
            : enable3D
              ? { type: 'spring', stiffness: 160, damping: 20 }
              : { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
        }
        style={enable3D ? { transformStyle: 'preserve-3d' } : undefined}
        className="relative w-[274px] sm:w-[298px] lg:w-[312px] shrink-0 select-none"
        aria-label={`${app.title} iPhone 17 mobile app preview`}
      >
        {/* Solid Extruded 3D Metallic Titanium Side Thickness Layers */}
        {depthSlices.map((zOff) => (
          <div
            key={zOff}
            aria-hidden="true"
            style={{
              transform: `translateZ(${zOff}px)`,
              background:
                'linear-gradient(145deg, #D9BC6F 0%, #6D592B 25%, #231D11 52%, #B99646 80%, #4E3E1E 100%)',
            }}
            className="pointer-events-none absolute inset-0 rounded-[48px] border border-[#F4E0A1]/20"
          />
        ))}

        {/* Full 3D Rear Brushed-Gold Titanium Back Plate + Triple Sapphire Camera Module */}
        {enable3D && (
          <div
            aria-hidden="true"
            style={{
              transform: 'translateZ(-17px) rotateY(180deg)',
              backfaceVisibility: 'hidden',
              background:
                'linear-gradient(155deg, #272115 0%, #16130D 35%, #2B2416 70%, #120F0A 100%)',
            }}
            className="pointer-events-none absolute inset-0 rounded-[48px] border-[3px] border-[#C9A44C]/65 shadow-[inset_0_0_28px_rgba(245,215,127,0.12)]"
          >
            {/* Raised Triple-Camera Plateau */}
            <div className="absolute left-5 top-5 h-[116px] w-[112px] rounded-[28px] border border-[#E7CA77]/45 bg-[#1B170F] shadow-[0_8px_20px_rgba(0,0,0,0.8),inset_0_1px_2px_rgba(255,255,255,0.15)]">
              {/* Lens 1 */}
              <div className="absolute left-3 top-3 flex h-[40px] w-[40px] items-center justify-center rounded-full border-2 border-[#D4AF37]/80 bg-[#05080A] shadow-inner">
                <div className="h-[24px] w-[24px] rounded-full bg-[radial-gradient(circle_at_35%_35%,#1F4D3E_0%,#061310_55%,#020304_100%)] ring-1 ring-[#34D399]/35" />
              </div>
              {/* Lens 2 */}
              <div className="absolute left-3 bottom-3 flex h-[40px] w-[40px] items-center justify-center rounded-full border-2 border-[#D4AF37]/80 bg-[#05080A] shadow-inner">
                <div className="h-[24px] w-[24px] rounded-full bg-[radial-gradient(circle_at_35%_35%,#1F4D3E_0%,#061310_55%,#020304_100%)] ring-1 ring-[#34D399]/35" />
              </div>
              {/* Lens 3 */}
              <div className="absolute right-3 top-1/2 flex h-[40px] w-[40px] -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#D4AF37]/80 bg-[#05080A] shadow-inner">
                <div className="h-[24px] w-[24px] rounded-full bg-[radial-gradient(circle_at_35%_35%,#1F4D3E_0%,#061310_55%,#020304_100%)] ring-1 ring-[#34D399]/35" />
              </div>
              {/* Flash & LiDAR */}
              <div className="absolute right-5 top-3.5 h-3.5 w-3.5 rounded-full bg-[radial-gradient(circle,#FFF9E6_0%,#D4C49E_70%,#7C6E4D_100%)] ring-1 ring-white/25" />
              <div className="absolute right-5 bottom-3.5 h-3.5 w-3.5 rounded-full bg-[#090C0E] ring-1 ring-[#D4AF37]/30" />
            </div>

            {/* Subtle Back Signature Emblem */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF37]/35 text-2xl font-display font-bold text-[#F5D77F]/65">
                R
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-14 text-center text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]/50">
              Trade With Rose
            </div>
          </div>
        )}
        {/* Left Side Hardware Buttons (Action + Volume Up/Down) */}
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-[102px] h-[22px] w-[3px] rounded-l-[2px] bg-gradient-to-b from-[#6B5A32] via-[#BFA159] to-[#4A3D1F]"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-[142px] h-[44px] w-[3px] rounded-l-[2px] bg-gradient-to-b from-[#6B5A32] via-[#BFA159] to-[#4A3D1F]"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[3px] top-[198px] h-[44px] w-[3px] rounded-l-[2px] bg-gradient-to-b from-[#6B5A32] via-[#BFA159] to-[#4A3D1F]"
        />

        {/* Right Side Hardware Buttons (Power + Camera Control) */}
        <span
          aria-hidden="true"
          className="absolute -right-[3px] top-[156px] h-[68px] w-[3px] rounded-r-[2px] bg-gradient-to-b from-[#6B5A32] via-[#BFA159] to-[#4A3D1F]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[2.5px] bottom-[150px] h-[42px] w-[2.5px] rounded-r-[2px] bg-gradient-to-b from-[#5A4C29] via-[#9E8446] to-[#3B3018]"
        />

        {/* Outer Brushed Gold-Titanium Chassis */}
        <div
          className="relative rounded-[48px] p-[3px] shadow-[0_36px_80px_-22px_rgba(0,0,0,0.95),0_0_46px_-18px_rgba(212,175,55,0.45)]"
          style={{
            background:
              'linear-gradient(145deg, #F4E0A1 0%, #8A7139 18%, #2B2415 44%, #C9A44C 72%, #3D3117 90%, #E7CA77 100%)',
            backfaceVisibility: enable3D ? 'hidden' : undefined,
          }}
        >
          {/* Inner Ultra-Slim Black Bezel */}
          <div className="relative rounded-[45px] bg-[#060608] p-[8px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            {/* Active OLED Screen (19.5:9 aspect ratio matching iPhone 17) */}
            <div className="relative aspect-[9/19.2] w-full overflow-hidden rounded-[37px] bg-[#050507]">
              {/* iOS Status Bar + Dynamic Island */}
              <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 pt-2.5">
                <span className="font-mono-tabular text-[10px] font-bold tracking-tight text-white/95 drop-shadow">
                  9:41
                </span>

                {/* Dynamic Island */}
                <div className="flex h-[20px] w-[82px] items-center justify-end rounded-full bg-black px-2 shadow-[0_0_0_1px_rgba(255,255,255,0.08),inset_0_1px_2px_rgba(255,255,255,0.05)]">
                  <span
                    className="h-[7px] w-[7px] rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle at 35% 35%, #2B4B7A 0%, #0E1726 55%, #020305 100%)',
                      boxShadow: 'inset 0 0 1px rgba(255,255,255,0.35)',
                    }}
                  />
                </div>

                {/* Signal + Battery icons */}
                <div className="flex items-center gap-1 text-white/95 drop-shadow">
                  <Wifi className="h-[11px] w-[11px]" strokeWidth={2.4} />
                  <span className="flex h-[9px] w-[17px] items-center rounded-[2.5px] border border-white/75 p-[1px]">
                    <span className="h-full w-[82%] rounded-[1px] bg-white" />
                  </span>
                </div>
              </div>

              {/* Screen Media Content */}
              {showLiveSignalsDemo ? (
                <RoseSignalsLivePhoneDemo
                  app={app}
                  version={version}
                  reducedMotion={reducedMotion}
                />
              ) : showVideo && videoAsset ? (
                isPortrait ? (
                  /* Portrait / Mobile-Size Video: Full edge-to-edge screen */
                  <video
                    ref={videoRef}
                    src={videoAsset.src}
                    poster={videoAsset.poster}
                    autoPlay={!reducedMotion}
                    loop
                    muted={isMuted}
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={handleLoadedMetadata}
                    onError={() => setVideoFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  /* Landscape Showcase Video: Ambient blurred backdrop + crisp un-cropped center video */
                  <div className="relative flex h-full w-full flex-col justify-between bg-[#050507] pt-11 pb-5">
                    {/* Lightweight static poster ambient backdrop (zero second video decoder!) */}
                    <img
                      src={videoAsset.poster}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050507]/80 via-[#070604]/55 to-[#050507]/92"
                    />

                    {/* Top mini app header inside the phone screen */}
                    <div className="relative z-10 flex items-center gap-2.5 px-4 pt-1">
                      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[#F5D77F]/40 bg-[#120E08]">
                        {!iconFailed && app.iconImage ? (
                          <img
                            src={app.iconImage}
                            alt=""
                            referrerPolicy="no-referrer"
                            onError={() => setIconFailed(true)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#F5D77F]">
                            R
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-xs font-bold text-white leading-tight">
                          {app.title}
                        </p>
                        <p className="truncate text-[10px] text-[#E5C97B]">
                          {version ? `v${version} · ` : ''}Official App
                        </p>
                      </div>
                    </div>

                    {/* Crisp main app showcase video window */}
                    <div className="relative z-10 mx-2.5 my-auto overflow-hidden rounded-2xl border border-[#F5D77F]/30 bg-black shadow-[0_18px_40px_-14px_rgba(0,0,0,0.9),0_0_24px_-12px_rgba(245,215,127,0.45)]">
                      <div className="relative aspect-[16/10] w-full overflow-hidden">
                        <video
                          ref={videoRef}
                          src={videoAsset.src}
                          poster={videoAsset.poster}
                          autoPlay={!reducedMotion}
                          loop
                          muted={isMuted}
                          playsInline
                          preload="auto"
                          onLoadedMetadata={handleLoadedMetadata}
                          onError={() => setVideoFailed(true)}
                          className="h-full w-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                      </div>
                    </div>

                    {/* Bottom in-screen app card summary */}
                    <div className="relative z-10 mx-3 mb-7 space-y-2 rounded-2xl border border-[#D4AF37]/25 bg-[#0C0A07]/92 p-3">
                      <p className="line-clamp-2 text-[10.5px] leading-snug text-[#EAE2CE]">
                        {app.subtitle || app.shortDescription}
                      </p>
                      {canDownload && onDownloadClick ? (
                        <motion.button
                          type="button"
                          onClick={onDownloadClick}
                          whileHover={reducedMotion ? undefined : { scale: 1.02 }}
                          whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                          className="relative w-full overflow-hidden rounded-lg bg-gradient-to-r from-[#B8860B] via-[#F5D77F] to-[#C89B2B] py-1.5 text-[11px] font-bold text-[#090704] transition hover:brightness-110 cursor-pointer"
                        >
                          {!reducedMotion && (
                            <motion.span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-white/40"
                              animate={{ x: ['-150%', '280%'] }}
                              transition={{ duration: 1.3, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}
                            />
                          )}
                          <span className="relative z-10">Install Now</span>
                        </motion.button>
                      ) : (
                        <div className="text-[10px] font-semibold text-[#D4AF37]">
                          Trade With Rose
                        </div>
                      )}
                    </div>
                  </div>
                )
              ) : (
                /* Fallback Cover Display inside iPhone 17 OLED screen */
                <div className="relative flex h-full w-full flex-col justify-between bg-[#070604] pt-12 pb-12">
                  {!coverFailed && app.coverImage ? (
                    <>
                      <img
                        src={app.coverImage}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-35 blur-2xl"
                      />
                      <div className="relative z-10 mx-2.5 my-auto overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#0B0906]">
                        <img
                          src={app.coverImage}
                          alt={`${app.title} preview`}
                          referrerPolicy="no-referrer"
                          onError={() => setCoverFailed(true)}
                          className="aspect-[16/10] w-full object-cover"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-1 items-center justify-center px-5 text-center font-display text-lg font-bold text-[#F5D77F]">
                      {app.title}
                    </div>
                  )}
                </div>
              )}

              {/* Subtle Top Scrim for status bar readability on portrait videos */}
              {isPortrait && showVideo && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-black/70 to-transparent"
                />
              )}

              {/* Subtle Video Controls (only when video is active) */}
              {showVideo && (
                <div className="absolute bottom-4 right-3.5 z-30 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause app video' : 'Play app video'}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F5D77F]/35 bg-black/82 text-[#F5D77F] transition hover:bg-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D77F]"
                  >
                    {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 translate-x-[0.5px]" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute app video' : 'Mute app video'}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F5D77F]/35 bg-black/82 text-[#F5D77F] transition hover:bg-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D77F]"
                  >
                    {isMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  </button>
                </div>
              )}

              {/* Subtle Screen Glass Glare */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(125deg,rgba(255,255,255,0.08)_0%,rgba(255,255,255,0.0)_32%,rgba(255,255,255,0.0)_100%)]"
              />

              {/* iOS Home Indicator Bar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 left-1/2 z-30 h-[4px] w-[96px] -translate-x-1/2 rounded-full bg-white/80"
              />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
