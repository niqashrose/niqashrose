import type { User } from 'firebase/auth';
import { mergeSiteConfig } from '../../context/SiteContext';
import type { CustomPageItem, SiteConfig } from '../../types/cms';

export function buildCleanSiteConfigPayload(cfg: SiteConfig, uid: string): SiteConfig {
  const merged = mergeSiteConfig(cfg);
  return {
    brandName: merged.brandName.trim().slice(0, 80) || 'TRADE WITH ROSE',
    tagline: merged.tagline.trim().slice(0, 160) || 'THE FUTURE OF INTELLIGENT CRYPTO TRADING',
    heroSubtitle: (merged.heroSubtitle || '').slice(0, 500),
    heroVideoUrl: (merged.heroVideoUrl || '').slice(0, 500),
    heroBannerUrl: (merged.heroBannerUrl || '').slice(0, 500),
    heroVideos: merged.heroVideos.slice(0, 30).map((item, idx) => ({
      id: (item.id || `hero-video-${idx}`).slice(0, 128),
      title: (item.title || `3D Visual ${idx + 1}`).slice(0, 140),
      subtitle: (item.subtitle || '').slice(0, 300),
      category: (item.category || 'Cryptocurrency Trading').slice(0, 80),
      sourceType: item.sourceType === 'webgl-scene' ? 'webgl-scene' : 'video',
      videoUrl: (item.videoUrl || '').slice(0, 500),
      posterUrl: (item.posterUrl || '').slice(0, 500),
      enabled: Boolean(item.enabled),
      order: idx,
    })),
    heroVideoSettings: {
      randomizeOnVisit: Boolean(merged.heroVideoSettings?.randomizeOnVisit),
      avoidImmediateRepeat: merged.heroVideoSettings?.avoidImmediateRepeat !== false,
      selectedVideoId: (merged.heroVideoSettings?.selectedVideoId || 'hero-bot-gold-hologram').slice(0, 128),
      packVersion:
        typeof merged.heroVideoSettings?.packVersion === 'number'
          ? Math.max(4, Math.min(100, Math.round(merged.heroVideoSettings.packVersion)))
          : 4,
    },
    logoUrl: (merged.logoUrl || '').slice(0, 500),
    primaryCtaLabel: (merged.primaryCtaLabel || '').slice(0, 60),
    secondaryCtaLabel: (merged.secondaryCtaLabel || '').slice(0, 60),
    designTheme: merged.designTheme,
    homepageLayout: merged.homepageLayout,
    navigation: merged.navigation,
    footer: merged.footer,
    signalsApp: merged.signalsApp,
    tradingBot: merged.tradingBot,
    academy: merged.academy,
    roseAiStudio: merged.roseAiStudio,
    roseAiBusiness: merged.roseAiBusiness,
    liveMarket: merged.liveMarket,
    aiTech: merged.aiTech,
    about: merged.about,
    socialLinks: merged.socialLinks,
    seo: merged.seo,
    contact: merged.contact,
    legal: merged.legal,
    publishSettings: merged.publishSettings,
    roseAi: merged.roseAi,
    backgroundMusic: {
      enabled: merged.backgroundMusic?.enabled !== false,
      audioUrl:
        (merged.backgroundMusic?.audioUrl || '/audio/futuristic-ambient.mp3').slice(0, 500),
      trackTitle:
        (merged.backgroundMusic?.trackTitle || 'Quantum Horizon (Ambient)').slice(0, 140),
      defaultVolume:
        typeof merged.backgroundMusic?.defaultVolume === 'number'
          ? Math.min(1, Math.max(0, merged.backgroundMusic.defaultVolume))
          : 0.22,
      defaultEnabled: merged.backgroundMusic?.defaultEnabled !== false,
      fadeInMs:
        typeof merged.backgroundMusic?.fadeInMs === 'number'
          ? Math.min(10000, Math.max(0, Math.round(merged.backgroundMusic.fadeInMs)))
          : 1400,
      fadeOutMs:
        typeof merged.backgroundMusic?.fadeOutMs === 'number'
          ? Math.min(10000, Math.max(0, Math.round(merged.backgroundMusic.fadeOutMs)))
          : 800,
    },
    whatsappSupport: {
      enabled: merged.whatsappSupport?.enabled !== false,
      countryCode: (merged.whatsappSupport?.countryCode || '+92').trim().slice(0, 8),
      phoneNumber: (merged.whatsappSupport?.phoneNumber || '').trim().slice(0, 24),
      welcomeMessage:
        (
          merged.whatsappSupport?.welcomeMessage ||
          'Hello! Welcome to Trade with Rose. I need assistance. Can you help me?'
        )
          .trim()
          .slice(0, 500),
    },
    dataView: merged.dataView,
    updatedAt: new Date().toISOString(),
    updatedBy: uid,
  };
}

function dispatchCmsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('twr:cms-updated'));
  }
}

export async function logAudit(
  user: User,
  action: string,
  target: string,
  details: string,
): Promise<void> {
  try {
    const token = await user.getIdToken();
    await fetch('/api/cms/audit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: action.slice(0, 120),
        target: target.slice(0, 160),
        details: details.slice(0, 400),
      }),
    });
  } catch (err) {
    console.warn('Audit log write note:', err);
  }
}

export async function saveRevision(
  _user: User,
  _label: string,
  _snapshot: SiteConfig,
): Promise<void> {
  // Handled atomically by POST /api/cms/config/publish
}

export async function syncSeoSnapshot(
  user: User,
  cfg: SiteConfig,
  customPages: CustomPageItem[],
): Promise<void> {
  try {
    const token = await user.getIdToken();
    const routes: Record<string, { title: string; description: string; image: string }> = {
      '/apps/signals': {
        title: cfg.signalsApp.socialTitle || cfg.signalsApp.title,
        description: cfg.signalsApp.socialDescription || cfg.signalsApp.description,
        image: cfg.signalsApp.socialImageUrl || cfg.signalsApp.showcaseImageUrl || cfg.seo.ogImageUrl,
      },
      '/apps/trading-bot': {
        title: cfg.tradingBot.socialTitle || cfg.tradingBot.title,
        description: cfg.tradingBot.socialDescription || cfg.tradingBot.description,
        image: cfg.tradingBot.socialImageUrl || cfg.tradingBot.showcaseImageUrl || cfg.seo.ogImageUrl,
      },
      '/apps/academy': {
        title: cfg.academy.socialTitle || cfg.academy.title,
        description: cfg.academy.socialDescription || cfg.academy.description,
        image: cfg.academy.socialImageUrl || cfg.academy.showcaseImageUrl || cfg.seo.ogImageUrl,
      },
      '/apps/rose-ai-studio': {
        title: cfg.roseAiStudio.socialTitle || cfg.roseAiStudio.title,
        description: cfg.roseAiStudio.socialDescription || cfg.roseAiStudio.description,
        image:
          cfg.roseAiStudio.socialImageUrl ||
          cfg.roseAiStudio.showcaseImageUrl ||
          cfg.seo.ogImageUrl,
      },
      '/apps/rose-ai-business': {
        title: cfg.roseAiBusiness.socialTitle || cfg.roseAiBusiness.title,
        description: cfg.roseAiBusiness.socialDescription || cfg.roseAiBusiness.description,
        image:
          cfg.roseAiBusiness.socialImageUrl ||
          cfg.roseAiBusiness.showcaseImageUrl ||
          cfg.seo.ogImageUrl,
      },
      '/app/signals': {
        title: cfg.signalsApp.socialTitle || cfg.signalsApp.title,
        description: cfg.signalsApp.socialDescription || cfg.signalsApp.description,
        image: cfg.signalsApp.socialImageUrl || cfg.signalsApp.showcaseImageUrl || cfg.seo.ogImageUrl,
      },
      '/app/trading-bot': {
        title: cfg.tradingBot.socialTitle || cfg.tradingBot.title,
        description: cfg.tradingBot.socialDescription || cfg.tradingBot.description,
        image: cfg.tradingBot.socialImageUrl || cfg.tradingBot.showcaseImageUrl || cfg.seo.ogImageUrl,
      },
      '/app/academy': {
        title: cfg.academy.socialTitle || cfg.academy.title,
        description: cfg.academy.socialDescription || cfg.academy.description,
        image: cfg.academy.socialImageUrl || cfg.academy.showcaseImageUrl || cfg.seo.ogImageUrl,
      },
      '/app/rose-ai-studio': {
        title: cfg.roseAiStudio.socialTitle || cfg.roseAiStudio.title,
        description: cfg.roseAiStudio.socialDescription || cfg.roseAiStudio.description,
        image:
          cfg.roseAiStudio.socialImageUrl ||
          cfg.roseAiStudio.showcaseImageUrl ||
          cfg.seo.ogImageUrl,
      },
      '/app/rose-ai-business': {
        title: cfg.roseAiBusiness.socialTitle || cfg.roseAiBusiness.title,
        description: cfg.roseAiBusiness.socialDescription || cfg.roseAiBusiness.description,
        image:
          cfg.roseAiBusiness.socialImageUrl ||
          cfg.roseAiBusiness.showcaseImageUrl ||
          cfg.seo.ogImageUrl,
      },
    };
    customPages
      .filter((p) => p.isPublished)
      .forEach((p) => {
        routes[`/p/${p.slug}`] = {
          title: p.seoTitle || p.title,
          description: p.seoDescription || cfg.seo.metaDescription,
          image: p.ogImageUrl || cfg.seo.ogImageUrl,
        };
      });

    await fetch('/api/seo/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        brandName: cfg.brandName,
        defaultTitle: cfg.seo.siteTitle,
        defaultDescription: cfg.seo.metaDescription,
        defaultImage: cfg.seo.ogImageUrl,
        routes,
        apps: {
          signals: {
            apkUrl: cfg.signalsApp.androidApkUrl,
            apkFilename: cfg.signalsApp.apkFilename,
            enabled: cfg.signalsApp.apkEnabled,
            comingSoon: cfg.signalsApp.comingSoon,
          },
          'trading-bot': {
            apkUrl: cfg.tradingBot.androidUrl,
            apkFilename: cfg.tradingBot.apkFilename,
            enabled: cfg.tradingBot.apkEnabled,
            comingSoon: cfg.tradingBot.comingSoon,
          },
          academy: {
            apkUrl: cfg.academy.androidApkUrl,
            apkFilename: cfg.academy.apkFilename,
            enabled: cfg.academy.apkEnabled,
            comingSoon: cfg.academy.comingSoon,
          },
          'rose-ai-studio': {
            apkUrl: cfg.roseAiStudio.androidApkUrl,
            apkFilename: cfg.roseAiStudio.apkFilename,
            enabled: cfg.roseAiStudio.apkEnabled,
            comingSoon: cfg.roseAiStudio.comingSoon,
          },
          'rose-ai-business': {
            apkUrl: cfg.roseAiBusiness.androidApkUrl,
            apkFilename: cfg.roseAiBusiness.apkFilename,
            enabled: cfg.roseAiBusiness.apkEnabled,
            comingSoon: cfg.roseAiBusiness.comingSoon,
          },
        },
        customSlugs: customPages.filter((p) => p.isPublished).map((p) => p.slug),
      }),
    });
  } catch (err) {
    console.warn('SEO sync note:', err);
  }
}

export async function syncHeroVideosBackend(
  user: User,
  cfg: SiteConfig,
): Promise<void> {
  try {
    const token = await user.getIdToken();
    const merged = mergeSiteConfig(cfg);
    await fetch('/api/hero-videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        heroVideos: merged.heroVideos,
        heroVideoSettings: merged.heroVideoSettings,
      }),
    });
  } catch (err) {
    console.warn('Backend hero videos sync note:', err);
  }
}

export async function syncBackgroundMusicBackend(
  user: User,
  cfg: SiteConfig,
): Promise<void> {
  try {
    const token = await user.getIdToken();
    const merged = mergeSiteConfig(cfg);
    await fetch('/api/background-music', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        backgroundMusic: merged.backgroundMusic,
      }),
    });
  } catch (err) {
    console.warn('Backend background music sync note:', err);
  }
}

export async function syncWhatsAppSupportBackend(
  user: User,
  cfg: SiteConfig,
): Promise<void> {
  try {
    const token = await user.getIdToken();
    const merged = mergeSiteConfig(cfg);
    await fetch('/api/whatsapp-support', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        whatsappSupport: merged.whatsappSupport,
      }),
    });
  } catch (err) {
    console.warn('Backend WhatsApp support sync note:', err);
  }
}

export async function syncDataViewBackend(
  user: User,
  cfg: SiteConfig,
): Promise<void> {
  try {
    const token = await user.getIdToken();
    const merged = mergeSiteConfig(cfg);
    await fetch('/api/data-view/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        dataView: merged.dataView,
      }),
    });
  } catch (err) {
    console.warn('Backend Data View config sync note:', err);
  }
}

export async function publishSiteConfig(
  user: User,
  cfg: SiteConfig,
  customPages: CustomPageItem[],
  revisionLabel = 'Published Update',
): Promise<void> {
  const token = await user.getIdToken();
  const payload = buildCleanSiteConfigPayload(cfg, user.uid);
  const resp = await fetch('/api/cms/config/publish', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ config: payload, revisionLabel }),
  });
  if (!resp.ok) {
    const err = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Failed to publish site configuration.');
  }
  await syncSeoSnapshot(user, cfg, customPages);
  await syncHeroVideosBackend(user, cfg);
  await syncBackgroundMusicBackend(user, cfg);
  await syncWhatsAppSupportBackend(user, cfg);
  await syncDataViewBackend(user, cfg);
  dispatchCmsUpdated();
}

export async function saveDraftConfig(
  user: User,
  cfg: SiteConfig,
): Promise<void> {
  const token = await user.getIdToken();
  const payload = buildCleanSiteConfigPayload(cfg, user.uid);
  const resp = await fetch('/api/cms/config/draft', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ config: payload }),
  });
  if (!resp.ok) {
    const err = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Failed to save draft configuration.');
  }
  dispatchCmsUpdated();
}

export interface UploadedAssetResult {
  url: string;
  filename: string;
  originalName: string;
  size: number;
  mediaType: 'image' | 'video' | 'apk' | 'audio';
  sizeLabel: string;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function uploadAssetFile(
  user: User,
  file: File,
  folder: string,
): Promise<UploadedAssetResult> {
  const token = await user.getIdToken();
  const form = new FormData();
  form.append('file', file);

  const resp = await fetch('/api/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = (await resp.json()) as {
    url?: string;
    filename?: string;
    originalName?: string;
    size?: number;
    mediaType?: 'image' | 'video' | 'apk' | 'audio';
    error?: string;
  };
  if (!resp.ok || !data.url || !data.filename) {
    throw new Error(data.error || 'Upload failed.');
  }

  await fetch('/api/cms/media', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      name: (data.originalName || file.name).slice(0, 160),
      url: data.url.slice(0, 500),
      filename: data.filename.slice(0, 200),
      mediaType: data.mediaType || 'image',
      folder: folder.slice(0, 60) || 'general',
      size: data.size || file.size,
    }),
  });

  await logAudit(user, 'UPLOAD_ASSET', data.filename, `Uploaded ${data.mediaType} to folder "${folder}"`);
  dispatchCmsUpdated();

  return {
    url: data.url,
    filename: data.filename,
    originalName: data.originalName || file.name,
    size: data.size || file.size,
    mediaType: data.mediaType || 'image',
    sizeLabel: formatBytes(data.size || file.size),
  };
}
