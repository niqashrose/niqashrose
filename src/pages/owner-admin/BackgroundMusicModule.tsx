import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sliders,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_BACKGROUND_MUSIC,
  type BackgroundMusicConfig,
  type MediaAssetItem,
  type SiteConfig,
} from '../../types/cms';
import { mergeSiteConfig } from '../../context/SiteContext';
import { uploadAssetFile } from './adminHelpers';

export function BackgroundMusicModule({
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
  const music: BackgroundMusicConfig = {
    ...DEFAULT_BACKGROUND_MUSIC,
    ...(merged.backgroundMusic || {}),
  };

  const [uploading, setUploading] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const uploadedAudioAssets = mediaAssets.filter((a) => a.mediaType === 'audio');

  const updateMusic = (patch: Partial<BackgroundMusicConfig>) => {
    setDraft({
      ...merged,
      backgroundMusic: {
        ...music,
        ...patch,
      },
    });
  };

  // Keep admin preview volume synced live
  useEffect(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = Math.min(1, Math.max(0, music.defaultVolume));
    }
  }, [music.defaultVolume]);

  // Stop preview when track URL changes
  useEffect(() => {
    const el = previewAudioRef.current;
    if (el && !el.paused) {
      el.pause();
    }
    setPreviewPlaying(false);
  }, [music.audioUrl]);

  const handleUploadAudio = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadAssetFile(user, file, 'audio');
      const derivedTitle = res.originalName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
      updateMusic({
        audioUrl: res.url,
        trackTitle: (derivedTitle || 'Custom Ambient Track').slice(0, 140),
        enabled: true,
      });
      onNotify(
        `Uploaded background music "${res.originalName}" (${res.sizeLabel}). Preview it below, then click "Save & Publish Live".`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const togglePreview = () => {
    const el = previewAudioRef.current;
    if (!el) return;
    if (el.paused) {
      el.volume = Math.min(1, Math.max(0, music.defaultVolume));
      el.play()
        .then(() => setPreviewPlaying(true))
        .catch(() => onError('Unable to play audio preview. Verify the audio file URL is valid.'));
    } else {
      el.pause();
      setPreviewPlaying(false);
    }
  };

  const resetToDefault = () => {
    updateMusic({
      audioUrl: DEFAULT_BACKGROUND_MUSIC.audioUrl,
      trackTitle: DEFAULT_BACKGROUND_MUSIC.trackTitle,
      defaultVolume: DEFAULT_BACKGROUND_MUSIC.defaultVolume,
      defaultEnabled: DEFAULT_BACKGROUND_MUSIC.defaultEnabled,
      fadeInMs: DEFAULT_BACKGROUND_MUSIC.fadeInMs,
      fadeOutMs: DEFAULT_BACKGROUND_MUSIC.fadeOutMs,
      enabled: true,
    });
    onNotify('Restored built-in futuristic ambient track in draft.');
  };

  const handlePublishNow = async () => {
    await onPublishDirect(merged, 'Homepage Background Music Update');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-300">
            <Music className="h-3.5 w-3.5" />
            <span>Homepage Audio Atmosphere &amp; Track Manager</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            Homepage Background Music
          </h2>
          <p className="text-sm text-slate-400">
            Configure continuous futuristic ambient music for the homepage video experience. Audio plays seamlessly without restarting when hero videos change.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

      {/* Main Activation & Visitor Behavior Controls */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-300" />
              <span>Playback &amp; Visitor Defaults</span>
            </h3>
            <button
              type="button"
              onClick={resetToDefault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050B18] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Built-in Track</span>
            </button>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-white">Enable Background Music Globally</div>
                <div className="text-[11px] text-slate-400">
                  Show the homepage floating sound control and enable ambient audio playback.
                </div>
              </div>
              <input
                type="checkbox"
                checked={music.enabled}
                onChange={(e) => updateMusic({ enabled: e.target.checked })}
                className="h-4 w-4 accent-cyan-400 shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-white">Enabled by Default for New Visitors</div>
                <div className="text-[11px] text-slate-400">
                  Attempts smooth fade-in on visit (respecting browser autoplay policies &amp; saved visitor preferences).
                </div>
              </div>
              <input
                type="checkbox"
                checked={music.defaultEnabled}
                onChange={(e) => updateMusic({ defaultEnabled: e.target.checked })}
                className="h-4 w-4 accent-cyan-400 shrink-0"
              />
            </label>

            <div className="rounded-xl border border-slate-800 bg-[#050B18] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Default Volume</span>
                </span>
                <span className="font-mono-tabular text-xs font-bold text-cyan-300">
                  {Math.round(music.defaultVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(music.defaultVolume * 100)}
                onChange={(e) => updateMusic({ defaultVolume: Number(e.target.value) / 100 })}
                className="w-full h-1.5 accent-cyan-400 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">
                Recommended: 18%–30% so background music remains subtle and atmospheric.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="rounded-xl border border-slate-800 bg-[#050B18] px-3.5 py-2.5 space-y-1">
                <span className="text-[11px] font-medium text-slate-400">Fade-In (ms)</span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  step={100}
                  value={music.fadeInMs}
                  onChange={(e) =>
                    updateMusic({
                      fadeInMs: Math.min(10000, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                />
              </label>

              <label className="rounded-xl border border-slate-800 bg-[#050B18] px-3.5 py-2.5 space-y-1">
                <span className="text-[11px] font-medium text-slate-400">Fade-Out (ms)</span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  step={100}
                  value={music.fadeOutMs}
                  onChange={(e) =>
                    updateMusic({
                      fadeOutMs: Math.min(10000, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Upload, Replace & Pre-Publish Audio Preview */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-cyan-300" />
            <span>Upload, Replace &amp; Preview Audio</span>
          </h3>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Track Display Title</span>
            <input
              type="text"
              value={music.trackTitle}
              onChange={(e) => updateMusic({ trackTitle: e.target.value.slice(0, 140) })}
              placeholder="e.g. Quantum Horizon (Ambient)"
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-300">
              Audio File (Upload MP3 / WAV / OGG / M4A / AAC or Paste URL)
            </span>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={music.audioUrl}
                onChange={(e) => updateMusic({ audioUrl: e.target.value.slice(0, 500) })}
                placeholder="/audio/futuristic-ambient.mp3 or /uploads/..."
                className="flex-1 min-w-[200px] rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
              <label className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload / Replace Audio'}</span>
                <input
                  type="file"
                  accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac,audio/webm,.mp3,.wav,.ogg,.m4a,.aac"
                  onChange={handleUploadAudio}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
            <p className="text-[11px] text-slate-400">
              Max 30 MB per audio file. Uploaded audio is stored permanently in the backend media store.
            </p>
          </div>

          {uploadedAudioAssets.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Previously Uploaded Audio Tracks:
              </span>
              <div className="flex flex-wrap gap-2">
                {uploadedAudioAssets.slice(0, 8).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() =>
                      updateMusic({
                        audioUrl: asset.url,
                        trackTitle: asset.name.replace(/\.[^/.]+$/, '').slice(0, 140),
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] cursor-pointer ${
                      music.audioUrl === asset.url
                        ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                        : 'border-slate-800 bg-[#050B18] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Music className="h-3 w-3" />
                    <span className="max-w-[160px] truncate">{asset.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Audio Preview Box */}
          <div className="rounded-xl border border-cyan-500/25 bg-[#030712] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  Pre-Publish Audio Preview
                </div>
                <div className="text-xs font-medium text-white truncate max-w-[260px]">
                  {music.trackTitle || 'Untitled Track'}
                </div>
              </div>
              <button
                type="button"
                onClick={togglePreview}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-950/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-blue-600 hover:text-white cursor-pointer"
              >
                {previewPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause Preview</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Play at {Math.round(music.defaultVolume * 100)}%</span>
                  </>
                )}
              </button>
            </div>

            <audio
              ref={previewAudioRef}
              src={music.audioUrl}
              controls
              loop
              onPlay={() => setPreviewPlaying(true)}
              onPause={() => setPreviewPlaying(false)}
              className="w-full h-9"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
