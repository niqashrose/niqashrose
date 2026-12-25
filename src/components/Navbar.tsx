import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CandlestickChart, ChevronDown, Home, Layers, LogIn, LogOut, Menu, Palette, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useOptionalThemeEngine } from '../context/ThemeProvider';

function NeonRoseIcon({ animOn }: { animOn: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 36 36"
      className="h-7 w-7 shrink-0 drop-shadow-[0_0_10px_rgba(56,189,248,0.65)]"
      animate={animOn ? { rotate: [0, 4, 0, -4, 0], scale: [1, 1.04, 1] } : undefined}
      transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="twrRoseOuter" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="48%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id="twrRoseCore" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="55%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      {/* Glowing crystalline rose petals */}
      <circle cx="18" cy="18" r="16" fill="url(#twrRoseOuter)" fillOpacity="0.12" stroke="url(#twrRoseOuter)" strokeWidth="1.2" />
      <path
        d="M18 6 C22 8.5 26 11.5 25.5 17 C25 22 21.5 25.5 18 27 C14.5 25.5 11 22 10.5 17 C10 11.5 14 8.5 18 6 Z"
        fill="url(#twrRoseOuter)"
        fillOpacity="0.28"
        stroke="url(#twrRoseOuter)"
        strokeWidth="1.5"
      />
      <path
        d="M18 9.5 C21 11.5 23 14.2 22.2 17.5 C21.5 20.6 19.8 22.5 18 23.4 C16.2 22.5 14.5 20.6 13.8 17.5 C13 14.2 15 11.5 18 9.5 Z"
        fill="url(#twrRoseCore)"
        fillOpacity="0.82"
        stroke="#E0F2FE"
        strokeWidth="0.9"
      />
      {/* Stylized stem & leaves */}
      <path d="M18 26.5 L18 31.5" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18 29 C15.2 29 13.4 27.6 13 26 C15 26 17 27.2 18 29 Z" fill="#34D399" />
      <path d="M18 29 C20.8 29 22.6 27.6 23 26 C21 26 19 27.2 18 29 Z" fill="#22D3EE" />
    </motion.svg>
  );
}

export function Navbar() {
  const {
    route,
    navigate,
    config,
    customPages,
    reducedMotion,
    user,
    authReady,
    isAdmin,
    sessionId,
    openAuthModal,
    signOutAdmin,
  } = useSite();
  const [appsOpen, setAppsOpen] = useState(false);
  const [joinUsOpen, setJoinUsOpen] = useState(false);
  const [mobileJoinUsOpen, setMobileJoinUsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const joinUsRef = useRef<HTMLDivElement>(null);
  const themeEngine = useOptionalThemeEngine();
  const isOwner = Boolean(isAdmin && authReady && user && sessionId);

  const animOn = config.designTheme.animations.enabled && !reducedMotion;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAppsOpen(false);
      }
      if (joinUsRef.current && !joinUsRef.current.contains(e.target as Node)) {
        setJoinUsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAppsOpen(false);
        setJoinUsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const go = (to: string) => {
    setAppsOpen(false);
    setJoinUsOpen(false);
    setMobileJoinUsOpen(false);
    setMobileOpen(false);
    navigate(to);
  };

  const visibleNavItems = config.navigation.items.filter((item) => item.visible);
  const publishedCustomPages = customPages.filter((p) => p.isPublished);
  const appsActive =
    route.startsWith('/apps') || route === '/academy' || route.startsWith('/p/');

  const primaryLeftItems = visibleNavItems.filter(
    (item) =>
      item.id === 'home' ||
      item.path === '/' ||
      item.id === 'deepmap' ||
      item.path === '/deepmap' ||
      item.id === 'data-view' ||
      item.path === '/data-view',
  );

  const liveMarketItem = visibleNavItems.find(
    (item) => item.id === 'live-market' || item.path === '/market',
  );

  const secondaryRightItems = visibleNavItems.filter(
    (item) =>
      item.id !== 'home' &&
      item.path !== '/' &&
      item.id !== 'deepmap' &&
      item.path !== '/deepmap' &&
      item.id !== 'data-view' &&
      item.path !== '/data-view' &&
      item.id !== 'live-market' &&
      item.path !== '/market',
  );

  const liveMarketActive = route === '/market' || route.startsWith('/market/');

  return (
    <header className="sticky top-0 z-[210] lm-nav-bar-3d border-b border-cyan-400/30 md:h-16 md:flex md:flex-col md:justify-between">
      {/* Glowing multicolor top energy line */}
      <div
        className="h-[2.5px] w-full opacity-95 shrink-0"
        style={{
          background:
            'linear-gradient(90deg, #040B1E 0%, #3B82F6 20%, #22D3EE 45%, #EC4899 68%, #FACC15 84%, #040B1E 100%)',
        }}
      />

      <div className="flex flex-1 w-full items-center justify-between gap-1 sm:gap-2 xl:gap-5 px-1.5 py-1.5 sm:px-3 md:py-0 lg:px-6">
        {/* Zone 1: Glowing Stylized Rose Logo + Chunky 3D Brand Title */}
        <button
          type="button"
          onClick={() => go('/')}
          className="group flex items-center gap-1.5 sm:gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl px-0.5 sm:px-1 py-0.5"
        >
          {config.logoUrl ? (
            <img
              src={config.logoUrl}
              alt={config.brandName}
              referrerPolicy="no-referrer"
              className="h-6 w-6 lg:h-7 lg:w-7 rounded-lg object-cover ring-1 ring-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
            />
          ) : (
            <NeonRoseIcon animOn={animOn} />
          )}
          <span className="lm-3d-nav-brand text-xs sm:text-base lg:text-lg xl:text-[1.18rem] uppercase tracking-[0.04em] transition-transform duration-200 group-hover:scale-[1.03]">
            {config.brandName}
          </span>
        </button>

        {/* Zone 2: Outclass 3D Rounded Glass Pill Navigation Tabs */}
        <nav
          className="hidden lg:flex items-center gap-1.5 xl:gap-2 min-w-0"
          aria-label="Primary Navigation"
        >
          {primaryLeftItems.map((item) => {
            const isHome = item.id === 'home' || item.path === '/';
            const isDeepMap = item.id === 'deepmap' || item.path === '/deepmap';
            const isDataView = item.id === 'data-view' || item.path === '/data-view';
            const active = route === item.path;

            let pillStyle =
              'border-cyan-400/35 bg-gradient-to-b from-[#0E2448]/80 to-[#06122B]/90 text-cyan-100 hover:border-cyan-300/75 hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]';
            if (isHome) {
              pillStyle = active
                ? 'border-violet-300/80 bg-gradient-to-r from-blue-600/55 via-indigo-600/50 to-purple-600/55 text-white shadow-[0_0_18px_-4px_rgba(139,92,246,0.7),inset_0_1px_0_rgba(255,255,255,0.35)]'
                : 'border-indigo-400/45 bg-gradient-to-r from-blue-950/75 via-indigo-950/75 to-purple-950/75 text-sky-100 hover:border-violet-300/70 hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]';
            } else if (isDeepMap) {
              pillStyle = active
                ? 'border-amber-300/85 bg-gradient-to-b from-amber-500/35 to-amber-900/55 text-amber-100 shadow-[0_0_18px_-4px_rgba(250,204,21,0.65),inset_0_1px_0_rgba(255,255,255,0.35)]'
                : 'border-amber-400/45 bg-gradient-to-b from-amber-500/15 to-[#0D162E]/90 text-amber-200 hover:border-amber-300/80 hover:text-amber-100 shadow-[inset_0_1px_0_rgba(253,224,71,0.22)]';
            } else if (isDataView) {
              pillStyle = active
                ? 'border-cyan-300/85 bg-gradient-to-b from-cyan-500/35 to-blue-900/60 text-white shadow-[0_0_18px_-4px_rgba(34,211,238,0.65),inset_0_1px_0_rgba(255,255,255,0.35)]'
                : 'border-cyan-400/45 bg-gradient-to-b from-cyan-500/15 to-[#071530]/90 text-cyan-100 hover:border-cyan-300/80 hover:text-white shadow-[inset_0_1px_0_rgba(103,232,249,0.22)]';
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.path)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 xl:px-3.5 py-1.5 text-[12.5px] xl:text-[13.5px] font-bold tracking-wide whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${pillStyle}`}
              >
                {isHome && <Home className="h-3.5 w-3.5 text-sky-300 shrink-0" aria-hidden="true" />}
                {isDeepMap && <Layers className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />}
                {isDataView && (
                  <CandlestickChart className="h-3.5 w-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* Our Apps Dropdown Pill */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setAppsOpen((v) => !v)}
              aria-expanded={appsOpen}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 xl:px-3.5 py-1.5 text-[12.5px] xl:text-[13.5px] font-bold tracking-wide whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                appsActive || appsOpen
                  ? 'border-cyan-300/75 bg-gradient-to-b from-slate-700/75 to-slate-900/90 text-white shadow-[0_0_16px_-4px_rgba(56,189,248,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]'
                  : 'border-slate-500/45 bg-gradient-to-b from-slate-800/65 to-[#081228]/90 text-slate-100 hover:border-cyan-300/60 hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
              }`}
            >
              <span>Our Apps</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  appsOpen ? 'rotate-180 text-cyan-300' : 'text-slate-300'
                }`}
              />
            </button>

            <AnimatePresence>
              {appsOpen && (
                <motion.div
                  initial={animOn ? { opacity: 0, y: 8, scale: 0.98 } : false}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={animOn ? { opacity: 0, y: 6, scale: 0.98 } : undefined}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-0 top-full mt-3 w-72 overflow-hidden rounded-2xl border border-cyan-400/40 bg-[#061028]/96 p-2 shadow-[0_22px_50px_-10px_rgba(0,0,0,0.9),0_0_25px_-6px_rgba(34,211,238,0.35)] backdrop-blur-xl"
                >
                  {config.publishSettings.showSignalsApp && (
                    <button
                      type="button"
                      onClick={() => go('/apps/signals')}
                      className="block w-full rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-blue-600/25 cursor-pointer"
                    >
                      <div className="text-base font-bold text-white">Signals App</div>
                      <div className="text-xs text-sky-300/90">
                        Electric Blue · Real-time setups & risk levels
                      </div>
                    </button>
                  )}
                  {config.publishSettings.showTradingBot && (
                    <button
                      type="button"
                      onClick={() => go('/apps/trading-bot')}
                      className="block w-full rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-cyan-500/20 cursor-pointer"
                    >
                      <div className="text-base font-bold text-white">Trading Bot</div>
                      <div className="text-xs text-cyan-300/90">
                        Neon Cyan · Rule-based execution architecture
                      </div>
                    </button>
                  )}
                  {config.publishSettings.showAcademy && (
                    <button
                      type="button"
                      onClick={() => go('/apps/academy')}
                      className="block w-full rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-violet-500/20 cursor-pointer"
                    >
                      <div className="text-base font-bold text-white">Academy App</div>
                      <div className="text-xs text-violet-300/90">
                        Deep Navy · Market structure &amp; FVG courses
                      </div>
                    </button>
                  )}
                  {config.publishSettings.showRoseAiStudio !== false && (
                    <button
                      type="button"
                      onClick={() => go('/apps/rose-ai-studio')}
                      className="block w-full rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-rose-500/20 cursor-pointer"
                    >
                      <div className="text-base font-bold text-white">Rose AI Studio</div>
                      <div className="text-xs text-rose-300/90">
                        Rose Magenta · AI video, voice &amp; model creation
                      </div>
                    </button>
                  )}
                  {config.publishSettings.showRoseAiBusiness !== false && (
                    <button
                      type="button"
                      onClick={() => go('/apps/rose-ai-business')}
                      className="block w-full rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <div className="text-base font-bold text-white">Rose AI Business Manager</div>
                      <div className="text-xs text-emerald-300/90">
                        Emerald Teal · Omnichannel AI inbox &amp; analytics
                      </div>
                    </button>
                  )}
                  {publishedCustomPages.length > 0 && (
                    <div className="mt-1.5 border-t border-slate-800 pt-1.5">
                      {publishedCustomPages.slice(0, 6).map((cp) => (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => go(`/p/${cp.slug}`)}
                          className="block w-full rounded-xl px-3.5 py-2 text-left text-sm font-semibold text-cyan-200 hover:bg-slate-800/75 cursor-pointer"
                        >
                          {cp.title}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Pulsing Neon Hero Pill for Live Market */}
          {liveMarketItem && (
            <button
              type="button"
              onClick={() => go(liveMarketItem.path)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 xl:px-4 py-1.5 text-[12.5px] xl:text-[13.5px] font-extrabold tracking-wide whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                liveMarketActive
                  ? `${animOn ? 'lm-nav-pulse-pill' : ''} border-cyan-300 bg-gradient-to-r from-cyan-500/35 via-blue-600/35 to-fuchsia-500/35 text-white`
                  : 'border-cyan-400/55 bg-gradient-to-r from-cyan-500/18 via-blue-600/20 to-fuchsia-500/18 text-cyan-100 hover:border-cyan-300 hover:text-white shadow-[0_0_16px_-4px_rgba(34,211,238,0.5)]'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span>{liveMarketItem.label}</span>
            </button>
          )}

          {/* Secondary Links in Sleek 3D Glass Capsule */}
          {secondaryRightItems.length > 0 && (
            <div className="flex items-center gap-0.5 rounded-full border border-slate-500/35 bg-gradient-to-b from-slate-800/55 to-[#060E23]/90 p-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              {secondaryRightItems.map((item) => {
                const active = route === item.path;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.path)}
                    className={`rounded-full px-2.5 xl:px-3 py-1 text-[12.5px] xl:text-[13.5px] font-bold tracking-wide whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      active
                        ? 'bg-gradient-to-r from-cyan-500/30 to-blue-600/35 text-cyan-100 shadow-[0_0_12px_-3px_rgba(56,189,248,0.6),inset_0_1px_0_rgba(255,255,255,0.28)]'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Zone 3: Owner-Only Panel & Theme Control + Signed-In Profile Avatar Dropdown or Join Us */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isOwner && (
            <button
              type="button"
              data-testid="owner-panel-trigger"
              onClick={() => {
                setAppsOpen(false);
                setJoinUsOpen(false);
                go('/owner-admin');
              }}
              aria-label="Open Owner Panel"
              title="Owner Panel — Full Website Management"
              className="group relative inline-flex h-7 w-7 sm:h-9 sm:w-9 xl:w-auto xl:px-3 items-center justify-center gap-1.5 rounded-full border border-amber-400/55 bg-gradient-to-br from-amber-500/20 via-[#0d1836]/95 to-amber-900/30 text-amber-200 shadow-[0_0_18px_-5px_rgba(250,204,21,0.55),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-300" aria-hidden="true" />
              <span className="hidden xl:inline text-[12px] font-bold tracking-wide whitespace-nowrap">
                Owner Panel
              </span>
            </button>
          )}
          {isOwner && themeEngine && (
            <button
              type="button"
              data-testid="theme-studio-trigger"
              onClick={() => {
                setAppsOpen(false);
                setJoinUsOpen(false);
                themeEngine.openStudio('themes');
              }}
              aria-label="Open Owner Theme Control"
              title="Owner Theme Control — Publish Global Website Theme"
              className="group relative inline-flex h-7 w-7 sm:h-9 sm:w-9 xl:w-auto xl:px-3 items-center justify-center gap-1.5 rounded-full border border-cyan-400/45 bg-gradient-to-br from-[#0e2046]/90 via-[#0b1633]/95 to-[#1a1040]/90 text-cyan-200 shadow-[0_0_18px_-5px_rgba(34,211,238,0.55),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300 hover:text-white hover:shadow-[0_0_24px_-3px_rgba(34,211,238,0.85)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <Palette
                className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-cyan-300 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110 group-hover:text-amber-300"
                aria-hidden="true"
              />
              <span className="hidden xl:inline text-[12px] font-bold tracking-wide whitespace-nowrap">
                Theme
              </span>
            </button>
          )}
          {authReady && user && sessionId ? (
            <div className="relative shrink-0" ref={dropdownRef}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setAppsOpen((v) => !v);
                }}
                aria-expanded={appsOpen}
                aria-haspopup="menu"
                aria-label="User Profile Menu"
                className="group inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-[#071530]/95 p-1 transition-all duration-200 hover:border-cyan-300 cursor-pointer shadow-[0_0_15px_-4px_rgba(34,211,238,0.4)]"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.email || 'User profile'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 sm:h-8 sm:w-8 rounded-full object-cover ring-2 ring-cyan-400/70"
                  />
                ) : (
                  <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 font-extrabold text-white text-xs ring-2 ring-cyan-400/70">
                    {(user.email?.[0] || 'U').toUpperCase()}
                  </span>
                )}
                <ChevronDown className="h-3 w-3 text-cyan-300 transition-transform duration-200 ml-0.5" />
              </button>

              <AnimatePresence>
                {appsOpen && (
                  <motion.div
                    role="menu"
                    aria-label="User Profile Details"
                    onClick={(e) => e.stopPropagation()}
                    initial={animOn ? { opacity: 0, y: 8, scale: 0.96 } : false}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={animOn ? { opacity: 0, y: 6, scale: 0.96 } : undefined}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-full mt-2.5 w-64 overflow-hidden rounded-2xl border border-cyan-400/45 bg-[#061028]/98 p-3 shadow-[0_22px_50px_-10px_rgba(0,0,0,0.92),0_0_26px_-6px_rgba(34,211,238,0.4)] backdrop-blur-xl z-[300] space-y-3"
                  >
                    <div className="border-b border-white/10 pb-2.5">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Signed In Account
                      </p>
                      <p className="mt-1 text-xs font-bold text-white truncate" title={user.email || ''}>
                        {user.email}
                      </p>
                      <span className="mt-1.5 inline-block rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-400/30">
                        {themeEngine?.isAdmin ? 'Owner / Admin' : 'Verified Member'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => go('/owner-admin')}
                          className="flex items-center gap-2.5 w-full rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/25 hover:text-white transition-colors cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                          <span>Owner Panel</span>
                        </button>
                      )}
                      {isOwner && themeEngine && (
                        <button
                          type="button"
                          onClick={() => {
                            setAppsOpen(false);
                            themeEngine.openStudio('themes');
                          }}
                          className="flex items-center gap-2.5 w-full rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/25 hover:text-white transition-colors cursor-pointer"
                        >
                          <Palette className="h-3.5 w-3.5 text-cyan-300" />
                          <span>Owner Theme Control</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAppsOpen(false);
                          void signOutAdmin();
                        }}
                        className="flex items-center gap-2.5 w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5 text-rose-300" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="relative shrink-0" ref={joinUsRef}>
              <button
                type="button"
                onClick={() => {
                  setAppsOpen(false);
                  setJoinUsOpen((v) => !v);
                }}
                aria-expanded={joinUsOpen}
                aria-haspopup="menu"
                className="inline-flex items-center justify-center gap-1 lg:gap-1.5 rounded-full border border-cyan-200/70 bg-gradient-to-b from-cyan-300 via-sky-400 to-blue-600 px-2 sm:px-3.5 xl:px-5 py-1 text-[11px] sm:text-xs lg:px-4 lg:py-1.5 lg:text-[13px] xl:text-sm font-extrabold tracking-wide text-slate-950 shadow-[0_0_22px_-2px_rgba(34,211,238,0.75),inset_0_1.5px_0_rgba(255,255,255,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <span>Join Us</span>
                <ChevronDown
                  className={`h-3 w-3 lg:h-3.5 lg:w-3.5 text-slate-950 transition-transform duration-200 ${
                    joinUsOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {joinUsOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Join Us options"
                    initial={animOn ? { opacity: 0, y: 8, scale: 0.96 } : false}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={animOn ? { opacity: 0, y: 6, scale: 0.96 } : undefined}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-full mt-3 w-56 overflow-hidden rounded-2xl border border-cyan-400/45 bg-[#061028]/96 p-2 shadow-[0_22px_50px_-10px_rgba(0,0,0,0.92),0_0_26px_-6px_rgba(34,211,238,0.4)] backdrop-blur-xl z-50"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setJoinUsOpen(false);
                        openAuthModal('login');
                      }}
                      className="flex items-center gap-3 w-full rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-cyan-500/20 cursor-pointer group"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/15 text-cyan-300 group-hover:border-cyan-300 group-hover:text-white transition-colors">
                        <LogIn className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="text-sm font-extrabold text-white">Login</div>
                        <div className="text-[11px] text-cyan-200/80">Sign in to your account</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setJoinUsOpen(false);
                        openAuthModal('signup');
                      }}
                      className="mt-1 flex items-center gap-3 w-full rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-indigo-500/25 cursor-pointer group"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-400/45 bg-indigo-500/20 text-indigo-300 group-hover:border-indigo-300 group-hover:text-white transition-colors">
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="text-sm font-extrabold text-white">Sign Up</div>
                        <div className="text-[11px] text-indigo-200/80">Create a new account</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-cyan-400/40 bg-[#081430] text-cyan-100 hover:border-cyan-300 hover:text-white lg:hidden cursor-pointer shadow-[0_0_14px_-4px_rgba(34,211,238,0.45)]"
          >
            {mobileOpen ? <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Menu className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={animOn ? { opacity: 0, height: 0 } : false}
            animate={{ opacity: 1, height: 'auto' }}
            exit={animOn ? { opacity: 0, height: 0 } : undefined}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-cyan-400/25 bg-[#040B1E]/98 px-3 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:px-4 sm:py-3 lg:hidden backdrop-blur-xl"
          >
            <div className="grid gap-1">
              {[
                ...visibleNavItems.map((i) => ({ id: i.id, label: i.label, to: i.path })),
                { id: 'apps-signals', label: 'Signals App', to: '/apps/signals' },
                { id: 'apps-bot', label: 'Trading Bot', to: '/apps/trading-bot' },
                { id: 'apps-academy', label: 'Academy App', to: '/apps/academy' },
                ...(config.publishSettings.showRoseAiStudio !== false
                  ? [{ id: 'apps-rose-ai-studio', label: 'Rose AI Studio', to: '/apps/rose-ai-studio' }]
                  : []),
                ...(config.publishSettings.showRoseAiBusiness !== false
                  ? [{ id: 'apps-rose-ai-business', label: 'Rose AI Business Manager', to: '/apps/rose-ai-business' }]
                  : []),
                ...publishedCustomPages.map((p) => ({
                  id: `custom-${p.id}`,
                  label: p.title,
                  to: `/p/${p.slug}`,
                })),
                { id: 'contact', label: 'Contact', to: '/contact' },
              ].map((item, idx) => {
                const isHome = item.id === 'home' || item.to === '/';
                const isDeepMap = item.id === 'deepmap' || item.to === '/deepmap';
                const isDataView = item.id === 'data-view' || item.to === '/data-view';
                const isLiveMkt = item.id === 'live-market' || item.to === '/market';
                return (
                  <button
                    key={`${item.to}-${idx}`}
                    type="button"
                    onClick={() => go(item.to)}
                    className={`flex items-center gap-2 w-full rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      route === item.to || (isLiveMkt && liveMarketActive)
                        ? 'border border-cyan-400/60 bg-gradient-to-r from-cyan-500/25 via-blue-600/20 to-fuchsia-500/20 text-white shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)]'
                        : isDeepMap
                          ? 'border border-amber-400/35 bg-[#0A162F] text-amber-200 hover:bg-[#122244]'
                          : isDataView
                            ? 'border border-cyan-500/30 bg-[#07132B] text-cyan-200 hover:bg-[#0C1D3F]'
                            : 'text-slate-200 hover:bg-slate-900/90'
                    }`}
                  >
                    {isHome && <Home className="h-3.5 w-3.5 text-sky-300 shrink-0" aria-hidden="true" />}
                    {isDeepMap && <Layers className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />}
                    {isDataView && (
                      <CandlestickChart className="h-3.5 w-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="mt-2 border-t border-slate-800 pt-2.5 flex flex-col gap-2">
                {isOwner && (
                  <button
                    type="button"
                    data-testid="mobile-owner-panel-trigger"
                    onClick={() => go('/owner-admin')}
                    className="flex items-center justify-center gap-2 w-full rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-amber-600/15 to-amber-500/20 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-amber-100 hover:border-amber-300 hover:text-white cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4 text-amber-300" />
                    <span>Owner Panel</span>
                  </button>
                )}
                {isOwner && themeEngine && (
                  <button
                    type="button"
                    data-testid="mobile-theme-studio-trigger"
                    onClick={() => {
                      setMobileOpen(false);
                      themeEngine.openStudio('themes');
                    }}
                    className="flex items-center justify-center gap-2 w-full rounded-xl border border-cyan-400/45 bg-gradient-to-r from-blue-600/25 via-cyan-500/20 to-violet-600/25 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-cyan-100 hover:border-cyan-300 hover:text-white cursor-pointer"
                  >
                    <Palette className="h-4 w-4 text-cyan-300" />
                    <span>Owner Theme Control</span>
                  </button>
                )}
                {authReady && user && sessionId ? (
                  <>
                    <div className="px-2 text-xs text-cyan-300 truncate">
                      Signed in: {user.email}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        void signOutAdmin();
                      }}
                      className="flex items-center justify-center gap-2 w-full rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-sm font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setMobileJoinUsOpen((v) => !v)}
                      aria-expanded={mobileJoinUsOpen}
                      className="flex items-center justify-center gap-2 w-full rounded-xl border border-cyan-200/70 bg-gradient-to-b from-cyan-300 via-sky-400 to-blue-600 px-4 py-2.5 text-sm font-extrabold tracking-wide text-slate-950 shadow-[0_0_18px_-4px_rgba(34,211,238,0.65)] cursor-pointer"
                    >
                      <span>Join Us</span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-950 transition-transform duration-200 ${
                          mobileJoinUsOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {mobileJoinUsOpen && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileJoinUsOpen(false);
                            setMobileOpen(false);
                            openAuthModal('login');
                          }}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-cyan-400/45 bg-[#071530] px-3 py-2.5 text-sm font-bold text-cyan-100 cursor-pointer"
                        >
                          <LogIn className="h-4 w-4 text-cyan-300" />
                          <span>Login</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileJoinUsOpen(false);
                            setMobileOpen(false);
                            openAuthModal('signup');
                          }}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/45 bg-indigo-500/20 px-3 py-2.5 text-sm font-bold text-indigo-100 cursor-pointer"
                        >
                          <UserPlus className="h-4 w-4 text-indigo-300" />
                          <span>Sign Up</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
