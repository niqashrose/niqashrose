import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { isOwnerEmail, useOptionalSite } from './SiteContext';
import type {
  CustomThemePreset,
  OwnerThemeCatalog,
  ThemeDefinition,
  ThemeId,
  UserThemePreferences,
} from '../types/themeEngine';
import {
  ACTIVE_SESSION_SNAPSHOT_KEY,
  OWNER_CATALOG_CACHE_KEY,
  applyCustomPresetToUser,
  buildGlobalPublishedThemePreferences,
  buildThemeDefaultsForId,
  computeThemeCssVariables,
  createDefaultOwnerThemeCatalog,
  createDefaultUserThemePreferences,
  enableAllThemesInCatalog,
  getAvailableThemeDefinitions,
  getUserThemeStorageKey,
  resolveEffectiveThemePreferences,
  restoreOriginalUserTheme,
  sanitizeOwnerThemeCatalog,
  sanitizeUserThemePreferences,
  switchSingleThemePreserveUserIdentity,
} from '../utils/themeManager';

export type ThemeStudioTab = 'themes' | 'fonts' | 'backgrounds' | 'colors' | 'owner';

interface ThemeContextValue {
  /** Persisted user/guest theme preferences */
  savedPrefs: UserThemePreferences;
  /** Currently active preferences (previewPrefs if previewing, else savedPrefs) */
  activePrefs: UserThemePreferences;
  /** Active preview draft if Live Preview mode is engaged */
  previewPrefs: UserThemePreferences | null;
  isPreviewing: boolean;
  /** Owner-managed global theme catalog */
  catalog: OwnerThemeCatalog;
  /** Themes available to the current user based on Owner's catalog */
  availableThemes: ThemeDefinition[];
  /** Effective theme ID currently rendered */
  activeThemeId: ThemeId;
  /** Auth context for UI gating (always re-verified by Firestore rules & backend) */
  isAuthenticated: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  userId: string;
  canUploadBackgrounds: boolean;
  saving: boolean;
  catalogSaving: boolean;
  studioOpen: boolean;
  studioInitialTab: ThemeStudioTab;
  toastMessage: string | null;
  openStudio: (tab?: ThemeStudioTab) => void;
  closeStudio: () => void;
  clearToast: () => void;
  startPreview: (next: UserThemePreferences) => void;
  cancelPreview: () => void;
  applyTheme: (themeId: ThemeId) => Promise<void>;
  applyPreset: (preset: CustomThemePreset) => Promise<void>;
  applyAllThemes: () => Promise<void>;
  restoreOriginal: () => Promise<void>;
  savePreferences: (next: UserThemePreferences, toastText?: string) => Promise<void>;
  resetCurrentTheme: () => Promise<void>;
  saveOwnerCatalog: (nextCatalog: OwnerThemeCatalog, toastText?: string) => Promise<void>;
  uploadThemeMedia: (file: File) => Promise<{ url: string; mediaType: 'image' | 'video' }>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readLocalJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore private browsing or quota errors
  }
}

function readCachedCatalog(): OwnerThemeCatalog {
  const cached = readLocalJson<Partial<OwnerThemeCatalog>>(OWNER_CATALOG_CACHE_KEY);
  return cached ? sanitizeOwnerThemeCatalog(cached) : createDefaultOwnerThemeCatalog();
}

function readCachedPrefsForUser(uid: string | null, catalog: OwnerThemeCatalog): UserThemePreferences {
  const key = getUserThemeStorageKey(uid);
  const cached = readLocalJson<Partial<UserThemePreferences>>(key);
  if (cached) {
    return sanitizeUserThemePreferences(cached, uid || 'guest', catalog);
  }
  return createDefaultUserThemePreferences(uid || 'guest', catalog);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const site = useOptionalSite();

  // Standalone auth fallback when ThemeProvider wraps DeepMapApp or DataPlatformApp
  const [standaloneUser, setStandaloneUser] = useState<User | null>(() => auth.currentUser);
  const [standaloneAuthReady, setStandaloneAuthReady] = useState<boolean>(false);

  useEffect(() => {
    if (site) return;
    const unsub = onAuthStateChanged(auth, (u) => {
      setStandaloneUser(u);
      setStandaloneAuthReady(true);
    });
    return unsub;
  }, [site]);

  const user = site ? site.user : standaloneUser;
  const authReady = site ? site.authReady : standaloneAuthReady;
  const isAuthenticated = Boolean(user && user.emailVerified && (site ? site.sessionId : true));
  const isAdmin = site
    ? site.isAdmin
    : Boolean(user && user.emailVerified && isOwnerEmail(user.email));
  const userId = isAuthenticated && user ? user.uid : 'guest';
  const reducedMotion = site ? site.reducedMotion : false;

  const [catalog, setCatalog] = useState<OwnerThemeCatalog>(() => readCachedCatalog());
  const [savedPrefs, setSavedPrefs] = useState<UserThemePreferences>(() =>
    readCachedPrefsForUser(auth.currentUser?.uid || null, readCachedCatalog()),
  );
  const [previewPrefs, setPreviewPrefs] = useState<UserThemePreferences | null>(null);
  const [saving, setSaving] = useState(false);
  const [catalogSaving, setCatalogSaving] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioInitialTab, setStudioInitialTab] = useState<ThemeStudioTab>('themes');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const lastLoadedUidRef = useRef<string | null>(null);
  const hasExplicitUserThemeRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  const clearToast = useCallback(() => {
    setToastMessage(null);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  const triggerSwitchTransition = useCallback((smooth: boolean) => {
    if (typeof document === 'undefined' || !smooth || reducedMotion) return;
    const root = document.documentElement;
    root.classList.add('twr-theme-transitioning');
    if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = window.setTimeout(() => {
      root.classList.remove('twr-theme-transitioning');
    }, 420);
  }, [reducedMotion]);

  // 1. Load Owner Global Theme Catalog from Firestore + Server API mirror
  useEffect(() => {
    let cancelled = false;
    async function loadCatalog() {
      let loaded: OwnerThemeCatalog | null = null;
      let serverResponded = false;
      try {
        const resp = await fetch('/api/theme/catalog-public');
        if (resp.ok) {
          serverResponded = true;
          const payload = (await resp.json()) as {
            persisted?: boolean;
            catalog?: Partial<OwnerThemeCatalog>;
          };
          if (payload.catalog) {
            loaded = sanitizeOwnerThemeCatalog(payload.catalog);
          }
        }
      } catch {
        // Fall through to Firestore fallback
      }

      if (!loaded || !serverResponded) {
        try {
          const snap = await getDoc(doc(db, 'themeCatalog', 'main'));
          if (snap.exists()) {
            loaded = sanitizeOwnerThemeCatalog(snap.data() as Partial<OwnerThemeCatalog>);
          }
        } catch {
          // Keep cached / default catalog
        }
      }

      if (!cancelled && loaded) {
        setCatalog(loaded);
        writeLocalJson(OWNER_CATALOG_CACHE_KEY, loaded);
      }
    }
    void loadCatalog();
    const onCatalogUpdated = () => {
      void loadCatalog();
    };
    window.addEventListener('twr:theme-catalog-updated', onCatalogUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('twr:theme-catalog-updated', onCatalogUpdated);
    };
  }, []);

  // 2. Owner-only personal theme workspace loader; members/guests always follow published Owner global catalog
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    const uidKey = isAuthenticated && user ? user.uid : 'guest';
    if (!isAdmin || uidKey === 'guest') {
      lastLoadedUidRef.current = uidKey;
      setPreviewPrefs(null);
      setStudioOpen(false);
      setSavedPrefs(buildGlobalPublishedThemePreferences(catalog, uidKey));
      return;
    }

    const localSaved = readLocalJson<Partial<UserThemePreferences>>(
      getUserThemeStorageKey(uidKey),
    );

    if (lastLoadedUidRef.current === uidKey) {
      if (!hasExplicitUserThemeRef.current && !localSaved) {
        setSavedPrefs(createDefaultUserThemePreferences(uidKey, catalog));
      }
      return;
    }

    lastLoadedUidRef.current = uidKey;
    hasExplicitUserThemeRef.current = Boolean(localSaved);

    const immediateLocal = readCachedPrefsForUser(uidKey, catalog);
    setPreviewPrefs(null);
    setSavedPrefs(immediateLocal);

    async function loadUserThemeFromFirestore(uid: string) {
      const path = `userThemes/${uid}`;
      try {
        const snap = await getDoc(doc(db, 'userThemes', uid));
        if (cancelled) return;
        if (snap.exists()) {
          hasExplicitUserThemeRef.current = true;
          const remote = sanitizeUserThemePreferences(
            snap.data() as Partial<UserThemePreferences>,
            uid,
            catalog,
          );
          setSavedPrefs(remote);
          writeLocalJson(getUserThemeStorageKey(uid), remote);
          writeLocalJson(ACTIVE_SESSION_SNAPSHOT_KEY, remote);
        } else {
          const fresh = readCachedPrefsForUser(uid, catalog);
          setSavedPrefs(fresh);
          writeLocalJson(ACTIVE_SESSION_SNAPSHOT_KEY, fresh);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('permission')) {
          try {
            handleFirestoreError(err, OperationType.GET, path);
          } catch {
            // Keep app operational with isolated cache
          }
        }
      }
    }

    void loadUserThemeFromFirestore(uidKey);
    return () => {
      cancelled = true;
    };
  }, [authReady, isAuthenticated, isAdmin, user, catalog]);

  // 3. Cross-tab sync for Owner preview/catalog
  useEffect(() => {
    const myKey = getUserThemeStorageKey(userId === 'guest' ? null : userId);
    const onStorage = (ev: StorageEvent) => {
      if (isAdmin && ev.key === myKey && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as Partial<UserThemePreferences>;
          setSavedPrefs(sanitizeUserThemePreferences(parsed, userId, catalog));
        } catch {
          // ignore
        }
      } else if (ev.key === OWNER_CATALOG_CACHE_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as Partial<OwnerThemeCatalog>;
          setCatalog(sanitizeOwnerThemeCatalog(parsed));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [isAdmin, userId, catalog]);

  // Active effective preferences (preview overrides saved non-destructively)
  const rawActivePrefs = previewPrefs || savedPrefs;
  const activePrefs = useMemo(
    () => resolveEffectiveThemePreferences(rawActivePrefs, catalog, isAdmin),
    [rawActivePrefs, catalog, isAdmin],
  );

  // 4. Apply CSS Variables & DOM attributes across the entire website
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);

    const vars = computeThemeCssVariables(activePrefs, catalog, prefersReduced);

    root.setAttribute('data-twr-engine-active', 'true');
    root.setAttribute('data-twr-theme', activePrefs.activeThemeId);
    root.setAttribute('data-twr-custom-colors', activePrefs.colors.useCustomColors ? 'true' : 'false');
    root.setAttribute('data-twr-button-style', activePrefs.buttonStyle);
    root.setAttribute('data-twr-card-style', activePrefs.cardStyle);

    const animOff = !activePrefs.animations.enabled || prefersReduced;
    root.setAttribute('data-twr-anim-off', animOff ? 'true' : 'false');
    document.body.classList.toggle('twr-animations-off', animOff);

    const def = buildThemeDefaultsForId(activePrefs.activeThemeId);
    const isCustomFont =
      activePrefs.font.bodyFont !== def.font.bodyFont ||
      activePrefs.font.mainFont !== def.font.mainFont ||
      activePrefs.font.headingFont !== def.font.headingFont ||
      activePrefs.font.fontSizeScale !== 100 ||
      activePrefs.font.letterSpacing !== 0 ||
      activePrefs.font.fontWeight !== 400;
    root.setAttribute('data-twr-custom-font', isCustomFont ? 'true' : 'false');

    // If user is on Original theme with no custom color overrides, restore Owner's exact CMS SiteConfig designTheme palette immediately
    const deferOriginalPaletteToSiteCms =
      activePrefs.activeThemeId === 'original' &&
      !activePrefs.colors.useCustomColors &&
      !catalog.themeOverrides.original &&
      Boolean(site);

    const effectiveVars: Record<string, string> = { ...vars };
    if (deferOriginalPaletteToSiteCms && site) {
      const dt = site.config.designTheme;
      const bgMode = dt.backgroundMode || 'real';
      const cmsBg =
        bgMode === 'dark'
          ? '#000000'
          : bgMode === 'multicolor'
            ? '#05040d'
            : bgMode === 'video'
              ? '#02040a'
              : bgMode === 'original'
                ? '#030712'
                : dt.backgroundColor;
      effectiveVars['--twr-primary'] = dt.primaryColor;
      effectiveVars['--twr-accent'] = dt.accentColor;
      effectiveVars['--twr-sky'] = dt.skyBlueColor || '#38BDF8';
      effectiveVars['--twr-purple'] = dt.secondaryGlowColor || '#7C3AED';
      effectiveVars['--twr-bg'] = cmsBg;
      effectiveVars['--twr-surface'] = dt.surfaceColor;
      effectiveVars['--twr-text'] = dt.textColor;
      if (!isCustomFont) {
        effectiveVars['--font-display'] = `"${dt.displayFont}", system-ui, sans-serif`;
        effectiveVars['--font-sans'] =
          '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      }
    }

    for (const [prop, val] of Object.entries(effectiveVars)) {
      root.style.setProperty(prop, val);
    }

    document.body.style.backgroundColor = effectiveVars['--twr-bg'];
    document.body.style.color = effectiveVars['--twr-text'];

    if (isCustomFont || activePrefs.activeThemeId !== 'original') {
      root.style.fontSize = effectiveVars['--twr-font-base-px'];
    } else if (site) {
      const scale = site.config.designTheme.fontSizeScale;
      root.style.fontSize = scale === 'compact' ? '16.5px' : scale === 'large' ? '18.5px' : '17.5px';
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', effectiveVars['--twr-bg']);
    }

    writeLocalJson(ACTIVE_SESSION_SNAPSHOT_KEY, activePrefs);
  }, [activePrefs, catalog, reducedMotion, site]);

  const persistUserPreferences = useCallback(
    async (nextRaw: UserThemePreferences, toastText?: string) => {
      if (!isAdmin) {
        showToast('Theme controls are restricted to authorized Owners only.');
        return;
      }
      const sanitized = sanitizeUserThemePreferences(nextRaw, userId, catalog);
      hasExplicitUserThemeRef.current = true;
      triggerSwitchTransition(sanitized.animations.smoothTransitions);
      setSavedPrefs(sanitized);
      setPreviewPrefs(null);

      // Save immediately to Owner isolated local cache
      writeLocalJson(getUserThemeStorageKey(userId === 'guest' ? null : userId), sanitized);
      writeLocalJson(ACTIVE_SESSION_SNAPSHOT_KEY, sanitized);

      if (isAuthenticated && user && user.uid) {
        setSaving(true);
        const docPath = `userThemes/${user.uid}`;
        try {
          await setDoc(doc(db, 'userThemes', user.uid), {
            userId: user.uid,
            activeThemeId: sanitized.activeThemeId,
            font: sanitized.font,
            background: sanitized.background,
            colors: sanitized.colors,
            animations: sanitized.animations,
            buttonStyle: sanitized.buttonStyle,
            cardStyle: sanitized.cardStyle,
            updatedAt: serverTimestamp(),
          });
          showToast(toastText || 'Theme saved to your personal cloud profile.');
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.toLowerCase().includes('permission')) {
            try {
              handleFirestoreError(err, OperationType.WRITE, docPath);
            } catch {
              // Notify cleanly without crashing UI
            }
          }
          showToast(
            toastText
              ? `${toastText} (Saved locally on this device)`
              : 'Theme applied and saved on this browser.',
          );
        } finally {
          setSaving(false);
        }
      } else {
        showToast(toastText || 'Theme applied and saved for this browser.');
      }
    },
    [isAdmin, userId, catalog, isAuthenticated, user, triggerSwitchTransition, showToast],
  );

  const saveOwnerCatalog = useCallback(
    async (nextCatalogRaw: OwnerThemeCatalog, toastText?: string) => {
      if (!isAdmin || !user) {
        throw new Error('Only verified Owner/Admin accounts can modify global theme catalog settings.');
      }
      setCatalogSaving(true);
      const sanitized = sanitizeOwnerThemeCatalog({
        ...nextCatalogRaw,
        updatedAt: new Date().toISOString(),
        updatedBy: user.uid,
      });

      try {
        // 1. Persist to Firestore /themeCatalog/main (verified by Firestore isAdmin() rules)
        const docPath = 'themeCatalog/main';
        try {
          await setDoc(doc(db, 'themeCatalog', 'main'), {
            enabledThemes: sanitized.enabledThemes,
            defaultThemeId: sanitized.defaultThemeId,
            allowUserBackgroundUploads: sanitized.allowUserBackgroundUploads,
            globalAnimationIntensity: sanitized.globalAnimationIntensity,
            themeOverrides: sanitized.themeOverrides,
            customPresets: sanitized.customPresets,
            updatedBy: user.uid,
            updatedAt: serverTimestamp(),
          });
        } catch (fsErr) {
          const msg = fsErr instanceof Error ? fsErr.message : String(fsErr);
          if (msg.toLowerCase().includes('permission')) {
            handleFirestoreError(fsErr, OperationType.WRITE, docPath);
          }
        }

        // 2. Sync to Express server mirror (verified by requireAdmin middleware)
        const resp = await fetch('/api/theme/admin/catalog', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ catalog: sanitized }),
        });
        if (!resp.ok) {
          const body = (await resp.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error || 'Failed to sync Owner theme catalog to backend.');
        }

        setCatalog(sanitized);
        writeLocalJson(OWNER_CATALOG_CACHE_KEY, sanitized);
        window.dispatchEvent(new Event('twr:theme-catalog-updated'));
        showToast(toastText || 'Owner Theme Management settings published globally.');
      } finally {
        setCatalogSaving(false);
      }
    },
    [isAdmin, user, showToast],
  );

  const applyTheme = useCallback(
    async (themeId: ThemeId) => {
      if (!isAdmin) {
        showToast('Only authorized Owners can change the website theme.');
        return;
      }
      const next = switchSingleThemePreserveUserIdentity(savedPrefs, themeId);
      const label =
        themeId === 'original'
          ? 'Original Theme'
          : themeId === 'video'
            ? 'Video Theme'
            : themeId === 'animated'
              ? 'Animated Theme'
              : themeId === 'glass'
                ? 'Glass Theme'
                : 'Royal Gold Theme';
      await persistUserPreferences(next, `${label} applied for all visitors & members.`);
      if (user) {
        try {
          await saveOwnerCatalog(
            {
              ...catalog,
              enabledThemes: {
                ...catalog.enabledThemes,
                [themeId]: true,
              },
              defaultThemeId: themeId,
            },
            `${label} published for visitors (before & after login).`,
          );
        } catch {
          // Owner local preview remains active even if global sync is offline
        }
      }
    },
    [isAdmin, savedPrefs, persistUserPreferences, user, catalog, saveOwnerCatalog, showToast],
  );

  const applyPreset = useCallback(
    async (preset: CustomThemePreset) => {
      if (!isAdmin) return;
      const next = applyCustomPresetToUser(userId, preset);
      await persistUserPreferences(next, `Preset "${preset.name}" applied.`);
    },
    [isAdmin, userId, persistUserPreferences],
  );

  const applyAllThemes = useCallback(async () => {
    if (isAdmin && user) {
      const allEnabled = enableAllThemesInCatalog(catalog);
      await saveOwnerCatalog(
        allEnabled,
        'All 5 premium themes are now unlocked in the Owner Theme Studio.',
      );
      return;
    }
    showToast('Theme management is restricted to authorized Owners.');
  }, [isAdmin, user, catalog, saveOwnerCatalog, showToast]);

  const restoreOriginal = useCallback(async () => {
    if (!isAdmin) return;
    const next = restoreOriginalUserTheme(userId);
    await persistUserPreferences(next, 'Original TRADE WITH ROSE theme restored.');
    if (user) {
      try {
        await saveOwnerCatalog(
          {
            ...catalog,
            enabledThemes: {
              ...catalog.enabledThemes,
              original: true,
            },
            defaultThemeId: 'original',
          },
          'Original TRADE WITH ROSE theme published globally.',
        );
      } catch {
        // Keep restored Owner state even if network fails
      }
    }
  }, [isAdmin, userId, persistUserPreferences, user, catalog, saveOwnerCatalog]);

  const resetCurrentTheme = useCallback(async () => {
    if (!isAdmin) return;
    const defaults = buildThemeDefaultsForId(activePrefs.activeThemeId);
    const next: UserThemePreferences = {
      ...defaults,
      userId,
      updatedAt: new Date().toISOString(),
    };
    await persistUserPreferences(next, 'Current theme reset to clean defaults.');
  }, [isAdmin, activePrefs.activeThemeId, userId, persistUserPreferences]);

  const startPreview = useCallback(
    (next: UserThemePreferences) => {
      if (!isAdmin) return;
      const sanitized = sanitizeUserThemePreferences(next, userId, catalog);
      triggerSwitchTransition(sanitized.animations.smoothTransitions);
      setPreviewPrefs(sanitized);
    },
    [isAdmin, userId, catalog, triggerSwitchTransition],
  );

  const cancelPreview = useCallback(() => {
    triggerSwitchTransition(true);
    setPreviewPrefs(null);
  }, [triggerSwitchTransition]);

  const uploadThemeMedia = useCallback(
    async (file: File): Promise<{ url: string; mediaType: 'image' | 'video' }> => {
      if (!isAuthenticated || !isAdmin) {
        throw new Error('Only authorized Owners can upload theme media assets.');
      }
      const formData = new FormData();
      formData.append('file', file);
      const resp = await fetch('/api/theme/upload', {
        method: 'POST',
        body: formData,
      });
      const data = (await resp.json().catch(() => ({}))) as {
        url?: string;
        mediaType?: 'image' | 'video';
        error?: string;
      };
      if (!resp.ok || !data.url) {
        throw new Error(data.error || 'Background media upload failed.');
      }
      return {
        url: data.url,
        mediaType: data.mediaType === 'video' ? 'video' : 'image',
      };
    },
    [isAuthenticated, isAdmin],
  );

  const openStudio = useCallback(
    (tab: ThemeStudioTab = 'themes') => {
      if (!isAdmin) return;
      setStudioInitialTab(tab);
      setStudioOpen(true);
    },
    [isAdmin],
  );

  const closeStudio = useCallback(() => {
    setStudioOpen(false);
  }, []);

  const availableThemes = useMemo(
    () => getAvailableThemeDefinitions(catalog, isAdmin),
    [catalog, isAdmin],
  );

  const canUploadBackgrounds = isAuthenticated && isAdmin;

  const value = useMemo<ThemeContextValue>(
    () => ({
      savedPrefs,
      activePrefs,
      previewPrefs,
      isPreviewing: Boolean(previewPrefs),
      catalog,
      availableThemes,
      activeThemeId: activePrefs.activeThemeId,
      isAuthenticated,
      isAdmin,
      userEmail: user?.email || null,
      userId,
      canUploadBackgrounds,
      saving,
      catalogSaving,
      studioOpen,
      studioInitialTab,
      toastMessage,
      openStudio,
      closeStudio,
      clearToast,
      startPreview,
      cancelPreview,
      applyTheme,
      applyPreset,
      applyAllThemes,
      restoreOriginal,
      savePreferences: persistUserPreferences,
      resetCurrentTheme,
      saveOwnerCatalog,
      uploadThemeMedia,
    }),
    [
      savedPrefs,
      activePrefs,
      previewPrefs,
      catalog,
      availableThemes,
      isAuthenticated,
      isAdmin,
      user?.email,
      userId,
      canUploadBackgrounds,
      saving,
      catalogSaving,
      studioOpen,
      studioInitialTab,
      toastMessage,
      openStudio,
      closeStudio,
      clearToast,
      startPreview,
      cancelPreview,
      applyTheme,
      applyPreset,
      applyAllThemes,
      restoreOriginal,
      persistUserPreferences,
      resetCurrentTheme,
      saveOwnerCatalog,
      uploadThemeMedia,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeEngine(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeEngine must be used inside ThemeProvider');
  }
  return ctx;
}

export function useOptionalThemeEngine(): ThemeContextValue | null {
  return useContext(ThemeContext);
}
