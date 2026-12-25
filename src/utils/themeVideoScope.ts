import type { HeroVideoItem, WebsiteBackgroundMode } from '../types/cms';
import type { BackgroundMode, ThemeId } from '../types/themeEngine';
import { DEFAULT_HERO_VIDEOS } from '../types/cms';

export type ThemeVideoSurface =
  | 'home-hero'
  | 'home-section'
  | 'section-backdrop'
  | 'global-backdrop'
  | 'subpage';

export const HOME_VIDEO_SECTIONS = [
  'ecosystem',
  'live-market',
  'intelligence',
  'videos',
  'social',
] as const;

export type HomeVideoSectionId = (typeof HOME_VIDEO_SECTIONS)[number];

export interface HomeSectionVideoAssignment {
  videoUrl: string;
  posterUrl: string;
  title: string;
}

export interface ThemeVideoStateInput {
  designThemeBackgroundMode?: WebsiteBackgroundMode;
  activeThemeId?: ThemeId;
  themeBackgroundMode?: BackgroundMode;
}

export interface HomeHeroVideoResolutionInput {
  activeHeroVisual: HeroVideoItem | null;
  themeVideoActive: boolean;
  themeBackgroundMode?: BackgroundMode;
  themeCustomVideoUrl?: string;
  themeFallbackPosterUrl?: string;
  catalogVideoOverrideUrl?: string;
  defaultHeroBannerUrl?: string;
}

export interface HomeHeroVideoPlan {
  shouldPlayVideo: boolean;
  videoUrl: string;
  posterUrl: string;
  title: string;
  usesPlaylistCycle: boolean;
}

const DEFAULT_VIDEO_THEME_URL = '/videos/hero/01-ai-bot-gold-hologram-desk.mp4';

const SECONDARY_EXISTING_VIDEOS: HomeSectionVideoAssignment[] = [
  {
    videoUrl: '/assets/rose-bot-showcase.mp4',
    posterUrl: '/assets/rose-bot-stage.jpg',
    title: 'Trade With Rose Automation Showcase',
  },
  {
    videoUrl: '/assets/rose-signals-app-showcase.mp4',
    posterUrl: '/assets/rose-signals-app-poster.jpg',
    title: 'Trade With Rose Signals Showcase',
  },
];

export function normalizeVideoKey(rawUrl: string): string {
  return (rawUrl || '').trim().split('?')[0].toLowerCase();
}

export function formatHeroVideoAssetUrl(rawUrl: string): string {
  const clean = (rawUrl || '').trim();
  if (!clean) return '';
  if (clean.startsWith('/videos/hero/') && !clean.includes('?')) {
    return `${clean}?v=3dhd2`;
  }
  return clean;
}

/**
 * Determines whether the Owner/User theme currently requests Video View.
 * Covers both Website Background "Video Mode" (CMS designTheme.backgroundMode === 'video')
 * and Dynamic Theme Engine ("Video Theme" or custom "3D Video" background mode).
 */
export function isThemeVideoViewActive({
  designThemeBackgroundMode,
  activeThemeId,
  themeBackgroundMode,
}: ThemeVideoStateInput): boolean {
  if (designThemeBackgroundMode === 'video') return true;
  if (themeBackgroundMode === 'video') return true;
  if (activeThemeId === 'video' && (!themeBackgroundMode || themeBackgroundMode === 'theme-default')) {
    return true;
  }
  return false;
}

/**
 * Theme Video View plays ONLY on the Home page ('home-hero' and lower 'home-section' backgrounds).
 * Never play theme background videos in global fixed overlays, non-Home sections, or sub-pages.
 */
export function shouldPlayThemeVideoOnSurface(surface: ThemeVideoSurface): boolean {
  return surface === 'home-hero' || surface === 'home-section';
}

export function isHomeHeroFullBleedVideo(
  surface: ThemeVideoSurface,
  shouldPlayVideo: boolean,
): boolean {
  return surface === 'home-hero' && shouldPlayVideo;
}

/**
 * Assigns a distinct existing video to every section below the Home hero so that:
 * 1. No lower section repeats the video currently playing in the Home hero.
 * 2. Every lower section plays a different existing video from every other lower section.
 * 3. Only pre-existing workspace videos are used (no new video generation).
 */
export function resolveHomeSectionVideoMap({
  heroVideoUrl,
  availableHeroVideos = DEFAULT_HERO_VIDEOS,
}: {
  heroVideoUrl?: string;
  availableHeroVideos?: HeroVideoItem[];
}): Record<HomeVideoSectionId, HomeSectionVideoAssignment> {
  const heroKey = normalizeVideoKey(heroVideoUrl || '');
  const seenKeys = new Set<string>();
  if (heroKey) seenKeys.add(heroKey);

  const uniqueCandidates: HomeSectionVideoAssignment[] = [];

  const addCandidate = (item: HomeSectionVideoAssignment) => {
    const cleanUrl = (item.videoUrl || '').trim();
    const key = normalizeVideoKey(cleanUrl);
    if (!cleanUrl || !key || seenKeys.has(key)) return;
    seenKeys.add(key);
    uniqueCandidates.push({
      videoUrl: cleanUrl,
      posterUrl: (item.posterUrl || '').trim(),
      title: item.title || 'Trade With Rose Video Showcase',
    });
  };

  for (const item of availableHeroVideos) {
    if (item && item.enabled !== false && item.sourceType === 'video' && item.videoUrl?.trim()) {
      addCandidate({
        videoUrl: item.videoUrl,
        posterUrl: item.posterUrl,
        title: item.title,
      });
    }
  }

  for (const item of DEFAULT_HERO_VIDEOS) {
    addCandidate({
      videoUrl: item.videoUrl,
      posterUrl: item.posterUrl,
      title: item.title,
    });
  }

  for (const item of SECONDARY_EXISTING_VIDEOS) {
    addCandidate(item);
  }

  const fallbackCandidate: HomeSectionVideoAssignment =
    uniqueCandidates[0] || {
      videoUrl: DEFAULT_HERO_VIDEOS[1]?.videoUrl || DEFAULT_VIDEO_THEME_URL,
      posterUrl: DEFAULT_HERO_VIDEOS[1]?.posterUrl || '',
      title: DEFAULT_HERO_VIDEOS[1]?.title || 'Trade With Rose Video Showcase',
    };

  const result = {} as Record<HomeVideoSectionId, HomeSectionVideoAssignment>;
  HOME_VIDEO_SECTIONS.forEach((sectionId, idx) => {
    result[sectionId] = uniqueCandidates[idx] || uniqueCandidates[idx % Math.max(1, uniqueCandidates.length)] || fallbackCandidate;
  });

  return result;
}

export function resolveHomeHeroVideoPlan({
  activeHeroVisual,
  themeVideoActive,
  themeBackgroundMode,
  themeCustomVideoUrl,
  themeFallbackPosterUrl,
  catalogVideoOverrideUrl,
  defaultHeroBannerUrl = '/assets/images/hero_crypto_vault.jpg',
}: HomeHeroVideoResolutionInput): HomeHeroVideoPlan {
  const trimmedCustom = (themeCustomVideoUrl || '').trim();
  const trimmedCatalogOverride = (catalogVideoOverrideUrl || '').trim();
  const fallbackVideo = DEFAULT_HERO_VIDEOS[0]?.videoUrl || DEFAULT_VIDEO_THEME_URL;
  const fallbackPoster =
    (themeFallbackPosterUrl || '').trim() ||
    DEFAULT_HERO_VIDEOS[0]?.posterUrl ||
    defaultHeroBannerUrl;

  const hasExplicitCustomThemeVideo =
    themeVideoActive &&
    ((themeBackgroundMode === 'video' &&
      Boolean(trimmedCustom) &&
      trimmedCustom !== DEFAULT_VIDEO_THEME_URL) ||
      Boolean(trimmedCatalogOverride));

  if (hasExplicitCustomThemeVideo) {
    const customUrl =
      themeBackgroundMode === 'video' && trimmedCustom && trimmedCustom !== DEFAULT_VIDEO_THEME_URL
        ? trimmedCustom
        : trimmedCatalogOverride;
    return {
      shouldPlayVideo: true,
      videoUrl: customUrl,
      posterUrl: activeHeroVisual?.posterUrl || fallbackPoster,
      title: activeHeroVisual?.title || 'Theme Video Showcase',
      usesPlaylistCycle: false,
    };
  }

  if (activeHeroVisual?.sourceType === 'video' && activeHeroVisual.videoUrl?.trim()) {
    return {
      shouldPlayVideo: true,
      videoUrl: activeHeroVisual.videoUrl.trim(),
      posterUrl: activeHeroVisual.posterUrl?.trim() || fallbackPoster,
      title: activeHeroVisual.title,
      usesPlaylistCycle: true,
    };
  }

  if (themeVideoActive) {
    const chosenVideo = trimmedCatalogOverride || trimmedCustom || fallbackVideo;
    return {
      shouldPlayVideo: true,
      videoUrl: chosenVideo,
      posterUrl: activeHeroVisual?.posterUrl?.trim() || fallbackPoster,
      title: activeHeroVisual?.title || '3D AI Trading Cinema',
      usesPlaylistCycle: false,
    };
  }

  return {
    shouldPlayVideo: false,
    videoUrl: '',
    posterUrl: activeHeroVisual?.posterUrl?.trim() || defaultHeroBannerUrl,
    title: activeHeroVisual?.title || '',
    usesPlaylistCycle: false,
  };
}
