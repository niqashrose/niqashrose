import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AnalyticsDay,
  AnnouncementItem,
  AppDownloadStat,
  AuditLogItem,
  ContactMessageItem,
  CustomPageItem,
  MediaAssetItem,
  RevisionItem,
  SiteConfig,
  VideoItem,
} from '../src/types/cms.ts';
import { DATA_PLATFORM_CONFIG_DIR } from './data-platform/config.ts';

export const SITE_CMS_STATE_PATH = path.join(DATA_PLATFORM_CONFIG_DIR, 'site-cms-state.json');

export interface SiteCmsStoreState {
  publishedConfig: Partial<SiteConfig> | null;
  draftConfig: Partial<SiteConfig> | null;
  videos: VideoItem[];
  announcements: AnnouncementItem[];
  customPages: CustomPageItem[];
  revisions: RevisionItem[];
  auditLogs: AuditLogItem[];
  mediaAssets: MediaAssetItem[];
  contactMessages: ContactMessageItem[];
  analytics: Record<string, AnalyticsDay>;
  appDownloadStats: Record<string, AppDownloadStat>;
}

const DEFAULT_STATE: SiteCmsStoreState = {
  publishedConfig: null,
  draftConfig: null,
  videos: [],
  announcements: [],
  customPages: [],
  revisions: [],
  auditLogs: [],
  mediaAssets: [],
  contactMessages: [],
  analytics: {},
  appDownloadStats: {},
};

let stateCache: SiteCmsStoreState | null = null;

export function makeCmsId(prefix = 'cms'): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

export function loadSiteCmsState(): SiteCmsStoreState {
  if (stateCache) return stateCache;
  try {
    if (fs.existsSync(SITE_CMS_STATE_PATH)) {
      const parsed = JSON.parse(
        fs.readFileSync(SITE_CMS_STATE_PATH, 'utf8'),
      ) as Partial<SiteCmsStoreState>;
      stateCache = {
        publishedConfig: parsed.publishedConfig ?? null,
        draftConfig: parsed.draftConfig ?? null,
        videos: Array.isArray(parsed.videos) ? parsed.videos : [],
        announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
        customPages: Array.isArray(parsed.customPages) ? parsed.customPages : [],
        revisions: Array.isArray(parsed.revisions) ? parsed.revisions : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        mediaAssets: Array.isArray(parsed.mediaAssets) ? parsed.mediaAssets : [],
        contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
        analytics:
          parsed.analytics && typeof parsed.analytics === 'object' ? parsed.analytics : {},
        appDownloadStats:
          parsed.appDownloadStats && typeof parsed.appDownloadStats === 'object'
            ? parsed.appDownloadStats
            : {},
      };
      return stateCache;
    }
  } catch {
    // fall through to defaults
  }
  stateCache = {
    ...DEFAULT_STATE,
    videos: [],
    announcements: [],
    customPages: [],
    revisions: [],
    auditLogs: [],
    mediaAssets: [],
    contactMessages: [],
    analytics: {},
    appDownloadStats: {},
  };
  return stateCache;
}

export function saveSiteCmsState(next: SiteCmsStoreState): void {
  stateCache = next;
  try {
    if (!fs.existsSync(DATA_PLATFORM_CONFIG_DIR)) {
      fs.mkdirSync(DATA_PLATFORM_CONFIG_DIR, { recursive: true });
    }
    fs.writeFileSync(SITE_CMS_STATE_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // ignore ephemeral disk errors
  }
}

export function getPublishedConfigFromStore(): Partial<SiteConfig> | null {
  return loadSiteCmsState().publishedConfig;
}
