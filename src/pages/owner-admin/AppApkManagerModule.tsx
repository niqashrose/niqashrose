import { useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  Plus,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { SiteConfig } from '../../types/cms';
import { uploadAssetFile } from './adminHelpers';
import { GothicAnimatedBanner } from '../../components/GothicAnimatedBanner';
import {
  exportGothicBannerToTransparentGif,
  triggerGifDownload,
} from '../../utils/animatedBannerGifExporter';

type AppSelector = 'signals' | 'trading-bot' | 'academy' | 'rose-ai-studio' | 'rose-ai-business';

export function AppApkManagerModule({
  user,
  draft,
  setDraft,
  onPublish,
  onSaveDraft,
  onNotify,
  onError,
  saving,
}: {
  user: User;
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
  onPublish: (label: string) => Promise<void>;
  onSaveDraft: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  saving: boolean;
}) {
  const [selectedApp, setSelectedApp] = useState<AppSelector>('signals');
  const [uploading, setUploading] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [bannerPreviewText, setBannerPreviewText] = useState('Download Android APK');
  const [bannerPreviewBg, setBannerPreviewBg] = useState<'black' | 'transparent'>('black');
  const [exportingGif, setExportingGif] = useState(false);

  const handleExportTransparentGif = async () => {
    setExportingGif(true);
    try {
      const label = bannerPreviewText.trim() || 'Download Android APK';
      const blob = await exportGothicBannerToTransparentGif({ text: label });
      const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'banner';
      triggerGifDownload(blob, `${slug}-transparent.gif`);
      onNotify(`Exported transparent animated GIF (${Math.round(blob.size / 1024)} KB)`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Transparent GIF export failed');
    } finally {
      setExportingGif(false);
    }
  };

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/apps/${selectedApp}`
      : `/apps/${selectedApp}`;

  const handleMediaUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'showcase' | 'socialImage' | 'demoVideo' | 'bgVideo' | 'screenshot',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(target);
    try {
      const folder =
        target === 'demoVideo' || target === 'bgVideo'
          ? 'videos'
          : target === 'screenshot'
            ? 'screenshots'
            : 'thumbnails';
      const res = await uploadAssetFile(user, file, folder);

      if (selectedApp === 'signals') {
        const cur = draft.signalsApp;
        setDraft({
          ...draft,
          signalsApp: {
            ...cur,
            showcaseImageUrl: target === 'showcase' ? res.url : cur.showcaseImageUrl,
            socialImageUrl: target === 'socialImage' ? res.url : cur.socialImageUrl,
            demoVideoUrl: target === 'demoVideo' ? res.url : cur.demoVideoUrl,
            backgroundVideoUrl: target === 'bgVideo' ? res.url : cur.backgroundVideoUrl,
            screenshots: target === 'screenshot' ? [...cur.screenshots, res.url] : cur.screenshots,
          },
        });
      } else if (selectedApp === 'trading-bot') {
        const cur = draft.tradingBot;
        setDraft({
          ...draft,
          tradingBot: {
            ...cur,
            showcaseImageUrl: target === 'showcase' ? res.url : cur.showcaseImageUrl,
            socialImageUrl: target === 'socialImage' ? res.url : cur.socialImageUrl,
            demoVideoUrl: target === 'demoVideo' ? res.url : cur.demoVideoUrl,
            backgroundVideoUrl: target === 'bgVideo' ? res.url : cur.backgroundVideoUrl,
            screenshots: target === 'screenshot' ? [...cur.screenshots, res.url] : cur.screenshots,
          },
        });
      } else if (selectedApp === 'rose-ai-studio') {
        const cur = draft.roseAiStudio;
        setDraft({
          ...draft,
          roseAiStudio: {
            ...cur,
            showcaseImageUrl: target === 'showcase' ? res.url : cur.showcaseImageUrl,
            socialImageUrl: target === 'socialImage' ? res.url : cur.socialImageUrl,
            demoVideoUrl: target === 'demoVideo' ? res.url : cur.demoVideoUrl,
            backgroundVideoUrl: target === 'bgVideo' ? res.url : cur.backgroundVideoUrl,
            screenshots: target === 'screenshot' ? [...cur.screenshots, res.url] : cur.screenshots,
          },
        });
      } else if (selectedApp === 'rose-ai-business') {
        const cur = draft.roseAiBusiness;
        setDraft({
          ...draft,
          roseAiBusiness: {
            ...cur,
            showcaseImageUrl: target === 'showcase' ? res.url : cur.showcaseImageUrl,
            socialImageUrl: target === 'socialImage' ? res.url : cur.socialImageUrl,
            demoVideoUrl: target === 'demoVideo' ? res.url : cur.demoVideoUrl,
            backgroundVideoUrl: target === 'bgVideo' ? res.url : cur.backgroundVideoUrl,
            screenshots: target === 'screenshot' ? [...cur.screenshots, res.url] : cur.screenshots,
          },
        });
      } else {
        const cur = draft.academy;
        setDraft({
          ...draft,
          academy: {
            ...cur,
            showcaseImageUrl: target === 'showcase' ? res.url : cur.showcaseImageUrl,
            socialImageUrl: target === 'socialImage' ? res.url : cur.socialImageUrl,
            demoVideoUrl: target === 'demoVideo' ? res.url : cur.demoVideoUrl,
            backgroundVideoUrl: target === 'bgVideo' ? res.url : cur.backgroundVideoUrl,
            screenshots: target === 'screenshot' ? [...cur.screenshots, res.url] : cur.screenshots,
          },
        });
      }
      onNotify(`Uploaded "${res.originalName}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(null);
      e.target.value = '';
    }
  };

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  // Unified adapter for currently selected app
  const active =
    selectedApp === 'signals'
      ? {
          title: draft.signalsApp.title,
          subtitle: draft.signalsApp.subtitle,
          description: draft.signalsApp.description,
          apkUrl: draft.signalsApp.androidApkUrl,
          iosUrl: draft.signalsApp.iosAppUrl,
          webUrl: '',
          version: draft.signalsApp.version,
          releaseDate: draft.signalsApp.releaseDate,
          releaseNotes: draft.signalsApp.releaseNotes,
          minAndroidVersion: draft.signalsApp.minAndroidVersion,
          apkFilename: draft.signalsApp.apkFilename,
          apkFileSize: draft.signalsApp.apkFileSize,
          apkEnabled: draft.signalsApp.apkEnabled,
          comingSoon: draft.signalsApp.comingSoon,
          showcaseImageUrl: draft.signalsApp.showcaseImageUrl,
          backgroundVideoUrl: draft.signalsApp.backgroundVideoUrl,
          demoVideoUrl: draft.signalsApp.demoVideoUrl,
          screenshots: draft.signalsApp.screenshots,
          socialTitle: draft.signalsApp.socialTitle,
          socialDescription: draft.signalsApp.socialDescription,
          socialImageUrl: draft.signalsApp.socialImageUrl,
          features: draft.signalsApp.features,
          installSteps: draft.signalsApp.installSteps,
        }
      : selectedApp === 'trading-bot'
        ? {
            title: draft.tradingBot.title,
            subtitle: draft.tradingBot.subtitle,
            description: draft.tradingBot.description,
            apkUrl: draft.tradingBot.androidUrl,
            iosUrl: draft.tradingBot.iosUrl,
            webUrl: draft.tradingBot.webAppUrl,
            version: draft.tradingBot.version,
            releaseDate: draft.tradingBot.releaseDate,
            releaseNotes: draft.tradingBot.releaseNotes,
            minAndroidVersion: draft.tradingBot.minAndroidVersion,
            apkFilename: draft.tradingBot.apkFilename,
            apkFileSize: draft.tradingBot.apkFileSize,
            apkEnabled: draft.tradingBot.apkEnabled,
            comingSoon: draft.tradingBot.comingSoon,
            showcaseImageUrl: draft.tradingBot.showcaseImageUrl,
            backgroundVideoUrl: draft.tradingBot.backgroundVideoUrl,
            demoVideoUrl: draft.tradingBot.demoVideoUrl,
            screenshots: draft.tradingBot.screenshots,
            socialTitle: draft.tradingBot.socialTitle,
            socialDescription: draft.tradingBot.socialDescription,
            socialImageUrl: draft.tradingBot.socialImageUrl,
            features: draft.tradingBot.capabilities,
            installSteps: draft.tradingBot.installSteps,
          }
        : selectedApp === 'rose-ai-studio'
          ? {
              title: draft.roseAiStudio.title,
              subtitle: draft.roseAiStudio.subtitle,
              description: draft.roseAiStudio.description,
              apkUrl: draft.roseAiStudio.androidApkUrl,
              iosUrl: draft.roseAiStudio.iosAppUrl,
              webUrl: draft.roseAiStudio.webAppUrl,
              version: draft.roseAiStudio.version,
              releaseDate: draft.roseAiStudio.releaseDate,
              releaseNotes: draft.roseAiStudio.releaseNotes,
              minAndroidVersion: draft.roseAiStudio.minAndroidVersion,
              apkFilename: draft.roseAiStudio.apkFilename,
              apkFileSize: draft.roseAiStudio.apkFileSize,
              apkEnabled: draft.roseAiStudio.apkEnabled,
              comingSoon: draft.roseAiStudio.comingSoon,
              showcaseImageUrl: draft.roseAiStudio.showcaseImageUrl,
              backgroundVideoUrl: draft.roseAiStudio.backgroundVideoUrl,
              demoVideoUrl: draft.roseAiStudio.demoVideoUrl,
              screenshots: draft.roseAiStudio.screenshots,
              socialTitle: draft.roseAiStudio.socialTitle,
              socialDescription: draft.roseAiStudio.socialDescription,
              socialImageUrl: draft.roseAiStudio.socialImageUrl,
              features: draft.roseAiStudio.features,
              installSteps: draft.roseAiStudio.installSteps,
            }
          : selectedApp === 'rose-ai-business'
            ? {
                title: draft.roseAiBusiness.title,
                subtitle: draft.roseAiBusiness.subtitle,
                description: draft.roseAiBusiness.description,
                apkUrl: draft.roseAiBusiness.androidApkUrl,
                iosUrl: draft.roseAiBusiness.iosAppUrl,
                webUrl: draft.roseAiBusiness.webAppUrl,
                version: draft.roseAiBusiness.version,
                releaseDate: draft.roseAiBusiness.releaseDate,
                releaseNotes: draft.roseAiBusiness.releaseNotes,
                minAndroidVersion: draft.roseAiBusiness.minAndroidVersion,
                apkFilename: draft.roseAiBusiness.apkFilename,
                apkFileSize: draft.roseAiBusiness.apkFileSize,
                apkEnabled: draft.roseAiBusiness.apkEnabled,
                comingSoon: draft.roseAiBusiness.comingSoon,
                showcaseImageUrl: draft.roseAiBusiness.showcaseImageUrl,
                backgroundVideoUrl: draft.roseAiBusiness.backgroundVideoUrl,
                demoVideoUrl: draft.roseAiBusiness.demoVideoUrl,
                screenshots: draft.roseAiBusiness.screenshots,
                socialTitle: draft.roseAiBusiness.socialTitle,
                socialDescription: draft.roseAiBusiness.socialDescription,
                socialImageUrl: draft.roseAiBusiness.socialImageUrl,
                features: draft.roseAiBusiness.features,
                installSteps: draft.roseAiBusiness.installSteps,
              }
            : {
                title: draft.academy.title,
                subtitle: draft.academy.subtitle,
                description: draft.academy.description,
                apkUrl: draft.academy.androidApkUrl,
                iosUrl: draft.academy.iosAppUrl,
                webUrl: draft.academy.platformUrl,
                version: draft.academy.version,
                releaseDate: draft.academy.releaseDate,
                releaseNotes: draft.academy.releaseNotes,
                minAndroidVersion: draft.academy.minAndroidVersion,
                apkFilename: draft.academy.apkFilename,
                apkFileSize: draft.academy.apkFileSize,
                apkEnabled: draft.academy.apkEnabled,
                comingSoon: draft.academy.comingSoon,
                showcaseImageUrl: draft.academy.showcaseImageUrl,
                backgroundVideoUrl: draft.academy.backgroundVideoUrl,
                demoVideoUrl: draft.academy.demoVideoUrl,
                screenshots: draft.academy.screenshots,
                socialTitle: draft.academy.socialTitle,
                socialDescription: draft.academy.socialDescription,
                socialImageUrl: draft.academy.socialImageUrl,
                features: draft.academy.features,
                installSteps: draft.academy.installSteps,
              };

  const patchActive = (patch: Partial<typeof active>) => {
    if (selectedApp === 'signals') {
      setDraft({
        ...draft,
        signalsApp: {
          ...draft.signalsApp,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.apkUrl !== undefined ? { androidApkUrl: patch.apkUrl } : {}),
          ...(patch.iosUrl !== undefined ? { iosAppUrl: patch.iosUrl } : {}),
          ...(patch.version !== undefined ? { version: patch.version } : {}),
          ...(patch.releaseDate !== undefined ? { releaseDate: patch.releaseDate } : {}),
          ...(patch.releaseNotes !== undefined ? { releaseNotes: patch.releaseNotes } : {}),
          ...(patch.minAndroidVersion !== undefined ? { minAndroidVersion: patch.minAndroidVersion } : {}),
          ...(patch.apkFilename !== undefined ? { apkFilename: patch.apkFilename } : {}),
          ...(patch.apkFileSize !== undefined ? { apkFileSize: patch.apkFileSize } : {}),
          ...(patch.apkEnabled !== undefined ? { apkEnabled: patch.apkEnabled } : {}),
          ...(patch.comingSoon !== undefined ? { comingSoon: patch.comingSoon } : {}),
          ...(patch.showcaseImageUrl !== undefined ? { showcaseImageUrl: patch.showcaseImageUrl } : {}),
          ...(patch.backgroundVideoUrl !== undefined ? { backgroundVideoUrl: patch.backgroundVideoUrl } : {}),
          ...(patch.demoVideoUrl !== undefined ? { demoVideoUrl: patch.demoVideoUrl } : {}),
          ...(patch.screenshots !== undefined ? { screenshots: patch.screenshots } : {}),
          ...(patch.socialTitle !== undefined ? { socialTitle: patch.socialTitle } : {}),
          ...(patch.socialDescription !== undefined ? { socialDescription: patch.socialDescription } : {}),
          ...(patch.socialImageUrl !== undefined ? { socialImageUrl: patch.socialImageUrl } : {}),
          ...(patch.features !== undefined ? { features: patch.features } : {}),
          ...(patch.installSteps !== undefined ? { installSteps: patch.installSteps } : {}),
        },
      });
    } else if (selectedApp === 'trading-bot') {
      setDraft({
        ...draft,
        tradingBot: {
          ...draft.tradingBot,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.apkUrl !== undefined ? { androidUrl: patch.apkUrl } : {}),
          ...(patch.iosUrl !== undefined ? { iosUrl: patch.iosUrl } : {}),
          ...(patch.webUrl !== undefined ? { webAppUrl: patch.webUrl } : {}),
          ...(patch.version !== undefined ? { version: patch.version } : {}),
          ...(patch.releaseDate !== undefined ? { releaseDate: patch.releaseDate } : {}),
          ...(patch.releaseNotes !== undefined ? { releaseNotes: patch.releaseNotes } : {}),
          ...(patch.minAndroidVersion !== undefined ? { minAndroidVersion: patch.minAndroidVersion } : {}),
          ...(patch.apkFilename !== undefined ? { apkFilename: patch.apkFilename } : {}),
          ...(patch.apkFileSize !== undefined ? { apkFileSize: patch.apkFileSize } : {}),
          ...(patch.apkEnabled !== undefined ? { apkEnabled: patch.apkEnabled } : {}),
          ...(patch.comingSoon !== undefined ? { comingSoon: patch.comingSoon } : {}),
          ...(patch.showcaseImageUrl !== undefined ? { showcaseImageUrl: patch.showcaseImageUrl } : {}),
          ...(patch.backgroundVideoUrl !== undefined ? { backgroundVideoUrl: patch.backgroundVideoUrl } : {}),
          ...(patch.demoVideoUrl !== undefined ? { demoVideoUrl: patch.demoVideoUrl } : {}),
          ...(patch.screenshots !== undefined ? { screenshots: patch.screenshots } : {}),
          ...(patch.socialTitle !== undefined ? { socialTitle: patch.socialTitle } : {}),
          ...(patch.socialDescription !== undefined ? { socialDescription: patch.socialDescription } : {}),
          ...(patch.socialImageUrl !== undefined ? { socialImageUrl: patch.socialImageUrl } : {}),
          ...(patch.features !== undefined ? { capabilities: patch.features } : {}),
          ...(patch.installSteps !== undefined ? { installSteps: patch.installSteps } : {}),
        },
      });
    } else if (selectedApp === 'rose-ai-studio') {
      setDraft({
        ...draft,
        roseAiStudio: {
          ...draft.roseAiStudio,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.apkUrl !== undefined ? { androidApkUrl: patch.apkUrl } : {}),
          ...(patch.iosUrl !== undefined ? { iosAppUrl: patch.iosUrl } : {}),
          ...(patch.webUrl !== undefined ? { webAppUrl: patch.webUrl } : {}),
          ...(patch.version !== undefined ? { version: patch.version } : {}),
          ...(patch.releaseDate !== undefined ? { releaseDate: patch.releaseDate } : {}),
          ...(patch.releaseNotes !== undefined ? { releaseNotes: patch.releaseNotes } : {}),
          ...(patch.minAndroidVersion !== undefined ? { minAndroidVersion: patch.minAndroidVersion } : {}),
          ...(patch.apkFilename !== undefined ? { apkFilename: patch.apkFilename } : {}),
          ...(patch.apkFileSize !== undefined ? { apkFileSize: patch.apkFileSize } : {}),
          ...(patch.apkEnabled !== undefined ? { apkEnabled: patch.apkEnabled } : {}),
          ...(patch.comingSoon !== undefined ? { comingSoon: patch.comingSoon } : {}),
          ...(patch.showcaseImageUrl !== undefined ? { showcaseImageUrl: patch.showcaseImageUrl } : {}),
          ...(patch.backgroundVideoUrl !== undefined ? { backgroundVideoUrl: patch.backgroundVideoUrl } : {}),
          ...(patch.demoVideoUrl !== undefined ? { demoVideoUrl: patch.demoVideoUrl } : {}),
          ...(patch.screenshots !== undefined ? { screenshots: patch.screenshots } : {}),
          ...(patch.socialTitle !== undefined ? { socialTitle: patch.socialTitle } : {}),
          ...(patch.socialDescription !== undefined ? { socialDescription: patch.socialDescription } : {}),
          ...(patch.socialImageUrl !== undefined ? { socialImageUrl: patch.socialImageUrl } : {}),
          ...(patch.features !== undefined ? { features: patch.features } : {}),
          ...(patch.installSteps !== undefined ? { installSteps: patch.installSteps } : {}),
        },
      });
    } else if (selectedApp === 'rose-ai-business') {
      setDraft({
        ...draft,
        roseAiBusiness: {
          ...draft.roseAiBusiness,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.apkUrl !== undefined ? { androidApkUrl: patch.apkUrl } : {}),
          ...(patch.iosUrl !== undefined ? { iosAppUrl: patch.iosUrl } : {}),
          ...(patch.webUrl !== undefined ? { webAppUrl: patch.webUrl } : {}),
          ...(patch.version !== undefined ? { version: patch.version } : {}),
          ...(patch.releaseDate !== undefined ? { releaseDate: patch.releaseDate } : {}),
          ...(patch.releaseNotes !== undefined ? { releaseNotes: patch.releaseNotes } : {}),
          ...(patch.minAndroidVersion !== undefined ? { minAndroidVersion: patch.minAndroidVersion } : {}),
          ...(patch.apkFilename !== undefined ? { apkFilename: patch.apkFilename } : {}),
          ...(patch.apkFileSize !== undefined ? { apkFileSize: patch.apkFileSize } : {}),
          ...(patch.apkEnabled !== undefined ? { apkEnabled: patch.apkEnabled } : {}),
          ...(patch.comingSoon !== undefined ? { comingSoon: patch.comingSoon } : {}),
          ...(patch.showcaseImageUrl !== undefined ? { showcaseImageUrl: patch.showcaseImageUrl } : {}),
          ...(patch.backgroundVideoUrl !== undefined ? { backgroundVideoUrl: patch.backgroundVideoUrl } : {}),
          ...(patch.demoVideoUrl !== undefined ? { demoVideoUrl: patch.demoVideoUrl } : {}),
          ...(patch.screenshots !== undefined ? { screenshots: patch.screenshots } : {}),
          ...(patch.socialTitle !== undefined ? { socialTitle: patch.socialTitle } : {}),
          ...(patch.socialDescription !== undefined ? { socialDescription: patch.socialDescription } : {}),
          ...(patch.socialImageUrl !== undefined ? { socialImageUrl: patch.socialImageUrl } : {}),
          ...(patch.features !== undefined ? { features: patch.features } : {}),
          ...(patch.installSteps !== undefined ? { installSteps: patch.installSteps } : {}),
        },
      });
    } else {
      setDraft({
        ...draft,
        academy: {
          ...draft.academy,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.apkUrl !== undefined ? { androidApkUrl: patch.apkUrl } : {}),
          ...(patch.iosUrl !== undefined ? { iosAppUrl: patch.iosUrl } : {}),
          ...(patch.webUrl !== undefined ? { platformUrl: patch.webUrl } : {}),
          ...(patch.version !== undefined ? { version: patch.version } : {}),
          ...(patch.releaseDate !== undefined ? { releaseDate: patch.releaseDate } : {}),
          ...(patch.releaseNotes !== undefined ? { releaseNotes: patch.releaseNotes } : {}),
          ...(patch.minAndroidVersion !== undefined ? { minAndroidVersion: patch.minAndroidVersion } : {}),
          ...(patch.apkFilename !== undefined ? { apkFilename: patch.apkFilename } : {}),
          ...(patch.apkFileSize !== undefined ? { apkFileSize: patch.apkFileSize } : {}),
          ...(patch.apkEnabled !== undefined ? { apkEnabled: patch.apkEnabled } : {}),
          ...(patch.comingSoon !== undefined ? { comingSoon: patch.comingSoon } : {}),
          ...(patch.showcaseImageUrl !== undefined ? { showcaseImageUrl: patch.showcaseImageUrl } : {}),
          ...(patch.backgroundVideoUrl !== undefined ? { backgroundVideoUrl: patch.backgroundVideoUrl } : {}),
          ...(patch.demoVideoUrl !== undefined ? { demoVideoUrl: patch.demoVideoUrl } : {}),
          ...(patch.screenshots !== undefined ? { screenshots: patch.screenshots } : {}),
          ...(patch.socialTitle !== undefined ? { socialTitle: patch.socialTitle } : {}),
          ...(patch.socialDescription !== undefined ? { socialDescription: patch.socialDescription } : {}),
          ...(patch.socialImageUrl !== undefined ? { socialImageUrl: patch.socialImageUrl } : {}),
          ...(patch.features !== undefined ? { features: patch.features } : {}),
          ...(patch.installSteps !== undefined ? { installSteps: patch.installSteps } : {}),
        },
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">App Landing Pages & Real APK Manager</h2>
          <p className="text-sm text-slate-400">
            Upload Android APKs, update versions & changelogs, manage screenshots, and configure shareable Open Graph previews.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveDraft}
            className="rounded-lg border border-slate-700 bg-[#0A1328] px-4 py-2 text-xs font-semibold text-white hover:border-cyan-400 cursor-pointer"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish(`Updated ${selectedApp} App & APK v${active.version}`)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Publish App & APK Live
          </button>
        </div>
      </div>

      {/* App Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
        {[
          { id: 'signals' as const, label: '01. Signals App (/apps/signals)' },
          { id: 'trading-bot' as const, label: '02. Trading Bot (/apps/trading-bot)' },
          { id: 'academy' as const, label: '03. Academy App (/apps/academy)' },
          { id: 'rose-ai-studio' as const, label: '04. Rose AI Studio (/apps/rose-ai-studio)' },
          { id: 'rose-ai-business' as const, label: '05. Rose AI Business (/apps/rose-ai-business)' },
        ].map((app) => (
          <button
            key={app.id}
            type="button"
            onClick={() => setSelectedApp(app.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer ${
              selectedApp === app.id
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-[#0A1328] text-slate-300 hover:border-slate-700'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            <span>{app.label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: APK Package & Landing Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Real APK Management Card */}
          <div className="rounded-2xl border border-cyan-500/30 bg-[#0A1328] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <FileArchive className="h-6 w-6 text-cyan-300" />
                <div>
                  <h3 className="font-display text-lg font-bold text-white">Android APK Release Manager</h3>
                  <p className="text-xs text-slate-400">
                    Public Download Route:{' '}
                    <span className="font-mono-tabular text-cyan-300">/api/download/apk/{selectedApp}</span>
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 shrink-0">
                <ShieldCheck className="h-4 w-4" />
                <span>External HTTPS Hosting</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#050B18] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs min-w-0">
                <div className="font-semibold text-white">
                  Current APK:{' '}
                  {/^https:\/\//i.test(active.apkUrl.trim())
                    ? active.apkFilename || `${selectedApp}.apk`
                    : 'No permanent HTTPS APK URL configured yet'}
                </div>
                <div className="font-mono-tabular text-slate-400 break-all">
                  {active.apkUrl.trim()
                    ? `${active.apkUrl.trim()} ${active.apkFileSize ? `(${active.apkFileSize})` : ''}`
                    : 'Paste your permanent external HTTPS URL below (GitHub Releases, Google Cloud Storage, or Cloudflare R2) or set ANDROID_APK_URL on the server.'}
                </div>
                {active.apkUrl.trim() && !/^https:\/\//i.test(active.apkUrl.trim()) && (
                  <p className="text-xs font-medium text-amber-300">
                    Only permanent external https:// URLs are accepted. Temporary local /uploads/ paths and http:// links are disabled.
                  </p>
                )}
              </div>
              {/^https:\/\//i.test(active.apkUrl.trim()) && (
                <a
                  href={`/api/download/apk/${selectedApp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-400 shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Test Download</span>
                </a>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs text-slate-300">
                  Permanent External HTTPS APK Download URL
                </span>
                <input
                  type="url"
                  value={active.apkUrl}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    const trimmed = nextUrl.trim();
                    const patch: { apkUrl: string; apkFilename?: string; apkEnabled?: boolean; comingSoon?: boolean } = {
                      apkUrl: nextUrl,
                    };
                    if (/^https:\/\//i.test(trimmed)) {
                      patch.apkEnabled = true;
                      patch.comingSoon = false;
                      if (!active.apkFilename && trimmed.toLowerCase().includes('.apk')) {
                        const cleanName = trimmed.split('/').pop()?.split('?')[0];
                        if (cleanName && cleanName.toLowerCase().endsWith('.apk')) {
                          patch.apkFilename = cleanName;
                        }
                      }
                    }
                    patchActive(patch);
                  }}
                  placeholder="https://github.com/OWNER/REPO/releases/download/v1.0.0/app-release.apk"
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Package Size Label (Optional)</span>
                <input
                  type="text"
                  value={active.apkFileSize}
                  onChange={(e) => patchActive({ apkFileSize: e.target.value })}
                  placeholder="e.g. 17 MB"
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-white">Enable APK Download Button</span>
                <input
                  type="checkbox"
                  checked={active.apkEnabled}
                  onChange={(e) => patchActive({ apkEnabled: e.target.checked })}
                  className="h-4 w-4 accent-emerald-400"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer">
                <span className="text-xs font-semibold text-white">Mark as Coming Soon</span>
                <input
                  type="checkbox"
                  checked={active.comingSoon}
                  onChange={(e) => patchActive({ comingSoon: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">App Version</span>
                <input
                  type="text"
                  value={active.version}
                  onChange={(e) => patchActive({ version: e.target.value })}
                  placeholder="1.0.0"
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Release Date</span>
                <input
                  type="date"
                  value={active.releaseDate}
                  onChange={(e) => patchActive({ releaseDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Min Android Requirement</span>
                <input
                  type="text"
                  value={active.minAndroidVersion}
                  onChange={(e) => patchActive({ minAndroidVersion: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Update Release Notes / Changelog</span>
              <textarea
                rows={3}
                value={active.releaseNotes}
                onChange={(e) => patchActive({ releaseNotes: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>
          </div>

          {/* App Copy, Store Links & Media */}
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">Landing Page Copy, Store Links & Media</h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">App Title</span>
                <input
                  type="text"
                  value={active.title}
                  onChange={(e) => patchActive({ title: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Subtitle</span>
                <input
                  type="text"
                  value={active.subtitle}
                  onChange={(e) => patchActive({ subtitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Full Description</span>
              <textarea
                rows={3}
                value={active.description}
                onChange={(e) => patchActive({ description: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">iOS App Store URL (Optional)</span>
                <input
                  type="text"
                  value={active.iosUrl}
                  onChange={(e) => patchActive({ iosUrl: e.target.value })}
                  placeholder="https://apps.apple.com/..."
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                />
              </label>
              {selectedApp !== 'signals' && (
                <label className="block space-y-1">
                  <span className="text-xs text-slate-300">Web App / Portal URL (Optional)</span>
                  <input
                    type="text"
                    value={active.webUrl}
                    onChange={(e) => patchActive({ webUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  />
                </label>
              )}
            </div>

            {/* Background Video & Demo Video Uploads */}
            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="space-y-1.5">
                <span className="text-xs text-slate-300">Background Video URL (MP4/WebM)</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={active.backgroundVideoUrl}
                    onChange={(e) => patchActive({ backgroundVideoUrl: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  />
                  <label className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-cyan-300 cursor-pointer">
                    <span>{uploading === 'bgVideo' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={(e) => handleMediaUpload(e, 'bgVideo')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-slate-300">App Walkthrough Video (MP4/WebM)</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={active.demoVideoUrl}
                    onChange={(e) => patchActive({ demoVideoUrl: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  />
                  <label className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-cyan-300 cursor-pointer">
                    <span>{uploading === 'demoVideo' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={(e) => handleMediaUpload(e, 'demoVideo')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Screenshots Gallery Manager */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">App Screenshots ({active.screenshots.length})</span>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-cyan-300 cursor-pointer">
                  <Plus className="h-3.5 w-3.5" />
                  <span>{uploading === 'screenshot' ? 'Uploading...' : 'Add Screenshot'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleMediaUpload(e, 'screenshot')}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {active.screenshots.map((shot, idx) => (
                  <div key={`${shot}-${idx}`} className="relative rounded-lg overflow-hidden border border-slate-800 bg-[#050B18]">
                    <img src={shot} alt="" className="h-24 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        patchActive({
                          screenshots: active.screenshots.filter((_, i) => i !== idx),
                        })
                      }
                      className="absolute top-1 right-1 rounded bg-black/75 p-1 text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Shareable Link & Open Graph Social Card Preview */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-cyan-300" />
                <h3 className="font-display text-lg font-bold text-white">Shareable Social Link Preview</h3>
              </div>
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:underline"
              >
                <span>Open Page</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2">
              <span className="flex-1 truncate font-mono-tabular text-xs text-cyan-200">{publicUrl}</span>
              <button
                type="button"
                onClick={copyShareUrl}
                className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-cyan-300 cursor-pointer"
              >
                {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Social Share Title (og:title / twitter:title)</span>
                <input
                  type="text"
                  value={active.socialTitle}
                  onChange={(e) => patchActive({ socialTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Social Share Description</span>
                <textarea
                  rows={2}
                  value={active.socialDescription}
                  onChange={(e) => patchActive({ socialDescription: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                />
              </label>

              <div className="space-y-1">
                <span className="text-xs text-slate-300">Social Preview Thumbnail (og:image)</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={active.socialImageUrl}
                    onChange={(e) => patchActive({ socialImageUrl: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  />
                  <label className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-cyan-300 cursor-pointer">
                    <span>{uploading === 'socialImage' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleMediaUpload(e, 'socialImage')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* WhatsApp / X / Telegram Link Card Mockup */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                WhatsApp / X / Telegram Social Crawler Card
              </span>
              <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#050B18]">
                {(active.socialImageUrl || active.showcaseImageUrl) && (
                  <img
                    src={active.socialImageUrl || active.showcaseImageUrl}
                    alt="OG preview"
                    className="h-44 w-full object-cover"
                  />
                )}
                <div className="p-3.5 space-y-1">
                  <div className="text-[11px] font-mono-tabular uppercase text-cyan-300">
                    {draft.brandName} · /apps/{selectedApp}
                  </div>
                  <div className="text-sm font-bold text-white line-clamp-1">
                    {active.socialTitle || active.title}
                  </div>
                  <div className="text-xs text-slate-400 line-clamp-2">
                    {active.socialDescription || active.description}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#050B18] p-3.5 flex items-start gap-2.5 text-xs text-slate-300">
              <ShieldCheck className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" />
              <span>
                When you click <strong>Publish App &amp; APK Live</strong>, server-rendered Open Graph, Twitter Cards, Canonical URLs, and APK download redirects sync automatically.
              </span>
            </div>
          </div>

          {/* Features & Install Steps Editor */}
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-white">Features & Install Steps</h3>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Key Features (One per line)</span>
              <textarea
                rows={4}
                value={active.features.join('\n')}
                onChange={(e) =>
                  patchActive({
                    features: e.target.value.split('\n').filter((line) => line.trim() !== ''),
                  })
                }
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Android Installation Steps (One per line)</span>
              <textarea
                rows={4}
                value={active.installSteps.join('\n')}
                onChange={(e) =>
                  patchActive({
                    installSteps: e.target.value.split('\n').filter((line) => line.trim() !== ''),
                  })
                }
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>
          </div>

          {/* Animated SVG Banner Preview & Transparent GIF Export */}
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Animated Banner Preview &amp; Transparent GIF Export
                </h3>
                <p className="text-xs text-slate-400">
                  Live HTML/CSS/SVG Gothic banner used on the homepage &amp; app page, with one-click transparent GIF download.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-700 bg-[#050B18] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setBannerPreviewBg('black')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    bannerPreviewBg === 'black' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Black BG
                </button>
                <button
                  type="button"
                  onClick={() => setBannerPreviewBg('transparent')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    bannerPreviewBg === 'transparent' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Transparent
                </button>
              </div>
            </div>

            <div
              className={`flex min-h-[96px] items-center justify-center rounded-xl border border-slate-700/80 p-4 overflow-hidden ${
                bannerPreviewBg === 'black'
                  ? 'bg-black'
                  : 'bg-[linear-gradient(45deg,#1e293b_25%,transparent_25%,transparent_75%,#1e293b_75%,#1e293b),linear-gradient(45deg,#1e293b_25%,#0f172a_25%,#0f172a_75%,#1e293b_75%,#1e293b)] bg-[length:20px_20px] bg-[position:0_0,10px_10px]'
              }`}
            >
              <GothicAnimatedBanner text={bannerPreviewText.trim() || 'Download Android APK'} className="h-14 sm:h-16" />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={bannerPreviewText}
                onChange={(e) => setBannerPreviewText(e.target.value)}
                placeholder="Download Android APK"
                className="flex-1 rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                disabled={exportingGif}
                onClick={handleExportTransparentGif}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{exportingGif ? 'Encoding Transparent GIF...' : 'Download Transparent GIF'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
