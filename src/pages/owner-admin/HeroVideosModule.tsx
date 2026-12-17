import { useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Film,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  DEFAULT_HERO_VIDEOS,
  DEFAULT_HERO_VIDEO_SETTINGS,
  type HeroVideoItem,
  type HeroVideoSettings,
  type HeroVideoSourceType,
  type MediaAssetItem,
  type SiteConfig,
} from '../../types/cms';
import { mergeSiteConfig } from '../../context/SiteContext';
import { uploadAssetFile } from './adminHelpers';
import { HeroCryptoScene } from '../../components/three/HeroCryptoScene';

const HERO_VIDEO_CATEGORIES = [
  'Trending Crypto Market',
  'Bitcoin Trading',
  'Crypto Trading Charts',
  'FVG Strategy',
  'Advanced Crypto Tech & Signals',
  'Cryptocurrency Trading',
  'Trading Charts & Candlesticks',
  'Blockchain & Digital Networks',
  'AI & Futuristic Technology',
  'Advanced Trading Systems',
  'Financial Markets & 3D Systems',
];

export function HeroVideosModule({
  user,
  draft,
  setDraft,
  mediaAssets,
  onSaveDraft,
  onPublishDirect,
  onNotify,
  onError,
  saving,
}: {
  user: User;
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
  mediaAssets: MediaAssetItem[];
  onSaveDraft: () => Promise<void>;
  onPublishDirect: (nextConfig: SiteConfig, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  saving: boolean;
}) {
  const merged = mergeSiteConfig(draft);
  const heroVideos = merged.heroVideos;
  const settings: HeroVideoSettings = merged.heroVideoSettings;

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState(HERO_VIDEO_CATEGORIES[0]);
  const [sourceType, setSourceType] = useState<HeroVideoSourceType>('video');
  const [videoUrl, setVideoUrl] = useState('');
  const [posterUrl, setPosterUrl] = useState(merged.heroBannerUrl);
  const [enabled, setEnabled] = useState(true);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<HeroVideoItem | null>(null);

  const uploadedLibraryVideos = mediaAssets.filter((a) => a.mediaType === 'video');
  const enabledCount = heroVideos.filter(
    (v) => v.enabled && (v.sourceType === 'webgl-scene' || Boolean(v.videoUrl.trim())),
  ).length;

  const updateHeroState = (nextVideos: HeroVideoItem[], nextSettings?: Partial<HeroVideoSettings>) => {
    const normalized = nextVideos.map((v, idx) => ({ ...v, order: idx }));
    const mergedSettings: HeroVideoSettings = {
      ...settings,
      ...(nextSettings || {}),
      packVersion: 4,
    };
    if (
      normalized.length > 0 &&
      !normalized.some((v) => v.id === mergedSettings.selectedVideoId)
    ) {
      mergedSettings.selectedVideoId = normalized[0].id;
    }
    setDraft({
      ...merged,
      heroVideos: normalized,
      heroVideoSettings: mergedSettings,
    });
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setCategory(HERO_VIDEO_CATEGORIES[0]);
    setSourceType('video');
    setVideoUrl('');
    setPosterUrl(merged.heroBannerUrl);
    setEnabled(true);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (item: HeroVideoItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setSubtitle(item.subtitle);
    setCategory(item.category || HERO_VIDEO_CATEGORIES[0]);
    setSourceType(item.sourceType);
    setVideoUrl(item.videoUrl);
    setPosterUrl(item.posterUrl || merged.heroBannerUrl);
    setEnabled(item.enabled);
    setShowForm(true);
  };

  const handleSaveFormItem = () => {
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      onError('Please enter a video title (at least 2 characters).');
      return;
    }
    if (sourceType === 'video' && !videoUrl.trim()) {
      onError('Please upload an MP4/WebM video file or paste a valid video URL.');
      return;
    }

    const nextItem: HeroVideoItem = {
      id:
        editingId ||
        `hero-3d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle.slice(0, 140),
      subtitle: subtitle.trim().slice(0, 300),
      category: category.slice(0, 80),
      sourceType,
      videoUrl: sourceType === 'webgl-scene' ? '' : videoUrl.trim().slice(0, 500),
      posterUrl: posterUrl.trim().slice(0, 500) || merged.heroBannerUrl,
      enabled,
      order: editingId
        ? heroVideos.findIndex((v) => v.id === editingId)
        : heroVideos.length,
    };

    const nextList = editingId
      ? heroVideos.map((v) => (v.id === editingId ? nextItem : v))
      : [...heroVideos, nextItem];

    updateHeroState(nextList);
    resetForm();
    onNotify(
      editingId
        ? `Updated "${nextItem.title}". Click "Save & Publish Live" to push to homepage.`
        : `Added "${nextItem.title}" to Hero 3D pool. Click "Save & Publish Live" to publish.`,
    );
  };

  const handleUploadVideoFile = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'form-video' | 'form-poster' | string,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(target);
    try {
      const folder = target === 'form-poster' ? 'banners' : 'videos';
      const res = await uploadAssetFile(user, file, folder);
      if (target === 'form-video') {
        setSourceType('video');
        setVideoUrl(res.url);
        if (!title.trim()) {
          const derived = res.originalName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
          setTitle(derived.slice(0, 140));
        }
        onNotify(`Uploaded 3D video "${res.originalName}" (${res.sizeLabel}).`);
      } else if (target === 'form-poster') {
        setPosterUrl(res.url);
        onNotify(`Uploaded poster "${res.originalName}".`);
      } else {
        // Direct replace on existing card
        const nextList = heroVideos.map((v) =>
          v.id === target
            ? {
                ...v,
                sourceType: 'video' as const,
                videoUrl: res.url,
              }
            : v,
        );
        updateHeroState(nextList);
        onNotify(`Replaced video with "${res.originalName}". Click "Save & Publish Live" to apply.`);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const toggleEnabled = (id: string) => {
    const next = heroVideos.map((v) => (v.id === id ? { ...v, enabled: !v.enabled } : v));
    updateHeroState(next);
  };

  const removeVideo = (id: string) => {
    const item = heroVideos.find((v) => v.id === id);
    const next = heroVideos.filter((v) => v.id !== id);
    updateHeroState(next);
    if (previewItem?.id === id) setPreviewItem(null);
    onNotify(`Removed "${item?.title || 'video'}" from draft. Click "Save & Publish Live" to update live site.`);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= heroVideos.length) return;
    const next = [...heroVideos];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateHeroState(next);
  };

  const restoreDefaultVideos = () => {
    const nextConfig: SiteConfig = {
      ...merged,
      heroVideos: DEFAULT_HERO_VIDEOS,
      heroVideoSettings: DEFAULT_HERO_VIDEO_SETTINGS,
    };
    setDraft(nextConfig);
    onNotify(
      `Restored all ${DEFAULT_HERO_VIDEOS.length} default Homepage Crypto & 3D videos in draft. Click "Save & Publish Live" to apply.`,
    );
  };

  const handlePublishNow = async () => {
    await onPublishDirect(merged, 'Homepage Hero Videos Update');
  };

  return (
    <div className="space-y-6">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Homepage Video Rotation &amp; Cloud Manager</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            Homepage Crypto &amp; 3D Trading Videos
          </h2>
          <p className="text-sm text-slate-400">
            Manage all homepage hero videos ({enabledCount} of {heroVideos.length} active, auto-rotating randomly for visitors). Changes sync to Firestore &amp; backend.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-950/35 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add / Upload 3D Video</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onSaveDraft}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1328] px-3.5 py-2 text-xs font-semibold text-white hover:border-cyan-400 cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5 text-cyan-300" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handlePublishNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-50 shadow-lg shadow-blue-950/50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{saving ? 'Publishing...' : 'Save & Publish Live'}</span>
          </button>
        </div>
      </div>

      {/* Rotation & Selection Controls Card */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Shuffle className="h-4 w-4 text-cyan-300" />
              <span>Visitor Selection Mode</span>
            </h3>
            <p className="text-xs text-slate-400">
              Control whether every homepage visit/refresh shows a different random 3D video or locks onto a pinned video.
            </p>
          </div>

          <button
            type="button"
            onClick={restoreDefaultVideos}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-700 bg-[#050B18] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore {DEFAULT_HERO_VIDEOS.length} Defaults</span>
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3 pt-1">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-white">Auto-Rotate Randomly</div>
              <div className="text-[11px] text-slate-400">
                Shuffle and automatically rotate across enabled hero videos continuously and on every visit.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.randomizeOnVisit}
              onChange={(e) =>
                updateHeroState(heroVideos, { randomizeOnVisit: e.target.checked })
              }
              className="h-4 w-4 accent-cyan-400 shrink-0"
            />
          </label>

          <label
            className={`flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer ${
              !settings.randomizeOnVisit ? 'opacity-50' : ''
            }`}
          >
            <div>
              <div className="text-xs font-semibold text-white">Avoid Immediate Repeat</div>
              <div className="text-[11px] text-slate-400">
                Prevent the same video from playing twice in a row when 2+ are active.
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!settings.randomizeOnVisit}
              checked={settings.avoidImmediateRepeat}
              onChange={(e) =>
                updateHeroState(heroVideos, { avoidImmediateRepeat: e.target.checked })
              }
              className="h-4 w-4 accent-cyan-400 shrink-0"
            />
          </label>

          <label className="block rounded-xl border border-slate-800 bg-[#050B18] px-4 py-2.5 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {settings.randomizeOnVisit ? 'Fallback / Default Video' : 'Pinned Homepage Video'}
            </span>
            <select
              value={settings.selectedVideoId}
              onChange={(e) =>
                updateHeroState(heroVideos, { selectedVideoId: e.target.value })
              }
              className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              {heroVideos.map((v, idx) => (
                <option key={v.id} value={v.id}>
                  #{idx + 1} · {v.title} {v.enabled ? '' : '(Disabled)'}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Add / Edit / Upload Form */}
      {showForm && (
        <div className="rounded-2xl border border-cyan-500/35 bg-[#0A1328] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white">
              {editingId ? 'Edit / Replace 3D Hero Visual' : 'Add or Upload New 3D Hero Video'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Video Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 3D Bitcoin Algorithmic Vault"
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Theme / Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              >
                {HERO_VIDEO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Description / Visual Summary</span>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Short description of the 3D scene..."
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Visual Source Type</span>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as HeroVideoSourceType)}
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              >
                <option value="video">MP4 / WebM 3D Video</option>
                <option value="webgl-scene">Interactive 3D WebGL Scene (Original)</option>
              </select>
            </label>

            {sourceType === 'video' && (
              <div className="sm:col-span-2 space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  3D Video File (Upload MP4/WebM or Paste URL)
                </span>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="/videos/hero/... or https://..."
                    className="flex-1 min-w-[200px] rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {uploadingKey === 'form-video' ? 'Uploading...' : 'Upload MP4/WebM'}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={(e) => handleUploadVideoFile(e, 'form-video')}
                      disabled={uploadingKey !== null}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {sourceType === 'video' && uploadedLibraryVideos.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Or pick a previously uploaded video from Media Library:
              </span>
              <div className="flex flex-wrap gap-2">
                {uploadedLibraryVideos.slice(0, 8).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setVideoUrl(asset.url)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] cursor-pointer ${
                      videoUrl === asset.url
                        ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                        : 'border-slate-800 bg-[#050B18] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Film className="h-3 w-3" />
                    <span className="max-w-[160px] truncate">{asset.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 items-end">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Fallback Poster Image URL</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(e.target.value)}
                  placeholder="Poster / loading thumbnail URL"
                  className="flex-1 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                />
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-cyan-300 hover:border-cyan-400 cursor-pointer shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingKey === 'form-poster' ? '...' : 'Poster'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadVideoFile(e, 'form-poster')}
                    disabled={uploadingKey !== null}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 accent-cyan-400"
                />
                <span>Enabled in Homepage Rotation</span>
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveFormItem}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  {editingId ? 'Save Visual Changes' : 'Add to Hero Pool'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Inline Preview before adding */}
          {(sourceType === 'webgl-scene' || videoUrl.trim()) && (
            <div className="rounded-xl border border-slate-800 bg-[#030712] overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                Pre-Publish Live Preview
              </div>
              <div className="relative h-48 w-full overflow-hidden">
                {sourceType === 'webgl-scene' ? (
                  <HeroCryptoScene
                    fallbackImageUrl={posterUrl || merged.heroBannerUrl}
                    reducedMotion={false}
                    enableFloatingCoins={merged.designTheme.animations.floatingCoins}
                    enableCandlesticks={merged.designTheme.animations.candlestickWaves}
                    animationSpeed={merged.designTheme.animations.speed}
                    animationIntensity={merged.designTheme.animations.intensity}
                  />
                ) : (
                  <video
                    src={videoUrl}
                    poster={posterUrl || merged.heroBannerUrl}
                    controls
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="h-full w-full object-contain bg-[#02050E]"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hero 3D Videos Grid */}
      {heroVideos.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-12 text-center space-y-3">
          <p className="text-sm text-slate-300">
            No 3D hero videos are currently configured. The homepage hero will display the fallback banner image.
          </p>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Upload Your First 3D Video</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {heroVideos.map((item, idx) => {
            const isPinned = !settings.randomizeOnVisit && settings.selectedVideoId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border overflow-hidden flex flex-col transition-colors ${
                  item.enabled
                    ? 'border-slate-800 bg-[#0A1328]'
                    : 'border-slate-800/60 bg-[#070D1C] opacity-75'
                }`}
              >
                {/* Visual Preview Header */}
                <div className="relative aspect-video w-full bg-[#030712] overflow-hidden group">
                  {item.sourceType === 'webgl-scene' ? (
                    <div className="relative h-full w-full">
                      <img
                        src={item.posterUrl || merged.heroBannerUrl}
                        alt={item.title}
                        className="h-full w-full object-cover opacity-55"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/35 to-transparent flex flex-col items-center justify-center gap-1.5">
                        <Layers className="h-8 w-8 text-cyan-300" />
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200">
                          Interactive 3D WebGL Scene
                        </span>
                      </div>
                    </div>
                  ) : (
                    <video
                      src={item.videoUrl}
                      poster={item.posterUrl || merged.heroBannerUrl}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onMouseEnter={(e) => {
                        e.currentTarget.play().catch(() => {});
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.pause();
                      }}
                      className="h-full w-full object-contain bg-[#02050E]"
                    />
                  )}

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="rounded bg-[#02050E]/85 border border-slate-700/80 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-slate-200">
                      #{idx + 1} · {item.sourceType === 'webgl-scene' ? '3D SCENE' : 'MP4 3D'}
                    </span>

                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        isPinned
                          ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                          : item.enabled
                            ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                            : 'bg-slate-900/90 border border-slate-700 text-slate-400'
                      }`}
                    >
                      {isPinned ? 'Pinned Active' : item.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {/* Preview Button Overlay */}
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-[#02050E]/85 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 hover:bg-blue-600 hover:text-white cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Preview</span>
                  </button>
                </div>

                {/* Card Details & Admin Controls */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      {item.category}
                    </div>
                    <h4 className="font-display text-sm font-bold text-white line-clamp-1">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {item.subtitle || (item.videoUrl ? item.videoUrl : 'Interactive 3D hero stage')}
                    </p>
                  </div>

                  <div className="border-t border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2">
                    {/* Enable / Disable Toggle */}
                    <button
                      type="button"
                      onClick={() => toggleEnabled(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                        item.enabled
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-950/60'
                          : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>{item.enabled ? 'Enabled' : 'Disabled'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {/* Reorder */}
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        title="Move Up"
                        className="rounded border border-slate-700 p-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === heroVideos.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        title="Move Down"
                        className="rounded border border-slate-700 p-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>

                      {/* Quick Replace File */}
                      <label
                        title="Replace with uploaded MP4/WebM"
                        className="rounded border border-slate-700 p-1.5 text-cyan-300 hover:border-cyan-400 cursor-pointer"
                      >
                        {uploadingKey === item.id ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          onChange={(e) => handleUploadVideoFile(e, item.id)}
                          disabled={uploadingKey !== null}
                          className="hidden"
                        />
                      </label>

                      {/* Edit Metadata / URL */}
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        title="Edit Details"
                        className="rounded border border-slate-700 p-1.5 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => removeVideo(item.id)}
                        title="Remove Video"
                        className="rounded border border-rose-900/50 p-1.5 text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-cyan-500/40 bg-[#050B18] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <Video className="h-4 w-4 text-cyan-300" />
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                    {previewItem.category} · {previewItem.enabled ? 'Enabled' : 'Disabled'}
                  </div>
                  <h3 className="font-display text-base font-bold text-white">
                    {previewItem.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative aspect-video w-full bg-[#02050E]">
              {previewItem.sourceType === 'webgl-scene' ? (
                <HeroCryptoScene
                  fallbackImageUrl={previewItem.posterUrl || merged.heroBannerUrl}
                  reducedMotion={false}
                  enableFloatingCoins={merged.designTheme.animations.floatingCoins}
                  enableCandlesticks={merged.designTheme.animations.candlestickWaves}
                  animationSpeed={merged.designTheme.animations.speed}
                  animationIntensity={merged.designTheme.animations.intensity}
                />
              ) : (
                <video
                  src={previewItem.videoUrl}
                  poster={previewItem.posterUrl || merged.heroBannerUrl}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-contain bg-[#02050E]"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-3 text-xs text-slate-300">
              <span>{previewItem.subtitle || 'Ready for homepage hero playback.'}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateHeroState(heroVideos, {
                      randomizeOnVisit: false,
                      selectedVideoId: previewItem.id,
                    });
                    setPreviewItem(null);
                    onNotify(`Pinned "${previewItem.title}" as active hero visual. Click "Save & Publish Live" to publish.`);
                  }}
                  className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-950/60 cursor-pointer"
                >
                  Pin This Visual
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
