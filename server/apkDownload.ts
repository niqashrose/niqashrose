export type ApkAppId =
  | 'android'
  | 'signals'
  | 'trading-bot'
  | 'academy'
  | 'rose-ai-studio'
  | 'rose-ai-business';

export const VALID_APK_APP_IDS: readonly ApkAppId[] = [
  'android',
  'signals',
  'trading-bot',
  'academy',
  'rose-ai-studio',
  'rose-ai-business',
];

export const DEFAULT_ANDROID_APK_URL =
  'https://github.com/niqashrose/rose-ai-signal/releases/download/v1.0.0/app-release.apk';

export interface ApkValidationResult {
  valid: boolean;
  url?: string;
  reason?: string;
}

export interface SnapshotAppApkConfig {
  apkUrl?: string;
  apkFilename?: string;
  apkFileSize?: string;
  version?: string;
  enabled?: boolean;
  comingSoon?: boolean;
}

export interface ResolvedApkTarget {
  appId: ApkAppId;
  configured: boolean;
  ready: boolean;
  url: string | null;
  source: 'env' | 'cms' | 'none';
  filename: string;
  fileSize: string;
  version: string;
  error?: string;
}

const PRIVATE_OR_LOCAL_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^0\.0\.0\.0$/,
  /^127\./,
  /^10\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/i,
  /^\[?fe80:/i,
  /^\[?fc[0-9a-f]{2}:/i,
  /^\[?fd[0-9a-f]{2}:/i,
  /^metadata\.google\.internal$/i,
];

function isBlockedHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  if (!normalized) return true;
  if (!normalized.includes('.') && !normalized.includes(':')) {
    return true;
  }
  return PRIVATE_OR_LOCAL_HOST_PATTERNS.some((re) => re.test(normalized));
}

/**
 * Validates that a configured APK download link is a permanent external HTTPS URL.
 * Rejects temporary Cloud Run local storage paths (/uploads/...), plain HTTP,
 * dangerous URI schemes, embedded credentials, and private/loopback addresses.
 */
export function validateExternalHttpsApkUrl(rawUrl: string | undefined | null): ApkValidationResult {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'No external HTTPS APK URL is configured.' };
  }

  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/') || trimmed.startsWith('./')) {
    return {
      valid: false,
      reason:
        'Temporary Cloud Run local storage (/uploads/) is disabled for APKs. Provide a permanent external HTTPS URL.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid external APK download URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      reason: 'Only permanent external HTTPS URLs (https://...) are allowed for APK downloads.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      reason: 'APK download URL must not contain embedded credentials.',
    };
  }

  if (isBlockedHost(parsed.hostname)) {
    return {
      valid: false,
      reason: 'APK download URL must point to a public external HTTPS host.',
    };
  }

  return { valid: true, url: parsed.toString() };
}

export function isValidApkAppId(value: string): value is ApkAppId {
  return (VALID_APK_APP_IDS as readonly string[]).includes(value);
}

function defaultFilenameForApp(appId: ApkAppId): string {
  switch (appId) {
    case 'android':
      return 'app-release.apk';
    case 'signals':
      return 'trade-with-rose-signals.apk';
    case 'trading-bot':
      return 'trade-with-rose-bot.apk';
    case 'academy':
      return 'trade-with-rose-academy.apk';
    case 'rose-ai-studio':
      return 'rose-ai-studio.apk';
    case 'rose-ai-business':
      return 'rose-ai-business-manager.apk';
  }
}

function resolveEnvUrlForApp(
  appId: ApkAppId,
  env: Record<string, string | undefined>,
): string | undefined {
  switch (appId) {
    case 'android':
      return env.ANDROID_APK_URL || env.SIGNALS_APK_URL;
    case 'signals':
      return env.SIGNALS_APK_URL || env.ANDROID_APK_URL;
    case 'trading-bot':
      return env.TRADING_BOT_APK_URL;
    case 'academy':
      return env.ACADEMY_APK_URL;
    case 'rose-ai-studio':
      return env.ROSE_AI_STUDIO_APK_URL;
    case 'rose-ai-business':
      return env.ROSE_AI_BUSINESS_APK_URL;
  }
}

export function resolveApkDownloadTarget(
  appId: ApkAppId,
  options: {
    env?: Record<string, string | undefined>;
    snapshotApps?: Partial<
      Record<
        'signals' | 'trading-bot' | 'academy' | 'rose-ai-studio' | 'rose-ai-business',
        SnapshotAppApkConfig
      >
    >;
  } = {},
): ResolvedApkTarget {
  const env = options.env ?? process.env;
  const snapshotApps = options.snapshotApps ?? {};

  const fallbackCmsApp =
    appId === 'android' ? snapshotApps.signals : snapshotApps[appId];

  const filename =
    (appId === 'android' ? env.ANDROID_APK_FILENAME : undefined)?.trim() ||
    fallbackCmsApp?.apkFilename?.trim() ||
    defaultFilenameForApp(appId);

  const fileSize =
    (appId === 'android' || appId === 'signals' ? env.ANDROID_APK_SIZE : undefined)?.trim() ||
    fallbackCmsApp?.apkFileSize?.trim() ||
    '';

  const version =
    (appId === 'android' || appId === 'signals' ? env.ANDROID_APK_VERSION : undefined)?.trim() ||
    fallbackCmsApp?.version?.trim() ||
    '1.0.0';

  // 1. Permanent environment variable (survives all Cloud Run restarts & deployments)
  const envRaw = resolveEnvUrlForApp(appId, env);
  if (envRaw && envRaw.trim()) {
    const check = validateExternalHttpsApkUrl(envRaw);
    if (check.valid && check.url) {
      return {
        appId,
        configured: true,
        ready: true,
        url: check.url,
        source: 'env',
        filename,
        fileSize,
        version,
      };
    }
    return {
      appId,
      configured: false,
      ready: false,
      url: null,
      source: 'none',
      filename,
      fileSize,
      version,
      error: check.reason || 'Configured environment APK URL is invalid.',
    };
  }

  // 2. Published CMS external HTTPS URL (only if enabled, not comingSoon, and strictly external HTTPS)
  if (fallbackCmsApp?.apkUrl && fallbackCmsApp.apkUrl.trim()) {
    if (fallbackCmsApp.comingSoon || fallbackCmsApp.enabled === false) {
      return {
        appId,
        configured: false,
        ready: false,
        url: null,
        source: 'none',
        filename,
        fileSize,
        version,
        error: 'APK download is currently paused or marked Coming Soon.',
      };
    }

    const check = validateExternalHttpsApkUrl(fallbackCmsApp.apkUrl);
    if (check.valid && check.url) {
      return {
        appId,
        configured: true,
        ready: true,
        url: check.url,
        source: 'cms',
        filename,
        fileSize,
        version,
      };
    }
    return {
      appId,
      configured: false,
      ready: false,
      url: null,
      source: 'none',
      filename,
      fileSize,
      version,
      error: check.reason || 'Invalid external HTTPS APK URL.',
    };
  }

  return {
    appId,
    configured: false,
    ready: false,
    url: null,
    source: 'none',
    filename,
    fileSize,
    version,
    error:
      'Android APK has not been uploaded yet. Upload app-release.apk to permanent external HTTPS hosting and configure ANDROID_APK_URL.',
  };
}
