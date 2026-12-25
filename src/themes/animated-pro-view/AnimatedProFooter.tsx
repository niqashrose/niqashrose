import { useMemo } from 'react';
import { ArrowUpRight, Mail, MapPin, Sparkles } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { getAllCatalogApps } from '../../utils/appCatalog';
import { SocialBrandSvg, SOCIAL_PLATFORMS, type SocialPlatformKey } from '../../components/SocialBrandIcons';

const FOOTER_SOCIAL_KEYS: SocialPlatformKey[] = [
  'facebook',
  'youtube',
  'instagram',
  'tiktok',
  'telegram',
  'whatsapp',
];

function hasExternalUrl(raw?: string): boolean {
  const val = String(raw || '').trim();
  return /^https?:\/\//i.test(val);
}

export function AnimatedProFooter({ onOpenEnquiry }: { onOpenEnquiry: () => void }) {
  const { config, navigate } = useSite();
  const apps = useMemo(
    () => getAllCatalogApps(config).filter((a) => a.visible),
    [config],
  );

  return (
    <footer
      className="relative border-t border-white/15 bg-black/85 backdrop-blur-xl text-slate-200"
      style={{ fontFamily: '"Montserrat", "Plus Jakarta Sans", sans-serif' }}
    >
      <div className="w-full px-4 sm:px-7 lg:px-10 xl:px-12 pt-10 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:py-16">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="col-span-2 lg:col-span-4 space-y-3.5 sm:space-y-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2.5 cursor-pointer"
            >
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFDE1A] to-[#C8960C] text-black">
                <Sparkles className="h-5 w-5" />
              </span>
              <span className="font-display text-lg sm:text-xl font-extrabold text-white">
                {config.brandName}
              </span>
            </button>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-400 max-w-sm">
              {config.tagline || config.heroSubtitle || config.footer.tagline}
            </p>
            <button
              type="button"
              onClick={onOpenEnquiry}
              className="dr-outline-pill inline-flex min-h-[42px] sm:min-h-[44px] items-center gap-2 px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer"
            >
              <span>Request a Consultation</span>
              <ArrowUpRight className="h-4 w-4 text-[#FFDE1A]" />
            </button>
          </div>

          {/* Quick Links */}
          <div className="col-span-1 lg:col-span-2 space-y-2.5 sm:space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
              Quick Links
            </h3>
            <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
              {[
                { label: 'Home', path: '/' },
                { label: 'Services', path: '/services' },
                { label: 'Web 3.0', path: '/web3' },
                { label: 'Live Market', path: '/market' },
                { label: 'AI Intelligence', path: '/intelligence' },
                { label: 'Videos', path: '/videos' },
                { label: 'About', path: '/about' },
                { label: 'Community', path: '/community' },
                { label: 'Contact', path: '/contact' },
              ].map((l) => (
                <li key={l.path}>
                  <button
                    type="button"
                    onClick={() => navigate(l.path)}
                    className="text-slate-300 hover:text-[#FFDE1A] transition cursor-pointer"
                  >
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Official Apps & Platforms */}
          <div className="col-span-1 lg:col-span-3 space-y-2.5 sm:space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
              Official Apps &amp; Suites
            </h3>
            <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
              {apps.map((entry) => (
                <li key={entry.slug}>
                  <button
                    type="button"
                    onClick={() => navigate(entry.sharePath)}
                    className="text-slate-300 hover:text-[#FFDE1A] transition cursor-pointer text-left"
                  >
                    {entry.title}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/data-view')}
                  className="text-slate-300 hover:text-[#FFDE1A] transition cursor-pointer text-left"
                >
                  Data View Intelligence
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/deepmap')}
                  className="text-slate-300 hover:text-[#FFDE1A] transition cursor-pointer text-left"
                >
                  DeepMap Liquidity
                </button>
              </li>
            </ul>
          </div>

          {/* Real Contact & Socials */}
          <div className="col-span-2 lg:col-span-3 space-y-3.5 sm:space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
              Contact &amp; Channels
            </h3>
            <div className="space-y-2.5 text-sm text-slate-300">
              {config.contact.supportEmail && (
                <a
                  href={`mailto:${config.contact.supportEmail}`}
                  className="flex items-center gap-2.5 hover:text-[#FFDE1A] transition break-all"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#FFDE1A]" />
                  <span>{config.contact.supportEmail}</span>
                </a>
              )}
              {config.contact.businessEmail &&
                config.contact.businessEmail !== config.contact.supportEmail && (
                  <a
                    href={`mailto:${config.contact.businessEmail}`}
                    className="flex items-center gap-2.5 hover:text-[#FFDE1A] transition break-all"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#FFDE1A]" />
                    <span>{config.contact.businessEmail}</span>
                  </a>
                )}
              {config.contact.regionLabel && (
                <div className="flex items-start gap-2.5 text-slate-400">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FFDE1A]" />
                  <span>
                    {config.contact.regionLabel}
                    {config.contact.responseTime ? ` · ${config.contact.responseTime}` : ''}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {FOOTER_SOCIAL_KEYS.map((k) => SOCIAL_PLATFORMS.find((p) => p.key === k))
                .filter((p): p is NonNullable<typeof p> => Boolean(p))
                .map((platform) => {
                  const externalUrl = config.socialLinks[platform.key];
                  const isExternal = hasExternalUrl(externalUrl);
                  if (isExternal) {
                    return (
                      <a
                        key={platform.key}
                        href={externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={platform.name}
                        title={platform.name}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#1E1F22] text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] hover:shadow-[0_0_12px_rgba(255,222,26,0.35)] transition"
                      >
                        <SocialBrandSvg platform={platform.key} className="h-4 w-4" />
                      </a>
                    );
                  }
                  return (
                    <button
                      key={platform.key}
                      type="button"
                      onClick={() => navigate('/community')}
                      aria-label={`${platform.name} community channel`}
                      title={platform.name}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#1E1F22] text-white hover:border-[#FFDE1A] hover:text-[#FFDE1A] hover:shadow-[0_0_12px_rgba(255,222,26,0.35)] transition cursor-pointer"
                    >
                      <SocialBrandSvg platform={platform.key} className="h-4 w-4" />
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {config.brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/legal')}
              className="hover:text-[#FFDE1A] transition cursor-pointer"
            >
              Privacy Policy &amp; Terms
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="hover:text-[#FFDE1A] transition cursor-pointer"
            >
              Support
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
