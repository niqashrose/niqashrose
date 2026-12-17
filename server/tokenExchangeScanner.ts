import type {
  TokenExchangeListingItem,
  TokenExchangeScannerResponse,
} from '../src/types/market.ts';

interface ExchangeCatalogEntry {
  exchangeId: string;
  exchange: string;
  marketType: 'spot' | 'futures';
  pair: string;
  baseSymbol: string;
  canonicalKey: string;
  quoteAsset: string;
  lastPrice: number | null;
  volume24hUsd: number | null;
}

interface CatalogSnapshot {
  spotByCanonical: Map<string, Map<string, ExchangeCatalogEntry>>;
  futuresByCanonical: Map<string, Map<string, ExchangeCatalogEntry>>;
  spotVenuesActive: number;
  futuresVenuesActive: number;
  updatedAt: number;
}

const CATALOG_TTL_MS = 90_000;
const FETCH_TIMEOUT_MS = 7_500;

let cachedCatalog: CatalogSnapshot | null = null;
let inflightCatalog: Promise<CatalogSnapshot> | null = null;

const QUOTE_PRIORITY: Record<string, number> = {
  USDT: 100,
  USDC: 85,
  USD: 80,
  UST: 75,
  FDUSD: 70,
  BUSD: 60,
  BTC: 40,
  ETH: 35,
  EUR: 30,
};

function quoteRank(quote: string): number {
  return QUOTE_PRIORITY[quote.toUpperCase()] ?? 10;
}

/**
 * Normalize any user or exchange token string into a canonical uppercase base ticker.
 * Handles pairs like BTCUSDT, BTC-USDT-SWAP, 1000PEPEUSDT, kPEPE, XBTUSDTM, PF_XBTUSD, etc.
 */
export function normalizeScannerBaseSymbol(raw: string): string {
  let s = String(raw || '').trim().toUpperCase();
  if (!s) return '';

  // Remove exchange prefix like BINANCE:BTCUSDT.P
  if (s.includes(':')) {
    const parts = s.split(':');
    s = parts[parts.length - 1];
  }
  s = s.replace(/\.P$/i, '');

  // Strip common perpetual/swap suffixes before splitting
  s = s.replace(/([-_/])(SWAP|PERP|PERPETUAL)$/i, '');
  s = s.replace(/^(PF_|PI_|FI_)/i, '');

  // If delimited pair (BTC-USDT, BTC_USDT, BTC/USDT), take the base part
  const delimited = s.split(/[-_/]/);
  if (delimited.length >= 2 && delimited[0].length >= 1) {
    s = delimited[0];
  } else {
    // Strip known concatenated quote suffixes when length remains valid
    const suffixes = ['USDTM', 'USDCM', 'PERP', 'USDT', 'USDC', 'FDUSD', 'BUSD', 'TUSD', 'USDE', 'USD', 'UST'];
    for (const suf of suffixes) {
      if (suf === 'TUSD' && (s === 'XBTUSD' || s === 'XXBTUSD')) continue;
      if (s.endsWith(suf) && s.length > suf.length) {
        s = s.slice(0, -suf.length);
        break;
      }
    }
  }

  // Strip multiplier prefixes (1000PEPE -> PEPE, 1000000MOG -> MOG, 1MBABYDOGE -> BABYDOGE)
  s = s.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '');

  // Kraken/Bitfinex/Hyperliquid aliases
  if (/^K[A-Z]{2,}$/.test(s) && raw.trim().startsWith('k')) {
    s = s.slice(1);
  }
  if (s === 'XBT' || s === 'XXBT') return 'BTC';
  if (s === 'XETH') return 'ETH';
  if (s === 'XXRP') return 'XRP';
  if (s === 'XLTC') return 'LTC';
  if (s === 'XXLM') return 'XLM';
  if (s === 'XXDG' || s === 'XDG') return 'DOGE';

  return s.replace(/[^A-Z0-9]/g, '');
}

/**
 * Parse a concatenated exchange symbol (e.g. BTCUSDT, 1000PEPEUSDT) into { base, quote }.
 */
export function parseConcatenatedPair(symbol: string): { base: string; quote: string } | null {
  const clean = String(symbol || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return null;
  const quotes = ['USDT', 'USDC', 'FDUSD', 'TUSD', 'BUSD', 'USDE', 'USD', 'UST', 'EUR', 'BTC', 'ETH'];
  for (const q of quotes) {
    if (clean.endsWith(q) && clean.length > q.length) {
      return { base: clean.slice(0, -q.length), quote: q };
    }
  }
  return null;
}

function toFiniteNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

async function fetchJsonWithTimeout<T>(url: string, init?: RequestInit): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TradeWithRose-ExchangeScanner/1.0',
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function addEntry(
  store: Map<string, Map<string, ExchangeCatalogEntry>>,
  entry: ExchangeCatalogEntry,
): void {
  if (!entry.canonicalKey || entry.canonicalKey.length < 1) return;
  let byExchange = store.get(entry.canonicalKey);
  if (!byExchange) {
    byExchange = new Map<string, ExchangeCatalogEntry>();
    store.set(entry.canonicalKey, byExchange);
  }
  const existing = byExchange.get(entry.exchangeId);
  if (!existing) {
    byExchange.set(entry.exchangeId, entry);
    return;
  }
  const newScore = quoteRank(entry.quoteAsset) * 1e12 + (entry.volume24hUsd ?? 0);
  const oldScore = quoteRank(existing.quoteAsset) * 1e12 + (existing.volume24hUsd ?? 0);
  if (newScore > oldScore) {
    byExchange.set(entry.exchangeId, entry);
  }
}

async function buildLiveCatalog(): Promise<CatalogSnapshot> {
  const spotByCanonical = new Map<string, Map<string, ExchangeCatalogEntry>>();
  const futuresByCanonical = new Map<string, Map<string, ExchangeCatalogEntry>>();
  let spotVenuesActive = 0;
  let futuresVenuesActive = 0;

  const jobs: Array<Promise<void>> = [
    // 1. Binance Spot
    (async () => {
      const data = await fetchJsonWithTimeout<
        Array<{ symbol?: string; lastPrice?: string; quoteVolume?: string }>
      >('https://api.binance.com/api/v3/ticker/24hr');
      if (!Array.isArray(data) || data.length === 0) return;
      spotVenuesActive += 1;
      for (const row of data) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        const price = toFiniteNumber(row.lastPrice);
        if (price !== null && price <= 0) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'binance',
          exchange: 'Binance',
          marketType: 'spot',
          pair: `${parsed.base}/${parsed.quote}`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: price,
          volume24hUsd: parsed.quote.startsWith('USD') ? toFiniteNumber(row.quoteVolume) : null,
        });
      }
    })(),

    // 2. Binance Futures
    (async () => {
      const data = await fetchJsonWithTimeout<
        Array<{ symbol?: string; lastPrice?: string; quoteVolume?: string }>
      >('https://fapi.binance.com/fapi/v1/ticker/24hr');
      if (!Array.isArray(data) || data.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of data) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'binance',
          exchange: 'Binance Futures',
          marketType: 'futures',
          pair: `${parsed.base}/${parsed.quote} PERP`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: toFiniteNumber(row.lastPrice),
          volume24hUsd: toFiniteNumber(row.quoteVolume),
        });
      }
    })(),

    // 3. Bybit Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{
        result?: { list?: Array<{ symbol?: string; lastPrice?: string; turnover24h?: string }> };
      }>('https://api.bybit.com/v5/market/tickers?category=spot');
      const list = json?.result?.list;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'bybit',
          exchange: 'Bybit',
          marketType: 'spot',
          pair: `${parsed.base}/${parsed.quote}`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: toFiniteNumber(row.lastPrice),
          volume24hUsd: parsed.quote.startsWith('USD') ? toFiniteNumber(row.turnover24h) : null,
        });
      }
    })(),

    // 4. Bybit Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        result?: { list?: Array<{ symbol?: string; lastPrice?: string; turnover24h?: string }> };
      }>('https://api.bybit.com/v5/market/tickers?category=linear');
      const list = json?.result?.list;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'bybit',
          exchange: 'Bybit Futures',
          marketType: 'futures',
          pair: `${parsed.base}/${parsed.quote} PERP`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: toFiniteNumber(row.lastPrice),
          volume24hUsd: toFiniteNumber(row.turnover24h),
        });
      }
    })(),

    // 5. OKX Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ instId?: string; last?: string; volCcy24h?: string }>;
      }>('https://www.okx.com/api/v5/market/tickers?instType=SPOT');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const row of list) {
        if (!row.instId) continue;
        const [base, quote] = row.instId.split('-');
        if (!base || !quote) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'okx',
          exchange: 'OKX',
          marketType: 'spot',
          pair: `${base}/${quote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.last),
          volume24hUsd: quote.startsWith('USD') ? toFiniteNumber(row.volCcy24h) : null,
        });
      }
    })(),

    // 6. OKX Futures (SWAP)
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ instId?: string; last?: string; volCcy24h?: string }>;
      }>('https://www.okx.com/api/v5/market/tickers?instType=SWAP');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (!row.instId) continue;
        const [base, quote] = row.instId.split('-');
        if (!base || !quote) continue;
        const price = toFiniteNumber(row.last);
        const volCcy = toFiniteNumber(row.volCcy24h);
        addEntry(futuresByCanonical, {
          exchangeId: 'okx',
          exchange: 'OKX Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: price,
          volume24hUsd: price !== null && volCcy !== null ? price * volCcy : null,
        });
      }
    })(),

    // 7. MEXC Spot
    (async () => {
      const data = await fetchJsonWithTimeout<
        Array<{ symbol?: string; lastPrice?: string; quoteVolume?: string }>
      >('https://api.mexc.com/api/v3/ticker/24hr');
      if (!Array.isArray(data) || data.length === 0) return;
      spotVenuesActive += 1;
      for (const row of data) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'mexc',
          exchange: 'MEXC',
          marketType: 'spot',
          pair: `${parsed.base}/${parsed.quote}`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: toFiniteNumber(row.lastPrice),
          volume24hUsd: parsed.quote.startsWith('USD') ? toFiniteNumber(row.quoteVolume) : null,
        });
      }
    })(),

    // 8. MEXC Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ symbol?: string; lastPrice?: number; amount24?: number }>;
      }>('https://contract.mexc.com/api/v1/contract/ticker');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const [base, quote] = row.symbol.split('_');
        if (!base || !quote) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'mexc',
          exchange: 'MEXC Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.lastPrice),
          volume24hUsd: toFiniteNumber(row.amount24),
        });
      }
    })(),

    // 9. Bitget Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ symbol?: string; lastPr?: string; usdtVolume?: string }>;
      }>('https://api.bitget.com/api/v2/spot/market/tickers');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'bitget',
          exchange: 'Bitget',
          marketType: 'spot',
          pair: `${parsed.base}/${parsed.quote}`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: toFiniteNumber(row.lastPr),
          volume24hUsd: toFiniteNumber(row.usdtVolume),
        });
      }
    })(),

    // 10. Bitget Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ symbol?: string; lastPr?: string; usdtVolume?: string }>;
      }>('https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'bitget',
          exchange: 'Bitget Futures',
          marketType: 'futures',
          pair: `${parsed.base}/${parsed.quote} PERP`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: toFiniteNumber(row.lastPr),
          volume24hUsd: toFiniteNumber(row.usdtVolume),
        });
      }
    })(),

    // 11. Gate.io Spot
    (async () => {
      const data = await fetchJsonWithTimeout<
        Array<{ currency_pair?: string; last?: string; quote_volume?: string }>
      >('https://api.gateio.ws/api/v4/spot/tickers');
      if (!Array.isArray(data) || data.length === 0) return;
      spotVenuesActive += 1;
      for (const row of data) {
        if (!row.currency_pair) continue;
        const [base, quote] = row.currency_pair.split('_');
        if (!base || !quote) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'gateio',
          exchange: 'Gate.io',
          marketType: 'spot',
          pair: `${base}/${quote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.last),
          volume24hUsd: quote.startsWith('USD') ? toFiniteNumber(row.quote_volume) : null,
        });
      }
    })(),

    // 12. Gate.io Futures
    (async () => {
      const data = await fetchJsonWithTimeout<
        Array<{ contract?: string; last?: string; volume_24h_settle?: string }>
      >('https://api.gateio.ws/api/v4/futures/usdt/tickers');
      if (!Array.isArray(data) || data.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of data) {
        if (!row.contract) continue;
        const [base, quote] = row.contract.split('_');
        if (!base || !quote) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'gateio',
          exchange: 'Gate.io Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.last),
          volume24hUsd: toFiniteNumber(row.volume_24h_settle),
        });
      }
    })(),

    // 13. KuCoin Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: { ticker?: Array<{ symbol?: string; last?: string; volValue?: string }> };
      }>('https://api.kucoin.com/api/v1/market/allTickers');
      const list = json?.data?.ticker;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const [base, quote] = row.symbol.split('-');
        if (!base || !quote) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'kucoin',
          exchange: 'KuCoin',
          marketType: 'spot',
          pair: `${base}/${quote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.last),
          volume24hUsd: quote.startsWith('USD') ? toFiniteNumber(row.volValue) : null,
        });
      }
    })(),

    // 14. KuCoin Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{
          symbol?: string;
          baseCurrency?: string;
          quoteCurrency?: string;
          markPrice?: number;
          turnoverOf24h?: number;
        }>;
      }>('https://api-futures.kucoin.com/api/v1/contracts/active');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        const base = row.baseCurrency || '';
        const quote = row.quoteCurrency || 'USDT';
        if (!base) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'kucoin',
          exchange: 'KuCoin Futures',
          marketType: 'futures',
          pair: `${base === 'XBT' ? 'BTC' : base}/${quote} PERP`,
          baseSymbol: base === 'XBT' ? 'BTC' : base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.markPrice),
          volume24hUsd: toFiniteNumber(row.turnoverOf24h),
        });
      }
    })(),

    // 15. BingX Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ symbol?: string; lastPrice?: number; quoteVolume?: number }>;
      }>('https://open-api.bingx.com/openApi/spot/v1/ticker/24hr');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const [base, quote] = row.symbol.split('-');
        if (!base || !quote) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'bingx',
          exchange: 'BingX',
          marketType: 'spot',
          pair: `${base}/${quote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.lastPrice),
          volume24hUsd: quote.startsWith('USD') ? toFiniteNumber(row.quoteVolume) : null,
        });
      }
    })(),

    // 16. BingX Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ symbol?: string; lastPrice?: string; quoteVolume?: string }>;
      }>('https://open-api.bingx.com/openApi/swap/v2/quote/ticker');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const [base, quote] = row.symbol.split('-');
        if (!base || !quote) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'bingx',
          exchange: 'BingX Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.lastPrice),
          volume24hUsd: toFiniteNumber(row.quoteVolume),
        });
      }
    })(),

    // 17. HTX Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ symbol?: string; close?: number; vol?: number }>;
      }>('https://api.huobi.pro/market/tickers');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const row of list) {
        if (!row.symbol) continue;
        const parsed = parseConcatenatedPair(row.symbol);
        if (!parsed) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'htx',
          exchange: 'HTX',
          marketType: 'spot',
          pair: `${parsed.base}/${parsed.quote}`,
          baseSymbol: parsed.base,
          canonicalKey: normalizeScannerBaseSymbol(parsed.base),
          quoteAsset: parsed.quote,
          lastPrice: toFiniteNumber(row.close),
          volume24hUsd: parsed.quote.startsWith('USD') ? toFiniteNumber(row.vol) : null,
        });
      }
    })(),

    // 18. HTX Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        ticks?: Array<{ contract_code?: string; close?: string; trade_turnover?: string }>;
      }>('https://api.hbdm.com/linear-swap-ex/market/detail/batch_merged');
      const list = json?.ticks;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (!row.contract_code) continue;
        const [base, quote] = row.contract_code.split('-');
        if (!base || !quote) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'htx',
          exchange: 'HTX Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.close),
          volume24hUsd: toFiniteNumber(row.trade_turnover),
        });
      }
    })(),

    // 19. Kraken Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{
        result?: Record<string, { wsname?: string; status?: string }>;
      }>('https://api.kraken.com/0/public/AssetPairs');
      const map = json?.result;
      if (!map || Object.keys(map).length === 0) return;
      spotVenuesActive += 1;
      for (const row of Object.values(map)) {
        if (row.status && row.status !== 'online') continue;
        if (!row.wsname || !row.wsname.includes('/')) continue;
        const [rawBase, quote] = row.wsname.split('/');
        if (!rawBase || !quote) continue;
        const base = rawBase === 'XBT' ? 'BTC' : rawBase;
        addEntry(spotByCanonical, {
          exchangeId: 'kraken',
          exchange: 'Kraken',
          marketType: 'spot',
          pair: `${base}/${quote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: null,
          volume24hUsd: null,
        });
      }
    })(),

    // 20. Kraken Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        tickers?: Array<{
          symbol?: string;
          pair?: string;
          tag?: string;
          last?: number;
          volumeQuote?: number;
          suspended?: boolean;
        }>;
      }>('https://futures.kraken.com/derivatives/api/v3/tickers');
      const list = json?.tickers;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (row.suspended || row.tag !== 'perpetual' || !row.pair) continue;
        const [rawBase, quote = 'USD'] = row.pair.split(':');
        if (!rawBase) continue;
        const base = rawBase === 'XBT' ? 'BTC' : rawBase;
        addEntry(futuresByCanonical, {
          exchangeId: 'kraken',
          exchange: 'Kraken Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.last),
          volume24hUsd: toFiniteNumber(row.volumeQuote),
        });
      }
    })(),

    // 21. Coinbase Spot
    (async () => {
      const list = await fetchJsonWithTimeout<
        Array<{ id?: string; base_currency?: string; quote_currency?: string; status?: string }>
      >('https://api.exchange.coinbase.com/products');
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const row of list) {
        if (row.status && row.status !== 'online') continue;
        if (!row.base_currency || !row.quote_currency) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'coinbase',
          exchange: 'Coinbase',
          marketType: 'spot',
          pair: `${row.base_currency}/${row.quote_currency}`,
          baseSymbol: row.base_currency,
          canonicalKey: normalizeScannerBaseSymbol(row.base_currency),
          quoteAsset: row.quote_currency,
          lastPrice: null,
          volume24hUsd: null,
        });
      }
    })(),

    // 22. Crypto.com (Spot + Futures)
    (async () => {
      const json = await fetchJsonWithTimeout<{
        result?: { data?: Array<{ i?: string; a?: string; vv?: string }> };
      }>('https://api.crypto.com/exchange/v1/public/get-tickers');
      const list = json?.result?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      futuresVenuesActive += 1;
      for (const row of list) {
        const inst = row.i || '';
        if (!inst) continue;
        if (inst.endsWith('-PERP')) {
          const basePart = inst.replace(/-PERP$/i, '').replace(/USD$/i, '').replace(/_$/, '');
          if (!basePart) continue;
          addEntry(futuresByCanonical, {
            exchangeId: 'cryptocom',
            exchange: 'Crypto.com Futures',
            marketType: 'futures',
            pair: `${basePart}/USD PERP`,
            baseSymbol: basePart,
            canonicalKey: normalizeScannerBaseSymbol(basePart),
            quoteAsset: 'USD',
            lastPrice: toFiniteNumber(row.a),
            volume24hUsd: toFiniteNumber(row.vv),
          });
        } else if (inst.includes('_')) {
          const [base, quote] = inst.split('_');
          if (!base || !quote) continue;
          addEntry(spotByCanonical, {
            exchangeId: 'cryptocom',
            exchange: 'Crypto.com',
            marketType: 'spot',
            pair: `${base}/${quote}`,
            baseSymbol: base,
            canonicalKey: normalizeScannerBaseSymbol(base),
            quoteAsset: quote,
            lastPrice: toFiniteNumber(row.a),
            volume24hUsd: quote.startsWith('USD') ? toFiniteNumber(row.vv) : null,
          });
        }
      }
    })(),

    // 23. Phemex (Spot + Futures)
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: {
          products?: Array<{ symbol?: string; type?: string; status?: string; baseCurrency?: string; quoteCurrency?: string }>;
          perpProductsV2?: Array<{ symbol?: string; status?: string; baseCurrency?: string; quoteCurrency?: string }>;
        };
      }>('https://api.phemex.com/public/products');
      const spotList = json?.data?.products;
      const perpList = json?.data?.perpProductsV2;
      if (Array.isArray(spotList) && spotList.length > 0) {
        spotVenuesActive += 1;
        for (const row of spotList) {
          if (row.type !== 'Spot' || (row.status && row.status !== 'Listed')) continue;
          const base = row.baseCurrency || '';
          const quote = row.quoteCurrency || 'USDT';
          if (!base) continue;
          addEntry(spotByCanonical, {
            exchangeId: 'phemex',
            exchange: 'Phemex',
            marketType: 'spot',
            pair: `${base}/${quote}`,
            baseSymbol: base,
            canonicalKey: normalizeScannerBaseSymbol(base),
            quoteAsset: quote,
            lastPrice: null,
            volume24hUsd: null,
          });
        }
      }
      if (Array.isArray(perpList) && perpList.length > 0) {
        futuresVenuesActive += 1;
        for (const row of perpList) {
          if (row.status && row.status !== 'Listed') continue;
          const parsed = row.symbol ? parseConcatenatedPair(row.symbol) : null;
          const base = row.baseCurrency || parsed?.base || '';
          const quote = row.quoteCurrency || parsed?.quote || 'USDT';
          if (!base) continue;
          addEntry(futuresByCanonical, {
            exchangeId: 'phemex',
            exchange: 'Phemex Futures',
            marketType: 'futures',
            pair: `${base}/${quote} PERP`,
            baseSymbol: base,
            canonicalKey: normalizeScannerBaseSymbol(base),
            quoteAsset: quote,
            lastPrice: null,
            volume24hUsd: null,
          });
        }
      }
    })(),

    // 24. Hyperliquid Futures
    (async () => {
      const json = await fetchJsonWithTimeout<
        [{ universe?: Array<{ name?: string; isDelisted?: boolean }> }, Array<{ markPx?: string; dayNtlVlm?: string }>]
      >('https://api.hyperliquid.xyz/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'metaAndAssetCtxs' }),
      });
      const universe = json?.[0]?.universe;
      const ctxs = json?.[1];
      if (!Array.isArray(universe) || universe.length === 0) return;
      futuresVenuesActive += 1;
      for (let i = 0; i < universe.length; i++) {
        const u = universe[i];
        if (!u?.name || u.isDelisted) continue;
        const ctx = ctxs?.[i];
        addEntry(futuresByCanonical, {
          exchangeId: 'hyperliquid',
          exchange: 'Hyperliquid',
          marketType: 'futures',
          pair: `${u.name}/USDC PERP`,
          baseSymbol: u.name,
          canonicalKey: normalizeScannerBaseSymbol(u.name),
          quoteAsset: 'USDC',
          lastPrice: toFiniteNumber(ctx?.markPx),
          volume24hUsd: toFiniteNumber(ctx?.dayNtlVlm),
        });
      }
    })(),

    // 25. BloFin Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        data?: Array<{ instId?: string; last?: string; volCurrency24h?: string }>;
      }>('https://openapi.blofin.com/api/v1/market/tickers');
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        if (!row.instId) continue;
        const [base, quote = 'USDT'] = row.instId.split('-');
        if (!base) continue;
        const price = toFiniteNumber(row.last);
        const volCcy = toFiniteNumber(row.volCurrency24h);
        addEntry(futuresByCanonical, {
          exchangeId: 'blofin',
          exchange: 'BloFin Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: price,
          volume24hUsd: price !== null && volCcy !== null ? price * volCcy : null,
        });
      }
    })(),

    // 26. WhiteBIT Spot
    (async () => {
      const json = await fetchJsonWithTimeout<
        Record<string, { last_price?: string; quote_volume?: string }>
      >('https://whitebit.com/api/v4/public/ticker');
      if (!json || Object.keys(json).length === 0) return;
      spotVenuesActive += 1;
      for (const [market, row] of Object.entries(json)) {
        if (market.endsWith('_PERP')) continue;
        const [base, quote] = market.split('_');
        if (!base || !quote) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'whitebit',
          exchange: 'WhiteBIT',
          marketType: 'spot',
          pair: `${base}/${quote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.last_price),
          volume24hUsd: quote.startsWith('USD') ? toFiniteNumber(row.quote_volume) : null,
        });
      }
    })(),

    // 27. WhiteBIT Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        result?: Array<{
          ticker_id?: string;
          stock_currency?: string;
          money_currency?: string;
          last_price?: string;
          money_volume?: string;
        }>;
      }>('https://whitebit.com/api/v4/public/futures');
      const list = json?.result;
      if (!Array.isArray(list) || list.length === 0) return;
      futuresVenuesActive += 1;
      for (const row of list) {
        const base = row.stock_currency || '';
        const quote = row.money_currency || 'USDT';
        if (!base) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'whitebit',
          exchange: 'WhiteBIT Futures',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.last_price),
          volume24hUsd: toFiniteNumber(row.money_volume),
        });
      }
    })(),

    // 28. Bitfinex Spot
    (async () => {
      const json = await fetchJsonWithTimeout<Array<string[]>>(
        'https://api-pub.bitfinex.com/v2/conf/pub:list:pair:exchange',
      );
      const list = json?.[0];
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const rawPair of list) {
        if (!rawPair || rawPair.includes('TEST')) continue;
        let base = '';
        let quote = '';
        if (rawPair.includes(':')) {
          [base, quote] = rawPair.split(':');
        } else {
          const parsed = parseConcatenatedPair(rawPair);
          if (!parsed) continue;
          base = parsed.base;
          quote = parsed.quote;
        }
        if (!base || !quote) continue;
        const normalizedQuote = quote === 'UST' ? 'USDT' : quote;
        addEntry(spotByCanonical, {
          exchangeId: 'bitfinex',
          exchange: 'Bitfinex',
          marketType: 'spot',
          pair: `${base}/${normalizedQuote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: normalizedQuote,
          lastPrice: null,
          volume24hUsd: null,
        });
      }
    })(),

    // 29. dYdX v4 Futures
    (async () => {
      const json = await fetchJsonWithTimeout<{
        markets?: Record<
          string,
          { ticker?: string; oraclePrice?: string; volume24H?: string; status?: string }
        >;
      }>('https://indexer.dydx.trade/v4/perpetualMarkets');
      const map = json?.markets;
      if (!map || Object.keys(map).length === 0) return;
      futuresVenuesActive += 1;
      for (const row of Object.values(map)) {
        if (row.status && row.status !== 'ACTIVE') continue;
        if (!row.ticker) continue;
        const [base, quote = 'USD'] = row.ticker.split('-');
        if (!base) continue;
        addEntry(futuresByCanonical, {
          exchangeId: 'dydx',
          exchange: 'dYdX',
          marketType: 'futures',
          pair: `${base}/${quote} PERP`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: toFiniteNumber(row.oraclePrice),
          volume24hUsd: toFiniteNumber(row.volume24H),
        });
      }
    })(),

    // 30. LBank Spot
    (async () => {
      const json = await fetchJsonWithTimeout<{ data?: string[] }>(
        'https://api.lbkex.com/v2/currencyPairs.do',
      );
      const list = json?.data;
      if (!Array.isArray(list) || list.length === 0) return;
      spotVenuesActive += 1;
      for (const rawPair of list) {
        const [base, quote] = String(rawPair || '').toUpperCase().split('_');
        if (!base || !quote) continue;
        addEntry(spotByCanonical, {
          exchangeId: 'lbank',
          exchange: 'LBank',
          marketType: 'spot',
          pair: `${base}/${quote}`,
          baseSymbol: base,
          canonicalKey: normalizeScannerBaseSymbol(base),
          quoteAsset: quote,
          lastPrice: null,
          volume24hUsd: null,
        });
      }
    })(),
  ];

  await Promise.allSettled(jobs);

  return {
    spotByCanonical,
    futuresByCanonical,
    spotVenuesActive,
    futuresVenuesActive,
    updatedAt: Date.now(),
  };
}

async function getLiveCatalog(forceRefresh = false): Promise<{
  catalog: CatalogSnapshot;
  fromCache: boolean;
}> {
  const now = Date.now();
  if (!forceRefresh && cachedCatalog && now - cachedCatalog.updatedAt < CATALOG_TTL_MS) {
    return { catalog: cachedCatalog, fromCache: true };
  }
  if (!inflightCatalog) {
    inflightCatalog = buildLiveCatalog()
      .then((snap) => {
        if (snap.spotVenuesActive > 0 || snap.futuresVenuesActive > 0) {
          cachedCatalog = snap;
        }
        return snap;
      })
      .finally(() => {
        inflightCatalog = null;
      });
  }
  const catalog = await inflightCatalog;
  return { catalog, fromCache: false };
}

function sortListings(entries: ExchangeCatalogEntry[]): TokenExchangeListingItem[] {
  return entries
    .map<TokenExchangeListingItem>((e) => ({
      exchangeId: e.exchangeId,
      exchange: e.exchange,
      marketType: e.marketType,
      pair: e.pair,
      baseSymbol: e.baseSymbol,
      quoteAsset: e.quoteAsset,
      lastPrice: e.lastPrice,
      volume24hUsd: e.volume24hUsd,
    }))
    .sort((a, b) => {
      const volDiff = (b.volume24hUsd ?? -1) - (a.volume24hUsd ?? -1);
      if (volDiff !== 0) return volDiff;
      return a.exchange.localeCompare(b.exchange);
    });
}

export async function scanTokenExchangeListings(
  rawSymbol: string,
  forceRefresh = false,
): Promise<TokenExchangeScannerResponse> {
  const canonical = normalizeScannerBaseSymbol(rawSymbol);
  if (!canonical) {
    return {
      symbol: '',
      querySymbol: rawSymbol,
      spotCount: 0,
      futuresCount: 0,
      totalSpotVenuesScanned: 0,
      totalFuturesVenuesScanned: 0,
      spotExchanges: [],
      futuresExchanges: [],
      status: 'unavailable',
      updatedAt: new Date().toISOString(),
      error: 'Please select a valid token symbol to scan.',
    };
  }

  const { catalog, fromCache } = await getLiveCatalog(forceRefresh);

  if (catalog.spotVenuesActive === 0 && catalog.futuresVenuesActive === 0) {
    return {
      symbol: canonical,
      querySymbol: rawSymbol,
      spotCount: 0,
      futuresCount: 0,
      totalSpotVenuesScanned: 0,
      totalFuturesVenuesScanned: 0,
      spotExchanges: [],
      futuresExchanges: [],
      status: 'unavailable',
      updatedAt: new Date(catalog.updatedAt).toISOString(),
      error: 'Unable to reach live exchange listing feeds right now.',
    };
  }

  const spotMap = catalog.spotByCanonical.get(canonical);
  const futuresMap = catalog.futuresByCanonical.get(canonical);

  const spotExchanges = sortListings(spotMap ? Array.from(spotMap.values()) : []);
  const futuresExchanges = sortListings(futuresMap ? Array.from(futuresMap.values()) : []);

  return {
    symbol: canonical,
    querySymbol: rawSymbol,
    spotCount: spotExchanges.length,
    futuresCount: futuresExchanges.length,
    totalSpotVenuesScanned: catalog.spotVenuesActive,
    totalFuturesVenuesScanned: catalog.futuresVenuesActive,
    spotExchanges,
    futuresExchanges,
    status: fromCache ? 'cached' : 'live',
    updatedAt: new Date(catalog.updatedAt).toISOString(),
  };
}
