import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useExperience3D } from '../../context/Experience3DContext';
import { logAudit } from './adminHelpers';
import {
  BUILTIN_WEBSITE_PAGES,
  DEFAULT_ROTATION_INTERVAL_SEC,
  EXPERIENCE_3D_DESIGNS,
  EXPERIENCE_3D_DESIGN_IDS,
  EXPERIENCE_3D_DESIGN_MAP,
  reorderDesignIds,
  type Experience3DCategory,
  type Experience3DConfigState,
  type Experience3DDesignId,
  type Experience3DPageMeta,
  type Page3DAssignment,
} from '../../types/experience3d';

interface Experience3DManagerModuleProps {
  user: User;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

const EMPTY_ASSIGNMENT: Page3DAssignment = {
  enabled: false,
  designIds: [],
  rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
};

export function Experience3DManagerModule({
  user,
  onNotify,
  onError,
}: Experience3DManagerModuleProps) {
  const { customPages } = useSite();
  const { config, saving, saveConfig, startExperiencePreview } = useExperience3D();

  const [draft, setDraft] = useState<Experience3DConfigState>(config);
  const [selectedRoute, setSelectedRoute] = useState<string>('/');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Experience3DCategory>('all');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Sync draft when server config loads (only if owner has not started editing)
  useEffect(() => {
    if (!hasUnsavedChanges) {
      setDraft(config);
    }
  }, [config, hasUnsavedChanges]);

  // Combine all built-in website pages + any Owner-created custom pages
  const allPages = useMemo<Experience3DPageMeta[]>(() => {
    const list: Experience3DPageMeta[] = [...BUILTIN_WEBSITE_PAGES];
    for (const cp of customPages || []) {
      if (!cp?.slug) continue;
      const route = `/p/${cp.slug.trim()}`;
      if (!list.some((p) => p.route === route)) {
        list.push({
          route,
          label: cp.title || `Custom: ${cp.slug}`,
          description: `Custom page (${route})`,
        });
      }
    }
    return list;
  }, [customPages]);

  const selectedPageMeta =
    allPages.find((p) => p.route === selectedRoute) || allPages[0];

  const currentAssignment: Page3DAssignment =
    draft.pages[selectedRoute] || EMPTY_ASSIGNMENT;

  const updateSelectedPage = (updater: (prev: Page3DAssignment) => Page3DAssignment) => {
    setDraft((prev) => {
      const existing = prev.pages[selectedRoute] || { ...EMPTY_ASSIGNMENT };
      const updated = updater(existing);
      return {
        ...prev,
        pages: {
          ...prev.pages,
          [selectedRoute]: updated,
        },
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleTogglePageEnabled = () => {
    if (!currentAssignment.enabled && currentAssignment.designIds.length === 0) {
      onError('Assign at least one 3D design to this page before enabling it.');
      return;
    }
    updateSelectedPage((prev) => ({
      ...prev,
      enabled: !prev.enabled,
    }));
  };

  const handleToggleDesktopOnly = () => {
    updateSelectedPage((prev) => ({
      ...prev,
      desktopOnly: !prev.desktopOnly,
    }));
  };

  const handleAssignDesign = (designId: Experience3DDesignId) => {
    updateSelectedPage((prev) => ({
      ...prev,
      designIds: [...prev.designIds, designId],
      rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
    }));
  };

  const handleAssignAllDesigns = () => {
    updateSelectedPage((prev) => ({
      ...prev,
      designIds: [...EXPERIENCE_3D_DESIGN_IDS],
      rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
    }));
  };

  const handleClearPage = () => {
    updateSelectedPage((prev) => ({
      ...prev,
      enabled: false,
      designIds: [],
    }));
  };

  const handleRemoveAt = (index: number) => {
    updateSelectedPage((prev) => {
      const nextIds = prev.designIds.filter((_, idx) => idx !== index);
      return {
        ...prev,
        designIds: nextIds,
        enabled: nextIds.length > 0 ? prev.enabled : false,
      };
    });
  };

  const handleReplaceAt = (index: number, nextDesignId: Experience3DDesignId) => {
    updateSelectedPage((prev) => {
      const nextIds = [...prev.designIds];
      nextIds[index] = nextDesignId;
      return {
        ...prev,
        designIds: nextIds,
      };
    });
  };

  const handleMove = (fromIndex: number, toIndex: number) => {
    updateSelectedPage((prev) => ({
      ...prev,
      designIds: reorderDesignIds(prev.designIds, fromIndex, toIndex),
    }));
  };

  const handlePreview = (viewport: 'desktop' | 'mobile') => {
    if (currentAssignment.designIds.length === 0) {
      onError('Assign at least one 3D design to preview this page.');
      return;
    }
    const label = `${selectedPageMeta.label} 3D Preview (${currentAssignment.designIds.length} ${
      currentAssignment.designIds.length === 1 ? 'World' : 'Worlds'
    }${currentAssignment.designIds.length > 1 ? ' · 40s Rotation' : ''})`;
    startExperiencePreview(
      selectedRoute,
      {
        ...currentAssignment,
        enabled: true,
        rotationIntervalSec: DEFAULT_ROTATION_INTERVAL_SEC,
      },
      viewport,
      label,
    );
  };

  const handleSave = async () => {
    try {
      const saved = await saveConfig(draft);
      setDraft(saved);
      setHasUnsavedChanges(false);
      const activePages = Object.entries(saved.pages)
        .filter(([, a]) => a.enabled && a.designIds.length > 0)
        .map(([r, a]) => `${r}(${a.designIds.length})`)
        .join(', ');
      await logAudit(
        user,
        'EXPERIENCE_3D_MANAGER_SAVE',
        selectedRoute,
        `Saved 3D Experience Manager config. Active pages: ${activePages || 'none (live site unchanged)'}`,
      );
      onNotify('3D Experience Manager configuration saved successfully.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save 3D Experience Manager settings.');
    }
  };

  // Count pages using each design so Owner can see cross-page reuse clearly
  const usageByDesign = useMemo(() => {
    const map = new Map<Experience3DDesignId, string[]>();
    for (const page of allPages) {
      const ids = draft.pages[page.route]?.designIds || [];
      for (const id of ids) {
        const arr = map.get(id) || [];
        if (!arr.includes(page.label)) arr.push(page.label);
        map.set(id, arr);
      }
    }
    return map;
  }, [allPages, draft.pages]);

  const filteredCatalog = useMemo(() => {
    if (categoryFilter === 'all') return EXPERIENCE_3D_DESIGNS;
    return EXPERIENCE_3D_DESIGNS.filter((d) => d.category === categoryFilter);
  }, [categoryFilter]);

  return (
    <div data-testid="experience-3d-manager" className="space-y-6">
      {/* Header & Top Action Bar */}
      <div className="rounded-2xl border border-[#FFDE1A]/30 bg-[#081022] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFDE1A]">
              <Layers className="h-4 w-4" />
              <span>Website Settings → 3D Experience Manager</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              3D Experience Manager
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
              Assign any combination of your created 3D worlds to any website page in your chosen
              order. When a page has multiple assigned worlds, they transform smoothly every{' '}
              <span className="font-semibold text-[#FFDE1A]">40 seconds</span> without reloading or
              changing scroll position. All existing buttons, text, sections, and pages stay
              completely untouched.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={() => {
                  setDraft(config);
                  setHasUnsavedChanges(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Discard</span>
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              data-testid="experience-3d-save-btn"
              className="inline-flex items-center gap-2 rounded-lg bg-[#FFDE1A] px-4 py-2 text-xs sm:text-sm font-extrabold text-black shadow-lg hover:brightness-105 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving…' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Column Manager Workspace */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Website Page Selector */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#090F1E] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Website Pages</h3>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {allPages.length} pages
            </span>
          </div>

          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
            {allPages.map((page) => {
              const assigned = draft.pages[page.route] || EMPTY_ASSIGNMENT;
              const isSelected = page.route === selectedRoute;
              const count = assigned.designIds.length;
              return (
                <button
                  key={page.route}
                  type="button"
                  onClick={() => setSelectedRoute(page.route)}
                  data-testid={`experience-3d-page-${page.route}`}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-[#FFDE1A]/65 bg-[#12192E]'
                      : 'border-slate-800/80 bg-[#070B16] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{page.label}</div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        {page.route}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        assigned.enabled && count > 0
                          ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                          : count > 0
                            ? 'border border-amber-400/40 bg-amber-500/15 text-amber-200'
                            : 'border border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {assigned.enabled && count > 0
                        ? `Live · ${count}`
                        : count > 0
                          ? `Draft · ${count}`
                          : 'Off'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Page Assignment Queue & Controls */}
        <div className="lg:col-span-8 space-y-5">
          {/* Selected Page Controls Card */}
          <div className="rounded-2xl border border-slate-800 bg-[#090F1E] p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-extrabold text-white">
                    {selectedPageMeta.label}
                  </h3>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                    {selectedPageMeta.route}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{selectedPageMeta.description}</p>
              </div>

              {/* Per-page Desktop Only & Enable / Disable Toggles */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleDesktopOnly}
                  data-testid="experience-3d-desktop-only-toggle"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    currentAssignment.desktopOnly
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>{currentAssignment.desktopOnly ? 'Desktop Only (Live)' : 'Desktop + Mobile'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleTogglePageEnabled}
                  data-testid="experience-3d-enable-toggle"
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    currentAssignment.enabled
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      currentAssignment.enabled ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  />
                  <span>
                    {currentAssignment.enabled ? '3D Experience Enabled' : '3D Experience Disabled'}
                  </span>
                </button>
              </div>
            </div>

            {/* Rotation Behavior Summary + Preview Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#060A14] px-4 py-3">
              <div className="flex items-center gap-2.5 text-xs text-slate-300">
                <Clock className="h-4 w-4 shrink-0 text-[#FFDE1A]" />
                {currentAssignment.designIds.length === 0 ? (
                  <span>No 3D worlds assigned yet. Add any worlds from the gallery below.</span>
                ) : currentAssignment.designIds.length === 1 ? (
                  <span>
                    <strong className="text-white">1 world assigned</strong> — stays displayed
                    continuously with no rotation.
                  </span>
                ) : (
                  <span>
                    <strong className="text-white">
                      {currentAssignment.designIds.length} worlds assigned
                    </strong>{' '}
                    — smooth automatic transformation every{' '}
                    <strong className="text-[#FFDE1A]">40 seconds</strong> (preserves scroll
                    position).
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={currentAssignment.designIds.length === 0}
                  onClick={() => handlePreview('desktop')}
                  data-testid="experience-3d-preview-desktop"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Desktop Preview</span>
                </button>
                <button
                  type="button"
                  disabled={currentAssignment.designIds.length === 0}
                  onClick={() => handlePreview('mobile')}
                  data-testid="experience-3d-preview-mobile"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFDE1A]/45 bg-[#FFDE1A]/15 px-3 py-1.5 text-xs font-bold text-[#FFDE1A] hover:bg-[#FFDE1A]/25 disabled:opacity-40 cursor-pointer"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile Preview</span>
                </button>
              </div>
            </div>

            {/* Assigned Ordered Queue */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Assigned 3D Worlds Order ({currentAssignment.designIds.length})
                </h4>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAssignAllDesigns}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FFDE1A]/40 bg-[#FFDE1A]/10 px-2.5 py-1 text-[11px] font-bold text-[#FFDE1A] hover:bg-[#FFDE1A]/20 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Assign All {EXPERIENCE_3D_DESIGNS.length} Worlds</span>
                  </button>
                  {currentAssignment.designIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearPage}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Clear Page</span>
                    </button>
                  )}
                </div>
              </div>

              {currentAssignment.designIds.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 bg-[#060A14] px-4 py-7 text-center text-xs text-slate-400">
                  No 3D worlds are currently assigned to{' '}
                  <span className="font-semibold text-white">{selectedPageMeta.label}</span>. Click{' '}
                  <span className="font-semibold text-[#FFDE1A]">+ Assign</span> on any design below
                  to build your rotation sequence.
                </div>
              ) : (
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {currentAssignment.designIds.map((designId, idx) => {
                    const meta = EXPERIENCE_3D_DESIGN_MAP[designId];
                    if (!meta) return null;
                    return (
                      <div
                        key={`${designId}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#060B16] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 font-mono text-xs font-bold text-[#FFDE1A]">
                            {idx + 1}
                          </span>
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.accentPrimary }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-white truncate">
                              {meta.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {meta.categoryLabel} · {meta.tagline}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Replace assignment without deleting original design */}
                          <select
                            aria-label={`Replace slot ${idx + 1}`}
                            value={designId}
                            onChange={(e) =>
                              handleReplaceAt(idx, e.target.value as Experience3DDesignId)
                            }
                            className="max-w-[155px] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 focus:border-[#FFDE1A] focus:outline-none cursor-pointer"
                          >
                            {EXPERIENCE_3D_DESIGNS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.shortName}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMove(idx, idx - 1)}
                            title="Move Up"
                            aria-label="Move Up"
                            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-[#FFDE1A] hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === currentAssignment.designIds.length - 1}
                            onClick={() => handleMove(idx, idx + 1)}
                            title="Move Down"
                            aria-label="Move Down"
                            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-[#FFDE1A] hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveAt(idx)}
                            title="Remove assignment from this page (keeps original design in gallery)"
                            aria-label="Remove assignment"
                            className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Available 3D Designs Library Picker */}
          <div className="rounded-2xl border border-slate-800 bg-[#090F1E] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Available 3D Designs in Website Design Gallery ({EXPERIENCE_3D_DESIGNS.length})
                </h4>
                <p className="text-[11px] text-slate-400">
                  Assign any design to{' '}
                  <span className="font-semibold text-white">{selectedPageMeta.label}</span> — no
                  limit on how many designs you assign, and you can reuse the same world on multiple
                  pages.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#060A14] p-1">
                {(
                  [
                    { id: 'all', label: `All (${EXPERIENCE_3D_DESIGNS.length})` },
                    {
                      id: 'living-worlds',
                      label: `Living Worlds (${EXPERIENCE_3D_DESIGNS.filter((d) => d.category === 'living-worlds').length})`,
                    },
                    {
                      id: 'flagship-universes',
                      label: `Flagship (${EXPERIENCE_3D_DESIGNS.filter((d) => d.category === 'flagship-universes').length})`,
                    },
                    {
                      id: 'dedicated-spaces',
                      label: `Dedicated (${EXPERIENCE_3D_DESIGNS.filter((d) => d.category === 'dedicated-spaces').length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      categoryFilter === tab.id
                        ? 'bg-[#FFDE1A] text-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {filteredCatalog.map((design) => {
                const countOnPage = currentAssignment.designIds.filter(
                  (id) => id === design.id,
                ).length;
                const usedPages = usageByDesign.get(design.id) || [];
                return (
                  <div
                    key={design.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#060B16] p-3.5 hover:border-slate-700 transition"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: design.accentPrimary }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: design.accentPrimary }}
                          />
                          {design.categoryLabel}
                        </span>
                        {countOnPage > 0 && (
                          <span className="rounded bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            Assigned ×{countOnPage}
                          </span>
                        )}
                      </div>

                      <div className="text-xs sm:text-sm font-bold text-white">{design.name}</div>
                      <p className="text-[11px] leading-relaxed text-slate-400 line-clamp-2">
                        {design.tagline}
                      </p>

                      {usedPages.length > 0 && (
                        <p className="text-[10px] text-cyan-300/90 truncate">
                          Used on: {usedPages.join(', ')}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAssignDesign(design.id)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-bold text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Assign to {selectedPageMeta.label}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
