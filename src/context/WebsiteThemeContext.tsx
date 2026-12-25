import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSite } from './SiteContext';
import { getStoredSessionId } from '../lib/sessionAuth';
import {
  createDefaultWebsiteThemeState,
  getThemePreviewRoute,
  getThemeTargetPage,
  sanitizeWebsiteThemeState,
  type ActivePageThemesState,
  type WebsiteThemeAdminAction,
  type WebsiteThemeId,
  type WebsiteThemeRegistryState,
} from '../types/websiteTheme';

export type PreviewViewportMode = 'desktop' | 'mobile';

function isStudioDevPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host.startsWith('ais-dev-');
}

interface WebsiteThemeContextValue {
  /** Persisted live website theme registry from server */
  state: WebsiteThemeRegistryState;
  /** True once initial server fetch completes */
  loaded: boolean;
  /** Currently active public homepage/site theme ID */
  activeThemeId: WebsiteThemeId;
  /** Currently active approved page-level overrides */
  activePageThemes: ActivePageThemesState;
  /** Effective homepage/site theme ID rendered right now (honors owner / dev preview mode) */
  effectiveThemeId: WebsiteThemeId;
  /** Resolve effective design for a specific page ('services' | 'web3' | 'intelligence') */
  getEffectivePageTheme: (page: 'services' | 'web3' | 'intelligence') => WebsiteThemeId | null;
  /** True when user is an authenticated owner or viewing the private AI Studio dev preview */
  canPreview: boolean;
  /** Preview state (always null for public visitors on shared/production hosts) */
  previewThemeId: WebsiteThemeId | null;
  previewViewport: PreviewViewportMode;
  busy: boolean;
  error: string | null;
  refreshThemes: () => Promise<void>;
  startPreview: (themeId: WebsiteThemeId, viewport?: PreviewViewportMode) => void;
  setPreviewViewport: (viewport: PreviewViewportMode) => void;
  exitPreview: () => void;
  performAdminAction: (
    action: WebsiteThemeAdminAction,
    themeId: WebsiteThemeId,
  ) => Promise<WebsiteThemeRegistryState>;
}

const WebsiteThemeContext = createContext<WebsiteThemeContextValue | null>(null);

export function WebsiteThemeProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, authReady, navigate, route } = useSite();
  const isDevPreview = useMemo(() => isStudioDevPreviewHost(), []);
  const canPreview = isAdmin || isDevPreview;
  const [state, setState] = useState<WebsiteThemeRegistryState>(() =>
    createDefaultWebsiteThemeState(),
  );
  const [loaded, setLoaded] = useState(false);
  // Starts null so Experience3DContext's combined #1-first 16-world rotation opens cleanly on boot;
  // Owner can still click any individual theme in the Gallery or Banner to preview it on demand.
  const [previewThemeId, setPreviewThemeId] = useState<WebsiteThemeId | null>(null);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewportMode>('desktop');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshThemes = useCallback(async () => {
    try {
      if (isAdmin && user) {
        const token = await user.getIdToken();
        const sid = getStoredSessionId(user.uid);
        const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
        if (sid) headers['X-Session-Id'] = sid;
        const resp = await fetch('/api/website-themes/admin', { headers, cache: 'no-store' });
        if (resp.ok) {
          const payload = (await resp.json()) as { ok?: boolean; state?: unknown };
          if (payload.ok && payload.state) {
            setState(sanitizeWebsiteThemeState(payload.state));
            setLoaded(true);
            return;
          }
        }
      }
      const pubResp = await fetch('/api/website-themes/public', { cache: 'no-store' });
      if (pubResp.ok) {
        const payload = (await pubResp.json()) as { ok?: boolean; state?: unknown };
        if (payload.ok && payload.state) {
          setState(sanitizeWebsiteThemeState(payload.state));
        }
      }
    } catch {
      // Keep last known safe state
    } finally {
      setLoaded(true);
    }
  }, [isAdmin, user]);

  useEffect(() => {
    void refreshThemes();
  }, [refreshThemes, authReady]);

  // Never allow public visitors on shared/production hosts to stay in preview mode
  useEffect(() => {
    if (!canPreview && previewThemeId !== null) {
      setPreviewThemeId(null);
      setPreviewViewport('desktop');
    }
  }, [canPreview, previewThemeId]);

  const startPreview = useCallback(
    (themeId: WebsiteThemeId, viewport: PreviewViewportMode = 'desktop') => {
      if (!canPreview) return;
      setPreviewThemeId(themeId);
      setPreviewViewport(viewport);
      const targetRoute = getThemePreviewRoute(themeId);
      navigate(targetRoute);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [canPreview, navigate],
  );

  const exitPreview = useCallback(() => {
    setPreviewThemeId(null);
    setPreviewViewport('desktop');
  }, []);

  const performAdminAction = useCallback(
    async (action: WebsiteThemeAdminAction, themeId: WebsiteThemeId) => {
      if (!isAdmin || !user) {
        throw new Error('Owner authentication required to manage website themes.');
      }
      setBusy(true);
      setError(null);
      try {
        const token = await user.getIdToken();
        const sid = getStoredSessionId(user.uid);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        };
        if (sid) headers['X-Session-Id'] = sid;

        const resp = await fetch('/api/website-themes/admin/action', {
          method: 'POST',
          headers,
          body: JSON.stringify({ action, themeId }),
        });

        const payload = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          state?: unknown;
          error?: string;
        };

        if (!resp.ok || !payload.ok || !payload.state) {
          const msg = payload.error || 'Unable to update website theme settings.';
          setError(msg);
          throw new Error(msg);
        }

        const nextState = sanitizeWebsiteThemeState(payload.state);
        setState(nextState);
        if (action === 'activate' || action === 'approve_and_activate' || action === 'rollback') {
          setPreviewThemeId(null);
          setPreviewViewport('desktop');
        }
        return nextState;
      } finally {
        setBusy(false);
      }
    },
    [isAdmin, user],
  );

  // If previewing a page-scoped design, keep site shell on live activeThemeId (dark obsidian)
  const effectiveThemeId: WebsiteThemeId = useMemo(() => {
    if (canPreview && previewThemeId && getThemeTargetPage(previewThemeId) === 'site') {
      return previewThemeId;
    }
    return state.activeThemeId;
  }, [canPreview, previewThemeId, state.activeThemeId]);

  const getEffectivePageTheme = useCallback(
    (page: 'services' | 'web3' | 'intelligence'): WebsiteThemeId | null => {
      if (canPreview && previewThemeId && getThemeTargetPage(previewThemeId) === page) {
        return previewThemeId;
      }
      return state.activePageThemes[page];
    },
    [canPreview, previewThemeId, state.activePageThemes],
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const attrTheme = canPreview && previewThemeId ? previewThemeId : effectiveThemeId;
    document.documentElement.setAttribute('data-website-theme', attrTheme);
    return () => {
      document.documentElement.removeAttribute('data-website-theme');
    };
  }, [canPreview, previewThemeId, effectiveThemeId]);

  const value = useMemo<WebsiteThemeContextValue>(
    () => ({
      state,
      loaded,
      activeThemeId: state.activeThemeId,
      activePageThemes: state.activePageThemes,
      effectiveThemeId,
      getEffectivePageTheme,
      canPreview,
      previewThemeId: canPreview ? previewThemeId : null,
      previewViewport,
      busy,
      error,
      refreshThemes,
      startPreview,
      setPreviewViewport,
      exitPreview,
      performAdminAction,
    }),
    [
      state,
      loaded,
      effectiveThemeId,
      getEffectivePageTheme,
      canPreview,
      previewThemeId,
      previewViewport,
      busy,
      error,
      refreshThemes,
      startPreview,
      exitPreview,
      performAdminAction,
    ],
  );

  return <WebsiteThemeContext.Provider value={value}>{children}</WebsiteThemeContext.Provider>;
}

export function useWebsiteTheme(): WebsiteThemeContextValue {
  const ctx = useContext(WebsiteThemeContext);
  if (!ctx) {
    throw new Error('useWebsiteTheme must be used inside WebsiteThemeProvider');
  }
  return ctx;
}

export function useOptionalWebsiteTheme(): WebsiteThemeContextValue | null {
  return useContext(WebsiteThemeContext);
}
