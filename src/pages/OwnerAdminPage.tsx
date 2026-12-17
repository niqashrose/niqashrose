import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Brain,
  CandlestickChart,
  CheckCircle2,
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
  Video,
  X,
} from 'lucide-react';
import { mergeSiteConfig, useSite } from '../context/SiteContext';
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

type OwnerModuleId =
  | 'dashboard'
  | 'theme-engine'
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
  { id: 'theme-engine', label: 'Dynamic Theme Engine', icon: Palette },
  { id: 'hero-videos', label: '3D Hero Videos', icon: Sparkles },
  { id: 'background-music', label: 'Background Music', icon: Music },
  { id: 'website-background', label: 'Website Background', icon: Layers },
  { id: 'whatsapp-support', label: 'WhatsApp Support', icon: MessageCircle },
  { id: 'data-view', label: 'DATA VIEW Access', icon: CandlestickChart },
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

  const [activeModule, setActiveModule] = useState<OwnerModuleId>('dashboard');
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

  useEffect(() => {
    setDraft(draftConfig || config);
  }, [draftConfig, config]);

  const loadAdminState = useCallback(async () => {
    if (!authReady || !isAdmin || !user) return;
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/cms/admin', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Trade With Rose · Owner Admin</h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Sign in with your verified administrator Google account to manage website design, apps, APK builds, pages, and analytics.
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
    <div className="min-h-screen bg-[#030712] text-slate-100">
      {/* Top Owner Action Bar */}
      <div className="sticky top-0 z-40 border-b border-slate-800 bg-[#050B18]/95 backdrop-blur-md px-4 py-3 sm:px-6">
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
        {/* Sidebar Navigation */}
        <aside
          className={`${
            sidebarOpen ? 'block fixed inset-y-14 left-0 z-40 w-68 bg-[#050B18] p-4 border-r border-slate-800 overflow-y-auto' : 'hidden'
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
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-cyan-300'}`} />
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
                  Real-time overview of website traffic, app download clicks, published APK builds, custom pages, and recent changes.
                </p>
              </div>

              {/* KPI Row */}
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
                  <div className="text-sm text-slate-400">Publish & Draft Status</div>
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

          {activeModule === 'theme-engine' && (
            <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 sm:p-6">
              <OwnerThemeDashboard />
            </div>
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
