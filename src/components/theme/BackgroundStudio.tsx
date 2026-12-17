import React, { useRef, useState } from 'react';
import {
  Film,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import type {
  AnimatedBackgroundPreset,
  BackgroundMode,
  BackgroundPosition,
  BackgroundPreferences,
  BackgroundSizeMode,
  ThemeId,
} from '../../types/themeEngine';
import {
  PREDEFINED_BACKGROUNDS,
  buildThemeDefaultsForId,
  isSafeMediaUrl,
} from '../../utils/themeManager';

interface BackgroundStudioProps {
  background: BackgroundPreferences;
  activeThemeId: ThemeId;
  canUploadBackgrounds: boolean;
  isAuthenticated: boolean;
  onChange: (next: BackgroundPreferences) => void;
  onUploadMedia: (file: File) => Promise<{ url: string; mediaType: 'image' | 'video' }>;
}

const MODE_TABS: { id: BackgroundMode; label: string; icon: React.ReactNode }[] = [
  { id: 'theme-default', label: 'Theme Default', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'video', label: '3D Video', icon: <Film className="h-3.5 w-3.5" /> },
  { id: 'image', label: 'Image Backdrop', icon: <ImageIcon className="h-3.5 w-3.5" /> },
  { id: 'animated', label: 'Animated FX', icon: <Wand2 className="h-3.5 w-3.5" /> },
];

export function BackgroundStudio({
  background,
  activeThemeId,
  canUploadBackgrounds,
  isAuthenticated,
  onChange,
  onUploadMedia,
}: BackgroundStudioProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState(
    background.mode === 'video' ? background.videoUrl : background.imageUrl,
  );

  const handleFileChange = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const result = await onUploadMedia(file);
      if (result.mediaType === 'video') {
        onChange({
          ...background,
          mode: 'video',
          videoUrl: result.url,
        });
        setUrlInput(result.url);
      } else {
        onChange({
          ...background,
          mode: 'image',
          imageUrl: result.url,
          fallbackImageUrl: result.url,
        });
        setUrlInput(result.url);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try another file.');
    } finally {
      setUploading(false);
    }
  };

  const applyCustomUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!isSafeMediaUrl(clean)) {
      setUploadError('Please enter a valid https:// URL or site-relative /path.');
      return;
    }
    setUploadError(null);
    if (background.mode === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(clean)) {
      onChange({ ...background, mode: 'video', videoUrl: clean });
    } else {
      onChange({ ...background, mode: 'image', imageUrl: clean, fallbackImageUrl: clean });
    }
  };

  const resetBackground = () => {
    const def = buildThemeDefaultsForId(activeThemeId);
    onChange({ ...def.background });
  };

  const videoOptions = PREDEFINED_BACKGROUNDS.filter((b) => b.category === 'video');
  const imageOptions = PREDEFINED_BACKGROUNDS.filter((b) => b.category === 'image');
  const animatedOptions = PREDEFINED_BACKGROUNDS.filter((b) => b.category === 'animated');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <ImageIcon className="h-4 w-4 text-cyan-300" />
            Background Customization Studio
          </h3>
          <p className="text-xs text-slate-400">
            Choose Full HD 3D videos, curated stills, animated effects, or custom media with automatic text-readability controls.
          </p>
        </div>
        <button
          type="button"
          onClick={resetBackground}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Background
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {MODE_TABS.map((tab) => {
          const active = background.mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange({ ...background, mode: tab.id })}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                active
                  ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Predefined Gallery */}
      {background.mode === 'video' && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wide text-slate-300 uppercase">
            Full HD 3D Video Backdrops (With Automatic Poster Fallback)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {videoOptions.map((opt) => {
              const selected = background.videoUrl === opt.url;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...background,
                      mode: 'video',
                      videoUrl: opt.url,
                      fallbackImageUrl: opt.fallbackImageUrl,
                    })
                  }
                  className={`group overflow-hidden rounded-xl border text-left transition ${
                    selected
                      ? 'border-cyan-400/80 ring-1 ring-cyan-400/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="relative h-24 w-full overflow-hidden">
                    <img
                      src={opt.fallbackImageUrl}
                      alt={opt.label}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <span className="absolute top-2 right-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                      1080p MP4
                    </span>
                    <span className="absolute right-2 bottom-2 left-2 truncate text-xs font-bold text-white">
                      {opt.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {background.mode === 'image' && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wide text-slate-300 uppercase">
            Curated High-Definition Stills
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {imageOptions.map((opt) => {
              const selected = background.imageUrl === opt.url;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...background,
                      mode: 'image',
                      imageUrl: opt.url,
                      fallbackImageUrl: opt.fallbackImageUrl,
                    })
                  }
                  className={`group overflow-hidden rounded-xl border text-left transition ${
                    selected
                      ? 'border-cyan-400/80 ring-1 ring-cyan-400/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="relative h-24 w-full overflow-hidden">
                    <img
                      src={opt.url}
                      alt={opt.label}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute right-2 bottom-2 left-2 truncate text-xs font-bold text-white">
                      {opt.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {background.mode === 'animated' && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wide text-slate-300 uppercase">
            Animated Ambient Presets
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {animatedOptions.map((opt) => {
              const presetId = (opt.animatedPreset || 'aurora-cyber') as AnimatedBackgroundPreset;
              const selected = background.animatedPreset === presetId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...background,
                      mode: 'animated',
                      animatedPreset: presetId,
                    })
                  }
                  className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? 'border-cyan-400/75 bg-cyan-500/12'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <span className="text-xs font-bold text-white">{opt.label}</span>
                  <span className="mt-1 text-[11px] text-slate-400">{opt.description}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Custom Upload & Media URL */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-white">Custom Image or Video Backdrop</h4>
            <p className="text-[11px] text-slate-400">
              Supports JPG, PNG, WebP (up to 12MB) or MP4, WebM videos (up to 45MB).
            </p>
          </div>
          {canUploadBackgrounds ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-3 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image / Video'}
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium text-amber-200">
              <Lock className="h-3.5 w-3.5" />
              {isAuthenticated
                ? 'Uploads restricted by Owner settings'
                : 'Sign in to upload custom media'}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste safe media URL (https://... or /videos/...)"
            className="flex-1 rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
          />
          <button
            type="button"
            onClick={applyCustomUrl}
            className="rounded-lg border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
          >
            Use Media URL
          </button>
        </div>

        {uploadError && <p className="text-xs font-medium text-rose-400">{uploadError}</p>}
      </div>

      {/* Visual Balance & Readability Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="twr-bg-brightness" className="font-semibold text-slate-300">
              Brightness
            </label>
            <span className="font-mono text-cyan-300">{background.brightness}%</span>
          </div>
          <input
            id="twr-bg-brightness"
            type="range"
            min={35}
            max={140}
            value={background.brightness}
            onChange={(e) => onChange({ ...background, brightness: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="twr-bg-blur" className="font-semibold text-slate-300">
              Backdrop Blur
            </label>
            <span className="font-mono text-cyan-300">{background.blur}px</span>
          </div>
          <input
            id="twr-bg-blur"
            type="range"
            min={0}
            max={24}
            value={background.blur}
            onChange={(e) => onChange({ ...background, blur: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="twr-bg-overlay" className="font-semibold text-slate-300">
              Readability Overlay
            </label>
            <span className="font-mono text-cyan-300">{background.overlayOpacity}%</span>
          </div>
          <input
            id="twr-bg-overlay"
            type="range"
            min={10}
            max={90}
            value={background.overlayOpacity}
            onChange={(e) => onChange({ ...background, overlayOpacity: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </div>

        <div>
          <label
            htmlFor="twr-bg-position"
            className="mb-1.5 block text-xs font-semibold text-slate-300"
          >
            Background Position
          </label>
          <select
            id="twr-bg-position"
            value={background.position}
            onChange={(e) =>
              onChange({ ...background, position: e.target.value as BackgroundPosition })
            }
            className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
          >
            <option value="center">Center</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
            <option value="left">Left</option>
            <option value="right">Right</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="twr-bg-size"
            className="mb-1.5 block text-xs font-semibold text-slate-300"
          >
            Background Fit
          </label>
          <select
            id="twr-bg-size"
            value={background.size}
            onChange={(e) =>
              onChange({ ...background, size: e.target.value as BackgroundSizeMode })
            }
            className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
          >
            <option value="cover">Cover (Full Bleed)</option>
            <option value="contain">Contain (Full Frame)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
