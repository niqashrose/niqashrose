import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Brain,
  CandlestickChart,
  CheckCircle2,
  Clock,
  Layers,
  LogOut,
  Mail,
  RefreshCw,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User as UserIcon,
  Video,
  Wallet,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useOptionalWebsiteTheme } from '../context/WebsiteThemeContext';
import { getStoredSessionId } from '../lib/sessionAuth';
import { dataPlatformApiUrl } from '../data-platform/apiClient';
import { AuthCard } from '../components/AuthModal';
import { TradeWithRoseLoader } from '../components/TradeWithRoseLoader';
import { ScrollReveal, TiltGlassCard } from '../themes/animated-pro-view/ProMotionPrimitives';
import type { MemberPremiumStatusResponse } from '../types/ownerPanel';

type AccountTab = 'overview' | 'access' | 'settings';

const PREFS_STORAGE_KEY = 'twr_member_workspace_prefs_v1';

interface MemberWorkspacePrefs {
  defaultMarketPair: string;
  compactTables: boolean;
  priceAlertsSound: boolean;
}

function loadPrefs(): MemberWorkspacePrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return { defaultMarketPair: 'BTCUSDT', compactTables: false, priceAlertsSound: true };
    }
    const parsed = JSON.parse(raw) as Partial<MemberWorkspacePrefs>;
    return {
      defaultMarketPair:
        typeof parsed.defaultMarketPair === 'string' && parsed.defaultMarketPair.trim()
          ? parsed.defaultMarketPair.trim().toUpperCase()
          : 'BTCUSDT',
      compactTables: Boolean(parsed.compactTables),
      priceAlertsSound: parsed.priceAlertsSound !== false,
    };
  } catch {
    return { defaultMarketPair: 'BTCUSDT', compactTables: false, priceAlertsSound: true };
  }
}

export function MemberAccountPage({ initialTab = 'overview' }: { initialTab?: AccountTab }) {
  const {
    user,
    authReady,
    sessionId,
    sessionNotice,
    authError,
    authBusy,
    isAdmin,
    reducedMotion,
    signInWithGoogle,
    signOutAdmin,
    navigate,
  } = useSite();
  const websiteTheme = useOptionalWebsiteTheme();
  const isAnimatedPro = websiteTheme?.effectiveThemeId === 'animated-pro-view';

  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [premiumStatus, setPremiumStatus] = useState<MemberPremiumStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<MemberWorkspacePrefs>(() =>
    typeof window !== 'undefined'
      ? loadPrefs()
      : { defaultMarketPair: 'BTCUSDT', compactTables: false, priceAlertsSound: true },
  );
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadPremium = useCallback(async () => {
    if (!user || !sessionId) return;
    setLoadingStatus(true);
    setStatusError(null);
    try {
      const token = await user.getIdToken();
      const sid = getStoredSessionId(user.uid) || sessionId;
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      if (sid) headers['X-Session-Id'] = sid;
      const resp = await fetch(dataPlatformApiUrl('/api/member/premium-status'), { headers });
      const data = (await resp.json().catch(() => ({}))) as Partial<MemberPremiumStatusResponse> & {
        error?: string;
      };
      if (resp.ok && data.ok) {
        setPremiumStatus(data as MemberPremiumStatusResponse);
      } else {
        setStatusError(data.error || 'Unable to load membership details right now.');
      }
    } catch {
      setStatusError('Unable to reach server for membership status.');
    } finally {
      setLoadingStatus(false);
    }
  }, [user, sessionId]);

  useEffect(() => {
    if (user && sessionId) {
      void loadPremium();
    }
  }, [user, sessionId, loadPremium]);

  const savePrefs = (next: MemberWorkspacePrefs) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      setPrefsSaved(true);
      window.setTimeout(() => setPrefsSaved(false), 2200);
    } catch {
      // ignore storage restrictions
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-20">
        <TradeWithRoseLoader size="md" message="Loading member account..." />
      </div>
    );
  }

  if (!user || !sessionId) {
    return (
      <div className="mx-auto flex min-h-[72vh] max-w-xl items-center justify-center px-4 py-14">
        <AuthCard
          initialMode="login"
          title="Member Dashboard & Settings"
          subtitle="Sign in with your Gmail account to view your active trading session, unlocked terminals, and workspace preferences."
          error={authError}
          sessionNotice={sessionNotice}
          busy={authBusy}
          onGoogleAuth={signInWithGoogle}
          onBack={() => navigate('/')}
        />
      </div>
    );
  }

  const initials = (user.displayName || user.email || 'U')
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');

  const quickLaunchers = [
    {
      title: 'Live Market Terminal',
      desc: 'Multi-exchange real-time spot & futures charts, scanners, and RSI heatmaps.',
      path: '/market',
      icon: Activity,
    },
    {
      title: 'AI Market Intelligence',
      desc: 'Liquidity sweeps, fair value gaps, and structured deep-reasoning analysis.',
      path: '/intelligence',
      icon: Brain,
    },
    {
      title: 'Data View Terminal',
      desc: 'Order-flow metrics, whale orders, footprint charts, and liquidation maps.',
      path: '/data-view',
      icon: CandlestickChart,
    },
    {
      title: 'DeepMap Liquidity',
      desc: 'Real-time institutional orderbook heatmap, DOM bars, and absorption flow.',
      path: '/deepmap',
      icon: Layers,
    },
    {
      title: 'Official Android Apps',
      desc: 'Direct verified APK downloads for Signals App, Academy, and Rose AI.',
      path: '/app/signals',
      icon: Smartphone,
    },
    {
      title: 'Video Library & Briefings',
      desc: 'Curated market structure walkthroughs and live strategy recordings.',
      path: '/videos',
      icon: Video,
    },
  ];

  const dataViewUnlocked = Boolean(isAdmin || premiumStatus?.dataViewAllowed);
  const deepDataUnlocked = Boolean(isAdmin || premiumStatus?.deepDataAllowed);
  const recentPayments = premiumStatus?.paymentRequests || [];

  return (
    <div
      className="w-full px-3.5 sm:px-7 lg:px-10 xl:px-12 py-8 sm:py-12 space-y-8"
      style={isAnimatedPro ? { fontFamily: '"Montserrat", "Plus Jakarta Sans", sans-serif' } : undefined}
    >
      {/* Top Profile Header */}
      <ScrollReveal direction="up" reducedMotion={reducedMotion}>
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-black/70 p-5 sm:p-8 backdrop-blur-2xl shadow-[0_28px_72px_-24px_rgba(0,0,0,0.94)]">
          {isAnimatedPro && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
              style={{
                background:
                  'linear-gradient(90deg, #FF7A18 0%, #EC4899 28%, #8B5CF6 52%, #06B6D4 76%, #10B981 100%)',
              }}
            />
          )}

          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Member avatar'}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 shrink-0 rounded-2xl border-2 border-[#FFDE1A]/70 object-cover shadow-[0_0_24px_-6px_rgba(255,222,26,0.55)]"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFDE1A] to-[#B8860B] font-display text-xl font-black text-black shadow-[0_0_24px_-6px_rgba(255,222,26,0.55)]">
                  {initials || 'TR'}
                </div>
              )}
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFDE1A]">
                  {isAdmin ? 'Owner Account · Full Access' : 'Verified Member Workspace'}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-black text-white truncate">
                  {user.displayName || user.email?.split('@')[0] || 'Trading Member'}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1.5 break-all">
                    <Mail className="h-3.5 w-3.5 text-[#FFDE1A]" />
                    {user.email}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Single-Device Session Active
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('/owner-admin')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FFDE1A] px-4 py-2 text-xs sm:text-sm font-extrabold text-black shadow-[0_10px_28px_-10px_rgba(255,222,26,0.75)] transition hover:brightness-105 cursor-pointer whitespace-nowrap"
                >
                  <Shield className="h-4 w-4" />
                  <span>Open Owner Panel</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/35 px-4 py-2 text-xs sm:text-sm font-bold text-rose-200 transition hover:border-rose-400 hover:bg-rose-500/20 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Dashboard Tabs */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-5">
            {(
              [
                { id: 'overview', label: 'Dashboard Overview', icon: UserIcon },
                { id: 'access', label: 'Membership & Access', icon: Wallet },
                { id: 'settings', label: 'Profile & Settings', icon: Settings },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FFDE1A] text-black shadow-[0_8px_22px_-8px_rgba(255,222,26,0.7)]'
                      : 'border border-white/12 bg-white/[0.04] text-slate-200 hover:border-[#FFDE1A]/45 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </ScrollReveal>

      {/* TAB 1: DASHBOARD OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-7">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickLaunchers.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal
                  key={item.path}
                  direction={idx % 2 === 0 ? 'up' : 'zoom'}
                  delay={idx * 0.04}
                  reducedMotion={reducedMotion}
                >
                  <TiltGlassCard
                    reducedMotion={reducedMotion}
                    glowAccent={idx % 2 === 0 ? 'gold' : 'aurora'}
                    className="h-full"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(item.path)}
                      className="flex h-full w-full flex-col justify-between gap-4 p-5 sm:p-6 text-left cursor-pointer group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFDE1A]/35 bg-[#FFDE1A]/10 text-[#FFDE1A]">
                            <Icon className="h-5 w-5" />
                          </span>
                          <ArrowUpRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FFDE1A]" />
                        </div>
                        <h2 className="font-display text-lg font-bold text-white group-hover:text-[#FFDE1A] transition-colors">
                          {item.title}
                        </h2>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                          {item.desc}
                        </p>
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#FFDE1A]">
                        Launch Workspace
                      </span>
                    </button>
                  </TiltGlassCard>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MEMBERSHIP & ACCESS */}
      {activeTab === 'access' && (
        <ScrollReveal direction="up" reducedMotion={reducedMotion}>
          <div className="rounded-3xl border border-white/15 bg-black/70 p-5 sm:p-8 backdrop-blur-2xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Terminal Unlocks &amp; Verification Status
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">
                  Live server status for your Gmail account across Deep Data and Data View.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingStatus}
                onClick={() => void loadPremium()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-white hover:border-[#FFDE1A]/60 hover:text-[#FFDE1A] cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
                <span>Refresh Status</span>
              </button>
            </div>

            {statusError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs sm:text-sm text-rose-200">
                {statusError}
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-white">
                    Data View Terminal
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      dataViewUnlocked ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {dataViewUnlocked ? 'Unlocked' : 'Locked / Upgrade Available'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Real-time whale tracking, liquidation maps, footprint charts, and multi-venue funding heatmaps.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/data-view')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FFDE1A] px-4 py-2 text-xs font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <span>Open Data View</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-white">
                    DeepMap Bookmap Heatmap
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      deepDataUnlocked ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {deepDataUnlocked ? 'Unlocked' : 'Locked / Upgrade Available'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Institutional resting liquidity heatmap, absorption alerts, and multi-venue DOM depth.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/deepmap')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FFDE1A] px-4 py-2 text-xs font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <span>Open DeepMap</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {recentPayments.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
                  Recent Verification Submissions
                </h3>
                <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/50">
                  {recentPayments.slice(0, 6).map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white">
                          {req.featureRequested} · ${req.amountUsd} USDT
                        </div>
                        <div className="font-mono-tabular text-xs text-slate-400 truncate max-w-md">
                          TXID: {req.txid}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 font-bold ${
                          req.status === 'approved'
                            ? 'text-emerald-300'
                            : req.status === 'rejected'
                              ? 'text-rose-300'
                              : 'text-amber-300'
                        }`}
                      >
                        {req.status === 'approved' ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                        <span className="capitalize">{req.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollReveal>
      )}

      {/* TAB 3: PROFILE & ACCOUNT SETTINGS */}
      {activeTab === 'settings' && (
        <ScrollReveal direction="up" reducedMotion={reducedMotion}>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-3xl border border-white/15 bg-black/70 p-5 sm:p-8 backdrop-blur-2xl space-y-5">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-[#FFDE1A]" />
                <h2 className="font-display text-xl font-bold text-white">
                  Profile &amp; Session Security
                </h2>
              </div>

              <div className="space-y-3 text-sm">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <div className="text-xs text-slate-400">Display Name</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {user.displayName || 'Google Account User'}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <div className="text-xs text-slate-400">Verified Email</div>
                  <div className="mt-0.5 font-semibold text-white break-all">{user.email}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <div className="text-xs text-slate-400">Active Device Session ID</div>
                  <div className="mt-0.5 font-mono-tabular text-xs text-[#FFDE1A] break-all">
                    {sessionId}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl border border-rose-500/45 bg-rose-950/40 px-5 py-2.5 text-sm font-bold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out From This Device</span>
              </button>
            </div>

            <div className="lg:col-span-6 rounded-3xl border border-white/15 bg-black/70 p-5 sm:p-8 backdrop-blur-2xl space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Settings className="h-5 w-5 text-[#FFDE1A]" />
                  <h2 className="font-display text-xl font-bold text-white">
                    Workspace Preferences
                  </h2>
                </div>
                {prefsSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Saved
                  </span>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="member-default-pair"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"
                  >
                    Default Quick-Launch Trading Pair
                  </label>
                  <select
                    id="member-default-pair"
                    value={prefs.defaultMarketPair}
                    onChange={(e) => savePrefs({ ...prefs, defaultMarketPair: e.target.value })}
                    className="w-full min-h-[46px] rounded-xl border border-white/15 bg-black/75 px-4 py-2.5 text-sm font-semibold text-white focus:border-[#FFDE1A] focus:outline-none"
                  >
                    <option value="BTCUSDT">BTC / USDT</option>
                    <option value="ETHUSDT">ETH / USDT</option>
                    <option value="SOLUSDT">SOL / USDT</option>
                    <option value="BNBUSDT">BNB / USDT</option>
                    <option value="XRPUSDT">XRP / USDT</option>
                  </select>
                </div>

                <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Price Alert Audio Notifications
                    </div>
                    <div className="text-xs text-slate-400">
                      Play a subtle chime when live market scanner alerts trigger.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.priceAlertsSound}
                    onChange={(e) => savePrefs({ ...prefs, priceAlertsSound: e.target.checked })}
                    className="h-5 w-5 accent-[#FFDE1A] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      High-Density Market Rows
                    </div>
                    <div className="text-xs text-slate-400">
                      Show tighter row spacing on desktop market tables.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.compactTables}
                    onChange={(e) => savePrefs({ ...prefs, compactTables: e.target.checked })}
                    className="h-5 w-5 accent-[#FFDE1A] cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => navigate(`/market/${prefs.defaultMarketPair}`)}
                  className="inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#FFDE1A] px-5 py-2.5 text-sm font-extrabold text-black shadow-[0_12px_28px_-10px_rgba(255,222,26,0.7)] hover:brightness-105 cursor-pointer"
                >
                  <span>Open {prefs.defaultMarketPair} Live Chart</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      )}
    </div>
  );
}
