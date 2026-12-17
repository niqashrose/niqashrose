import { useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  GripVertical,
  Layout,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CustomPageItem,
  CustomPageSection,
  PageSectionType,
  SiteConfig,
} from '../../types/cms';
import { logAudit, syncSeoSnapshot, uploadAssetFile } from './adminHelpers';

const SECTION_TYPES: Array<{ type: PageSectionType; label: string }> = [
  { type: 'hero', label: 'Hero Banner' },
  { type: 'content', label: 'Content + Text' },
  { type: 'media', label: 'Image Feature Split' },
  { type: 'features', label: 'Feature Highlights' },
  { type: 'video', label: 'Video Showcase' },
  { type: 'cta', label: 'Call To Action Banner' },
];

function createEmptySection(type: PageSectionType): CustomPageSection {
  return {
    id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    heading: type === 'hero' ? 'New Page Headline' : 'Section Headline',
    subheading: 'Trade With Rose',
    body: 'Describe key highlights, educational insights, or product specifications here.',
    mediaUrl: '',
    buttonLabel: type === 'cta' ? 'Explore Ecosystem' : '',
    buttonUrl: type === 'cta' ? '/' : '',
    backgroundColor: '#030712',
  };
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72) || 'custom-page'
  );
}

export function PageBuilderModule({
  user,
  pages,
  config,
  onNotify,
  onError,
  onPreviewSlug,
}: {
  user: User;
  pages: CustomPageItem[];
  config: SiteConfig;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  onPreviewSlug: (slug: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [ogImageUrl, setOgImageUrl] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('#030712');
  const [sections, setSections] = useState<CustomPageSection[]>([createEmptySection('hero')]);
  const [isPublished, setIsPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [uploadingSecId, setUploadingSecId] = useState<string | null>(null);
  const [confirmDeletePage, setConfirmDeletePage] = useState<CustomPageItem | null>(null);

  const loadPage = (p: CustomPageItem) => {
    setSelectedId(p.id);
    setTitle(p.title);
    setSlug(p.slug);
    setSeoTitle(p.seoTitle);
    setSeoDescription(p.seoDescription);
    setOgImageUrl(p.ogImageUrl);
    setBackgroundColor(p.backgroundColor || '#030712');
    setSections(p.sections?.length ? p.sections : [createEmptySection('hero')]);
    setIsPublished(p.isPublished);
  };

  const resetNew = () => {
    setSelectedId(null);
    setTitle('New Ecosystem Landing Page');
    setSlug(`page-${Date.now().toString().slice(-4)}`);
    setSeoTitle('');
    setSeoDescription('');
    setOgImageUrl('');
    setBackgroundColor('#030712');
    setSections([createEmptySection('hero')]);
    setIsPublished(false);
  };

  const handleSave = async (publishState: boolean) => {
    const cleanTitle = title.trim();
    const cleanSlug = slugify(slug || cleanTitle);
    if (!cleanTitle) {
      onError('Page title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        slug: cleanSlug,
        title: cleanTitle.slice(0, 140),
        seoTitle: (seoTitle || cleanTitle).slice(0, 140),
        seoDescription: seoDescription.slice(0, 320),
        ogImageUrl: ogImageUrl.slice(0, 500),
        backgroundColor: backgroundColor.slice(0, 40) || '#030712',
        sections: sections.slice(0, 30),
        isPublished: publishState,
      };

      const token = await user.getIdToken();
      if (selectedId) {
        const resp = await fetch(`/api/cms/custom-pages/${encodeURIComponent(selectedId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) throw new Error('Failed to update custom page.');
        await logAudit(
          user,
          publishState ? 'PUBLISH_CUSTOM_PAGE' : 'SAVE_CUSTOM_PAGE_DRAFT',
          `/p/${cleanSlug}`,
          cleanTitle,
        );
      } else {
        const resp = await fetch('/api/cms/custom-pages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        const data = (await resp.json().catch(() => ({}))) as { item?: { id: string } };
        if (!resp.ok || !data.item?.id) throw new Error('Failed to create custom page.');
        setSelectedId(data.item.id);
        await logAudit(
          user,
          publishState ? 'CREATE_CUSTOM_PAGE' : 'CREATE_CUSTOM_PAGE_DRAFT',
          `/p/${cleanSlug}`,
          cleanTitle,
        );
      }

      setSlug(cleanSlug);
      setIsPublished(publishState);

      if (publishState) {
        const updatedList = pages.some((p) => p.slug === cleanSlug)
          ? pages.map((p) => (p.slug === cleanSlug ? { ...p, ...payload, isPublished: true } : p))
          : [...pages, { ...payload, id: 'temp', authorUid: user.uid, isPublished: true }];
        await syncSeoSnapshot(user, config, updatedList);
      }

      window.dispatchEvent(new Event('twr:cms-updated'));
      onNotify(
        publishState
          ? `Published page "/p/${cleanSlug}" live.`
          : `Saved draft for "/p/${cleanSlug}".`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save custom page.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (p: CustomPageItem) => {
    try {
      const token = await user.getIdToken();
      const dupSlug = slugify(`${p.slug}-copy-${Date.now().toString().slice(-3)}`);
      const resp = await fetch('/api/cms/custom-pages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug: dupSlug,
          title: `${p.title} (Copy)`.slice(0, 140),
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          ogImageUrl: p.ogImageUrl,
          backgroundColor: p.backgroundColor || '#030712',
          sections: p.sections || [],
          isPublished: false,
        }),
      });
      if (!resp.ok) throw new Error('Duplicate failed.');
      await logAudit(user, 'DUPLICATE_CUSTOM_PAGE', `/p/${dupSlug}`, `Duplicated from /p/${p.slug}`);
      window.dispatchEvent(new Event('twr:cms-updated'));
      onNotify(`Duplicated page as draft "/p/${dupSlug}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Duplicate failed.');
    }
  };

  const handleDelete = async (p: CustomPageItem) => {
    try {
      const token = await user.getIdToken();
      const resp = await fetch(`/api/cms/custom-pages/${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error('Delete failed.');
      await logAudit(user, 'DELETE_CUSTOM_PAGE', `/p/${p.slug}`, p.title);
      if (selectedId === p.id) resetNew();
      setConfirmDeletePage(null);
      window.dispatchEvent(new Event('twr:cms-updated'));
      onNotify(`Deleted page "${p.title}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...sections];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setSections(next);
  };

  const handleDropSection = (dropIdx: number) => {
    if (dragIdx === null || dragIdx === dropIdx) return;
    const next = [...sections];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(dropIdx, 0, moved);
    setSections(next);
    setDragIdx(null);
  };

  const handleSectionMediaUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    secId: string,
    isVideo: boolean,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSecId(secId);
    try {
      const res = await uploadAssetFile(user, file, isVideo ? 'videos' : 'banners');
      setSections((prev) =>
        prev.map((s) => (s.id === secId ? { ...s, mediaUrl: res.url } : s)),
      );
      onNotify(`Attached "${res.originalName}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingSecId(null);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Visual Page Builder</h2>
          <p className="text-sm text-slate-400">
            Create new website pages, assemble modular sections, drag-and-drop reorder, save drafts, and publish to /p/:slug.
          </p>
        </div>

        <button
          type="button"
          onClick={resetNew}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Custom Page</span>
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-12 items-start">
        {/* Left: Saved Pages List */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-800 bg-[#0A1328] p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Saved Custom Pages ({pages.length})
          </h3>
          {pages.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              No custom pages yet. Use the editor on the right to build and publish your first page.
            </p>
          ) : (
            <div className="space-y-2">
              {pages.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl border p-3 space-y-2 transition-colors ${
                    selectedId === p.id
                      ? 'border-cyan-400/60 bg-blue-950/30'
                      : 'border-slate-800 bg-[#050B18]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => loadPage(p)}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-white">{p.title}</div>
                      <div className="font-mono-tabular text-[11px] text-cyan-300">/p/{p.slug}</div>
                    </button>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        p.isPublished
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/40'
                          : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {p.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 border-t border-slate-800/80 pt-2">
                    <button
                      type="button"
                      onClick={() => onPreviewSlug(p.slug)}
                      title="Preview Page"
                      className="rounded border border-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(p)}
                      title="Duplicate Page"
                      className="rounded border border-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePage(p)}
                      title="Delete Page"
                      className="rounded border border-rose-900/50 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Visual Page Editor */}
        <div className="xl:col-span-8 rounded-2xl border border-slate-800 bg-[#0A1328] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <Layout className="h-5 w-5 text-cyan-300" />
              <h3 className="font-display text-lg font-bold text-white">
                {selectedId ? 'Edit Custom Page' : 'Create New Page'}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <span>{isPublished ? 'Update & Keep Live' : 'Publish Page Live'}</span>
              </button>
            </div>
          </div>

          {/* Page Settings & SEO */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Page Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!selectedId) setSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Institutional Partnerships"
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">URL Slug (/p/{slugify(slug || title)})</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="institutional-partnerships"
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-cyan-200"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">SEO Title</span>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Page Background Color</span>
              <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#050B18] px-2.5 py-1.5">
                <input
                  type="color"
                  value={backgroundColor}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  className="h-6 w-8 bg-transparent border-0 cursor-pointer"
                />
                <input
                  type="text"
                  value={backgroundColor}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  className="flex-1 bg-transparent font-mono-tabular text-xs text-white"
                />
              </div>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-slate-300">SEO & Social Share Description</span>
            <input
              type="text"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
            />
          </label>

          {/* Section Builder */}
          <div className="space-y-4 border-t border-slate-800 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Page Sections (Drag to Reorder)
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {SECTION_TYPES.map((st) => (
                  <button
                    key={st.type}
                    type="button"
                    onClick={() => setSections((prev) => [...prev, createEmptySection(st.type)])}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#050B18] px-2.5 py-1.5 text-[11px] font-medium text-cyan-200 hover:border-cyan-400 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{st.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropSection(idx)}
                  className="rounded-xl border border-slate-800 bg-[#050B18] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-4 w-4 text-slate-500 cursor-grab" />
                      <span className="text-xs font-bold uppercase text-cyan-300">
                        #{idx + 1} · {sec.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        className="rounded border border-slate-800 p-1 text-slate-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === sections.length - 1}
                        className="rounded border border-slate-800 p-1 text-slate-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSections((prev) => prev.filter((s) => s.id !== sec.id))}
                        className="rounded border border-rose-900/50 p-1 text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, heading: e.target.value } : s)),
                        )
                      }
                      placeholder="Section Heading"
                      className="rounded-lg border border-slate-800 bg-[#0A1328] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={sec.subheading}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, subheading: e.target.value } : s)),
                        )
                      }
                      placeholder="Eyebrow / Subheading"
                      className="rounded-lg border border-slate-800 bg-[#0A1328] px-3 py-2 text-xs text-white"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={sec.body}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((s) => (s.id === sec.id ? { ...s, body: e.target.value } : s)),
                      )
                    }
                    placeholder="Section content text..."
                    className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-3 py-2 text-xs text-white"
                  />

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-1 flex gap-1.5">
                      <input
                        type="text"
                        value={sec.mediaUrl}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((s) => (s.id === sec.id ? { ...s, mediaUrl: e.target.value } : s)),
                          )
                        }
                        placeholder="Image/Video URL"
                        className="flex-1 min-w-0 rounded-lg border border-slate-800 bg-[#0A1328] px-2.5 py-1.5 text-xs text-white"
                      />
                      <label className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-cyan-300 cursor-pointer shrink-0 flex items-center">
                        <Upload className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept={sec.type === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                          onChange={(e) => handleSectionMediaUpload(e, sec.id, sec.type === 'video')}
                          disabled={uploadingSecId === sec.id}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={sec.buttonLabel}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, buttonLabel: e.target.value } : s)),
                        )
                      }
                      placeholder="Button Label (Optional)"
                      className="rounded-lg border border-slate-800 bg-[#0A1328] px-3 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={sec.buttonUrl}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, buttonUrl: e.target.value } : s)),
                        )
                      }
                      placeholder="Button Link (/market)"
                      className="rounded-lg border border-slate-800 bg-[#0A1328] px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Delete Page */}
      {confirmDeletePage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-800/60 bg-[#0A1328] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">Delete Custom Page?</h3>
            <p className="text-sm text-slate-300">
              Permanently delete <span className="font-semibold text-white">{confirmDeletePage.title}</span> (/p/{confirmDeletePage.slug})?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeletePage(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeletePage)}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Delete Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
