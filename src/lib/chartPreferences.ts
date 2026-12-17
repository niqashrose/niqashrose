import {
  DEFAULT_INDICATOR_SETTINGS,
  type IndicatorId,
  type IndicatorSettingsMap,
  type UserChartPreferences,
} from '../types/indicators';
import type { LiveMarketConfig } from '../types/cms';
import type { ExchangeId, KlineInterval } from '../types/market';

const STORAGE_KEY = 'twr_chart_prefs_v3';

const VALID_INTERVALS = new Set<KlineInterval>([
  '1m',
  '3m',
  '5m',
  '15m',
  '30m',
  '1h',
  '4h',
  '12h',
  '1d',
  '1w',
  '1M',
  '1Y',
]);

function sanitizeInterval(raw: unknown, fallback: KlineInterval): KlineInterval {
  if (raw === '2h') return '1h';
  if (raw === '6h') return '4h';
  if (typeof raw === 'string' && VALID_INTERVALS.has(raw as KlineInterval)) {
    return raw as KlineInterval;
  }
  return fallback;
}

export function buildDefaultIndicatorsFromCms(
  defaultIds?: IndicatorId[],
): IndicatorSettingsMap {
  // Keep ONLY the standard Fair Value Gap (FVG) indicator; all extra overlays remain disabled.
  const fvgEnabled = defaultIds === undefined ? true : defaultIds.includes('fvg');
  return {
    fvg: { ...DEFAULT_INDICATOR_SETTINGS.fvg, enabled: fvgEnabled, visible: true },
    normalFvg: {
      ...DEFAULT_INDICATOR_SETTINGS.normalFvg,
      enabled: false,
      visible: false,
    },
    liquidity: {
      ...DEFAULT_INDICATOR_SETTINGS.liquidity,
      enabled: false,
      visible: false,
      showOrderBook: false,
    },
    volume: {
      ...DEFAULT_INDICATOR_SETTINGS.volume,
      enabled: false,
      visible: false,
    },
    vsa: { ...DEFAULT_INDICATOR_SETTINGS.vsa, enabled: false, visible: false },
    priceAction: {
      ...DEFAULT_INDICATOR_SETTINGS.priceAction,
      enabled: false,
      visible: false,
    },
  };
}

export function loadUserChartPreferences(liveCfg?: LiveMarketConfig): UserChartPreferences {
  const defaultPrefs: UserChartPreferences = {
    interval: sanitizeInterval(liveCfg?.defaultInterval, '15m'),
    exchangeId: (liveCfg?.defaultExchange as ExchangeId) || 'binance',
    marketType: 'spot',
    pair: 'BTCUSDT',
    chartEngine: liveCfg?.defaultChartEngine || 'pro',
    showWatermarkLogo: true,
    indicators: buildDefaultIndicatorsFromCms(liveCfg?.defaultIndicators),
  };

  if (typeof window === 'undefined') return defaultPrefs;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPrefs;
    const parsed = JSON.parse(raw) as Partial<UserChartPreferences>;
    return {
      interval: sanitizeInterval(parsed.interval, defaultPrefs.interval),
      exchangeId: parsed.exchangeId || defaultPrefs.exchangeId,
      marketType: parsed.marketType || defaultPrefs.marketType,
      pair: parsed.pair || defaultPrefs.pair,
      chartEngine: parsed.chartEngine || defaultPrefs.chartEngine,
      showWatermarkLogo:
        typeof parsed.showWatermarkLogo === 'boolean'
          ? parsed.showWatermarkLogo
          : defaultPrefs.showWatermarkLogo,
      indicators: {
        fvg: { ...defaultPrefs.indicators.fvg, ...(parsed.indicators?.fvg || {}) },
        normalFvg: { ...DEFAULT_INDICATOR_SETTINGS.normalFvg, enabled: false, visible: false },
        liquidity: {
          ...DEFAULT_INDICATOR_SETTINGS.liquidity,
          enabled: false,
          visible: false,
          showOrderBook: false,
        },
        volume: { ...DEFAULT_INDICATOR_SETTINGS.volume, enabled: false, visible: false },
        vsa: { ...DEFAULT_INDICATOR_SETTINGS.vsa, enabled: false, visible: false },
        priceAction: { ...DEFAULT_INDICATOR_SETTINGS.priceAction, enabled: false, visible: false },
      },
    };
  } catch {
    return defaultPrefs;
  }
}

export function saveUserChartPreferences(prefs: UserChartPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function exchangeLabelFromId(id: ExchangeId): 'Binance' | 'Bybit' | 'OKX' | 'MEXC' {
  if (id === 'bybit') return 'Bybit';
  if (id === 'okx') return 'OKX';
  if (id === 'mexc') return 'MEXC';
  return 'Binance';
}

export function formatPairForExchange(
  baseCoin: string,
  exchangeId: ExchangeId,
  marketType: 'spot' | 'futures',
): { pair: string; displayPair: string; tvSymbol: string } {
  const cleaned = baseCoin
    .toUpperCase()
    .replace(/(-USDT-SWAP|-USDT|USDTSWAP|USDT)$/i, '')
    .replace(/[^A-Z0-9]/g, '');
  const sym = cleaned || 'BTC';
  if (exchangeId === 'okx') {
    const pair = marketType === 'futures' ? `${sym}-USDT-SWAP` : `${sym}-USDT`;
    return {
      pair,
      displayPair: marketType === 'futures' ? `${sym}/USDT PERP` : `${sym}/USDT`,
      tvSymbol: marketType === 'futures' ? `OKX:${sym}USDT.P` : `OKX:${sym}USDT`,
    };
  }
  const pair = `${sym}USDT`;
  const tvPrefix =
    exchangeId === 'bybit' ? 'BYBIT' : exchangeId === 'mexc' ? 'MEXC' : 'BINANCE';
  return {
    pair,
    displayPair: marketType === 'futures' ? `${sym}/USDT PERP` : `${sym}/USDT`,
    tvSymbol: marketType === 'futures' ? `${tvPrefix}:${pair}.P` : `${tvPrefix}:${pair}`,
  };
}
