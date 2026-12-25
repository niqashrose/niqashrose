import { useMemo, useRef, useState, useEffect } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { getAllCatalogApps } from '../../utils/appCatalog';

interface AnimatedProNavbarProps {
  onOpenEnquiry: () => void;
}

export function AnimatedProNavbar({ onOpenEnquiry }: AnimatedProNavbarProps) {
  const {
    route,
    config,
    user,
    sessionId,
    isAdmin,
    navigate,
    openAuthModal,
    signOutAdmin,
  } = useSite();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const appsMenuRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const apps = useMemo(
    () => getAllCatalogApps(config).filter((a) => a.visible),
    [config],
  );
  const hasSession = Boolean(user && sessionId);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (appsMenuRef.current && !appsMenuRef.current.contains(e.target as Node)) {
        setAppsOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAppsOpen(false);
    setAccountOpen(false);
  }, [route]);

  const go = (path: string) => {
    setMobileOpen(false);
    setAppsOpen(false);
    navigate(path);
  };

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Services', path: '/services' },
    { label: 'Web 3.0', path: '/web3' },
    { label: 'Data View', path: '/data-view' },
    { label: 'DeepMap', path: '/deepmap' },
    { label: 'Live Market', path: '/market' },
    { label: 'AI Intelligence', path: '/intelligence' },
    { label: 'Videos', path: '/videos' },
    { label: 'Contact', path: '/contact' },
  ];

  return (
    <header
      className={`sticky top-0 z-[210] w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/12 bg-black/92 backdrop-blur-2xl shadow-[0_12px_40px_-14px_rgba(0,0,0,0.95)]'
          : 'border-b border-white/10 bg-black/70 backdrop-blur-md'
      }`}
      style={{ fontFamily: '"Montserrat", "Plus Jakarta Sans", sans-serif' }}
    >
      <div className="flex h-14 sm:h-[72px] w-full items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 lg:px-6 xl:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => go('/')}
          className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDE1A] rounded-lg"
        >
          <span className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFDE1A] via-[#F5C518] to-[#B8860B] text-black shadow-[0_0_24px_-4px_rgba(255,222,26,0.65)]">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <span className="font-display text-sm sm:text-base xl:text-lg font-extrabold tracking-tight text-white">
            {config.brandName}
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation + Ecosystem Dropdown */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-4 2xl:gap-5" aria-label="Main navigation">
          {navLinks.map((item) => {
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                className={`relative whitespace-nowrap shrink-0 text-[13px] 2xl:text-sm font-semibold transition-colors cursor-pointer py-1 ${
                  active ? 'text-[#FFDE1A]' : 'text-slate-200 hover:text-[#FFDE1A]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#FFDE1A]" />
                )}
              </button>
            );
          })}

          {/* Apps & Ecosystem Dropdown */}
          <div className="relative" ref={appsMenuRef}>
            <button
              type="button"
              onClick={() => setAppsOpen((v) => !v)}
              aria-expanded={appsOpen}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[13px] 2xl:text-sm font-semibold transition-colors cursor-pointer py-1 ${
                route.startsWith('/app') || route === '/academy'
                  ? 'text-[#FFDE1A]'
                  : 'text-slate-200 hover:text-[#FFDE1A]'
              }`}
            >
              <span>Apps</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  appsOpen ? 'rotate-180 text-[#FFDE1A]' : ''
                }`}
              />
            </button>

            {appsOpen && (
              <div className="absolute right-0 top-[calc(100%+12px)] w-80 rounded-2xl border border-white/15 bg-[#080808]/98 p-2.5 shadow-[0_24px_70px_-18px_rgba(0,0,0,0.98)] backdrop-blur-2xl">
                <div className="space-y-1">
                  {apps.map((entry) => (
                    <button
                      key={entry.slug}
                      type="button"
                      onClick={() => go(entry.sharePath)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition hover:bg-white/8 cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white group-hover:text-[#FFDE1A] truncate">
                          {entry.title}
                        </div>
                        <div className="text-xs text-slate-400 truncate">{entry.category}</div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-[#FFDE1A]" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Primary Gold Action + Member/Admin Control */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {hasSession ? (
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 text-xs sm:text-sm font-semibold text-white hover:border-[#FFDE1A]/60 cursor-pointer whitespace-nowrap"
              >
                <UserIcon className="h-4 w-4 text-[#FFDE1A]" />
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {user?.displayName || user?.email?.split('@')[0] || 'Account'}
                </span>
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-[calc(100%+10px)] w-60 rounded-2xl border border-white/15 bg-[#080808]/98 p-2 shadow-2xl backdrop-blur-xl space-y-1">
                  <button
                    type="button"
                    onClick={() => go('/account')}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/8 hover:text-[#FFDE1A] cursor-pointer"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#FFDE1A]" />
                    <span>My Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => go('/settings')}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/8 hover:text-[#FFDE1A] cursor-pointer"
                  >
                    <Settings className="h-4 w-4 text-[#FFDE1A]" />
                    <span>Profile &amp; Settings</span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => go('/owner-admin')}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-[#FFDE1A] hover:bg-white/8 cursor-pointer"
                    >
                      <Shield className="h-4 w-4" />
                      <span>Owner Panel</span>
                    </button>
                  )}
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      void signOutAdmin();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="hidden sm:inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-xs sm:text-sm font-semibold text-white hover:border-[#FFDE1A]/60 hover:text-[#FFDE1A] transition cursor-pointer whitespace-nowrap"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={onOpenEnquiry}
            data-testid="pro-nav-cta-btn"
            className="inline-flex h-9 sm:h-10 items-center justify-center gap-1.5 rounded-full border border-[#FFDF22] bg-black/85 px-3 sm:px-6 text-[11px] sm:text-sm font-bold uppercase tracking-wider text-white shadow-[0_0_12px_rgba(255,222,26,0.28)] transition hover:bg-[#FFDE1A] hover:text-black hover:shadow-[0_0_20px_rgba(255,222,26,0.55)] active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <span>Let&apos;s Talk</span>
            <ArrowUpRight className="h-4 w-4 hidden sm:inline" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex lg:hidden h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:border-[#FFDE1A]/60 cursor-pointer shrink-0"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          data-testid="mobile-nav-drawer"
          className="lg:hidden max-h-[calc(100svh-3.5rem)] overflow-y-auto overscroll-contain border-t border-white/10 bg-[#050505]/98 px-3 py-3.5 backdrop-blur-2xl space-y-3.5"
        >
          <div className="space-y-1.5">
            <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Navigate Sections
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {navLinks.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => go(item.path)}
                  className={`flex min-h-[42px] w-full items-center justify-between rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold cursor-pointer transition ${
                    route === item.path
                      ? 'border-[#FFDE1A]/55 bg-[#FFDE1A]/15 text-[#FFDE1A]'
                      : 'border-white/10 bg-white/[0.03] text-slate-100 hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-3 space-y-2">
            <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-[#FFDE1A]">
              Official Apps &amp; Platforms
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {apps.map((entry) => (
                <button
                  key={entry.slug}
                  type="button"
                  onClick={() => go(entry.sharePath)}
                  className={`flex min-h-[42px] items-center justify-between rounded-xl border px-3 py-2 text-left text-xs sm:text-sm font-semibold cursor-pointer transition ${
                    route === entry.sharePath
                      ? 'border-[#FFDE1A]/60 bg-[#FFDE1A]/12 text-[#FFDE1A]'
                      : 'border-white/10 bg-white/[0.03] text-white hover:border-[#FFDE1A]/40'
                  }`}
                >
                  <span className="truncate">{entry.title}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#FFDE1A]" />
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
            {hasSession && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => go('/account')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#FFDE1A]" />
                  <span>My Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => go('/settings')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5 text-[#FFDE1A]" />
                  <span>Settings</span>
                </button>
              </div>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => go('/owner-admin')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FFDE1A]/45 bg-[#FFDE1A]/10 py-2.5 text-sm font-bold text-[#FFDE1A] cursor-pointer"
              >
                <Shield className="h-4 w-4" />
                <span>Open Owner Panel</span>
              </button>
            )}
            {!hasSession ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal('login');
                  }}
                  className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal('signup');
                  }}
                  className="w-full rounded-xl bg-[#FFDE1A] py-2.5 text-sm font-extrabold text-black cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOutAdmin();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-950/35 py-2.5 text-xs font-bold text-rose-200 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
