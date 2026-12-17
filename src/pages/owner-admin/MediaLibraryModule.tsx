import { useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  FileArchive,
  FolderOpen,
  Image as ImageIcon,
  Music,
  Pencil,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import type { MediaAssetItem } from '../../types/cms';
import { formatBytes, logAudit, uploadAssetFile } from './adminHelpers';

const MEDIA_FOLDERS = [
  'all',
  'banners',
  'videos',
  'audio',
  'logos',
  'screenshots',
  'thumbnails',
  'animations',
  'apks',
];

export function MediaLibraryModule({
  user,
  assets,
  onNotify,
  onError,
}: {
  user: User;
  assets: MediaAssetItem[];
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [uploadFolder, setUploadFolder] = useState('banners');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingAsset, setEditingAsset] = useState<MediaAssetItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editFolder, setEditFolder] = useState('banners');
  const [previewAsset, setPreviewAsset] = useState<MediaAssetItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MediaAssetItem | null>(null);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadAssetFile(user, file, uploadFolder);
      onNotify(`Uploaded "${result.originalName}" to ${uploadFolder}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveRename = async () => {
    if (!editingAsset) return;
    try {
      const token = await user.getIdToken();
      const resp = await fetch(`/api/cms/media/${encodeURIComponent(editingAsset.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName.trim().slice(0, 160) || editingAsset.name,
          folder: editFolder.slice(0, 60),
        }),
      });
      if (!resp.ok) throw new Error('Failed to update media metadata.');
      await logAudit(user, 'RENAME_ASSET', editingAsset.name, `Renamed/moved to "${editFolder}"`);
      setEditingAsset(null);
      window.dispatchEvent(new Event('twr:cms-updated'));
      onNotify('Media item updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update media metadata.');
    }
  };

  const handleDelete = async (asset: MediaAssetItem) => {
    try {
      const token = await user.getIdToken();
      if (asset.filename) {
        await fetch(`/api/uploads/${encodeURIComponent(asset.filename)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      await fetch(`/api/cms/media/${encodeURIComponent(asset.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await logAudit(user, 'DELETE_ASSET', asset.name, `Removed ${asset.url}`);
      setConfirmDelete(null);
      window.dispatchEvent(new Event('twr:cms-updated'));
      onNotify(`Deleted "${asset.name}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const copyUrl = async (asset: MediaAssetItem) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const filtered = assets.filter((a) => {
    const matchesFolder = selectedFolder === 'all' || a.folder === selectedFolder;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.folder.toLowerCase().includes(q) ||
      a.mediaType.toLowerCase().includes(q);
    return matchesFolder && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Centralized Media Library</h2>
          <p className="text-sm text-slate-400">
            Upload, organize, preview, rename, and manage images, videos, logos, animations, and Android APK builds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            aria-label="Target upload folder"
            className="rounded-lg border border-slate-700 bg-[#070E20] px-3 py-2 text-xs text-white"
          >
            {MEDIA_FOLDERS.filter((f) => f !== 'all').map((folder) => (
              <option key={folder} value={folder}>
                Folder: {folder}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Asset / APK'}</span>
            <input
              type="file"
              accept="image/*,video/mp4,video/webm,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac,audio/webm,.mp3,.wav,.ogg,.m4a,.aac,.apk"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Filters & Folder Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0A1328] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {MEDIA_FOLDERS.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setSelectedFolder(folder)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors ${
                selectedFolder === folder
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-800 bg-[#050B18] text-slate-300 hover:border-slate-700'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>{folder}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search filename or type..."
            className="w-full rounded-lg border border-slate-800 bg-[#050B18] pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Media Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-12 text-center text-sm text-slate-400">
          No uploaded media matches the selected folder or search filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((asset) => (
            <div key={asset.id} className="rounded-xl border border-slate-800 bg-[#0A1328] overflow-hidden flex flex-col">
              <button
                type="button"
                onClick={() => setPreviewAsset(asset)}
                className="relative h-40 w-full bg-[#050B18] flex items-center justify-center overflow-hidden cursor-pointer group"
              >
                {asset.mediaType === 'image' ? (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : asset.mediaType === 'video' ? (
                  <div className="flex flex-col items-center gap-2 text-cyan-300">
                    <Video className="h-8 w-8" />
                    <span className="text-xs font-medium">Preview Video</span>
                  </div>
                ) : asset.mediaType === 'audio' ? (
                  <div className="flex flex-col items-center gap-2 text-sky-300">
                    <Music className="h-8 w-8" />
                    <span className="text-xs font-medium">Preview Audio</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-emerald-300">
                    <FileArchive className="h-8 w-8" />
                    <span className="text-xs font-mono-tabular">Android APK Build</span>
                  </div>
                )}
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-cyan-300">
                    <span>{asset.folder}</span>
                    <span className="font-mono-tabular text-slate-400">{formatBytes(asset.size)}</span>
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-white truncate" title={asset.name}>
                    {asset.name}
                  </h4>
                  <p className="mt-0.5 text-[11px] font-mono-tabular text-slate-400 truncate">
                    {asset.url}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-800 pt-3 gap-2">
                  <button
                    type="button"
                    onClick={() => copyUrl(asset)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-400 cursor-pointer"
                  >
                    {copiedId === asset.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedId === asset.id ? 'Copied' : 'URL'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAsset(asset);
                        setEditName(asset.name);
                        setEditFolder(asset.folder);
                      }}
                      title="Rename or Move Folder"
                      className="rounded-md border border-slate-700 p-1.5 text-slate-300 hover:text-white cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(asset)}
                      title="Delete Asset"
                      className="rounded-md border border-rose-900/60 bg-rose-950/30 p-1.5 text-rose-300 hover:bg-rose-900/50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rename / Move Modal */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0A1328] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Edit Media Item</h3>
              <button type="button" onClick={() => setEditingAsset(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Display Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Folder</label>
                <select
                  value={editFolder}
                  onChange={(e) => setEditFolder(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 text-sm text-white"
                >
                  {MEDIA_FOLDERS.filter((f) => f !== 'all').map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveRename}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-800/60 bg-[#0A1328] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">Confirm Asset Deletion</h3>
            <p className="text-sm text-slate-300">
              Are you sure you want to permanently delete <span className="font-semibold text-white">{confirmDelete.name}</span>? Any page referencing this URL will lose the asset.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDelete)}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-[#0A1328] overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                {previewAsset.mediaType === 'image' ? (
                  <ImageIcon className="h-4 w-4 text-cyan-300" />
                ) : (
                  <Video className="h-4 w-4 text-cyan-300" />
                )}
                <span>{previewAsset.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 bg-[#030712] flex justify-center">
              {previewAsset.mediaType === 'image' ? (
                <img
                  src={previewAsset.url}
                  alt={previewAsset.name}
                  className="max-h-[65vh] object-contain rounded-lg"
                />
              ) : previewAsset.mediaType === 'video' ? (
                <video src={previewAsset.url} controls className="max-h-[65vh] w-full rounded-lg" />
              ) : previewAsset.mediaType === 'audio' ? (
                <div className="p-8 w-full max-w-lg text-center space-y-4">
                  <Music className="h-12 w-12 text-cyan-300 mx-auto" />
                  <div className="text-sm font-semibold text-white">{previewAsset.name}</div>
                  <audio src={previewAsset.url} controls className="w-full" />
                </div>
              ) : (
                <div className="p-10 text-center space-y-3">
                  <FileArchive className="h-12 w-12 text-emerald-400 mx-auto" />
                  <div className="text-sm font-semibold text-white">{previewAsset.filename}</div>
                  <div className="text-xs text-slate-400">{formatBytes(previewAsset.size)}</div>
                  <a
                    href={previewAsset.url}
                    download
                    className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Download File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
