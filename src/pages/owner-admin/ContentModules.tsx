import { useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_VIDEOS,
  VIDEO_CATEGORIES,
  type AnnouncementItem,
  type AuditLogItem,
  type ContactMessageItem,
  type SiteConfig,
  type VideoCategory,
  type VideoItem,
} from '../../types/cms';
import { logAudit, uploadAssetFile } from './adminHelpers';

export function VideosManagerModule({
  user,
  videos,
  onNotify,
  onError,
}: {
  user: User;
  videos: VideoItem[];
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<VideoCategory>('Trading Analysis');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [youtubeId, setYoutubeId] = useState('');
  const [duration, setDuration] = useState('10:00');
  const [isPublished, setIsPublished] = useState(true);
  const [uploading, setUploading] = useState<'thumb' | 'video' | null>(null);

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('Trading Analysis');
    setThumbnailUrl('');
    setVideoUrl('');
    setYoutubeId('');
    setDuration('10:00');
    setIsPublished(true);
  };

  const handleSave = async () => {
    if (title.trim().length < 2) {
      onError('Video title must be at least 2 characters.');
      return;
    }
    try {
      const payload = {
        title: title.trim().slice(0, 160),
        description: description.trim().slice(0, 1200),
        category,
        thumbnailUrl: thumbnailUrl.trim().slice(0, 500),
        videoUrl: videoUrl.trim().slice(0, 500),
        youtubeId: youtubeId.trim().slice(0, 64),
        duration: duration.trim().slice(0, 24) || '10:00',
        isPublished,
      };
      const token = await user.getIdToken();
      if (editingId && !editingId.startsWith('default-')) {
        const resp = await fetch(`/api/cms/videos/${encodeURIComponent(editingId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) throw new Error('Failed to update video.');
        await logAudit(user, 'UPDATE_VIDEO', payload.title, category);
      } else {
        const resp = await fetch('/api/cms/videos', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) throw new Error('Failed to add video.');
        await logAudit(user, 'CREATE_VIDEO', payload.title, category);
      }
      window.dispatchEvent(new Event('twr:cms-updated'));
      reset();
      onNotify('Video saved to CMS library.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save video.');
    }
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>, kind: 'thumb' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(kind);
    try {
      const res = await uploadAssetFile(user, file, kind === 'thumb' ? 'thumbnails' : 'videos');
      if (kind === 'thumb') setThumbnailUrl(res.url);
      else setVideoUrl(res.url);
      onNotify(`Uploaded ${res.originalName}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(null);
      e.target.value = '';
    }
  };

  const seedDefaults = async () => {
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/cms/videos/seed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items: DEFAULT_VIDEOS }),
      });
      if (!resp.ok) throw new Error('Failed to import default videos.');
      await logAudit(user, 'SEED_VIDEOS', 'videos', `Imported ${DEFAULT_VIDEOS.length} default videos`);
      window.dispatchEvent(new Event('twr:cms-updated'));
      onNotify('Imported default educational videos.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Seed failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Video Library Manager</h2>
          <p className="text-sm text-slate-400">
            Publish educational videos across all 6 trading categories via MP4/WebM upload or YouTube ID.
          </p>
        </div>
        {videos.some((v) => v.id.startsWith('default-')) && (
          <button
            type="button"
            onClick={seedDefaults}
            className="rounded-lg border border-cyan-500/40 bg-cyan-950/30 px-4 py-2 text-xs font-semibold text-cyan-300 cursor-pointer"
          >
            Import Default Videos to CMS
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-white">
          {editingId ? 'Edit Video' : 'Add New Video'}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Video Title"
            className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as VideoCategory)}
            className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          >
            {VIDEO_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Video summary & educational takeaway..."
          className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="Thumbnail URL"
              className="flex-1 min-w-0 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
            <label className="rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-cyan-300 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <input type="file" accept="image/*" onChange={(e) => handleUpload(e, 'thumb')} disabled={uploading !== null} className="hidden" />
            </label>
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="MP4/WebM Video URL"
              className="flex-1 min-w-0 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
            <label className="rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-cyan-300 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <input type="file" accept="video/mp4,video/webm" onChange={(e) => handleUpload(e, 'video')} disabled={uploading !== null} className="hidden" />
            </label>
          </div>
          <input
            type="text"
            value={youtubeId}
            onChange={(e) => setYoutubeId(e.target.value)}
            placeholder="OR YouTube ID (e.g. dQw4w9WgXcQ)"
            className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Duration (12:30)"
              className="w-28 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="accent-cyan-400" />
              <span>Published</span>
            </label>
          </div>
          <div className="flex gap-2">
            {editingId && (
              <button type="button" onClick={reset} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 cursor-pointer">
                Cancel
              </button>
            )}
            <button type="button" onClick={handleSave} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer">
              {editingId ? 'Update Video' : 'Add Video'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {videos.map((v) => (
          <div key={v.id} className="rounded-xl border border-slate-800 bg-[#0A1328] p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase text-cyan-300">{v.category} · {v.duration}</div>
              <div className="text-sm font-bold text-white truncate">{v.title}</div>
              <div className="text-xs text-slate-400 truncate">{v.isPublished ? 'Published' : 'Draft'}</div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingId(v.id);
                  setTitle(v.title);
                  setDescription(v.description);
                  setCategory(v.category);
                  setThumbnailUrl(v.thumbnailUrl);
                  setVideoUrl(v.videoUrl);
                  setYoutubeId(v.youtubeId);
                  setDuration(v.duration);
                  setIsPublished(v.isPublished);
                }}
                className="rounded border border-slate-700 p-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {!v.id.startsWith('default-') && (
                <button
                  type="button"
                  onClick={async () => {
                    const token = await user.getIdToken();
                    await fetch(`/api/cms/videos/${encodeURIComponent(v.id)}`, {
                      method: 'DELETE',
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    await logAudit(user, 'DELETE_VIDEO', v.title, 'Removed video');
                    window.dispatchEvent(new Event('twr:cms-updated'));
                    onNotify('Video deleted.');
                  }}
                  className="rounded border border-rose-900/50 p-1.5 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CoursesManagerModule({
  draft,
  setDraft,
  onPublish,
  saving,
}: {
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
  onPublish: (label: string) => Promise<void>;
  saving: boolean;
}) {
  const courses = draft.academy.courses;

  const addCourse = () => {
    setDraft({
      ...draft,
      academy: {
        ...draft.academy,
        courses: [
          ...courses,
          {
            id: `course-${Date.now()}`,
            title: 'New Trading Module',
            level: 'Intermediate',
            duration: '5 Modules',
            summary: 'Course summary & learning objectives.',
            topics: ['Liquidity Mechanics', 'Risk Management'],
          },
        ],
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Academy Courses & Curriculum</h2>
          <p className="text-sm text-slate-400">Add, edit, or delete structured Academy courses and module topics.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addCourse}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1328] px-3.5 py-2 text-xs font-semibold text-cyan-300 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Course</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Updated Academy Curriculum')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Publish Courses Live
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {courses.map((course, idx) => (
          <div key={course.id} className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-cyan-300">Track #{idx + 1}</span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    academy: {
                      ...draft.academy,
                      courses: courses.filter((c) => c.id !== course.id),
                    },
                  })
                }
                className="rounded border border-rose-900/50 p-1.5 text-rose-300 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={course.title}
                onChange={(e) => {
                  const next = [...courses];
                  next[idx] = { ...course, title: e.target.value };
                  setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
                }}
                className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={course.level}
                onChange={(e) => {
                  const next = [...courses];
                  next[idx] = { ...course, level: e.target.value };
                  setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
                }}
                className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={course.duration}
                onChange={(e) => {
                  const next = [...courses];
                  next[idx] = { ...course, duration: e.target.value };
                  setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
                }}
                className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              value={course.summary}
              onChange={(e) => {
                const next = [...courses];
                next[idx] = { ...course, summary: e.target.value };
                setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
              }}
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={course.topics.join(', ')}
              onChange={(e) => {
                const next = [...courses];
                next[idx] = {
                  ...course,
                  topics: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                };
                setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
              }}
              placeholder="Comma-separated topics"
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-cyan-200"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EcosystemSettingsModule({
  section,
  draft,
  setDraft,
  announcements,
  messages,
  auditLogs,
  user,
  onPublish,
  onNotify,
  onError,
  saving,
}: {
  section:
    | 'live-market'
    | 'ai-tech'
    | 'social'
    | 'announcements'
    | 'seo'
    | 'contact'
    | 'legal'
    | 'publish-audit';
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
  announcements: AnnouncementItem[];
  messages: ContactMessageItem[];
  auditLogs: AuditLogItem[];
  user: User;
  onPublish: (label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  saving: boolean;
}) {
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCat, setAnnCat] = useState('Ecosystem');

  if (section === 'live-market') {
    return (
      <div className="space-y-6 rounded-2xl border border-slate-800 bg-[#0A1328] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Live Market Display Configuration</h2>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Updated Live Market Config')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Publish Live
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
          <input
            type="checkbox"
            checked={draft.liveMarket.enabled}
            onChange={(e) => setDraft({ ...draft, liveMarket: { ...draft.liveMarket, enabled: e.target.checked } })}
            className="accent-cyan-400"
          />
          <span>Enable Live Cryptocurrency Market Feed</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Heading</span>
            <input
              type="text"
              value={draft.liveMarket.heading}
              onChange={(e) => setDraft({ ...draft, liveMarket: { ...draft.liveMarket, heading: e.target.value } })}
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Default TradingView Symbol</span>
            <input
              type="text"
              value={draft.liveMarket.defaultTradingViewSymbol}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  liveMarket: { ...draft.liveMarket, defaultTradingViewSymbol: e.target.value },
                })
              }
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
            />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">Subheading</span>
          <textarea
            rows={2}
            value={draft.liveMarket.subheading}
            onChange={(e) => setDraft({ ...draft, liveMarket: { ...draft.liveMarket, subheading: e.target.value } })}
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-800 pt-4">
          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Default Exchange</span>
            <select
              value={draft.liveMarket.defaultExchange || 'binance'}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  liveMarket: {
                    ...draft.liveMarket,
                    defaultExchange: e.target.value as 'binance' | 'bybit' | 'okx' | 'mexc',
                  },
                })
              }
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            >
              <option value="binance">Binance</option>
              <option value="bybit">Bybit</option>
              <option value="okx">OKX</option>
              <option value="mexc">MEXC Spot</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Default Timeframe</span>
            <select
              value={draft.liveMarket.defaultInterval || '15m'}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  liveMarket: {
                    ...draft.liveMarket,
                    defaultInterval: e.target.value as NonNullable<typeof draft.liveMarket.defaultInterval>,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
            >
              {(['1m', '3m', '5m', '15m', '30m', '1h', '4h', '12h', '1d', '1w', '1M', '1Y'] as const).map(
                (iv) => (
                  <option key={iv} value={iv}>
                    {iv === '1M' || iv === '1Y' ? iv : iv.toUpperCase()}
                  </option>
                ),
              )}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Default Chart Engine</span>
            <select
              value={draft.liveMarket.defaultChartEngine || 'pro'}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  liveMarket: {
                    ...draft.liveMarket,
                    defaultChartEngine: e.target.value as 'pro' | 'tradingview',
                  },
                })
              }
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            >
              <option value="pro">Pro Real-Time Terminal</option>
              <option value="tradingview">TradingView Embed</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Stale Stream Alert (sec)</span>
            <input
              type="number"
              min={8}
              max={120}
              value={draft.liveMarket.staleWarningSeconds ?? 18}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  liveMarket: {
                    ...draft.liveMarket,
                    staleWarningSeconds: Math.max(8, Number(e.target.value) || 18),
                  },
                })
              }
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
            />
          </label>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4">
          <div className="text-xs font-semibold text-slate-300">
            Default Active Terminal Indicators
          </div>
          <div className="flex flex-wrap gap-4">
            {([['fvg', 'Fair Value Gap (FVG)']] as const).map(([indId, label]) => {
              const activeSet = new Set<'fvg'>(
                ((draft.liveMarket.defaultIndicators ?? ['fvg']).filter((x) => x === 'fvg') as Array<'fvg'>),
              );
              const checked = activeSet.has(indId);
              return (
                <label key={indId} className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      setDraft({
                        ...draft,
                        liveMarket: {
                          ...draft.liveMarket,
                          defaultIndicators: e.target.checked ? ['fvg'] : [],
                        },
                      });
                    }}
                    className="accent-cyan-400"
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
          <label className="inline-flex items-center gap-2 pt-2 text-xs text-cyan-300 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.liveMarket.enableOrderBookLiquidity ?? true}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  liveMarket: { ...draft.liveMarket, enableOrderBookLiquidity: e.target.checked },
                })
              }
              className="accent-cyan-400"
            />
            <span>Enable Live Exchange Order Book Depth Walls in Liquidity Indicator</span>
          </label>
        </div>

        {/* CHART HEIGHT & TRUE FULL-SCREEN CONTROLS */}
        <div className="space-y-4 border-t border-slate-800 pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Main Chart Height &amp; Full-Screen Mode
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 items-end">
            <label className="block space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Desktop Main Chart Height (px)</span>
                <span className="font-mono-tabular font-semibold text-cyan-300">
                  {draft.liveMarket.chartHeightPx ?? 1560}px
                </span>
              </div>
              <input
                type="range"
                min={680}
                max={2200}
                step={20}
                value={draft.liveMarket.chartHeightPx ?? 1560}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    liveMarket: {
                      ...draft.liveMarket,
                      chartHeightPx: Math.min(2200, Math.max(680, Number(e.target.value) || 1560)),
                    },
                  })
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Exact Height (px)</span>
              <input
                type="number"
                min={680}
                max={2200}
                value={draft.liveMarket.chartHeightPx ?? 1560}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    liveMarket: {
                      ...draft.liveMarket,
                      chartHeightPx: Math.min(2200, Math.max(680, Number(e.target.value) || 1560)),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
              />
            </label>

            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.liveMarket.enableChartFullscreen ?? true}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    liveMarket: { ...draft.liveMarket, enableChartFullscreen: e.target.checked },
                  })
                }
                className="accent-cyan-400"
              />
              <span>Enable True Full-Screen Chart Button</span>
            </label>
          </div>
        </div>

        {/* CRYPTO BUBBLES & RSI HEATMAP PANEL CONFIGURATION */}
        <div className="space-y-4 border-t border-slate-800 pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Crypto Bubbles &amp; RSI Heatmap Panels (Below Main Chart)
          </h3>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Panels Desktop Layout</span>
              <select
                value={draft.liveMarket.panelsLayout || 'side-by-side'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    liveMarket: {
                      ...draft.liveMarket,
                      panelsLayout: e.target.value as 'side-by-side' | 'swapped-side-by-side' | 'stacked',
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              >
                <option value="side-by-side">Side-by-Side (Bubbles Left · RSI Right)</option>
                <option value="swapped-side-by-side">Side-by-Side Swapped (RSI Left · Bubbles Right)</option>
                <option value="stacked">Stacked Full-Width Vertically</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Live RSI Auto-Refresh (sec)</span>
              <input
                type="number"
                min={10}
                max={120}
                value={draft.liveMarket.panelsRefreshSeconds ?? 20}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    liveMarket: {
                      ...draft.liveMarket,
                      panelsRefreshSeconds: Math.min(120, Math.max(10, Number(e.target.value) || 20)),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
              />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 pt-2">
            {/* Crypto Bubbles Controls */}
            <div className="rounded-xl border border-slate-800 bg-[#050B18] p-4 space-y-3">
              <div className="text-xs font-semibold text-white">Crypto Bubbles Panel (Left)</div>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.liveMarket.cryptoBubblesEnabled ?? true}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: { ...draft.liveMarket, cryptoBubblesEnabled: e.target.checked },
                      })
                    }
                    className="accent-emerald-400"
                  />
                  <span>Enable Crypto Bubbles</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.liveMarket.cryptoBubblesVisible ?? true}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: { ...draft.liveMarket, cryptoBubblesVisible: e.target.checked },
                      })
                    }
                    className="accent-emerald-400"
                  />
                  <span>Show Panel on Market Page</span>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">Default Bubble Sizing Metric</span>
                  <select
                    value={draft.liveMarket.cryptoBubblesSizeBy || 'volume'}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: {
                          ...draft.liveMarket,
                          cryptoBubblesSizeBy: e.target.value as 'volume' | 'marketCap',
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-3 py-2 text-xs text-white"
                  >
                    <option value="volume">24h Trading Volume (USD)</option>
                    <option value="marketCap">Market Capitalization (USD)</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">Bubble Token Limit (Futures)</span>
                  <input
                    type="number"
                    min={30}
                    max={280}
                    value={draft.liveMarket.cryptoBubblesCount ?? 220}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: {
                          ...draft.liveMarket,
                          cryptoBubblesCount: Math.min(280, Math.max(30, Number(e.target.value) || 220)),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-3 py-2 font-mono-tabular text-xs text-white"
                  />
                </label>
              </div>
            </div>

            {/* RSI Heatmap Controls */}
            <div className="rounded-xl border border-slate-800 bg-[#050B18] p-4 space-y-3">
              <div className="text-xs font-semibold text-white">RSI Heatmap Panel (Right)</div>
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.liveMarket.rsiHeatmapEnabled ?? true}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: { ...draft.liveMarket, rsiHeatmapEnabled: e.target.checked },
                      })
                    }
                    className="accent-cyan-400"
                  />
                  <span>Enable RSI Heatmap</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.liveMarket.rsiHeatmapVisible ?? true}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: { ...draft.liveMarket, rsiHeatmapVisible: e.target.checked },
                      })
                    }
                    className="accent-cyan-400"
                  />
                  <span>Show Panel on Market Page</span>
                </label>
              </div>

              <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">RSI Period</span>
                  <input
                    type="number"
                    min={5}
                    max={30}
                    value={draft.liveMarket.rsiPeriod ?? 14}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: {
                          ...draft.liveMarket,
                          rsiPeriod: Math.min(30, Math.max(5, Number(e.target.value) || 14)),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">Overbought &ge;</span>
                  <input
                    type="number"
                    min={55}
                    max={95}
                    value={draft.liveMarket.rsiOverbought ?? 70}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: {
                          ...draft.liveMarket,
                          rsiOverbought: Math.min(95, Math.max(55, Number(e.target.value) || 70)),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-2.5 py-1.5 font-mono-tabular text-xs text-rose-300"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">Oversold &le;</span>
                  <input
                    type="number"
                    min={5}
                    max={45}
                    value={draft.liveMarket.rsiOversold ?? 30}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: {
                          ...draft.liveMarket,
                          rsiOversold: Math.min(45, Math.max(5, Number(e.target.value) || 30)),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-2.5 py-1.5 font-mono-tabular text-xs text-emerald-300"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">Futures Token Count</span>
                  <input
                    type="number"
                    min={8}
                    max={60}
                    value={draft.liveMarket.rsiCoinCount ?? 28}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        liveMarket: {
                          ...draft.liveMarket,
                          rsiCoinCount: Math.min(60, Math.max(8, Number(e.target.value) || 28)),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-slate-300">Available RSI Timeframes</div>
                <div className="flex flex-wrap gap-3">
                  {(['5m', '15m', '30m', '1h', '4h', '1d'] as const).map((tf) => {
                    const current = draft.liveMarket.rsiAvailableTimeframes ?? ['5m', '15m', '1h', '4h', '1d'];
                    const active = current.includes(tf);
                    return (
                      <label key={tf} className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={(e) => {
                            const nextSet = new Set(current);
                            if (e.target.checked) nextSet.add(tf);
                            else if (nextSet.size > 1) nextSet.delete(tf);
                            const nextList = Array.from(nextSet);
                            setDraft({
                              ...draft,
                              liveMarket: {
                                ...draft.liveMarket,
                                rsiAvailableTimeframes: nextList,
                                rsiDefaultTimeframe: nextList.includes(
                                  draft.liveMarket.rsiDefaultTimeframe || '1h',
                                )
                                  ? draft.liveMarket.rsiDefaultTimeframe
                                  : nextList[0],
                              },
                            });
                          }}
                          className="accent-cyan-400"
                        />
                        <span className="font-mono-tabular uppercase">{tf}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'ai-tech') {
    return (
      <div className="space-y-6 rounded-2xl border border-slate-800 bg-[#0A1328] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Trading Intelligence & AI Settings</h2>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Updated AI & Trading Intelligence Config')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Publish Live
          </button>
        </div>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={draft.aiTech.enabled}
              onChange={(e) => setDraft({ ...draft, aiTech: { ...draft.aiTech, enabled: e.target.checked } })}
              className="accent-cyan-400"
            />
            <span>Show AI Technology Section</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
            <input
              type="checkbox"
              checked={draft.aiTech.aiAssistantEnabled}
              onChange={(e) =>
                setDraft({ ...draft, aiTech: { ...draft.aiTech, aiAssistantEnabled: e.target.checked } })
              }
              className="accent-cyan-400"
            />
            <span>Enable Market Structure AI Analyzer</span>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            value={draft.aiTech.title}
            onChange={(e) => setDraft({ ...draft, aiTech: { ...draft.aiTech, title: e.target.value } })}
            className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            value={draft.aiTech.subtitle}
            onChange={(e) => setDraft({ ...draft, aiTech: { ...draft.aiTech, subtitle: e.target.value } })}
            className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </div>
        <textarea
          rows={3}
          value={draft.aiTech.description}
          onChange={(e) => setDraft({ ...draft, aiTech: { ...draft.aiTech, description: e.target.value } })}
          className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
        />
      </div>
    );
  }

  if (section === 'social') {
    const keys = Object.keys(draft.socialLinks) as Array<keyof SiteConfig['socialLinks']>;
    return (
      <div className="space-y-6 rounded-2xl border border-slate-800 bg-[#0A1328] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Global Social Media Channels</h2>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Updated Global Social Media Channels')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Publish Links Live
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {keys.map((k) => (
            <label key={k} className="block space-y-1">
              <span className="text-xs font-semibold uppercase text-cyan-300">{k}</span>
              <input
                type="url"
                value={draft.socialLinks[k]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialLinks: { ...draft.socialLinks, [k]: e.target.value },
                  })
                }
                placeholder={`https://... (${k})`}
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'announcements') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">Announcements & Updates</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement Title"
              className="sm:col-span-2 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={annCat}
              onChange={(e) => setAnnCat(e.target.value)}
              placeholder="Category (e.g. Release)"
              className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
          </div>
          <textarea
            rows={2}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Announcement message..."
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
          <button
            type="button"
            onClick={async () => {
              if (annTitle.trim().length < 2 || annBody.trim().length < 2) {
                onError('Announcement title and body are required.');
                return;
              }
              const token = await user.getIdToken();
              await fetch('/api/cms/announcements', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  title: annTitle.trim().slice(0, 140),
                  body: annBody.trim().slice(0, 1000),
                  category: annCat.trim().slice(0, 40) || 'Ecosystem',
                  isPublished: true,
                }),
              });
              await logAudit(user, 'CREATE_ANNOUNCEMENT', annTitle, annCat);
              window.dispatchEvent(new Event('twr:cms-updated'));
              setAnnTitle('');
              setAnnBody('');
              onNotify('Announcement published.');
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Publish Announcement
          </button>
        </div>

        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-800 bg-[#0A1328] p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase text-cyan-300">{a.category}</div>
                <div className="text-sm font-bold text-white">{a.title}</div>
                <div className="text-xs text-slate-400">{a.body}</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const token = await user.getIdToken();
                  await fetch(`/api/cms/announcements/${encodeURIComponent(a.id)}`, {
                    method: 'DELETE',
                    headers: { Authorization: `Bearer ${token}` },
                  });
                  window.dispatchEvent(new Event('twr:cms-updated'));
                  onNotify('Announcement deleted.');
                }}
                className="rounded border border-rose-900/50 p-1.5 text-rose-300 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'seo') {
    return (
      <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#0A1328] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">SEO, Open Graph & Analytics</h2>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Updated Global SEO & Analytics')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Publish & Sync Crawlers
          </button>
        </div>
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">Default Site Title</span>
          <input
            type="text"
            value={draft.seo.siteTitle}
            onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, siteTitle: e.target.value } })}
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">Default Meta Description</span>
          <textarea
            rows={2}
            value={draft.seo.metaDescription}
            onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, metaDescription: e.target.value } })}
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Default OG Preview Image URL</span>
            <input
              type="text"
              value={draft.seo.ogImageUrl}
              onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, ogImageUrl: e.target.value } })}
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-slate-300">Google Analytics Measurement ID (G-XXXX)</span>
            <input
              type="text"
              value={draft.seo.googleAnalyticsId}
              onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, googleAnalyticsId: e.target.value } })}
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
            />
          </label>
        </div>
      </div>
    );
  }

  if (section === 'contact') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white">Contact Info & Support Inbox</h2>
            <button
              type="button"
              disabled={saving}
              onClick={() => onPublish('Updated Contact Details')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Publish Contact Details
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="email"
              value={draft.contact.supportEmail}
              onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, supportEmail: e.target.value } })}
              className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
            <input
              type="email"
              value={draft.contact.businessEmail}
              onChange={(e) => setDraft({ ...draft, contact: { ...draft.contact, businessEmail: e.target.value } })}
              className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Incoming Contact Messages ({messages.length})
          </h3>
          {messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-slate-800 bg-[#0A1328] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-white">
                  {m.subject} <span className="text-xs font-normal text-cyan-300">from {m.name} ({m.email})</span>
                </div>
                <span className="text-xs uppercase text-slate-400">{m.status}</span>
              </div>
              <p className="text-xs text-slate-300">{m.message}</p>
              <div className="flex gap-2">
                {m.status !== 'reviewed' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const token = await user.getIdToken();
                      await fetch(`/api/cms/contact/${encodeURIComponent(m.id)}`, {
                        method: 'PATCH',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ status: 'reviewed' }),
                      });
                      window.dispatchEvent(new Event('twr:cms-updated'));
                      onNotify('Marked reviewed.');
                    }}
                    className="inline-flex items-center gap-1 rounded border border-emerald-700/50 px-2.5 py-1 text-xs text-emerald-300 cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                    <span>Mark Reviewed</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const token = await user.getIdToken();
                    await fetch(`/api/cms/contact/${encodeURIComponent(m.id)}`, {
                      method: 'DELETE',
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    window.dispatchEvent(new Event('twr:cms-updated'));
                    onNotify('Message deleted.');
                  }}
                  className="inline-flex items-center gap-1 rounded border border-rose-900/50 px-2.5 py-1 text-xs text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'legal') {
    return (
      <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#0A1328] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Legal Pages & Risk Disclosures</h2>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Updated Legal & Risk Policies')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Publish Policies Live
          </button>
        </div>
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">Privacy Policy</span>
          <textarea
            rows={4}
            value={draft.legal.privacyPolicy}
            onChange={(e) => setDraft({ ...draft, legal: { ...draft.legal, privacyPolicy: e.target.value } })}
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">Terms & Conditions</span>
          <textarea
            rows={4}
            value={draft.legal.termsAndConditions}
            onChange={(e) => setDraft({ ...draft, legal: { ...draft.legal, termsAndConditions: e.target.value } })}
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">Risk Disclaimer</span>
          <textarea
            rows={4}
            value={draft.legal.riskDisclaimer}
            onChange={(e) => setDraft({ ...draft, legal: { ...draft.legal, riskDisclaimer: e.target.value } })}
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
          />
        </label>
      </div>
    );
  }

  // 'publish-audit'
  const psKeys: Array<{ key: keyof SiteConfig['publishSettings']; label: string }> = [
    { key: 'sitePublished', label: 'Public Website Live (Uncheck for Maintenance Mode)' },
    { key: 'showSignalsApp', label: 'Show Signals App in Ecosystem & Navbar' },
    { key: 'showTradingBot', label: 'Show Trading Bot in Ecosystem & Navbar' },
    { key: 'showAcademy', label: 'Show Academy in Ecosystem & Navbar' },
    { key: 'showRoseAiStudio', label: 'Show Rose AI Studio in Ecosystem & Navbar' },
    { key: 'showRoseAiBusiness', label: 'Show Rose AI Business Manager in Ecosystem & Navbar' },
    { key: 'showLiveMarket', label: 'Show Live Crypto Market Section' },
    { key: 'showIntelligence', label: 'Show Trading Intelligence Studio' },
    { key: 'showVideos', label: 'Show Video Library' },
    { key: 'showAnnouncements', label: 'Show Announcements Strip' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Global Publish Visibility Switches</h2>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Updated Global Publish Settings')}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Save & Publish Switches
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {psKeys.map((p) => (
            <label
              key={p.key}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer"
            >
              <span className="text-xs font-medium text-white">{p.label}</span>
              <input
                type="checkbox"
                checked={draft.publishSettings[p.key]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    publishSettings: { ...draft.publishSettings, [p.key]: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-cyan-400"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-white">Owner Activity & Audit Logs</h3>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-400">No audit entries logged yet.</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono-tabular font-semibold text-cyan-300">{log.action}</span>{' '}
                  <span className="text-white font-medium">{log.target}</span>{' '}
                  <span className="text-slate-400">— {log.details}</span>
                </div>
                <span className="text-xs text-slate-400">{log.actorEmail}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
