import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_HERO_VIDEOS, DEFAULT_HERO_VIDEO_SETTINGS } from '../types/cms';
import { CURRENT_HERO_PACK_VERSION, resolveHeroVideoPack } from './heroVideoPack';

test('DEFAULT_HERO_VIDEOS exposes 6 AI Trading Bot & Cyberpunk Vault videos and matching disk assets', () => {
  assert.equal(DEFAULT_HERO_VIDEOS.length, 6);
  assert.equal(DEFAULT_HERO_VIDEO_SETTINGS.packVersion, CURRENT_HERO_PACK_VERSION);
  assert.equal(DEFAULT_HERO_VIDEO_SETTINGS.selectedVideoId, 'hero-bot-gold-hologram');

  for (const item of DEFAULT_HERO_VIDEOS) {
    assert.equal(item.sourceType, 'video');
    assert.equal(item.enabled, true);
    assert.match(item.videoUrl, /^\/videos\/hero\/0[1-6]-.*\.mp4$/);
    assert.match(item.posterUrl, /^\/videos\/hero\/posters\/0[1-6]-.*\.jpg$/);

    const diskVideo = path.join(process.cwd(), 'public', item.videoUrl);
    const diskPoster = path.join(process.cwd(), 'public', item.posterUrl);
    assert.equal(fs.existsSync(diskVideo), true, `Missing video file: ${diskVideo}`);
    assert.equal(fs.existsSync(diskPoster), true, `Missing poster file: ${diskPoster}`);
  }
});

test('resolveHeroVideoPack replaces legacy v1-v4 hero videos with 6 default videos', () => {
  const legacyV4 = resolveHeroVideoPack({
    heroVideos: [
      {
        id: 'hero-golden-circuit-forge',
        title: 'Old Golden Forge',
        subtitle: '',
        category: 'Bitcoin Trading',
        sourceType: 'video',
        videoUrl: '/videos/hero/11-golden-btc-circuit-forge.mp4',
        posterUrl: '/videos/hero/posters/11-golden-btc-circuit-forge.jpg',
        enabled: true,
        order: 0,
      },
    ],
    heroVideoSettings: {
      randomizeOnVisit: true,
      avoidImmediateRepeat: true,
      selectedVideoId: 'hero-golden-circuit-forge',
      packVersion: 4,
    },
  });

  assert.equal(legacyV4.heroVideos.length, 6);
  assert.equal(legacyV4.heroVideoSettings.packVersion, 5);
  assert.equal(legacyV4.heroVideoSettings.selectedVideoId, 'hero-bot-gold-hologram');
  assert.equal(
    legacyV4.heroVideos.some((v) => v.id === 'hero-golden-circuit-forge'),
    false,
  );
});

test('resolveHeroVideoPack preserves v5+ custom hero videos edited by admin', () => {
  const customV5 = resolveHeroVideoPack({
    heroVideos: [
      {
        id: 'hero-bot-cyan-terminal',
        title: 'Pinned Bot Terminal',
        subtitle: 'Custom',
        category: 'Trading Bot Demonstrations',
        sourceType: 'video',
        videoUrl: '/videos/hero/02-ai-bot-cyan-amber-terminal.mp4',
        posterUrl: '/videos/hero/posters/02-ai-bot-cyan-amber-terminal.jpg',
        enabled: true,
        order: 0,
      },
    ],
    heroVideoSettings: {
      randomizeOnVisit: false,
      avoidImmediateRepeat: true,
      selectedVideoId: 'hero-bot-cyan-terminal',
      packVersion: 5,
    },
  });

  assert.equal(customV5.heroVideos.length, 1);
  assert.equal(customV5.heroVideos[0].id, 'hero-bot-cyan-terminal');
  assert.equal(customV5.heroVideoSettings.selectedVideoId, 'hero-bot-cyan-terminal');
});
