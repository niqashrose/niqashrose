import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { DEFAULT_BACKGROUND_MUSIC } from '../types/cms';

const STORAGE_KEY = 'twr_bg_music_prefs_v1';

interface StoredMusicPrefs {
  choice: 'unset' | 'enabled' | 'off';
  muted: boolean;
  volume: number | null;
}

function loadPrefs(): StoredMusicPrefs {
  if (typeof window === 'undefined') {
    return { choice: 'unset', muted: false, volume: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { choice: 'unset', muted: false, volume: null };
    const parsed = JSON.parse(raw) as Partial<StoredMusicPrefs>;
    const choice =
      parsed.choice === 'enabled' || parsed.choice === 'off' ? parsed.choice : 'unset';
    const muted = Boolean(parsed.muted);
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : null;
    return { choice, muted, volume };
  } catch {
    return { choice: 'unset', muted: false, volume: null };
  }
}

function savePrefs(prefs: StoredMusicPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function HomepageMusicPlayer() {
  const { route, config, configLoaded, isAdmin, isChartFullscreen } = useSite();

  const musicCfg = useMemo(
    () => ({
      ...DEFAULT_BACKGROUND_MUSIC,
      ...(config.backgroundMusic || {}),
    }),
    [config.backgroundMusic],
  );

  const isOwnerRoute = route === '/owner-admin' || route === '/admin';
  const canShowOnRoute =
    route === '/' &&
    !isOwnerRoute &&
    !isChartFullscreen &&
    (config.publishSettings.sitePublished || isAdmin) &&
    musicCfg.enabled &&
    Boolean(musicCfg.audioUrl?.trim());

  const [prefs, setPrefs] = useState<StoredMusicPrefs>(() => loadPrefs());
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentVolRef = useRef<number>(0);
  const currentSrcRef = useRef<string>('');

  const effectiveVolume = prefs.volume !== null ? prefs.volume : musicCfg.defaultVolume;
  const isSoundEnabled =
    prefs.choice === 'enabled' || (prefs.choice === 'unset' && musicCfg.defaultEnabled);
  const shouldBeAudible = canShowOnRoute && isSoundEnabled && !prefs.muted && effectiveVolume > 0;

  const cancelFade = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const fadeAudioTo = useCallback(
    (targetVol: number, durationMs: number, onFinish?: () => void) => {
      const audio = audioRef.current;
      if (!audio) {
        onFinish?.();
        return;
      }
      cancelFade();

      const clampedTarget = Math.min(1, Math.max(0, targetVol));
      const startVol = Number.isFinite(audio.volume) ? audio.volume : currentVolRef.current;
      const effectiveDuration = Math.max(0, durationMs);

      if (effectiveDuration < 30 || Math.abs(clampedTarget - startVol) < 0.005) {
        try {
          audio.volume = clampedTarget;
        } catch {
          // iOS Safari volume is read-only
        }
        currentVolRef.current = clampedTarget;
        onFinish?.();
        return;
      }

      const startTime = performance.now();
      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / effectiveDuration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const nextVol = Math.min(1, Math.max(0, startVol + (clampedTarget - startVol) * eased));
        try {
          audio.volume = nextVol;
        } catch {
          // Ignore read-only volume platforms
        }
        currentVolRef.current = nextVol;
        if (t < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          onFinish?.();
        }
      };
      rafRef.current = window.requestAnimationFrame(step);
    },
    [cancelFade],
  );

  // Sync audio source only when Owner changes the track URL (never when hero videos change)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextUrl = musicCfg.audioUrl.trim();
    if (!nextUrl || currentSrcRef.current === nextUrl) return;

    const wasPlaying = !audio.paused;
    if (!wasPlaying && !shouldBeAudible) {
      return;
    }

    currentSrcRef.current = nextUrl;
    audio.src = nextUrl;
    audio.load();

    if (wasPlaying && shouldBeAudible) {
      try {
        audio.volume = 0;
      } catch {
        // ignore
      }
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
          fadeAudioTo(effectiveVolume, musicCfg.fadeInMs);
        })
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    }
  }, [musicCfg.audioUrl, musicCfg.fadeInMs, effectiveVolume, fadeAudioTo, shouldBeAudible]);

  // Keep native playing/pause listeners in sync
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleError = () => setIsPlaying(false);

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);
    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  // Core lifecycle controller: start with smooth fade-in on homepage, fade-out when disabled/muted/off-route
  useEffect(() => {
    if (!configLoaded) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (!canShowOnRoute) {
      if (!audio.paused) {
        fadeAudioTo(0, musicCfg.fadeOutMs, () => {
          audio.pause();
          setIsPlaying(false);
        });
      }
      return;
    }

    if (shouldBeAudible) {
      const nextUrl = musicCfg.audioUrl.trim();
      if (nextUrl && currentSrcRef.current !== nextUrl) {
        currentSrcRef.current = nextUrl;
        audio.src = nextUrl;
      }
      audio.muted = false;
      if (audio.paused) {
        try {
          audio.volume = 0;
          currentVolRef.current = 0;
        } catch {
          // ignore
        }
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setAutoplayBlocked(false);
            fadeAudioTo(effectiveVolume, musicCfg.fadeInMs);
          })
          .catch(() => {
            setIsPlaying(false);
            setAutoplayBlocked(true);
          });
      } else {
        setAutoplayBlocked(false);
        fadeAudioTo(effectiveVolume, 320);
      }
    } else {
      setAutoplayBlocked(false);
      if (!audio.paused) {
        fadeAudioTo(0, musicCfg.fadeOutMs, () => {
          audio.muted = true;
          audio.pause();
          setIsPlaying(false);
        });
      }
    }
  }, [
    configLoaded,
    canShowOnRoute,
    shouldBeAudible,
    effectiveVolume,
    musicCfg.audioUrl,
    musicCfg.fadeInMs,
    musicCfg.fadeOutMs,
    fadeAudioTo,
  ]);

  // Cleanup animation frames on unmount
  useEffect(() => {
    return () => {
      cancelFade();
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        audio.pause();
      }
    };
  }, [cancelFade]);

  const updateAndPersistPrefs = useCallback((updater: (prev: StoredMusicPrefs) => StoredMusicPrefs) => {
    setPrefs((prev) => {
      const next = updater(prev);
      savePrefs(next);
      return next;
    });
  }, []);

  const startPlaybackFromGesture = useCallback(
    (targetVolume: number) => {
      const audio = audioRef.current;
      if (!audio || !musicCfg.audioUrl.trim()) return;
      if (currentSrcRef.current !== musicCfg.audioUrl.trim()) {
        currentSrcRef.current = musicCfg.audioUrl.trim();
        audio.src = currentSrcRef.current;
        audio.load();
      }
      audio.muted = false;
      try {
        audio.volume = 0;
        currentVolRef.current = 0;
      } catch {
        // ignore
      }
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
          fadeAudioTo(targetVolume, musicCfg.fadeInMs);
        })
        .catch(() => {
          setIsPlaying(false);
          setAutoplayBlocked(true);
        });
    },
    [musicCfg.audioUrl, musicCfg.fadeInMs, fadeAudioTo],
  );

  const isMutedOrPaused =
    !isSoundEnabled || prefs.muted || effectiveVolume <= 0 || autoplayBlocked || !isPlaying;

  const handleToggleSpeaker = () => {
    if (isMutedOrPaused) {
      const targetVol = effectiveVolume > 0 ? effectiveVolume : musicCfg.defaultVolume || 0.22;
      updateAndPersistPrefs((p) => ({
        ...p,
        choice: 'enabled',
        muted: false,
        volume: targetVol,
      }));
      setAutoplayBlocked(false);
      startPlaybackFromGesture(targetVol);
    } else {
      updateAndPersistPrefs((p) => ({
        ...p,
        choice: 'off',
        muted: true,
      }));
      setAutoplayBlocked(false);
    }
  };

  return (
    <>
      <audio ref={audioRef} loop preload="none" playsInline className="hidden" />

      {canShowOnRoute && (
        <div
          className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] left-[calc(0.75rem+env(safe-area-inset-left,0px))] sm:bottom-6 sm:left-6 z-[235]"
          role="region"
          aria-label="Homepage background audio toggle"
        >
          <button
            type="button"
            onClick={handleToggleSpeaker}
            aria-pressed={!isMutedOrPaused}
            aria-label={isMutedOrPaused ? 'Unmute background audio' : 'Mute background audio'}
            title={isMutedOrPaused ? 'Unmute' : 'Mute'}
            className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border shadow-xl shadow-black/60 backdrop-blur-md transition-colors cursor-pointer ${
              isMutedOrPaused
                ? 'border-amber-400/45 bg-[#060E22]/92 text-amber-200 hover:border-cyan-400/60 hover:text-white'
                : 'border-cyan-400/55 bg-[#060E22]/92 text-cyan-200 hover:border-cyan-300 hover:text-white'
            }`}
          >
            {isMutedOrPaused ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>
      )}
    </>
  );
}
