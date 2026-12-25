import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  Brain,
  Check,
  Eye,
  EyeOff,
  FileText,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import { useSite } from '../context/SiteContext';
import { TradeWithRoseLoader } from '../components/TradeWithRoseLoader';
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_VIDEOS,
  VIDEO_CATEGORIES,
  type AnalyticsDay,
  type AnnouncementItem,
  type ContactMessageItem,
  type SiteConfig,
  type VideoCategory,
  type VideoItem,
} from '../types/cms';

type AdminModuleId =
  | 'overview'
  | 'homepage'
  | 'branding'
  | 'media-images'
  | 'media-videos'
  | 'video-gallery'
  | 'signals-app'
  | 'trading-bot'
  | 'academy'
  | 'live-market'
  | 'social-links'
  | 'ai-tech'
  | 'announcements'
  | 'seo'
  | 'contact'
  | 'legal'
  | 'analytics'
  | 'publish';

interface UploadedFileRecord {
  filename: string;
  url: string;
  size: number;
  mediaType: 'image' | 'video';
  createdAt: string;
}

const MODULES: Array<{ id: AdminModuleId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: '01. Overview', icon: LayoutDashboard },
  { id: 'homepage', label: '02. Homepage', icon: Globe },
  { id: 'branding', label: '03. Logo & Brand', icon: ShieldCheck },
  { id: 'media-images', label: '04. Banners & Images', icon: ImageIcon },
  { id: 'media-videos', label: '05. Background Videos', icon: Video },
  { id: 'video-gallery', label: '06. Video Library', icon: Video },
  { id: 'signals-app', label: '07. Signals App', icon: Smartphone },
  { id: 'trading-bot', label: '08. Trading Bot', icon: Bot },
  { id: 'academy', label: '09. Academy & Courses', icon: GraduationCap },
  { id: 'live-market', label: '10. Live Market Config', icon: BarChart3 },
  { id: 'social-links', label: '11. Social Media', icon: MessageSquare },
  { id: 'ai-tech', label: '12. AI Technology', icon: Brain },
  { id: 'announcements', label: '13. Announcements', icon: Bell },
  { id: 'seo', label: '14. SEO & Metadata', icon: Search },
  { id: 'contact', label: '15. Contact & Inbox', icon: Inbox },
  { id: 'legal', label: '16. Legal & Policies', icon: FileText },
  { id: 'analytics', label: '17. Visitor Analytics', icon: BarChart3 },
  { id: 'publish', label: '18. Publish Controls', icon: Settings },
];

export function AdminPage() {
  const {
    config,
    videos,
    announcements,
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    signOutAdmin,
    navigate,
  } = useSite();

  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [draft, setDraft] = useState<SiteConfig>(config);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileRecord[]>([]);
  const [uploading, setUploading] = useState(false);

  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [analyticsDays, setAnalyticsDays] = useState<AnalyticsDay[]>([]);

  // Video form state
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDesc, setVideoDesc] = useState('');
  const [videoCat, setVideoCat] = useState<VideoCategory>('Trading Analysis');
  const [videoThumb, setVideoThumb] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [youtubeId, setYoutubeId] = useState('');
  const [videoDuration, setVideoDuration] = useState('10:00');
  const [videoPublished, setVideoPublished] = useState(true);

  // Announcement form state
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCat, setAnnCat] = useState('Ecosystem');
  const [annPublished, setAnnPublished] = useState(true);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const fetchUploadedFiles = async () => {
    if (!user || !isAdmin) return;
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/uploads', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        const data = (await resp.json()) as { files?: UploadedFileRecord[] };
        setUploadedFiles(data.files || []);
      }
    } catch {
      // ignore non-critical fetch error
    }
  };

  const loadAdminCms = useCallback(async () => {
    if (!authReady || !isAdmin || !user) return;
    try {
      const token = await user.getIdToken();
      const resp = await fetch('/api/cms/admin', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        contactMessages?: ContactMessageItem[];
        analytics?: AnalyticsDay[];
      };
      setMessages(Array.isArray(data.contactMessages) ? data.contactMessages : []);
      const analyticsList = Array.isArray(data.analytics) ? [...data.analytics] : [];
      analyticsList.sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));
      setAnalyticsDays(analyticsList);
    } catch {
      // ignore non-critical fetch error
    }
  }, [authReady, isAdmin, user]);

  useEffect(() => {
    if (!authReady || !isAdmin || !user) return;
    void fetchUploadedFiles();
    void loadAdminCms();
    const onCmsUpdated = () => {
      void loadAdminCms();
    };
    window.addEventListener('twr:cms-updated', onCmsUpdated);
    return () => window.removeEventListener('twr:cms-updated', onCmsUpdated);
  }, [authReady, isAdmin, user, loadAdminCms]);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setErrorMsg(null);
    window.setTimeout(() => setStatusMsg(null), 4000);
  };

  const saveConfig = async (nextConfig: SiteConfig = draft) => {
    if (!user || !isAdmin) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const token = await user.getIdToken();
      const payload: SiteConfig = {
        ...nextConfig,
        brandName: nextConfig.brandName.trim().slice(0, 80) || 'TRADE WITH ROSE',
        tagline: nextConfig.tagline.trim().slice(0, 160) || DEFAULT_SITE_CONFIG.tagline,
        updatedAt: new Date().toISOString(),
        updatedBy: user.uid,
      };
      const resp = await fetch('/api/cms/config/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ config: payload, revisionLabel: 'Admin Save & Publish' }),
      });
      if (!resp.ok) throw new Error('Failed to save configuration.');
      window.dispatchEvent(new Event('twr:cms-updated'));
      notify('Configuration saved and published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>, onUrlReady?: (url: string) => void) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user || !isAdmin) return;

    setUploading(true);
    setErrorMsg(null);
    try {
      const token = await user.getIdToken();
      const formData = new FormData();
      formData.append('file', file);
      const resp = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = (await resp.json()) as {
        url?: string;
        filename?: string;
        originalName?: string;
        size?: number;
        mediaType?: 'image' | 'video' | 'apk';
        error?: string;
      };
      if (!resp.ok || !data.url || !data.filename) {
        setErrorMsg(data.error || 'Upload failed.');
        return;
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
          folder: String(activeModule || 'general').slice(0, 60) || 'general',
          size: typeof data.size === 'number' ? data.size : file.size,
        }),
      });

      await fetchUploadedFiles();
      window.dispatchEvent(new Event('twr:cms-updated'));
      if (onUrlReady) onUrlReady(data.url);
      notify(`Uploaded ${file.name} securely.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteUploadedFile = async (filename: string) => {
    if (!user || !isAdmin) return;
    try {
      const token = await user.getIdToken();
      const resp = await fetch(`/api/uploads/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        await fetchUploadedFiles();
        notify(`Deleted ${filename}.`);
      }
    } catch {
      setErrorMsg('Failed to remove file from storage.');
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    if (videoTitle.trim().length < 2) {
      setErrorMsg('Video title must be at least 2 characters.');
      return;
    }
    try {
      const token = await user.getIdToken();
      const base = {
        title: videoTitle.trim().slice(0, 160),
        description: videoDesc.trim().slice(0, 1200),
        category: videoCat,
        thumbnailUrl: videoThumb.trim().slice(0, 500),
        videoUrl: videoUrl.trim().slice(0, 500),
        youtubeId: youtubeId.trim().slice(0, 64),
        duration: videoDuration.trim().slice(0, 24) || '10:00',
        isPublished: videoPublished,
      };
      if (editingVideoId && !editingVideoId.startsWith('default-')) {
        await fetch(`/api/cms/videos/${encodeURIComponent(editingVideoId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(base),
        });
        notify('Video updated.');
      } else {
        await fetch('/api/cms/videos', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(base),
        });
        notify('Video added to library.');
      }
      window.dispatchEvent(new Event('twr:cms-updated'));
      setEditingVideoId(null);
      setVideoTitle('');
      setVideoDesc('');
      setVideoThumb('');
      setVideoUrl('');
      setYoutubeId('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save video.');
    }
  };

  const handleSeedStarterVideos = async () => {
    if (!user || !isAdmin) return;
    try {
      const token = await user.getIdToken();
      await fetch('/api/cms/videos/seed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items: DEFAULT_VIDEOS }),
      });
      window.dispatchEvent(new Event('twr:cms-updated'));
      notify('Starter video library seeded.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to seed videos.');
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    try {
      const token = await user.getIdToken();
      const payload = {
        title: annTitle.trim().slice(0, 140),
        body: annBody.trim().slice(0, 1000),
        category: annCat.trim().slice(0, 40) || 'Ecosystem',
        isPublished: annPublished,
      };
      if (editingAnnId) {
        await fetch(`/api/cms/announcements/${encodeURIComponent(editingAnnId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        notify('Announcement updated.');
      } else {
        await fetch('/api/cms/announcements', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        notify('Announcement created.');
      }
      window.dispatchEvent(new Event('twr:cms-updated'));
      setEditingAnnId(null);
      setAnnTitle('');
      setAnnBody('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save announcement.');
    }
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 flex items-center justify-center">
        <TradeWithRoseLoader size="md" message="Verifying administrator session..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-8 text-center space-y-5">
          <ShieldCheck className="mx-auto h-10 w-10 text-cyan-300" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Administrator Control Panel</h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Sign in with your authorized Google Administrator account to manage website content, media uploads, products, and analytics.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full rounded-xl bg-blue-600 px-5 py-3.5 text-base font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm text-slate-400 hover:text-white cursor-pointer"
          >
            Return to Public Website
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <div className="rounded-2xl border border-rose-500/30 bg-[#0A1328] p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">Administrator Access Required</h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Signed in as <span className="text-white font-medium">{user.email}</span>, which is not listed in the authorized administrator registry.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={signOutAdmin}
              className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
            >
              Public Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalPageViews = analyticsDays.reduce((acc, d) => acc + (d.totalViews || 0), 0);
  const unreadMessages = messages.filter((m) => m.status === 'new').length;
  const imageFiles = uploadedFiles.filter((f) => f.mediaType === 'image');
  const videoFiles = uploadedFiles.filter((f) => f.mediaType === 'video');

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#030712] flex flex-col lg:flex-row">
      {/* Mobile Sidebar Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#050B18] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-800 px-3 py-1.5 text-sm font-medium text-white cursor-pointer"
        >
          <Menu className="h-4 w-4" />
          <span>Modules</span>
        </button>
        <button
          type="button"
          onClick={() => saveConfig()}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save All'}</span>
        </button>
      </div>

      {/* Left Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#050B18] p-4 space-y-4`}
      >
        <div className="flex items-center justify-between px-2">
          <div>
            <div className="text-sm font-semibold text-cyan-300">Admin Console</div>
            <div className="text-xs sm:text-sm text-slate-400 truncate max-w-[180px]">{auth.currentUser?.email}</div>
          </div>
          <button
            type="button"
            onClick={signOutAdmin}
            title="Sign Out"
            className="rounded-lg border border-slate-800 p-2 text-slate-400 hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
          {MODULES.map((m) => {
            const Icon = m.icon;
            const active = activeModule === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveModule(m.id);
                  setSidebarOpen(false);
                }}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/20 text-cyan-300 border border-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="text-sm text-slate-400">
              Admin / {MODULES.find((m) => m.id === activeModule)?.label}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {MODULES.find((m) => m.id === activeModule)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-cyan-400 cursor-pointer whitespace-nowrap"
            >
              View Live Site
            </button>
            <button
              type="button"
              onClick={() => saveConfig()}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <Check className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} className="cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* MODULE 01: OVERVIEW */}
        {activeModule === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-5">
                <div className="text-sm text-slate-400">Total Pageviews</div>
                <div className="mt-2 font-mono-tabular text-3xl font-bold text-white">
                  {totalPageViews.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-5">
                <div className="text-sm text-slate-400">Video Library Items</div>
                <div className="mt-2 font-mono-tabular text-3xl font-bold text-cyan-300">
                  {videos.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-5">
                <div className="text-sm text-slate-400">Unread Inquiries</div>
                <div className="mt-2 font-mono-tabular text-3xl font-bold text-white">
                  {unreadMessages}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-5">
                <div className="text-sm text-slate-400">Uploaded Assets</div>
                <div className="mt-2 font-mono-tabular text-3xl font-bold text-white">
                  {uploadedFiles.length}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-white">Quick Section Controls</h2>
              <p className="text-sm text-slate-300">
                Persist your current default template to Firestore or jump to any module from the sidebar.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => saveConfig(draft)}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  Sync Configuration to Firestore
                </button>
                <button
                  type="button"
                  onClick={handleSeedStarterVideos}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:border-cyan-400 cursor-pointer"
                >
                  Seed Starter Video Records
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODULE 02: HOMEPAGE */}
        {activeModule === 'homepage' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <FieldInput
              label="Main Tagline"
              value={draft.tagline}
              onChange={(v) => setDraft({ ...draft, tagline: v })}
            />
            <FieldTextarea
              label="Hero Subtitle"
              value={draft.heroSubtitle}
              onChange={(v) => setDraft({ ...draft, heroSubtitle: v })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput
                label="Primary CTA Label"
                value={draft.primaryCtaLabel}
                onChange={(v) => setDraft({ ...draft, primaryCtaLabel: v })}
              />
              <FieldInput
                label="Secondary CTA Label"
                value={draft.secondaryCtaLabel}
                onChange={(v) => setDraft({ ...draft, secondaryCtaLabel: v })}
              />
            </div>
            <FieldInput
              label="About Headline"
              value={draft.about.headline}
              onChange={(v) => setDraft({ ...draft, about: { ...draft.about, headline: v } })}
            />
            <FieldTextarea
              label="Vision Statement"
              value={draft.about.vision}
              onChange={(v) => setDraft({ ...draft, about: { ...draft.about, vision: v } })}
            />
            <FieldTextarea
              label="Mission Statement"
              value={draft.about.mission}
              onChange={(v) => setDraft({ ...draft, about: { ...draft.about, mission: v } })}
            />
          </div>
        )}

        {/* MODULE 03: LOGO & BRANDING */}
        {activeModule === 'branding' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-5">
            <FieldInput
              label="Brand Name"
              value={draft.brandName}
              onChange={(v) => setDraft({ ...draft, brandName: v })}
            />
            <FieldInput
              label="Logo Image URL (leave empty for pure wordmark)"
              value={draft.logoUrl}
              onChange={(v) => setDraft({ ...draft, logoUrl: v })}
            />
            <UploadButton
              label={uploading ? 'Uploading...' : 'Upload Logo Image'}
              accept="image/*"
              disabled={uploading}
              onChange={(e) => handleUploadFile(e, (url) => setDraft({ ...draft, logoUrl: url }))}
            />
          </div>
        )}

        {/* MODULE 04: BANNERS & IMAGES */}
        {activeModule === 'media-images' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">Upload New Banner or Product Image</h2>
                  <p className="text-xs text-slate-400">JPG, PNG, WEBP up to 80MB stored securely on the backend.</p>
                </div>
                <UploadButton
                  label={uploading ? 'Uploading...' : 'Upload Image'}
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => handleUploadFile(e)}
                />
              </div>

              <div className="grid gap-4 pt-2 sm:grid-cols-2">
                <FieldInput
                  label="Hero Banner Image URL"
                  value={draft.heroBannerUrl}
                  onChange={(v) => setDraft({ ...draft, heroBannerUrl: v })}
                />
                <FieldInput
                  label="Signals Showcase Image URL"
                  value={draft.signalsApp.showcaseImageUrl}
                  onChange={(v) =>
                    setDraft({ ...draft, signalsApp: { ...draft.signalsApp, showcaseImageUrl: v } })
                  }
                />
                <FieldInput
                  label="Trading Bot Visual URL"
                  value={draft.tradingBot.showcaseImageUrl}
                  onChange={(v) =>
                    setDraft({ ...draft, tradingBot: { ...draft.tradingBot, showcaseImageUrl: v } })
                  }
                />
                <FieldInput
                  label="Academy Visual URL"
                  value={draft.academy.showcaseImageUrl}
                  onChange={(v) =>
                    setDraft({ ...draft, academy: { ...draft.academy, showcaseImageUrl: v } })
                  }
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-white">Uploaded Image Library ({imageFiles.length})</h3>
              {imageFiles.length === 0 ? (
                <p className="text-xs text-slate-400">No custom images uploaded yet.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  {imageFiles.map((f) => (
                    <div key={f.filename} className="rounded-xl border border-slate-800 bg-[#050B18] overflow-hidden">
                      <img src={f.url} alt={f.filename} className="h-32 w-full object-cover" />
                      <div className="p-3 space-y-2">
                        <div className="text-xs text-slate-300 truncate">{f.filename}</div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDraft({ ...draft, heroBannerUrl: f.url })}
                            className="rounded bg-blue-600/20 px-2 py-1 text-[11px] text-cyan-300 hover:bg-blue-600/30 cursor-pointer"
                          >
                            Set Hero
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUploadedFile(f.filename)}
                            className="rounded bg-rose-500/15 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODULE 05: BACKGROUND VIDEOS */}
        {activeModule === 'media-videos' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Hero & AI Section Background Videos</h2>
                <p className="text-xs text-slate-400">
                  Leave empty to render the interactive 3D WebGL Bitcoin/Ethereum scene on the Hero.
                </p>
              </div>
              <UploadButton
                label={uploading ? 'Uploading...' : 'Upload MP4 / WEBM'}
                accept="video/mp4,video/webm"
                disabled={uploading}
                onChange={(e) => handleUploadFile(e, (url) => setDraft({ ...draft, heroVideoUrl: url }))}
              />
            </div>

            <FieldInput
              label="Homepage Hero Background Video URL"
              value={draft.heroVideoUrl}
              onChange={(v) => setDraft({ ...draft, heroVideoUrl: v })}
            />
            <FieldInput
              label="AI Section Background Video URL"
              value={draft.aiTech.backgroundVideoUrl}
              onChange={(v) =>
                setDraft({ ...draft, aiTech: { ...draft.aiTech, backgroundVideoUrl: v } })
              }
            />

            {videoFiles.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-slate-800">
                <div className="text-xs font-medium text-slate-400">Uploaded Videos ({videoFiles.length})</div>
                {videoFiles.map((f) => (
                  <div
                    key={f.filename}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs"
                  >
                    <span className="text-slate-300 truncate max-w-xs">{f.url}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, heroVideoUrl: f.url })}
                        className="text-cyan-300 hover:underline cursor-pointer"
                      >
                        Use in Hero
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUploadedFile(f.filename)}
                        className="text-rose-400 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODULE 06: VIDEO GALLERY CRUD */}
        {activeModule === 'video-gallery' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveVideo} className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white">
                  {editingVideoId ? 'Edit Video' : 'Add New Video'}
                </h2>
                {editingVideoId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVideoId(null);
                      setVideoTitle('');
                      setVideoDesc('');
                    }}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput label="Video Title" value={videoTitle} onChange={setVideoTitle} />
                <div>
                  <label className="block text-xs font-medium text-slate-300">Category</label>
                  <select
                    value={videoCat}
                    onChange={(e) => setVideoCat(e.target.value as VideoCategory)}
                    className="mt-1 w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-sm text-white"
                  >
                    {VIDEO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <FieldInput label="YouTube Video ID (optional)" value={youtubeId} onChange={setYoutubeId} />
                <FieldInput label="Direct MP4/WebM Video URL" value={videoUrl} onChange={setVideoUrl} />
                <FieldInput label="Thumbnail Image URL" value={videoThumb} onChange={setVideoThumb} />
                <FieldInput label="Duration (e.g. 12:30)" value={videoDuration} onChange={setVideoDuration} />
              </div>

              <FieldTextarea label="Video Description" value={videoDesc} onChange={setVideoDesc} />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={videoPublished}
                      onChange={(e) => setVideoPublished(e.target.checked)}
                      className="accent-cyan-400"
                    />
                    <span>Publish immediately</span>
                  </label>
                  <UploadButton
                    label="Upload Video File"
                    accept="video/mp4,video/webm"
                    disabled={uploading}
                    onChange={(e) => handleUploadFile(e, (url) => setVideoUrl(url))}
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{editingVideoId ? 'Update Video' : 'Add Video'}</span>
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white">Managed Videos ({videos.length})</h3>
              <div className="divide-y divide-slate-800">
                {videos.map((v) => (
                  <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-white">{v.title}</div>
                      <div className="text-xs text-slate-400">
                        {v.category} · {v.isPublished ? 'Published' : 'Draft'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!v.id.startsWith('default-') && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              const token = await user.getIdToken();
                              await fetch(`/api/cms/videos/${encodeURIComponent(v.id)}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${token}`,
                                },
                                body: JSON.stringify({ isPublished: !v.isPublished }),
                              });
                              window.dispatchEvent(new Event('twr:cms-updated'));
                            }}
                            className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:border-cyan-400 cursor-pointer"
                          >
                            {v.isPublished ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVideoId(v.id);
                              setVideoTitle(v.title);
                              setVideoDesc(v.description);
                              setVideoCat(v.category);
                              setVideoThumb(v.thumbnailUrl);
                              setVideoUrl(v.videoUrl);
                              setYoutubeId(v.youtubeId);
                              setVideoDuration(v.duration);
                              setVideoPublished(v.isPublished);
                            }}
                            className="rounded border border-slate-700 px-2.5 py-1 text-xs text-cyan-300 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const token = await user.getIdToken();
                              await fetch(`/api/cms/videos/${encodeURIComponent(v.id)}`, {
                                method: 'DELETE',
                                headers: { Authorization: `Bearer ${token}` },
                              });
                              window.dispatchEvent(new Event('twr:cms-updated'));
                            }}
                            className="rounded border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODULE 07: SIGNALS APP */}
        {activeModule === 'signals-app' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <FieldInput
              label="Signals App Title"
              value={draft.signalsApp.title}
              onChange={(v) => setDraft({ ...draft, signalsApp: { ...draft.signalsApp, title: v } })}
            />
            <FieldInput
              label="Subtitle"
              value={draft.signalsApp.subtitle}
              onChange={(v) => setDraft({ ...draft, signalsApp: { ...draft.signalsApp, subtitle: v } })}
            />
            <FieldTextarea
              label="Description"
              value={draft.signalsApp.description}
              onChange={(v) => setDraft({ ...draft, signalsApp: { ...draft.signalsApp, description: v } })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput
                label="Android APK Download URL"
                value={draft.signalsApp.androidApkUrl}
                onChange={(v) =>
                  setDraft({ ...draft, signalsApp: { ...draft.signalsApp, androidApkUrl: v } })
                }
              />
              <FieldInput
                label="iOS App Store URL"
                value={draft.signalsApp.iosAppUrl}
                onChange={(v) =>
                  setDraft({ ...draft, signalsApp: { ...draft.signalsApp, iosAppUrl: v } })
                }
              />
            </div>
            <FieldInput
              label="Demo Video URL"
              value={draft.signalsApp.demoVideoUrl}
              onChange={(v) =>
                setDraft({ ...draft, signalsApp: { ...draft.signalsApp, demoVideoUrl: v } })
              }
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.signalsApp.comingSoon}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    signalsApp: { ...draft.signalsApp, comingSoon: e.target.checked },
                  })
                }
                className="accent-cyan-400"
              />
              <span>Show as Coming Soon (disables download links until ready)</span>
            </label>
          </div>
        )}

        {/* MODULE 08: TRADING BOT */}
        {activeModule === 'trading-bot' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <FieldInput
              label="Trading Bot Title"
              value={draft.tradingBot.title}
              onChange={(v) => setDraft({ ...draft, tradingBot: { ...draft.tradingBot, title: v } })}
            />
            <FieldInput
              label="Subtitle"
              value={draft.tradingBot.subtitle}
              onChange={(v) => setDraft({ ...draft, tradingBot: { ...draft.tradingBot, subtitle: v } })}
            />
            <FieldTextarea
              label="Description"
              value={draft.tradingBot.description}
              onChange={(v) => setDraft({ ...draft, tradingBot: { ...draft.tradingBot, description: v } })}
            />
            <FieldTextarea
              label="Risk Notice"
              value={draft.tradingBot.riskNotice}
              onChange={(v) => setDraft({ ...draft, tradingBot: { ...draft.tradingBot, riskNotice: v } })}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldInput
                label="Web App URL"
                value={draft.tradingBot.webAppUrl}
                onChange={(v) => setDraft({ ...draft, tradingBot: { ...draft.tradingBot, webAppUrl: v } })}
              />
              <FieldInput
                label="Android URL"
                value={draft.tradingBot.androidUrl}
                onChange={(v) => setDraft({ ...draft, tradingBot: { ...draft.tradingBot, androidUrl: v } })}
              />
              <FieldInput
                label="iOS URL"
                value={draft.tradingBot.iosUrl}
                onChange={(v) => setDraft({ ...draft, tradingBot: { ...draft.tradingBot, iosUrl: v } })}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.tradingBot.comingSoon}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    tradingBot: { ...draft.tradingBot, comingSoon: e.target.checked },
                  })
                }
                className="accent-cyan-400"
              />
              <span>Show as Coming Soon</span>
            </label>
          </div>
        )}

        {/* MODULE 09: ACADEMY */}
        {activeModule === 'academy' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-5">
            <FieldInput
              label="Academy Title"
              value={draft.academy.title}
              onChange={(v) => setDraft({ ...draft, academy: { ...draft.academy, title: v } })}
            />
            <FieldTextarea
              label="Academy Description"
              value={draft.academy.description}
              onChange={(v) => setDraft({ ...draft, academy: { ...draft.academy, description: v } })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldInput
                label="Academy Platform URL"
                value={draft.academy.platformUrl}
                onChange={(v) => setDraft({ ...draft, academy: { ...draft.academy, platformUrl: v } })}
              />
              <FieldInput
                label="Academy App Link"
                value={draft.academy.appUrl}
                onChange={(v) => setDraft({ ...draft, academy: { ...draft.academy, appUrl: v } })}
              />
            </div>

            <div className="space-y-3 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Curriculum Courses</h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      academy: {
                        ...draft.academy,
                        courses: [
                          ...draft.academy.courses,
                          {
                            id: `course-${Date.now()}`,
                            title: 'New Strategy Module',
                            level: 'Intermediate',
                            duration: '4 Modules',
                            summary: 'Course overview.',
                            topics: ['Market Structure', 'Risk Control'],
                          },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Course
                </button>
              </div>
              {draft.academy.courses.map((course, idx) => (
                <div key={course.id} className="rounded-lg border border-slate-800 bg-[#050B18] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="text"
                      value={course.title}
                      onChange={(e) => {
                        const next = [...draft.academy.courses];
                        next[idx] = { ...course, title: e.target.value };
                        setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
                      }}
                      className="flex-1 rounded border border-slate-800 bg-[#0A1328] px-3 py-1.5 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.academy.courses.filter((_, i) => i !== idx);
                        setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
                      }}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={course.summary}
                    onChange={(e) => {
                      const next = [...draft.academy.courses];
                      next[idx] = { ...course, summary: e.target.value };
                      setDraft({ ...draft, academy: { ...draft.academy, courses: next } });
                    }}
                    className="w-full rounded border border-slate-800 bg-[#0A1328] px-3 py-1.5 text-xs text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODULE 10: LIVE MARKET */}
        {activeModule === 'live-market' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.liveMarket.enabled}
                onChange={(e) =>
                  setDraft({ ...draft, liveMarket: { ...draft.liveMarket, enabled: e.target.checked } })
                }
                className="accent-cyan-400"
              />
              <span>Enable Live Market Section on Website</span>
            </label>
            <FieldInput
              label="Section Heading"
              value={draft.liveMarket.heading}
              onChange={(v) => setDraft({ ...draft, liveMarket: { ...draft.liveMarket, heading: v } })}
            />
            <FieldTextarea
              label="Section Subheading"
              value={draft.liveMarket.subheading}
              onChange={(v) => setDraft({ ...draft, liveMarket: { ...draft.liveMarket, subheading: v } })}
            />
            <FieldInput
              label="Default TradingView Symbol (e.g. BINANCE:BTCUSDT)"
              value={draft.liveMarket.defaultTradingViewSymbol}
              onChange={(v) =>
                setDraft({
                  ...draft,
                  liveMarket: { ...draft.liveMarket, defaultTradingViewSymbol: v },
                })
              }
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2 border-t border-slate-800">
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Default Exchange</span>
                <select
                  value={draft.liveMarket.defaultExchange || 'binance'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: {
                        ...draft.liveMarket,
                        defaultExchange: e.target.value as 'binance' | 'bybit' | 'okx' | 'mexc',
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                >
                  <option value="binance">Binance</option>
                  <option value="bybit">Bybit</option>
                  <option value="okx">OKX</option>
                  <option value="mexc">MEXC Spot</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Default Timeframe</span>
                <select
                  value={draft.liveMarket.defaultInterval || '15m'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: {
                        ...draft.liveMarket,
                        defaultInterval: e.target.value as NonNullable<typeof draft.liveMarket.defaultInterval>,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                >
                  {(['1m', '3m', '5m', '15m', '30m', '1h', '4h', '12h', '1d', '1w', '1M', '1Y'] as const).map(
                    (iv) => (
                      <option key={iv} value={iv}>
                        {iv === '1M' || iv === '1Y' ? iv : iv.toUpperCase()}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Default Chart Engine</span>
                <select
                  value={draft.liveMarket.defaultChartEngine || 'pro'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: {
                        ...draft.liveMarket,
                        defaultChartEngine: e.target.value as 'pro' | 'tradingview',
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                >
                  <option value="pro">Pro Real-Time Terminal</option>
                  <option value="tradingview">TradingView Embed</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Stale Stream Alert (sec)</span>
                <input
                  type="number"
                  min={8}
                  max={120}
                  value={draft.liveMarket.staleWarningSeconds ?? 18}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: {
                        ...draft.liveMarket,
                        staleWarningSeconds: Math.max(8, Number(e.target.value) || 18),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-cyan-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.liveMarket.enableOrderBookLiquidity ?? true}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    liveMarket: { ...draft.liveMarket, enableOrderBookLiquidity: e.target.checked },
                  })
                }
                className="accent-cyan-400"
              />
              <span>Enable Exchange Order Book Depth Walls in Liquidity Indicator</span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 border-t border-slate-800 pt-4">
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Main Chart Height (px)</span>
                <input
                  type="number"
                  min={680}
                  max={2200}
                  value={draft.liveMarket.chartHeightPx ?? 1560}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: {
                        ...draft.liveMarket,
                        chartHeightPx: Math.min(2200, Math.max(680, Number(e.target.value) || 1560)),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Panels Desktop Layout</span>
                <select
                  value={draft.liveMarket.panelsLayout || 'side-by-side'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: {
                        ...draft.liveMarket,
                        panelsLayout: e.target.value as 'side-by-side' | 'swapped-side-by-side' | 'stacked',
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                >
                  <option value="side-by-side">Side-by-Side (Bubbles Left · RSI Right)</option>
                  <option value="swapped-side-by-side">Swapped (RSI Left · Bubbles Right)</option>
                  <option value="stacked">Stacked Vertically</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer pt-5">
                <input
                  type="checkbox"
                  checked={draft.liveMarket.enableChartFullscreen ?? true}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: { ...draft.liveMarket, enableChartFullscreen: e.target.checked },
                    })
                  }
                  className="accent-cyan-400"
                />
                <span>Enable Chart Full-Screen Mode</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-5 border-t border-slate-800 pt-4 text-xs text-slate-200">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.liveMarket.cryptoBubblesEnabled ?? true}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: { ...draft.liveMarket, cryptoBubblesEnabled: e.target.checked },
                    })
                  }
                  className="accent-emerald-400"
                />
                <span>Enable Crypto Bubbles</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.liveMarket.cryptoBubblesVisible ?? true}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: { ...draft.liveMarket, cryptoBubblesVisible: e.target.checked },
                    })
                  }
                  className="accent-emerald-400"
                />
                <span>Show Crypto Bubbles</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.liveMarket.rsiHeatmapEnabled ?? true}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: { ...draft.liveMarket, rsiHeatmapEnabled: e.target.checked },
                    })
                  }
                  className="accent-cyan-400"
                />
                <span>Enable RSI Heatmap</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.liveMarket.rsiHeatmapVisible ?? true}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      liveMarket: { ...draft.liveMarket, rsiHeatmapVisible: e.target.checked },
                    })
                  }
                  className="accent-cyan-400"
                />
                <span>Show RSI Heatmap</span>
              </label>
            </div>
          </div>
        )}

        {/* MODULE 11: SOCIAL LINKS */}
        {activeModule === 'social-links' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 grid gap-4 sm:grid-cols-2">
            {(
              [
                ['telegram', 'Telegram URL'],
                ['discord', 'Discord Invite URL'],
                ['youtube', 'YouTube Channel URL'],
                ['instagram', 'Instagram URL'],
                ['facebook', 'Facebook URL'],
                ['tiktok', 'TikTok URL'],
                ['twitter', 'X / Twitter URL'],
                ['whatsapp', 'WhatsApp Channel URL'],
              ] as const
            ).map(([key, label]) => (
              <FieldInput
                key={key}
                label={label}
                value={draft.socialLinks[key]}
                onChange={(v) =>
                  setDraft({ ...draft, socialLinks: { ...draft.socialLinks, [key]: v } })
                }
              />
            ))}
          </div>
        )}

        {/* MODULE 12: AI TECHNOLOGY */}
        {activeModule === 'ai-tech' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.aiTech.aiAssistantEnabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    aiTech: { ...draft.aiTech, aiAssistantEnabled: e.target.checked },
                  })
                }
                className="accent-cyan-400"
              />
              <span>Enable Gemini High-Thinking AI Concept Analyzer</span>
            </label>
            <FieldInput
              label="AI Section Title"
              value={draft.aiTech.title}
              onChange={(v) => setDraft({ ...draft, aiTech: { ...draft.aiTech, title: v } })}
            />
            <FieldTextarea
              label="AI Section Description"
              value={draft.aiTech.description}
              onChange={(v) => setDraft({ ...draft, aiTech: { ...draft.aiTech, description: v } })}
            />
          </div>
        )}

        {/* MODULE 13: ANNOUNCEMENTS */}
        {activeModule === 'announcements' && (
          <div className="space-y-6">
            <form onSubmit={handleSaveAnnouncement} className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">
                {editingAnnId ? 'Edit Announcement' : 'Create Announcement'}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput label="Title" value={annTitle} onChange={setAnnTitle} />
                <FieldInput label="Category" value={annCat} onChange={setAnnCat} />
              </div>
              <FieldTextarea label="Message" value={annBody} onChange={setAnnBody} />
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={annPublished}
                    onChange={(e) => setAnnPublished(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>Publish to Website</span>
                </label>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  {editingAnnId ? 'Update' : 'Publish Announcement'}
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 divide-y divide-slate-800">
              {announcements.length === 0 && (
                <p className="text-xs text-slate-400">No announcements yet.</p>
              )}
              {announcements.map((a) => (
                <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-white">{a.title}</div>
                    <div className="text-xs text-slate-400">
                      {a.category} · {a.isPublished ? 'Published' : 'Draft'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const token = await user.getIdToken();
                        await fetch(`/api/cms/announcements/${encodeURIComponent(a.id)}`, {
                          method: 'PATCH',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`,
                          },
                          body: JSON.stringify({ isPublished: !a.isPublished }),
                        });
                        window.dispatchEvent(new Event('twr:cms-updated'));
                      }}
                      className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
                    >
                      {a.isPublished ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAnnId(a.id);
                        setAnnTitle(a.title);
                        setAnnBody(a.body);
                        setAnnCat(a.category);
                        setAnnPublished(a.isPublished);
                      }}
                      className="rounded border border-slate-700 px-2.5 py-1 text-xs text-cyan-300 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const token = await user.getIdToken();
                        await fetch(`/api/cms/announcements/${encodeURIComponent(a.id)}`, {
                          method: 'DELETE',
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        window.dispatchEvent(new Event('twr:cms-updated'));
                      }}
                      className="rounded border border-rose-500/30 p-1.5 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODULE 14: SEO */}
        {activeModule === 'seo' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <FieldInput
              label="Site Title"
              value={draft.seo.siteTitle}
              onChange={(v) => setDraft({ ...draft, seo: { ...draft.seo, siteTitle: v } })}
            />
            <FieldTextarea
              label="Meta Description"
              value={draft.seo.metaDescription}
              onChange={(v) => setDraft({ ...draft, seo: { ...draft.seo, metaDescription: v } })}
            />
            <FieldInput
              label="Keywords"
              value={draft.seo.keywords}
              onChange={(v) => setDraft({ ...draft, seo: { ...draft.seo, keywords: v } })}
            />
            <FieldInput
              label="OpenGraph Image URL"
              value={draft.seo.ogImageUrl}
              onChange={(v) => setDraft({ ...draft, seo: { ...draft.seo, ogImageUrl: v } })}
            />
            <div className="flex gap-4 pt-2 text-xs text-cyan-300">
              <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="underline">
                View Sitemap.xml
              </a>
              <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="underline">
                View Robots.txt
              </a>
            </div>
          </div>
        )}

        {/* MODULE 15: CONTACT & INBOX */}
        {activeModule === 'contact' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 grid gap-4 sm:grid-cols-2">
              <FieldInput
                label="Support Email"
                value={draft.contact.supportEmail}
                onChange={(v) => setDraft({ ...draft, contact: { ...draft.contact, supportEmail: v } })}
              />
              <FieldInput
                label="Business Email"
                value={draft.contact.businessEmail}
                onChange={(v) => setDraft({ ...draft, contact: { ...draft.contact, businessEmail: v } })}
              />
              <FieldInput
                label="Operations Region"
                value={draft.contact.regionLabel}
                onChange={(v) => setDraft({ ...draft, contact: { ...draft.contact, regionLabel: v } })}
              />
              <FieldInput
                label="Response Time"
                value={draft.contact.responseTime}
                onChange={(v) => setDraft({ ...draft, contact: { ...draft.contact, responseTime: v } })}
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white">
                Visitor Inquiries ({messages.length})
              </h3>
              {messages.length === 0 ? (
                <p className="text-xs text-slate-400">No visitor inquiries received yet.</p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {messages.map((m) => (
                    <div key={m.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-medium text-white">
                          {m.subject} — <span className="text-cyan-300">{m.name}</span> ({m.email})
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={m.status}
                            onChange={async (e) => {
                              const token = await user.getIdToken();
                              await fetch(`/api/cms/contact/${encodeURIComponent(m.id)}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${token}`,
                                },
                                body: JSON.stringify({ status: e.target.value }),
                              });
                              window.dispatchEvent(new Event('twr:cms-updated'));
                            }}
                            className="rounded border border-slate-700 bg-[#050B18] px-2 py-1 text-xs text-white"
                          >
                            <option value="new">New</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="archived">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              const token = await user.getIdToken();
                              await fetch(`/api/cms/contact/${encodeURIComponent(m.id)}`, {
                                method: 'DELETE',
                                headers: { Authorization: `Bearer ${token}` },
                              });
                              window.dispatchEvent(new Event('twr:cms-updated'));
                            }}
                            className="rounded border border-rose-500/30 p-1 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 whitespace-pre-wrap">{m.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODULE 16: LEGAL */}
        {activeModule === 'legal' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <FieldTextarea
              label="Risk Disclaimer"
              value={draft.legal.riskDisclaimer}
              onChange={(v) => setDraft({ ...draft, legal: { ...draft.legal, riskDisclaimer: v } })}
            />
            <FieldTextarea
              label="Privacy Policy"
              value={draft.legal.privacyPolicy}
              onChange={(v) => setDraft({ ...draft, legal: { ...draft.legal, privacyPolicy: v } })}
            />
            <FieldTextarea
              label="Terms & Conditions"
              value={draft.legal.termsAndConditions}
              onChange={(v) =>
                setDraft({ ...draft, legal: { ...draft.legal, termsAndConditions: v } })
              }
            />
          </div>
        )}

        {/* MODULE 17: ANALYTICS */}
        {activeModule === 'analytics' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
              <FieldInput
                label="Google Analytics 4 Measurement ID (e.g. G-XXXXXXXXXX)"
                value={draft.seo.googleAnalyticsId}
                onChange={(v) =>
                  setDraft({ ...draft, seo: { ...draft.seo, googleAnalyticsId: v } })
                }
              />
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white">Daily Visitor Telemetry</h3>
              {analyticsDays.length === 0 ? (
                <p className="text-xs text-slate-400">No pageviews logged yet.</p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {analyticsDays.map((day) => (
                    <div key={day.dateKey} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono-tabular text-white">{day.dateKey}</span>
                      <span className="font-mono-tabular text-cyan-300 font-semibold">
                        {day.totalViews} views
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODULE 18: PUBLISH CONTROLS */}
        {activeModule === 'publish' && (
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Section Visibility & Publishing</h2>
            {(
              [
                ['sitePublished', 'Website Publicly Published'],
                ['showSignalsApp', 'Signals App Showcase'],
                ['showTradingBot', 'Trading Bot Showcase'],
                ['showAcademy', 'Academy Showcase'],
                ['showRoseAiStudio', 'Rose AI Studio Showcase'],
                ['showRoseAiBusiness', 'Rose AI Business Manager Showcase'],
                ['showLiveMarket', 'Live Market Section'],
                ['showIntelligence', 'Trading Intelligence & AI Section'],
                ['showVideos', 'Video Library'],
                ['showAnnouncements', 'Homepage Announcements Banner'],
              ] as const
            ).map(([key, label]) => {
              const on = draft.publishSettings[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050B18] px-4 py-3"
                >
                  <span className="text-sm text-slate-200">{label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        publishSettings: { ...draft.publishSettings, [key]: !on },
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      on
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {on ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span>{on ? 'Published' : 'Hidden'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function FieldInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-200">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-cyan-400 focus:outline-none"
      />
    </div>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-200">{label}</label>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-cyan-400 focus:outline-none"
      />
    </div>
  );
}

function UploadButton({
  label,
  accept,
  disabled,
  onChange,
}: {
  label: string;
  accept: string;
  disabled?: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer">
      <Upload className="h-4 w-4" />
      <span>{label}</span>
      <input type="file" accept={accept} disabled={disabled} onChange={onChange} className="hidden" />
    </label>
  );
}
