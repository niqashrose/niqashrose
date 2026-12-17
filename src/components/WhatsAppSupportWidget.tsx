import { useMemo } from 'react';
import { motion } from 'motion/react';
import { useSite } from '../context/SiteContext';
import { DEFAULT_WHATSAPP_SUPPORT } from '../types/cms';
import { validateAndBuildWhatsApp } from '../lib/whatsapp';

function OfficialWhatsAppLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16 3C8.82 3 3 8.82 3 16c0 2.48.7 4.89 2.02 6.98L3.46 28.6l5.78-1.52A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3Zm0 23.62c-2.16 0-4.28-.58-6.13-1.68l-.44-.26-3.43.9.92-3.34-.29-.46A10.58 10.58 0 0 1 5.38 16C5.38 10.14 10.14 5.38 16 5.38S26.62 10.14 26.62 16 21.86 26.62 16 26.62Z"
        fill="#FFFFFF"
      />
      <path
        d="M21.84 18.7c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.89-1.78-2.21-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.99-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.14 3.09 1.3 3.3.16.21 2.25 3.44 5.45 4.82.76.33 1.35.53 1.82.67.76.24 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function WhatsAppSupportWidget() {
  const { route, config, isAdmin, isChartFullscreen, reducedMotion } = useSite();

  const isOwnerRoute = route === '/owner-admin' || route === '/admin';
  const publicVisible =
    !isOwnerRoute && !isChartFullscreen && (config.publishSettings.sitePublished || isAdmin);

  const whatsappCfg = useMemo(
    () => ({
      ...DEFAULT_WHATSAPP_SUPPORT,
      ...(config.whatsappSupport || {}),
    }),
    [config.whatsappSupport],
  );

  const validation = useMemo(() => validateAndBuildWhatsApp(whatsappCfg), [whatsappCfg]);
  const animOn = !reducedMotion && config.designTheme.animations.enabled;

  if (!publicVisible || !whatsappCfg.enabled || !validation.valid || !validation.clickToChatUrl) {
    return null;
  }

  return (
    <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] right-[calc(1rem+env(safe-area-inset-right,0px))] sm:bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] sm:right-[calc(1.5rem+env(safe-area-inset-right,0px))] z-[238] pointer-events-none">
      <motion.a
        href={validation.clickToChatUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Support — Start conversation"
        title="WhatsApp Support"
        initial={animOn ? { opacity: 0, scale: 0.9, y: 10 } : false}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        whileHover={animOn ? { scale: 1.06, y: -2 } : undefined}
        whileTap={animOn ? { scale: 0.96 } : undefined}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-auto group relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#4ADE80]/60 bg-gradient-to-br from-[#25D366] via-[#20BD5A] to-[#128C7E] text-white shadow-[0_14px_34px_-6px_rgba(37,211,102,0.55),0_0_20px_-6px_rgba(18,140,126,0.65)] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ADE80]"
      >
        {/* Subtle WhatsApp Pulse Ring */}
        {animOn && (
          <span
            className="pointer-events-none absolute inset-0 rounded-2xl border border-[#25D366]/70 animate-ping opacity-30"
            style={{ animationDuration: '2.8s' }}
            aria-hidden="true"
          />
        )}

        <OfficialWhatsAppLogo className="relative h-7 w-7 transition-transform duration-200 group-hover:scale-105" />

        {/* Subtle Desktop Hover Label */}
        <span
          className="pointer-events-none hidden sm:inline-flex items-center rounded-xl border border-[#25D366]/45 bg-[#051412]/95 px-2.5 py-1 text-xs font-semibold text-[#86EFAC] shadow-lg backdrop-blur-md opacity-0 translate-x-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 absolute right-[calc(100%+0.65rem)] whitespace-nowrap"
          aria-hidden="true"
        >
          WhatsApp Support
        </span>
      </motion.a>
    </div>
  );
}
