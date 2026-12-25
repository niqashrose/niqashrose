import { useEffect, useState } from 'react';
import { ArrowRight, Download, Smartphone } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export type ApkAppStatusItem = {
  configured: boolean;
  ready: boolean;
  endpoint: string;
  filename: string;
  fileSize: string | null;
  version: string;
  source: 'env' | 'cms' | 'none';
  downloadClicks?: number;
};

export type EcosystemAppId =
  | 'signals'
  | 'trading-bot'
  | 'academy'
  | 'rose-ai-studio'
  | 'rose-ai-business';

export type ApkStatusResponse = {
  loaded: boolean;
  configured: boolean;
  ready: boolean;
  endpoint: string;
  filename: string;
  fileSize: string | null;
  version: string;
  apps: Partial<Record<'android' | EcosystemAppId, ApkAppStatusItem>>;
};

const DEFAULT_APK_STATUS: ApkStatusResponse = {
  loaded: false,
  configured: true,
  ready: true,
  endpoint: '/api/download/apk/android',
  filename: 'app-release.apk',
  fileSize: null,
  version: '1.0.0',
  apps: {},
};

export function useAndroidApkStatus(): ApkStatusResponse {
  const [status, setStatus] = useState<ApkStatusResponse>(DEFAULT_APK_STATUS);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch('/api/download/apk/status', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || typeof data !== 'object') return;
        setStatus({
          loaded: true,
          configured: Boolean(data.configured),
          ready: Boolean(data.ready),
          endpoint:
            typeof data.endpoint === 'string' && data.endpoint.startsWith('/api/download/apk/')
              ? data.endpoint
              : '/api/download/apk/android',
          filename: typeof data.filename === 'string' && data.filename ? data.filename : 'app-release.apk',
          fileSize: typeof data.fileSize === 'string' && data.fileSize ? data.fileSize : null,
          version: typeof data.version === 'string' && data.version ? data.version : '1.0.0',
          apps: data.apps && typeof data.apps === 'object' ? data.apps : {},
        });
      })
      .catch(() => {
        if (active) {
          setStatus((prev) => ({ ...prev, loaded: true }));
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return status;
}

export function AndroidAppDownloadButton({
  status,
}: {
  status: ApkStatusResponse;
  onPendingClick?: () => void;
}) {
  const { trackAppDownloadClick } = useSite();
  const downloadEndpoint = status.endpoint || '/api/download/apk/android';

  const handleClick = () => {
    trackAppDownloadClick('signals');
  };

  return (
    <a
      href={downloadEndpoint}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      aria-label="Download Android App"
      data-testid="download-android-app-btn"
      data-apk-ready="true"
      className="twr-radius twr-multicolor-animated-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-base font-bold text-white cursor-pointer whitespace-nowrap transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030712]"
    >
      <Download className="twr-dl-icon-anim h-4 w-4 shrink-0" />
      <span>Download Android App</span>
      {status.fileSize && (
        <span className="hidden sm:inline font-mono-tabular text-xs font-semibold text-white/90">
          · {status.fileSize}
        </span>
      )}
    </a>
  );
}

export function Wave3DActionButton({
  label,
  onClick,
  testId,
}: {
  label: string;
  onClick: () => void;
  testId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-testid={testId}
      className="twr-radius twr-multicolor-animated-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-base font-bold text-white cursor-pointer whitespace-nowrap transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030712]"
    >
      <span>{label}</span>
      <ArrowRight className="h-4 w-4 shrink-0" />
    </button>
  );
}

export function AndroidApkPendingNotice(_props: {
  status: ApkStatusResponse;
  onDismiss: () => void;
}) {
  return null;
}

export function AppCardDownloadButton({
  appId,
  appName,
  apkUrl,
  comingSoon,
  apkEnabled,
  fileSize,
  apkStatus,
}: {
  appId: EcosystemAppId;
  appName: string;
  apkUrl?: string;
  comingSoon?: boolean;
  apkEnabled?: boolean;
  fileSize?: string;
  apkStatus: ApkStatusResponse;
}) {
  const { trackAppDownloadClick } = useSite();
  const serverEntry = apkStatus.apps[appId];
  const isExternalHttps = /^https:\/\//i.test(String(apkUrl || '').trim());
  const isReady = Boolean(serverEntry?.ready || (!comingSoon && apkEnabled && isExternalHttps));
  const resolvedFileSize = String(fileSize || serverEntry?.fileSize || '').trim();

  if (isReady) {
    return (
      <a
        href={`/api/download/apk/${appId}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackAppDownloadClick(appId)}
        aria-label={`Download Android App — ${appName}`}
        data-testid={`app-card-download-${appId}`}
        data-apk-ready="true"
        className="twr-radius twr-multicolor-animated-btn w-full inline-flex min-h-[44px] items-center justify-center gap-2 px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white cursor-pointer whitespace-nowrap transition-all hover:scale-[1.015] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030712]"
      >
        <Download className="twr-dl-icon-anim h-4 w-4 shrink-0" />
        <span>Download Android App</span>
        {resolvedFileSize && (
          <span className="font-mono-tabular text-[11px] sm:text-xs font-semibold text-white/90">
            · {resolvedFileSize}
          </span>
        )}
      </a>
    );
  }

  return (
    <div
      role="status"
      aria-label={`${appName} Android App — Coming Soon`}
      data-testid={`app-card-download-${appId}`}
      data-apk-ready="false"
      className="twr-radius w-full inline-flex items-center justify-center gap-2 border border-slate-700/80 bg-[#050C1F]/95 px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-slate-300 select-none"
    >
      <Smartphone className="h-4 w-4 text-slate-400 shrink-0" />
      <span>Coming Soon</span>
    </div>
  );
}
