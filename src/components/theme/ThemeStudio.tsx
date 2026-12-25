import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Eye,
  Image as ImageIcon,
  Monitor,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import type { UserThemePreferences } from '../../types/themeEngine';
import { type ThemeStudioTab, useThemeEngine } from '../../context/ThemeProvider';
import { ThemeSelector } from './ThemeSelector';
import { FontStudio } from './FontStudio';
import { BackgroundStudio } from './BackgroundStudio';
import { ColorCustomizer } from './ColorCustomizer';
import { ThemeLiveCardPreview } from './ThemePreview';
import { OwnerThemeDashboard } from './OwnerThemeDashboard';

export function ThemeStudio() {
  const {
    studioOpen,
    studioInitialTab,
    closeStudio,
    savedPrefs,
    activePrefs,
    isPreviewing,
    catalog,
    availableThemes,
    isAuthenticated,
    isAdmin,
    userEmail,
    canUploadBackgrounds,
    saving,
    startPreview,
    cancelPreview,
    applyTheme,
    applyPreset,
    applyAllThemes,
    restoreOriginal,
    savePreferences,
    resetCurrentTheme,
    uploadThemeMedia,
  } = useThemeEngine();

  const [activeTab, setActiveTab] = useState<ThemeStudioTab>(studioInitialTab);
  const [draftPrefs, setDraftPrefs] = useState<UserThemePreferences>(activePrefs);

  useEffect(() => {
    if (studioOpen) {
      setActiveTab(studioInitialTab === 'owner' && !isAdmin ? 'themes' : studioInitialTab);
      setDraftPrefs(activePrefs);
    }
  }, [studioOpen, studioInitialTab, isAdmin]);

  // Keep draft synchronized when saved theme changes directly via Quick Apply / Restore
  useEffect(() => {
    if (studioOpen && !isPreviewing) {
      setDraftPrefs(savedPrefs);
    }
  }, [savedPrefs, studioOpen, isPreviewing]);

  // Close with Escape key & prevent background scroll lock glitches
  useEffect(() => {
    if (!studioOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        closeStudio();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [studioOpen, closeStudio]);

  if (!studioOpen || !isAdmin) return null;

  const tabs: { id: ThemeStudioTab; label: string; icon: React.ReactNode }[] = [
    { id: 'themes', label: 'Themes (5)', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'fonts', label: 'Font Studio', icon: <Type className="h-3.5 w-3.5" /> },
    { id: 'backgrounds', label: 'Backgrounds', icon: <ImageIcon className="h-3.5 w-3.5" /> },
    { id: 'colors', label: 'Colors & FX', icon: <Palette className="h-3.5 w-3.5" /> },
    ...(isAdmin
      ? [{ id: 'owner' as ThemeStudioTab, label: 'Owner Manager', icon: <ShieldCheck className="h-3.5 w-3.5" /> }]
      : []),
  ];

  const handleDraftUpdate = (next: UserThemePreferences) => {
    setDraftPrefs(next);
    startPreview(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trade With Rose Theme Studio"
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/75 p-2 backdrop-blur-md sm:p-4 md:p-6"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) closeStudio();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#060c1c]/96 text-slate-100 shadow-[0_28px_90px_rgba(0,0,0,0.82)]">
        {/* Studio Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#081126]/95 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-500 text-white shadow-[0_0_24px_rgba(6,182,212,0.4)]">
              <Palette className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">
                TRADE WITH ROSE — Dynamic Theme Studio
              </h2>
              <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                {isAuthenticated ? (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                    <span>
                      Personal Cloud Profile ({userEmail}) — isolated exclusively to your account
                    </span>
                  </>
                ) : (
                  <>
                    <Monitor className="h-3.5 w-3.5 text-cyan-300" />
                    <span>
                      Guest Browser Workspace — sign in to sync your personal theme across devices
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeStudio}
            aria-label="Close Theme Studio"
            className="rounded-lg border border-white/12 bg-white/5 p-2 text-slate-300 transition hover:bg-white/12 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Studio Navigation Tabs */}
        <nav
          aria-label="Theme Studio Sections"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-[#070f22] px-4 py-2.5 sm:px-6"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-studio-tab={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-[0_0_16px_rgba(6,182,212,0.3)]'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Studio Main Body */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
            <div className="min-w-0">
              {activeTab === 'themes' && (
                <ThemeSelector
                  availableThemes={availableThemes}
                  draftPrefs={draftPrefs}
                  savedThemeId={savedPrefs.activeThemeId}
                  customPresets={catalog.customPresets}
                  isAdmin={isAdmin}
                  saving={saving}
                  onUpdateDraft={setDraftPrefs}
                  onPreviewTheme={startPreview}
                  onApplyTheme={applyTheme}
                  onApplyPreset={applyPreset}
                  onApplyAllThemes={applyAllThemes}
                  onRestoreOriginal={restoreOriginal}
                  onResetCurrent={resetCurrentTheme}
                />
              )}

              {activeTab === 'fonts' && (
                <FontStudio
                  font={draftPrefs.font}
                  activeThemeId={draftPrefs.activeThemeId}
                  onChange={(nextFont) => handleDraftUpdate({ ...draftPrefs, font: nextFont })}
                />
              )}

              {activeTab === 'backgrounds' && (
                <BackgroundStudio
                  background={draftPrefs.background}
                  activeThemeId={draftPrefs.activeThemeId}
                  canUploadBackgrounds={canUploadBackgrounds}
                  isAuthenticated={isAuthenticated}
                  onChange={(nextBg) => handleDraftUpdate({ ...draftPrefs, background: nextBg })}
                  onUploadMedia={uploadThemeMedia}
                />
              )}

              {activeTab === 'colors' && (
                <ColorCustomizer
                  colors={draftPrefs.colors}
                  animations={draftPrefs.animations}
                  buttonStyle={draftPrefs.buttonStyle}
                  cardStyle={draftPrefs.cardStyle}
                  activeThemeId={draftPrefs.activeThemeId}
                  onChangeColors={(nextColors) =>
                    handleDraftUpdate({ ...draftPrefs, colors: nextColors })
                  }
                  onChangeAnimations={(nextAnim) =>
                    handleDraftUpdate({ ...draftPrefs, animations: nextAnim })
                  }
                  onChangeButtonStyle={(nextBtn) =>
                    handleDraftUpdate({ ...draftPrefs, buttonStyle: nextBtn })
                  }
                  onChangeCardStyle={(nextCard) =>
                    handleDraftUpdate({ ...draftPrefs, cardStyle: nextCard })
                  }
                />
              )}

              {activeTab === 'owner' && isAdmin && (
                <OwnerThemeDashboard currentDraftPrefs={draftPrefs} />
              )}
            </div>

            {/* Right Sticky Live Preview Sidebar */}
            <aside className="space-y-3 xl:sticky xl:top-0 xl:self-start">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="mb-2.5 flex items-center justify-between text-xs font-bold text-white">
                  <span>Live Workspace Preview</span>
                  {isPreviewing && (
                    <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                      Preview Active
                    </span>
                  )}
                </p>
                <ThemeLiveCardPreview prefs={draftPrefs} catalog={catalog} />
                <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
                  Preview applies live across the full site behind this panel. Click{' '}
                  <strong className="text-slate-200">Save Theme</strong> to persist it to your profile.
                </p>
              </div>
            </aside>
          </div>
        </div>

        {/* Studio Persistent Footer Actions */}
        <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 bg-[#081126]/95 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void restoreOriginal()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Original
            </button>
            {isPreviewing && (
              <button
                type="button"
                onClick={() => {
                  cancelPreview();
                  setDraftPrefs(savedPrefs);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
              >
                Cancel Preview
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                startPreview(draftPrefs);
                closeStudio();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Eye className="h-3.5 w-3.5" />
              Live Preview on Site
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void savePreferences(draftPrefs, 'Custom theme saved to your profile.')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(6,182,212,0.35)] transition hover:brightness-110 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Theme'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
