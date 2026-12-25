import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSite } from './SiteContext';
import { useWebsiteTheme, type PreviewViewportMode } from './WebsiteThemeContext';
import { getStoredSessionId } from '../lib/sessionAuth';
import {
  EXPERIENCE_3D_DESIGN_IDS,
  createCombinedHomepagePreviewAssignment,
  createDefaultExperience3DConfig,
  normalizeExperience3DRoute,
  sanitizeExperience3DConfig,
  sanitizePage3DAssignment,
  type Experience3DConfigState,
  type Experience3DDesignId,
  type Page3DAssignment,
} from '../types/experience3d';

function isStudioDevPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host.startsWith('ais-dev-');
}

/**
 * Returns true on desktop / laptop browsers (even when zoomed or in a narrower window)
 * and false on handheld phones so desktop visitors always see the live public 3D worlds
 * without login while phones keep the fast lightweight homepage.
 */
function detectIsDesktopDevice(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.innerWidth >= 1024) return true;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isPhoneUa = /iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua);
  if (isPhoneUa) return false;
  const isDesktopOs =
    /Windows NT|Macintosh|X11|Linux x86_64|CrOS/i.test(ua) &&
    !/Android|Mobile|iPhone|iPad|iPod/i.test(ua);
  if (isDesktopOs) return true;
  const wideEnough =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 768px)').matches
      : window.innerWidth >= 768;
  if (wideEnough) return true;
  const hasFinePointer =
    typeof window.matchMedia === 'function' &&
    (window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(any-pointer: fine)').matches);
  return hasFinePointer;
}

export interface Experience3DPreviewOverride {
  route: string;
  assignment: Page3DAssignment;
  label: string;
}

export interface Experience3DPlaybackTelemetry {
  activeDesignId: Experience3DDesignId | null;
  activeIndex: number;
  totalCount: number;
  secondsRemaining: number;
  intervalSec: number;
  isTransitioning: boolean;
}

interface Experience3DContextValue {
  config: Experience3DConfigState;
  loaded: boolean;
  saving: boolean;
  error: string | null;
  canPreview: boolean;
  previewOverride: Experience3DPreviewOverride | null;
  playback: Experience3DPlaybackTelemetry;
  stepCommandRef: React.MutableRefObject<{ seq: number; targetIndex: number }>;
  refreshConfig: () => Promise<void>;
  saveConfig: (next: Experience3DConfigState) => Promise<Experience3DConfigState>;
  startExperiencePreview: (
    route: string,
    assignment: Page3DAssignment,
    viewport?: PreviewViewportMode,
    label?: string,
  ) => void;
  startCombinedHomepageDemo: (viewport?: PreviewViewportMode) => void;
  exitExperiencePreview: () => void;
  getEffectiveAssignmentForRoute: (route: string) => {
    assignment: Page3DAssignment;
    isPreview: boolean;
    label: string;
  } | null;
  reportPlayback: (telemetry: Experience3DPlaybackTelemetry) => void;
  jumpToPlaylistIndex: (index: number) => void;
  stepPlaylist: (delta: -1 | 1) => void;
}

const DEFAULT_PLAYBACK: Experience3DPlaybackTelemetry = {
  activeDesignId: null,
  activeIndex: 0,
  totalCount: 0,
  secondsRemaining: 40,
  intervalSec: 40,
  isTransitioning: false,
};

const Experience3DContext = createContext<Experience3DContextValue | null>(null);

export function Experience3DProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, authReady, navigate, route } = useSite();
  const { setPreviewViewport, exitPreview: exitThemePreview, previewThemeId } = useWebsiteTheme();

  const isDevPreview = useMemo(() => isStudioDevPreviewHost(), []);
  const canPreview = isAdmin || isDevPreview;

  const [config, setConfig] = useState<Experience3DConfigState>(() =>
    createDefaultExperience3DConfig(),
  );
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live public mode: default homepage is now live for desktop visitors with no private preview banner.
  // Owner can still launch private Desktop/Mobile previews anytime from Owner Admin → 3D Experience Manager.
  const [previewOverride, setPreviewOverride] = useState<Experience3DPreviewOverride | null>(null);

  // Track Desktop device reliably so live public desktopOnly 3D worlds run on Desktop (with or without login)
  // while keeping handheld phones fast & clean.
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(detectIsDesktopDevice);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onChange = () => setIsDesktopViewport(detectIsDesktopDevice());
    onChange();
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 768px)') : null;
    mq?.addEventListener('change', onChange);
    window.addEventListener('resize', onChange, { passive: true });
    return () => {
      mq?.removeEventListener('change', onChange);
      window.removeEventListener('resize', onChange);
    };
  }, []);

  const [playback, setPlayback] = useState<Experience3DPlaybackTelemetry>(DEFAULT_PLAYBACK);
  const stepCommandRef = useRef<{ seq: number; targetIndex: number }>({ seq: 0, targetIndex: 0 });

  // If the Owner explicitly picks a single theme preview from the Gallery/Banner, clear multi-world preview override
  const prevThemePreviewRef = useRef(previewThemeId);
  useEffect(() => {
    if (previewThemeId && previewThemeId !== prevThemePreviewRef.current && previewOverride) {
      setPreviewOverride(null);
    }
    prevThemePreviewRef.current = previewThemeId;
  }, [previewThemeId, previewOverride]);

  // Never allow public visitors on production/shared hosts to hold a preview override
  useEffect(() => {
    if (!canPreview && previewOverride !== null) {
      setPreviewOverride(null);
    }
  }, [canPreview, previewOverride]);

  const refreshConfig = useCallback(async () => {
    try {
      if (isAdmin && user) {
        const token = await user.getIdToken();
        const sid = getStoredSessionId(user.uid);
        const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
        if (sid) headers['X-Session-Id'] = sid;
        const resp = await fetch('/api/experience-3d/admin', { headers, cache: 'no-store' });
        if (resp.ok) {
          const payload = (await resp.json()) as { ok?: boolean; config?: unknown };
          if (payload.ok && payload.config) {
            setConfig(sanitizeExperience3DConfig(payload.config));
            setLoaded(true);
            return;
          }
        }
      }
      const pubResp = await fetch('/api/experience-3d/public', { cache: 'no-store' });
      if (pubResp.ok) {
        const payload = (await pubResp.json()) as { ok?: boolean; config?: unknown };
        if (payload.ok && payload.config) {
          setConfig(sanitizeExperience3DConfig(payload.config));
        }
      }
    } catch {
      // Keep last known safe state
    } finally {
      setLoaded(true);
    }
  }, [isAdmin, user]);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig, authReady]);

  const saveConfig = useCallback(
    async (next: Experience3DConfigState): Promise<Experience3DConfigState> => {
      if (!isAdmin || !user) {
        throw new Error('Owner Admin authentication is required to save 3D Experience Manager settings.');
      }
      setSaving(true);
      setError(null);
      try {
        const token = await user.getIdToken();
        const sid = getStoredSessionId(user.uid);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        };
        if (sid) headers['X-Session-Id'] = sid;
        const resp = await fetch('/api/experience-3d/admin/save', {
          method: 'POST',
          headers,
          body: JSON.stringify({ config: sanitizeExperience3DConfig(next) }),
        });
        const payload = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          config?: unknown;
          error?: string;
        };
        if (!resp.ok || !payload.ok || !payload.config) {
          const msg = payload.error || 'Unable to save 3D Experience Manager configuration.';
          setError(msg);
          throw new Error(msg);
        }
        const saved = sanitizeExperience3DConfig(payload.config);
        setConfig(saved);
        return saved;
      } finally {
        setSaving(false);
      }
    },
    [isAdmin, user],
  );

  const startExperiencePreview = useCallback(
    (
      targetRoute: string,
      rawAssignment: Page3DAssignment,
      viewport: PreviewViewportMode = 'desktop',
      label?: string,
    ) => {
      if (!canPreview) return;
      const cleanRoute = normalizeExperience3DRoute(targetRoute) || '/';
      const cleanAssignment = sanitizePage3DAssignment({ ...rawAssignment, enabled: true });
      if (cleanAssignment.designIds.length === 0) return;

      exitThemePreview();
      setPreviewViewport(viewport);
      stepCommandRef.current = { seq: stepCommandRef.current.seq + 1, targetIndex: 0 };
      setPreviewOverride({
        route: cleanRoute,
        assignment: cleanAssignment,
        label:
          label ||
          `3D Experience Preview (${cleanAssignment.designIds.length} ${
            cleanAssignment.designIds.length === 1 ? 'World' : 'Worlds'
          })`,
      });
      if (route !== cleanRoute) {
        navigate(cleanRoute);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [canPreview, exitThemePreview, navigate, route, setPreviewViewport],
  );

  const startCombinedHomepageDemo = useCallback(
    (viewport: PreviewViewportMode = 'desktop') => {
      startExperiencePreview(
        '/',
        createCombinedHomepagePreviewAssignment(),
        viewport,
        `Combined Homepage 3D Experience (All ${EXPERIENCE_3D_DESIGN_IDS.length} Worlds · 40s Rotation)`,
      );
    },
    [startExperiencePreview],
  );

  const exitExperiencePreview = useCallback(() => {
    setPreviewOverride(null);
    setPreviewViewport('desktop');
    setPlayback(DEFAULT_PLAYBACK);
  }, [setPreviewViewport]);

  const getEffectiveAssignmentForRoute = useCallback(
    (rawRoute: string) => {
      const normalized = normalizeExperience3DRoute(rawRoute);
      if (!normalized) return null;

      if (
        canPreview &&
        previewOverride &&
        previewOverride.route === normalized &&
        previewOverride.assignment.enabled &&
        previewOverride.assignment.designIds.length > 0
      ) {
        return {
          assignment: previewOverride.assignment,
          isPreview: true,
          label: previewOverride.label,
        };
      }

      // If single-theme preview is active, don't override it with live multi-world config
      if (canPreview && previewThemeId) {
        return null;
      }

      const saved = config.pages[normalized];
      if (saved && saved.enabled && saved.designIds.length > 0) {
        if (saved.desktopOnly && !isDesktopViewport) {
          return null;
        }
        return {
          assignment: saved,
          isPreview: false,
          label: `Live 3D Experience (${saved.designIds.length} ${
            saved.designIds.length === 1 ? 'World' : 'Worlds'
          })`,
        };
      }

      return null;
    },
    [canPreview, config.pages, isDesktopViewport, previewOverride, previewThemeId],
  );

  const reportPlayback = useCallback((telemetry: Experience3DPlaybackTelemetry) => {
    setPlayback((prev) => {
      if (
        prev.activeDesignId === telemetry.activeDesignId &&
        prev.activeIndex === telemetry.activeIndex &&
        prev.totalCount === telemetry.totalCount &&
        prev.secondsRemaining === telemetry.secondsRemaining &&
        prev.isTransitioning === telemetry.isTransitioning
      ) {
        return prev;
      }
      return telemetry;
    });
  }, []);

  const jumpToPlaylistIndex = useCallback((index: number) => {
    stepCommandRef.current = {
      seq: stepCommandRef.current.seq + 1,
      targetIndex: index,
    };
  }, []);

  const stepPlaylist = useCallback(
    (delta: -1 | 1) => {
      const total = playback.totalCount;
      if (total <= 1) return;
      const next = (playback.activeIndex + delta + total) % total;
      jumpToPlaylistIndex(next);
    },
    [jumpToPlaylistIndex, playback.activeIndex, playback.totalCount],
  );

  const value = useMemo<Experience3DContextValue>(
    () => ({
      config,
      loaded,
      saving,
      error,
      canPreview,
      previewOverride,
      playback,
      stepCommandRef,
      refreshConfig,
      saveConfig,
      startExperiencePreview,
      startCombinedHomepageDemo,
      exitExperiencePreview,
      getEffectiveAssignmentForRoute,
      reportPlayback,
      jumpToPlaylistIndex,
      stepPlaylist,
    }),
    [
      config,
      loaded,
      saving,
      error,
      canPreview,
      previewOverride,
      playback,
      refreshConfig,
      saveConfig,
      startExperiencePreview,
      startCombinedHomepageDemo,
      exitExperiencePreview,
      getEffectiveAssignmentForRoute,
      reportPlayback,
      jumpToPlaylistIndex,
      stepPlaylist,
    ],
  );

  return <Experience3DContext.Provider value={value}>{children}</Experience3DContext.Provider>;
}

export function useExperience3D(): Experience3DContextValue {
  const ctx = useContext(Experience3DContext);
  if (!ctx) {
    throw new Error('useExperience3D must be used within Experience3DProvider');
  }
  return ctx;
}
