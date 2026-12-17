const rawApiBase = (import.meta.env.VITE_DATA_PLATFORM_API_BASE as string | undefined) || '';
export const DATA_PLATFORM_API_BASE = rawApiBase.replace(/\/+$/, '');

export function dataPlatformApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return DATA_PLATFORM_API_BASE ? `${DATA_PLATFORM_API_BASE}${normalized}` : normalized;
}

export function dataPlatformWsUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (DATA_PLATFORM_API_BASE) {
    const wsBase = DATA_PLATFORM_API_BASE.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
    return `${wsBase}${normalized}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${normalized}`;
}
