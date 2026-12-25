import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Brain,
  CandlestickChart,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  Inbox,
  Layers,
  Layout,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Music,
  Palette,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Unlock,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { mergeSiteConfig, useSite } from '../context/SiteContext';
import { useOptionalWebsiteTheme } from '../context/WebsiteThemeContext';
import type {
  AnalyticsDay,
  AppDownloadStat,
  AuditLogItem,
  ContactMessageItem,
  MediaAssetItem,
  RevisionItem,
  SiteConfig,
} from '../types/cms';
import {
  logAudit,
  publishSiteConfig,
  saveDraftConfig,
} from './owner-admin/adminHelpers';
import { DesignEditorModule } from './owner-admin/DesignEditorModule';
import { AppApkManagerModule } from './owner-admin/AppApkManagerModule';
import { PageBuilderModule } from './owner-admin/PageBuilderModule';
import { MediaLibraryModule } from './owner-admin/MediaLibraryModule';
import { HeroVideosModule } from './owner-admin/HeroVideosModule';
import { BackgroundMusicModule } from './owner-admin/BackgroundMusicModule';
import { WebsiteBackgroundModule } from './owner-admin/WebsiteBackgroundModule';
import { WhatsAppSupportModule } from './owner-admin/WhatsAppSupportModule';
import { DataViewModule } from './owner-admin/DataViewModule';
import {
  CoursesManagerModule,
  EcosystemSettingsModule,
  VideosManagerModule,
} from './owner-admin/ContentModules';
import { TradeWithRoseLoader } from '../components/TradeWithRoseLoader';
import { OwnerThemeDashboard } from '../components/theme/OwnerThemeDashboard';
import { MembersAccessModule } from './owner-admin/MembersAccessModule';
import { PaymentsTrc20Module } from './owner-admin/PaymentsTrc20Module';
import { SecurityPermissionsModule } from './owner-admin/SecurityPermissionsModule';
import { WebsiteThemesModule } from './owner-admin/WebsiteThemesModule';
import { Experience3DManagerModule } from './owner-admin/Experience3DManagerModule';
import { getStoredSessionId } from '../lib/sessionAuth';
import type { OwnerOverviewStats } from '../types/ownerPanel';

type OwnerModuleId =
  | 'dashboard'
  | 'website-themes'
  | 'experience-3d-manager'
  | 'members'
  | 'payments'
  | 'theme-engine'
  | 'security'
  | 'hero-videos'
  | 'background-music'
  | 'website-background'
  | 'whatsapp-support'
  | 'data-view'
  | 'design'
  | 'apps'
  | 'pages'
  | 'media'
  | 'videos'
  | 'courses'
  | 'live-market'
  | 'ai-tech'
  | 'social'
  | 'announcements'
  | 'seo'
  | 'contact'
  | 'legal'
  | 'publish-audit';

const NAV_ITEMS: Array<{ id: OwnerModuleId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'website-themes', label: 'Website Settings → Website Themes', icon: Sparkles },
  { id: 'experience-3d-manager', label: 'Website Settings → 3D Experience Manager', icon: Layers },
  { id: 'members', label: 'Members & Manual Unlock', icon: Users },
  { id: 'payments', label: 'Binance TRC20 & Plans', icon: Wallet },
  { id: 'theme-engine', label: 'Owner Theme Control', icon: Palette },
  { id: 'security', label: 'Permissions & Security', icon: ShieldCheck },
  { id: 'hero-videos', label: '3D Hero Videos', icon: Sparkles },
  { id: 'background-music', label: 'Background Music', icon: Music },
  { id: 'website-background', label: 'Website Background', icon: Layers },
  { id: 'whatsapp-support', label: 'WhatsApp Support', icon: MessageCircle },
  { id: 'data-view', label: 'DATA VIEW Terminal', icon: CandlestickChart },
  { id: 'design', label: 'Visual Design Editor', icon: Palette },
  { id: 'apps', label: 'Apps & APK Manager', icon: Smartphone },
  { id: 'pages', label: 'Visual Page Builder', icon: Layout },
  { id: 'media', label: 'Media Library', icon: FolderOpen },
  { id: 'videos', label: 'Video Library', icon: Video },
  { id: 'courses', label: 'Academy Courses', icon: GraduationCap },
  { id: 'live-market', label: 'Live Market Display', icon: BarChart3 },
  { id: 'ai-tech', label: 'AI & Intelligence', icon: Brain },
  { id: 'social', label: 'Social Media Links', icon: MessageSquare },
  { id: 'announcements', label: 'Announcements', icon: Bell },
  { id: 'seo', label: 'SEO & Metadata', icon: Search },
  { id: 'contact', label: 'Contact & Inbox', icon: Inbox },
  { id: 'legal', label: 'Legal Policies', icon: FileText },
  { id: 'publish-audit', label: 'Publish & Audit Logs', icon: Settings },
];

export function OwnerAdminPage() {
  const {
    config,
    draftConfig,
    previewDraft,
    setPreviewDraft,
    videos,
    announcements,
    customPages,
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    signOutAdmin,
    navigate,
  } = useSite();

  const websiteTheme = useOptionalWebsiteTheme();
  const isAnimatedPro = websiteTheme?.effectiveThemeId === 'animated-pro-view';
  const [activeModule, setActiveModule] = useState<OwnerModuleId>(() => {
    try {
      const requested = window.sessionStorage.getItem('twr_owner_open_module');
      if (requested === 'experience-3d-manager') {
        window.sessionStorage.removeItem('twr_owner_open_module');
        return 'experience-3d-manager';
      }
    } catch {
      // ignore storage unavailability
    }
    return 'dashboard';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [draft, setDraft] = useState<SiteConfig>(draftConfig || config);
  const [saving, setSaving] = useState(false);
  const [confirmPublishLabel, setConfirmPublishLabel] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [analyticsDays, setAnalyticsDays] = useState<AnalyticsDay[]>([]);
  const [downloadStats, setDownloadStats] = useState<AppDownloadStat[]>([]);
  const [ownerStats, setOwnerStats] = useState<OwnerOverviewStats | null>(null);

  useEffect(() => {
    setDraft(draftConfig || config);
  }, [draftConfig, config]);

  const loadAdminState = useCallback(async () => {
    if (!authReady || !isAdmin || !user) return;
    try {
      const token = await user.getIdToken();
      const sid = getStoredSessionId(user.uid);
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      if (sid) headers['X-Session-Id'] = sid;

      const [cmsResp, overviewResp] = await Promise.all([
        fetch('/api/cms/admin', { headers }),
        fetch('/api/owner/overview', { headers }),
      ]);

      if (cmsResp.ok) {
        const data = (await cmsResp.json()) as {
          mediaAssets?: MediaAssetItem[];
          revisions?: RevisionItem[];
          auditLogs?: AuditLogItem[];
          contactMessages?: ContactMessageItem[];
          analytics?: AnalyticsDay[];
          appDownloadStats?: AppDownloadStat[];
        };
        setMediaAssets(Array.isArray(data.mediaAssets) ? data.mediaAssets : []);
        setRevisions(Array.isArray(data.revisions) ? data.revisions : []);
        setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
        setMessages(Array.isArray(data.contactMessages) ? data.contactMessages : []);
        const analyticsList = Array.isArray(data.analytics) ? [...data.analytics] : [];
        analyticsList.sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));
        setAnalyticsDays(analyticsList);
        setDownloadStats(Array.isArray(data.appDownloadStats) ? data.appDownloadStats : []);
      }

      if (overviewResp.ok) {
        const ovJson = (await overviewResp.json()) as { ok?: boolean; stats?: OwnerOverviewStats };
        if (ovJson.ok && ovJson.stats) {
          setOwnerStats(ovJson.stats);
        }
      }
    } catch {
      // keep existing state on transient network errors
    }
  }, [authReady, isAdmin, user]);

  useEffect(() => {
    void loadAdminState();
    const onCmsUpdated = () => {
      void loadAdminState();
    };
    window.addEventListener('twr:cms-updated', onCmsUpdated);
    return () => window.removeEventListener('twr:cms-updated', onCmsUpdated);
  }, [loadAdminState]);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setErrorMsg(null);
    window.setTimeout(() => setStatusMsg(null), 4500);
  };

  const handleSaveDraft = async () => {
    if (!user || !isAdmin) return;
    setSaving(true);
    try {
      await saveDraftConfig(user, draft);
      notify('Draft saved securely. Use "Preview Draft" or "Publish Live" when ready.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const executePublish = async (label: string, configOverride?: SiteConfig) => {
    if (!user || !isAdmin) return;
    setSaving(true);
    setConfirmPublishLabel(null);
    const targetConfig = configOverride || draft;
    try {
      await publishSiteConfig(user, targetConfig, customPages, label);
      await saveDraftConfig(user, targetConfig);
      notify(`Published "${label}" to live website & synced social crawler metadata.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Publish failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreRevision = async (rev: RevisionItem) => {
    if (!user || !isAdmin || !rev.snapshot) return;
    const restored = mergeSiteConfig(rev.snapshot);
    setDraft(restored);
    await saveDraftConfig(user, restored);
    await logAudit(user, 'RESTORE_REVISION', rev.label, 'Loaded snapshot into active draft');
    notify(`Loaded revision "${rev.label}" into draft. Click Publish Live to apply publicly.`);
  };

  // Dashboard Metrics
  const dashboardStats = useMemo(() => {
    const totalPageViews = analyticsDays.reduce((acc, d) => acc + (d.totalViews || 0), 0);
    const routeTotals: Record<string, number> = {};
    analyticsDays.forEach((d) => {
      Object.entries(d.routes || {}).forEach(([k, v]) => {
        routeTotals[k] = (routeTotals[k] || 0) + (v || 0);
      });
    });
    const popularPages = Object.entries(routeTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const totalDownloadClicks = downloadStats.reduce((acc, s) => acc + (s.clicks || 0), 0);
    const hasUnpublishedDraft = Boolean(draftConfig);

    return {
      totalPageViews,
      todayViews: analyticsDays[0]?.totalViews || 0,
      popularPages,
      totalDownloadClicks,
      hasUnpublishedDraft,
    };
  }, [analyticsDays, downloadStats, draftConfig]);

  if (!authReady) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 flex items-center justify-center">
        <TradeWithRoseLoader size="md" message="Verifying Owner Admin authentication state..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24">
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/20 text-cyan-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Trade With Rose · Owner Panel</h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Sign in with one of the two authorized Owner Gmail accounts to manage members, Binance TRC20 payments, Deep Data / Data View locks, global themes, and website content.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full rounded-xl bg-blue-600 px-5 py-3.5 text-base font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Sign In With Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24">
        <div className="rounded-2xl border border-rose-800/60 bg-[#0A1328] p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">Administrator Access Restricted</h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Signed in as <span className="font-mono-tabular text-cyan-300">{user.email}</span>, which is not authorized for Owner Admin control.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={signOutAdmin}
              className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${isAnimatedPro ? 'bg-transparent text-white' : 'bg-[#030712] text-slate-100'}`}
    >
      {/* Top Owner Action Bar */}
      <div
        className={`sticky top-0 z-40 px-4 py-3 sm:px-6 backdrop-blur-2xl ${
          isAnimatedPro
            ? 'border-b border-white/15 bg-black/75 shadow-[0_12px_40px_-14px_rgba(0,0,0,0.9)]'
            : 'border-b border-slate-800 bg-[#050B18]/95'
        }`}
      >
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="lg:hidden rounded-lg border border-slate-800 p-2 text-slate-200 cursor-pointer"
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div>
              <div className="font-display text-base font-bold tracking-wider text-white">
                {config.brandName} · OWNER CMS
              </div>
              <div className="text-xs sm:text-sm text-slate-400">
                {user.email} · {config.publishSettings.sitePublished ? 'Live Public' : 'Maintenance Mode'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPreviewDraft(!previewDraft);
                if (!previewDraft) navigate('/');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium cursor-pointer ${
                previewDraft
                  ? 'border-amber-500/60 bg-amber-950/50 text-amber-200'
                  : 'border-slate-700 bg-[#0A1328] text-slate-300 hover:text-white'
              }`}
            >
              <Eye className="h-4 w-4" />
              <span>{previewDraft ? 'Draft Preview Active' : 'Preview Draft'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1328] px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:border-cyan-400 cursor-pointer"
            >
              <Globe className="h-4 w-4 text-cyan-300" />
              <span>View Site</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1328] px-3 py-1.5 text-xs sm:text-sm font-semibold text-white hover:border-cyan-400 cursor-pointer"
            >
              <Save className="h-4 w-4 text-cyan-300" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmPublishLabel('Owner Admin Full Publish')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Publish Live</span>
            </button>

            <button
              type="button"
              onClick={signOutAdmin}
              title="Sign Out"
              className="rounded-lg border border-slate-800 p-2 text-slate-400 hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Status & Error Banners */}
      {(statusMsg || errorMsg) && (
        <div className="w-full px-3 pt-4 sm:px-6 lg:px-8">
          {statusMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm font-medium text-emerald-200">
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm font-medium text-rose-200">
              {errorMsg}
            </div>
          )}
        </div>
      )}

      <div className="w-full px-3 py-6 sm:px-6 lg:px-8 flex gap-6 items-start">
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/65 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        {/* Sidebar Navigation */}
        <aside
          className={`${
            sidebarOpen ? 'block fixed inset-y-14 left-0 z-40 w-72 bg-[#050B18] p-4 border-r border-slate-800 overflow-y-auto shadow-2xl' : 'hidden'
          } lg:block lg:w-68 shrink-0 rounded-2xl lg:border lg:border-slate-800 lg:bg-[#050B18] p-3 space-y-1`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveModule(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? isAnimatedPro
                      ? 'bg-[#FFDE1A] text-black shadow-[0_8px_22px_-8px_rgba(255,222,26,0.75)]'
                      : 'bg-blue-600 text-white'
                    : isAnimatedPro
                      ? 'text-slate-200 hover:bg-white/8 hover:text-[#FFDE1A]'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active
                      ? isAnimatedPro
                        ? 'text-black'
                        : 'text-white'
                      : isAnimatedPro
                        ? 'text-[#FFDE1A]'
                        : 'text-cyan-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Active CMS Module Workspace */}
        <div className="flex-1 min-w-0">
          {activeModule === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  Owner Control Dashboard
                </h1>
                <p className="mt-1 text-base text-slate-300">
                  Central Owner command center for members, $150 Deep Data &amp; Data View locks, Binance USDT TRC20 payments, themes, and full CMS management.
                </p>
              </div>

              {ownerStats && !ownerStats.trc20Configured && (
                <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-sm text-amber-100">
                    <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Action Needed:</strong> Configure your Binance USDT (TRC20) wallet address so members can submit $150 payment TXIDs.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModule('payments')}
                    className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    Set TRC20 Wallet →
                  </button>
                </div>
              )}

              {/* Premium & Membership KPI Row */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setActiveModule('members')}
                  className="rounded-2xl border border-slate-800 bg-[#0A1328] hover:border-cyan-400/50 p-5 space-y-1 text-left transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Registered Members</span>
                    <Users className="h-4 w-4 text-cyan-300" />
                  </div>
                  <div className="font-mono-tabular text-3xl font-bold text-white">
                    {(ownerStats?.totalMembers ?? 0).toLocaleString()}
                  </div>
                  <div className="text-xs text-cyan-300">
                    {ownerStats?.activeMembers ?? 0} Active · {ownerStats?.lockedMembers ?? 0} Locked
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('payments')}
                  className="rounded-2xl border border-slate-800 bg-[#0A1328] hover:border-amber-400/50 p-5 space-y-1 text-left transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Pending TRC20 TXIDs</span>
                    <Clock className="h-4 w-4 text-amber-300" />
                  </div>
                  <div className="font-mono-tabular text-3xl font-bold text-amber-200">
                    {(ownerStats?.pendingPaymentsCount ?? 0).toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-400">
                    {ownerStats?.approvedPaymentsCount ?? 0} Approved · {ownerStats?.rejectedPaymentsCount ?? 0} Rejected
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('payments')}
                  className="rounded-2xl border border-slate-800 bg-[#0A1328] hover:border-emerald-400/50 p-5 space-y-1 text-left transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Approved Revenue</span>
                    <DollarSign className="h-4 w-4 text-emerald-300" />
                  </div>
                  <div className="font-mono-tabular text-3xl font-bold text-emerald-300">
                    ${(ownerStats?.approvedRevenueUsd ?? 0).toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-400">
                    Premium Price: ${ownerStats?.premiumPriceUsd ?? 150} USDT
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('members')}
                  className="rounded-2xl border border-slate-800 bg-[#0A1328] hover:border-cyan-400/50 p-5 space-y-1 text-left transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm text-slate-400">
                    <span>Unlocked Entitlements</span>
                    {ownerStats?.deepDataLockedByDefault && ownerStats?.dataViewLockedByDefault ? (
                      <Lock className="h-4 w-4 text-amber-300" />
                    ) : (
                      <Unlock className="h-4 w-4 text-emerald-300" />
                    )}
                  </div>
                  <div className="font-mono-tabular text-xl font-bold text-white pt-1">
                    Deep Data: {ownerStats?.deepDataUnlockedCount ?? 0} · Data View: {ownerStats?.dataViewUnlockedCount ?? 0}
                  </div>
                  <div className="text-xs text-cyan-300">
                    {ownerStats?.activeSessionsCount ?? 0} Active Sessions
                  </div>
                </button>
              </div>

              {/* Site Traffic & CMS KPI Row */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-1">
                  <div className="text-sm text-slate-400">Total Website Page Views</div>
                  <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-white">
                    {dashboardStats.totalPageViews.toLocaleString()}
                  </div>
                  <div className="text-sm text-cyan-300">
                    Today: {dashboardStats.todayViews.toLocaleString()} views
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-1">
                  <div className="text-sm text-slate-400">App Download Clicks</div>
                  <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-white">
                    {dashboardStats.totalDownloadClicks.toLocaleString()}
                  </div>
                  <div className="text-sm text-slate-400">
                    Signals / Bot / Academy Combined
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-1">
                  <div className="text-sm text-slate-400">Published Custom Pages</div>
                  <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-white">
                    {customPages.filter((p) => p.isPublished).length}
                    <span className="text-lg font-normal text-slate-500"> / {customPages.length}</span>
                  </div>
                  <div className="text-sm text-cyan-300">
                    {mediaAssets.length} Media Library Assets
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-1">
                  <div className="text-sm text-slate-400">Publish &amp; Draft Status</div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-300">
                    {config.publishSettings.sitePublished ? 'Live & Active' : 'Maintenance'}
                  </div>
                  <div className="text-sm text-slate-400">
                    {dashboardStats.hasUnpublishedDraft ? 'Draft record synced' : 'Live & Draft matched'}
                  </div>
                </div>
              </div>

              {/* App Versions & Download Clicks */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-white">
                      App Releases & APK Status
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveModule('apps')}
                      className="text-sm font-semibold text-cyan-300 hover:underline cursor-pointer"
                    >
                      Manage APKs →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {[
                      {
                        id: 'signals' as const,
                        name: config.signalsApp.title,
                        version: config.signalsApp.version,
                        apkUrl: config.signalsApp.androidApkUrl,
                        comingSoon: config.signalsApp.comingSoon,
                        route: '/apps/signals',
                      },
                      {
                        id: 'trading-bot' as const,
                        name: config.tradingBot.title,
                        version: config.tradingBot.version,
                        apkUrl: config.tradingBot.androidUrl,
                        comingSoon: config.tradingBot.comingSoon,
                        route: '/apps/trading-bot',
                      },
                      {
                        id: 'academy' as const,
                        name: config.academy.title,
                        version: config.academy.version,
                        apkUrl: config.academy.androidApkUrl,
                        comingSoon: config.academy.comingSoon,
                        route: '/apps/academy',
                      },
                      {
                        id: 'rose-ai-studio' as const,
                        name: config.roseAiStudio.title,
                        version: config.roseAiStudio.version,
                        apkUrl: config.roseAiStudio.androidApkUrl,
                        comingSoon: config.roseAiStudio.comingSoon,
                        route: '/apps/rose-ai-studio',
                      },
                      {
                        id: 'rose-ai-business' as const,
                        name: config.roseAiBusiness.title,
                        version: config.roseAiBusiness.version,
                        apkUrl: config.roseAiBusiness.androidApkUrl,
                        comingSoon: config.roseAiBusiness.comingSoon,
                        route: '/apps/rose-ai-business',
                      },
                    ].map((app) => {
                      const clicks = downloadStats.find((s) => s.appId === app.id)?.clicks || 0;
                      return (
                        <div
                          key={app.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] p-4"
                        >
                          <div>
                            <div className="text-base font-semibold text-white">{app.name}</div>
                            <div className="font-mono-tabular text-xs sm:text-sm text-slate-400">
                              v{app.version} · {app.route} ·{' '}
                              <span className={app.apkUrl && !app.comingSoon ? 'text-emerald-300' : 'text-amber-300'}>
                                {app.comingSoon
                                  ? 'Coming Soon'
                                  : app.apkUrl
                                    ? 'APK Live'
                                    : 'Pending APK Upload'}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-sm font-mono-tabular">
                            <span className="inline-flex items-center gap-1.5 text-cyan-300">
                              <Download className="h-4 w-4" />
                              {clicks} clicks
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Popular Landing Pages */}
                <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold text-white">Popular Pages</h2>
                  {dashboardStats.popularPages.length === 0 ? (
                    <p className="text-sm text-slate-400">Traffic statistics populate as visitors browse public pages.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {dashboardStats.popularPages.map(([routeKey, count]) => (
                        <div
                          key={routeKey}
                          className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-sm"
                        >
                          <span className="font-mono-tabular text-slate-200">{routeKey}</span>
                          <span className="font-mono-tabular font-semibold text-cyan-300">
                            {count.toLocaleString()} views
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Audit Activity */}
              <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-white">Recent Owner Activity</h2>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-slate-400">Actions you perform (uploads, saves, publishes) appear here.</p>
                ) : (
                  <div className="space-y-2">
                    {auditLogs.slice(0, 6).map((log) => (
                      <div
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-sm"
                      >
                        <span>
                          <span className="font-mono-tabular font-semibold text-cyan-300">{log.action}</span>{' '}
                          <span className="text-white">{log.target}</span>{' '}
                          <span className="text-slate-400">— {log.details}</span>
                        </span>
                        <span className="text-xs text-slate-400">{log.actorEmail}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeModule === 'website-themes' && (
            <WebsiteThemesModule
              user={user}
              onNotify={notify}
              onError={setErrorMsg}
              onOpen3DExperienceManager={() => setActiveModule('experience-3d-manager')}
            />
          )}

          {activeModule === 'experience-3d-manager' && (
            <Experience3DManagerModule
              user={user}
              onNotify={notify}
              onError={setErrorMsg}
            />
          )}

          {activeModule === 'members' && (
            <MembersAccessModule
              user={user}
              onNotify={notify}
              onError={setErrorMsg}
              onStatsRefresh={() => void loadAdminState()}
            />
          )}

          {activeModule === 'payments' && (
            <PaymentsTrc20Module
              user={user}
              onNotify={notify}
              onError={setErrorMsg}
              onStatsRefresh={() => void loadAdminState()}
            />
          )}

          {activeModule === 'theme-engine' && (
            <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 sm:p-6">
              <OwnerThemeDashboard />
            </div>
          )}

          {activeModule === 'security' && (
            <SecurityPermissionsModule
              user={user}
              onNotify={notify}
              onError={setErrorMsg}
            />
          )}

          {activeModule === 'hero-videos' && (
            <HeroVideosModule
              user={user}
              draft={draft}
              setDraft={setDraft}
              mediaAssets={mediaAssets}
              onSaveDraft={handleSaveDraft}
              onPublishDirect={(nextCfg, label) => executePublish(label, nextCfg)}
              onNotify={notify}
              onError={setErrorMsg}
              saving={saving}
            />
          )}

          {activeModule === 'background-music' && (
            <BackgroundMusicModule
              user={user}
              draft={draft}
              setDraft={setDraft}
              mediaAssets={mediaAssets}
              onSaveDraft={handleSaveDraft}
              onPublishDirect={(nextCfg, label) => executePublish(label, nextCfg)}
              onNotify={notify}
              onError={setErrorMsg}
              saving={saving}
            />
          )}

          {activeModule === 'website-background' && (
            <WebsiteBackgroundModule
              draft={draft}
              setDraft={setDraft}
              onSaveDraft={handleSaveDraft}
              onPublishDirect={(nextCfg, label) => executePublish(label, nextCfg)}
              onNotify={notify}
              saving={saving}
            />
          )}

          {activeModule === 'whatsapp-support' && (
            <WhatsAppSupportModule
              draft={draft}
              setDraft={setDraft}
              onSaveDraft={handleSaveDraft}
              onPublishDirect={(nextCfg, label) => executePublish(label, nextCfg)}
              onNotify={notify}
              onError={setErrorMsg}
              saving={saving}
            />
          )}

          {activeModule === 'data-view' && (
            <DataViewModule
              draft={draft}
              setDraft={setDraft}
              onSaveDraft={handleSaveDraft}
              onPublishDirect={(nextCfg, label) => executePublish(label, nextCfg)}
              onNotify={notify}
              onError={setErrorMsg}
              saving={saving}
            />
          )}

          {activeModule === 'design' && (
            <DesignEditorModule
              user={user}
              draft={draft}
              setDraft={setDraft}
              revisions={revisions}
              onSaveDraft={handleSaveDraft}
              onPublish={(label) => setConfirmPublishLabel(label) as unknown as Promise<void>}
              onRestoreRevision={handleRestoreRevision}
              onNotify={notify}
              onError={setErrorMsg}
              saving={saving}
            />
          )}

          {activeModule === 'apps' && (
            <AppApkManagerModule
              user={user}
              draft={draft}
              setDraft={setDraft}
              onSaveDraft={handleSaveDraft}
              onPublish={(label) => setConfirmPublishLabel(label) as unknown as Promise<void>}
              onNotify={notify}
              onError={setErrorMsg}
              saving={saving}
            />
          )}

          {activeModule === 'pages' && (
            <PageBuilderModule
              user={user}
              pages={customPages}
              config={config}
              onNotify={notify}
              onError={setErrorMsg}
              onPreviewSlug={(slug) => navigate(`/p/${slug}`)}
            />
          )}

          {activeModule === 'media' && (
            <MediaLibraryModule
              user={user}
              assets={mediaAssets}
              onNotify={notify}
              onError={setErrorMsg}
            />
          )}

          {activeModule === 'videos' && (
            <VideosManagerModule
              user={user}
              videos={videos}
              onNotify={notify}
              onError={setErrorMsg}
            />
          )}

          {activeModule === 'courses' && (
            <CoursesManagerModule
              draft={draft}
              setDraft={setDraft}
              onPublish={(label) => setConfirmPublishLabel(label) as unknown as Promise<void>}
              saving={saving}
            />
          )}

          {(activeModule === 'live-market' ||
            activeModule === 'ai-tech' ||
            activeModule === 'social' ||
            activeModule === 'announcements' ||
            activeModule === 'seo' ||
            activeModule === 'contact' ||
            activeModule === 'legal' ||
            activeModule === 'publish-audit') && (
            <EcosystemSettingsModule
              section={activeModule}
              draft={draft}
              setDraft={setDraft}
              announcements={announcements}
              messages={messages}
              auditLogs={auditLogs}
              user={user}
              onPublish={(label) => setConfirmPublishLabel(label) as unknown as Promise<void>}
              onNotify={notify}
              onError={setErrorMsg}
              saving={saving}
            />
          )}
        </div>
      </div>

      {/* Publish Confirmation Dialog */}
      {confirmPublishLabel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-cyan-500/40 bg-[#0A1328] p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Confirm Live Publication</h3>
            <p className="text-base text-slate-300 leading-relaxed">
              Publish <span className="font-semibold text-white">{confirmPublishLabel}</span> to the public website? This will immediately update the live configuration, record a revision snapshot, and sync social Open Graph crawler metadata.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPublishLabel(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => executePublish(confirmPublishLabel)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                {saving ? 'Publishing...' : 'Confirm & Publish Live'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
