import { useEffect, useState } from 'react';
import { Check, Copy, Globe, Share2 } from 'lucide-react';
import { SocialBrandSvg, SOCIAL_PLATFORMS, type SocialPlatformKey } from '../SocialBrandIcons';
import type { SocialLinksConfig } from '../../types/cms';
import type { AppCatalogEntry } from '../../utils/appCatalog';

const REQUIRED_SOCIAL_ORDER: SocialPlatformKey[] = [
  'facebook',
  'youtube',
  'instagram',
  'tiktok',
  'telegram',
  'whatsapp',
];

function isValidExternalLink(rawUrl: string | undefined): boolean {
  const value = String(rawUrl || '').trim();
  if (!value) return false;
  return /^https?:\/\//i.test(value) || value.startsWith('https://wa.me/') || value.startsWith('https://t.me/');
}

interface AppShareSectionProps {
  app: AppCatalogEntry;
  shareUrl: string;
  previewImageUrl?: string;
  reducedMotion?: boolean;
  accentColor?: string;
  surfaceBg?: string;
  borderHex?: string;
}

export function AppShareSection({
  app,
  shareUrl,
  accentColor = '#F5D77F',
  surfaceBg = '#0D0B08',
  borderHex = 'rgba(212, 175, 55, 0.20)',
}: AppShareSectionProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [nativeShareSupported, setNativeShareSupported] = useState(false);

  useEffect(() => {
    setNativeShareSupported(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    );
  }, []);

  const shareMessage = `${app.title} — ${app.subtitle || app.shortDescription}`;

  const handleCopyLink = async () => {
    setCopyError(false);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const helper = document.createElement('textarea');
        helper.value = shareUrl;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(helper);
        if (!ok) throw new Error('Copy unavailable');
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopyError(true);
      window.setTimeout(() => setCopyError(false), 3000);
    }
  };

  const handleNativeShare = async () => {
    if (!nativeShareSupported) return;
    try {
      await navigator.share({
        title: app.socialTitle || app.title,
        text: shareMessage,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareMessage}\n${shareUrl}`)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareMessage)}`;

  return (
    <section
      id="share-this-app"
      style={{
        borderColor: borderHex,
        backgroundColor: surfaceBg,
      }}
      className="w-full border-t py-8 sm:py-10"
    >
      <div className="w-full px-4 sm:px-6 lg:mx-auto lg:max-w-[1200px] lg:px-8">
        <div
          style={{ borderColor: borderHex }}
          className="flex flex-col gap-5 rounded-2xl border bg-black/45 p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Left: Compact Share Link */}
          <div className="min-w-0 flex-1 space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Share {app.title}
            </h2>
            <div
              style={{ borderColor: borderHex }}
              className="flex items-center gap-2 rounded-xl border bg-black/60 p-1.5 pl-3"
            >
              <Globe className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
              <span
                data-testid="canonical-share-url"
                className="font-mono-tabular min-w-0 flex-1 truncate text-xs sm:text-sm text-white/90"
                title={shareUrl}
              >
                {shareUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                data-testid="share-copy-link-btn"
                style={{
                  backgroundColor: accentColor,
                }}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold text-[#090704] transition hover:brightness-110 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : copyError ? 'Retry' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Right: Compact Platform Share Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 lg:shrink-0 lg:justify-end">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="share-whatsapp-btn"
              className="inline-flex min-h-[42px] flex-1 sm:flex-initial items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#25D366]/30 bg-[#0C1410] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#E9FBEF] transition hover:border-[#25D366]/70 hover:bg-[#122019] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]"
            >
              <span className="text-[#25D366]">
                <SocialBrandSvg platform="whatsapp" className="h-4 w-4" />
              </span>
              <span>WhatsApp</span>
            </a>

            <a
              href={facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="share-facebook-btn"
              className="inline-flex min-h-[42px] flex-1 sm:flex-initial items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1877F2]/30 bg-[#0B1018] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#E6F0FE] transition hover:border-[#1877F2]/70 hover:bg-[#111A2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
            >
              <span className="text-[#4B9CFF]">
                <SocialBrandSvg platform="facebook" className="h-4 w-4" />
              </span>
              <span>Facebook</span>
            </a>

            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="share-telegram-btn"
              className="inline-flex min-h-[42px] flex-1 sm:flex-initial items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#26A5E4]/30 bg-[#0A1318] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#E6F7FE] transition hover:border-[#26A5E4]/70 hover:bg-[#0F1F29] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#26A5E4]"
            >
              <span className="text-[#38BDF8]">
                <SocialBrandSvg platform="telegram" className="h-4 w-4" />
              </span>
              <span>Telegram</span>
            </a>

            {nativeShareSupported && (
              <button
                type="button"
                onClick={handleNativeShare}
                data-testid="share-native-btn"
                className="inline-flex min-h-[42px] flex-1 sm:flex-initial items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#D4AF37]/35 bg-[#141009] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#F5D77F] transition hover:border-[#F5D77F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D77F]"
              >
                <Share2 className="h-4 w-4" />
                <span>Share</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

interface AppSocialSectionProps {
  socialLinks: SocialLinksConfig;
  reducedMotion?: boolean;
  pageBg?: string;
  surfaceBg?: string;
  borderHex?: string;
}

export function AppSocialSection({
  socialLinks,
  pageBg = '#050507',
  surfaceBg = '#0E0C08',
  borderHex = 'rgba(212, 175, 55, 0.20)',
}: AppSocialSectionProps) {
  const configuredPlatforms = REQUIRED_SOCIAL_ORDER.map((key) =>
    SOCIAL_PLATFORMS.find((p) => p.key === key),
  ).filter(
    (p): p is NonNullable<typeof p> => Boolean(p && isValidExternalLink(socialLinks[p.key])),
  );

  if (configuredPlatforms.length === 0) return null;

  return (
    <section
      aria-label="Official Social Media Channels"
      style={{
        borderColor: borderHex,
        backgroundColor: pageBg,
      }}
      className="w-full border-t py-7 sm:py-9"
    >
      <div className="w-full px-4 sm:px-6 lg:mx-auto lg:max-w-[1200px] lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-white/80">
            Follow Trade With Rose
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            {configuredPlatforms.map((platform) => {
              const url = socialLinks[platform.key];
              return (
                <a
                  key={platform.key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit Trade With Rose on ${platform.name}`}
                  style={{
                    borderColor: borderHex,
                    backgroundColor: surfaceBg,
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold text-white/90 transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br ${platform.badgeGradient} text-white`}
                  >
                    <SocialBrandSvg platform={platform.key} className="h-3.5 w-3.5" />
                  </span>
                  <span>{platform.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
