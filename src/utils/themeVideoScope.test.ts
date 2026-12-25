import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HOME_VIDEO_SECTIONS,
  formatHeroVideoAssetUrl,
  isHomeHeroFullBleedVideo,
  isThemeVideoViewActive,
  normalizeVideoKey,
  resolveHomeHeroVideoPlan,
  resolveHomeSectionVideoMap,
  shouldPlayThemeVideoOnSurface,
} from './themeVideoScope';
import { DEFAULT_HERO_VIDEOS } from '../types/cms';

describe('themeVideoScope', () => {
  it('detects Video View when CMS backgroundMode is video or Dynamic Video Theme is active', () => {
    assert.equal(isThemeVideoViewActive({ designThemeBackgroundMode: 'video' }), true);
    assert.equal(
      isThemeVideoViewActive({ activeThemeId: 'video', themeBackgroundMode: 'theme-default' }),
      true,
    );
    assert.equal(
      isThemeVideoViewActive({ activeThemeId: 'video', themeBackgroundMode: 'video' }),
      true,
    );
    assert.equal(
      isThemeVideoViewActive({ activeThemeId: 'original', themeBackgroundMode: 'video' }),
      true,
    );

    assert.equal(
      isThemeVideoViewActive({
        designThemeBackgroundMode: 'real',
        activeThemeId: 'original',
        themeBackgroundMode: 'theme-default',
      }),
      false,
    );
    assert.equal(
      isThemeVideoViewActive({
        designThemeBackgroundMode: 'dark',
        activeThemeId: 'video',
        themeBackgroundMode: 'image',
      }),
      false,
    );
  });

  it('allows theme video rendering strictly on Home hero and Home lower sections, never non-Home pages or global overlays', () => {
    assert.equal(shouldPlayThemeVideoOnSurface('home-hero'), true);
    assert.equal(shouldPlayThemeVideoOnSurface('home-section'), true);
    assert.equal(shouldPlayThemeVideoOnSurface('section-backdrop'), false);
    assert.equal(shouldPlayThemeVideoOnSurface('global-backdrop'), false);
    assert.equal(shouldPlayThemeVideoOnSurface('subpage'), false);

    assert.equal(isHomeHeroFullBleedVideo('home-hero', true), true);
    assert.equal(isHomeHeroFullBleedVideo('home-hero', false), false);
    assert.equal(isHomeHeroFullBleedVideo('home-section', true), false);
    assert.equal(isHomeHeroFullBleedVideo('section-backdrop', true), false);
    assert.equal(isHomeHeroFullBleedVideo('global-backdrop', true), false);
    assert.equal(isHomeHeroFullBleedVideo('subpage', true), false);
  });

  it('assigns distinct existing videos to every lower Home section without repeating the Home hero video or each other, and excludes footer', () => {
    assert.equal(
      (HOME_VIDEO_SECTIONS as readonly string[]).includes('footer'),
      false,
      'Footer (bottom last section) must not play a background video',
    );

    for (const heroItem of DEFAULT_HERO_VIDEOS) {
      const heroUrlWithQuery = formatHeroVideoAssetUrl(heroItem.videoUrl);
      const map = resolveHomeSectionVideoMap({
        heroVideoUrl: heroUrlWithQuery,
        availableHeroVideos: DEFAULT_HERO_VIDEOS,
      });

      const heroKey = normalizeVideoKey(heroItem.videoUrl);
      const sectionKeys = HOME_VIDEO_SECTIONS.map((id) => normalizeVideoKey(map[id].videoUrl));

      // No lower Home section may play the same video as the Home Hero
      for (const id of HOME_VIDEO_SECTIONS) {
        assert.notEqual(
          normalizeVideoKey(map[id].videoUrl),
          heroKey,
          `Section ${id} must not repeat hero video ${heroItem.videoUrl}`,
        );
      }

      // Every lower Home section must play a distinct video from every other lower Home section
      assert.equal(
        new Set(sectionKeys).size,
        HOME_VIDEO_SECTIONS.length,
        'All lower Home sections must have unique video URLs',
      );
    }
  });

  it('forces Home hero video playback when Theme Video View is active even if active hero visual is WebGL or null', () => {
    const webglHero = {
      ...DEFAULT_HERO_VIDEOS[0],
      sourceType: 'webgl-scene' as const,
      videoUrl: '',
    };

    const plan = resolveHomeHeroVideoPlan({
      activeHeroVisual: webglHero,
      themeVideoActive: true,
      themeBackgroundMode: 'video',
      themeCustomVideoUrl: '/videos/hero/02-ai-bot-cyan-amber-terminal.mp4',
    });

    assert.equal(plan.shouldPlayVideo, true);
    assert.equal(plan.videoUrl, '/videos/hero/02-ai-bot-cyan-amber-terminal.mp4');
    assert.equal(plan.usesPlaylistCycle, false);

    const fallbackPlan = resolveHomeHeroVideoPlan({
      activeHeroVisual: null,
      themeVideoActive: true,
      themeBackgroundMode: 'theme-default',
    });
    assert.equal(fallbackPlan.shouldPlayVideo, true);
    assert.equal(fallbackPlan.videoUrl, DEFAULT_HERO_VIDEOS[0].videoUrl);
  });

  it('honors Owner catalog video override when Video Theme is active, and cycles hero playlist otherwise', () => {
    const overridePlan = resolveHomeHeroVideoPlan({
      activeHeroVisual: DEFAULT_HERO_VIDEOS[2],
      themeVideoActive: true,
      themeBackgroundMode: 'theme-default',
      catalogVideoOverrideUrl: 'https://cdn.example.com/custom-owner-video.mp4',
    });
    assert.equal(overridePlan.shouldPlayVideo, true);
    assert.equal(overridePlan.videoUrl, 'https://cdn.example.com/custom-owner-video.mp4');
    assert.equal(overridePlan.usesPlaylistCycle, false);

    const playlistPlan = resolveHomeHeroVideoPlan({
      activeHeroVisual: DEFAULT_HERO_VIDEOS[2],
      themeVideoActive: true,
      themeBackgroundMode: 'video',
      themeCustomVideoUrl: '/videos/hero/01-ai-bot-gold-hologram-desk.mp4',
    });
    assert.equal(playlistPlan.shouldPlayVideo, true);
    assert.equal(playlistPlan.videoUrl, DEFAULT_HERO_VIDEOS[2].videoUrl);
    assert.equal(playlistPlan.usesPlaylistCycle, true);
  });

  it('formats /videos/hero asset URLs with cache bust only once', () => {
    assert.equal(
      formatHeroVideoAssetUrl('/videos/hero/01-ai-bot-gold-hologram-desk.mp4'),
      '/videos/hero/01-ai-bot-gold-hologram-desk.mp4?v=3dhd2',
    );
    assert.equal(
      formatHeroVideoAssetUrl('/videos/hero/01-ai-bot-gold-hologram-desk.mp4?v=custom'),
      '/videos/hero/01-ai-bot-gold-hologram-desk.mp4?v=custom',
    );
    assert.equal(
      formatHeroVideoAssetUrl('https://cdn.example.com/demo.mp4'),
      'https://cdn.example.com/demo.mp4',
    );
  });
});
