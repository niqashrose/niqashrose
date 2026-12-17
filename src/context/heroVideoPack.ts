import { DEFAULT_SITE_CONFIG, type HeroVideoItem, type HeroVideoSettings, type SiteConfig } from '../types/cms';

export const CURRENT_HERO_PACK_VERSION = 5;

export function resolveHeroVideoPack(partial: Partial<SiteConfig> | undefined): {
  heroVideos: HeroVideoItem[];
  heroVideoSettings: HeroVideoSettings;
} {
  const savedPackVersion =
    typeof partial?.heroVideoSettings?.packVersion === 'number'
      ? partial.heroVideoSettings.packVersion
      : 1;

  // For packVersion < 4 (prior hero video packs), replace all previous videos cleanly
  // with the 5 new AI Trading Bot HD videos. Once saved with packVersion >= 4, owner edits are honored.
  const finalHeroVideos: HeroVideoItem[] =
    savedPackVersion >= CURRENT_HERO_PACK_VERSION &&
    Array.isArray(partial?.heroVideos) &&
    partial.heroVideos.length > 0
      ? partial.heroVideos.map((v, idx) => ({
          id: typeof v?.id === 'string' && v.id ? v.id : `hero-video-${idx}`,
          title: typeof v?.title === 'string' ? v.title : `Hero 3D Video ${idx + 1}`,
          subtitle: typeof v?.subtitle === 'string' ? v.subtitle : '',
          category: typeof v?.category === 'string' ? v.category : 'Trading Bot Demonstrations',
          sourceType: v?.sourceType === 'webgl-scene' ? ('webgl-scene' as const) : ('video' as const),
          videoUrl: typeof v?.videoUrl === 'string' ? v.videoUrl : '',
          posterUrl: typeof v?.posterUrl === 'string' ? v.posterUrl : '',
          enabled: v?.enabled !== false,
          order: typeof v?.order === 'number' ? v.order : idx,
        }))
      : DEFAULT_SITE_CONFIG.heroVideos;

  return {
    heroVideos: finalHeroVideos,
    heroVideoSettings: {
      ...DEFAULT_SITE_CONFIG.heroVideoSettings,
      ...(partial?.heroVideoSettings || {}),
      packVersion: Math.max(CURRENT_HERO_PACK_VERSION, savedPackVersion),
      selectedVideoId:
        partial?.heroVideoSettings?.selectedVideoId &&
        finalHeroVideos.some((v) => v.id === partial.heroVideoSettings?.selectedVideoId)
          ? partial.heroVideoSettings.selectedVideoId
          : finalHeroVideos[0]?.id || DEFAULT_SITE_CONFIG.heroVideoSettings.selectedVideoId,
    },
  };
}
