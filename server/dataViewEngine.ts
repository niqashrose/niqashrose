import WebSocket, { WebSocketServer } from 'ws';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type {
  DataViewAbsorptionEvent,
  DataViewBootstrapPayload,
  DataViewCandle,
  DataViewExchange,
  DataViewExchangeMode,
  DataViewFootprintCandle,
  DataViewHeatmapFrame,
  DataViewLiquidityDeltaEvent,
  DataViewOrderBook,
  DataViewOrderBookLevel,
  DataViewOrderFlowSummary,
  DataViewSymbolInfo,
  DataViewTimeframe,
  DataViewTrade,
  DataViewVenueHealth,
  DataViewWhaleOrder,
  DataViewWsMessage,
} from '../src/types/dataView.ts';
import {
  computeAdaptivePriceStep,
  computeCvdSeries,
  computeOrderFlowDelta,
  finalizeFootprintCandle,
  normalizeTradeVolume,
  quantizePriceLevel,
  timeframeToSeconds,
} from './dataViewMath.ts';
import { parseExchangeMode } from './data-platform/config.ts';
import { getMarketStorage } from './data-platform/storage/marketStorage.ts';
import { evaluateFundingAlerts, evaluateTradeAndPriceAlerts } from './data-platform/engines/alertEngine.ts';
import { registerSessionInvalidationHook } from './authSession.ts';

// ============================================================================
// Futures Symbol Catalog (Binance, Bybit, OKX, MEXC, Bitget USDT-FUTURES)
// ============================================================================

const CATALOG_TTL_MS = 120_000;
let catalogCache: { fetchedAt: number; items: DataViewSymbolInfo[]; bySymbol: Map<string, DataViewSymbolInfo> } | null = null;
let catalogInflight: Promise<DataViewSymbolInfo[]> | null = null;

function mapMexcInterval(tf: DataViewTimeframe): { interval: string; aggSeconds: number } {
  switch (tf) {
    case '1m':
      return { interval: 'Min1', aggSeconds: 60 };
    case '3m':
      // MEXC contract REST uses Min1/Min5; fetch Min1 and aggregate cleanly to 3m
      return { interval: 'Min1', aggSeconds: 180 };
    case '5m':
      return { interval: 'Min5', aggSeconds: 300 };
    case '15m':
      return { interval: 'Min15', aggSeconds: 900 };
    case '30m':
      return { interval: 'Min30', aggSeconds: 1800 };
    case '1h':
      return { interval: 'Min60', aggSeconds: 3600 };
    case '4h':
      return { interval: 'Hour4', aggSeconds: 14400 };
    case '1d':
      return { interval: 'Day1', aggSeconds: 86400 };
  }
}

function mapBitgetInterval(tf: DataViewTimeframe): { rest: string; ws: string } {
  switch (tf) {
    case '1m':
      return { rest: '1m', ws: 'candle1m' };
    case '3m':
      return { rest: '3m', ws: 'candle3m' };
    case '5m':
      return { rest: '5m', ws: 'candle5m' };
    case '15m':
      return { rest: '15m', ws: 'candle15m' };
    case '30m':
      return { rest: '30m', ws: 'candle30m' };
    case '1h':
      return { rest: '1H', ws: 'candle1H' };
    case '4h':
      return { rest: '4H', ws: 'candle4H' };
    case '1d':
      return { rest: '1D', ws: 'candle1D' };
  }
}

export async function getDataViewSymbolsCatalog(): Promise<DataViewSymbolInfo[]> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.fetchedAt < CATALOG_TTL_MS && catalogCache.items.length > 0) {
    return catalogCache.items;
  }
  if (catalogInflight) return catalogInflight;

  catalogInflight = (async () => {
    const merged = new Map<string, DataViewSymbolInfo>();

    const [
      binInfoRes,
      binTickRes,
      binPremRes,
      bybInstRes,
      bybTickRes,
      okxInstRes,
      okxTickRes,
      okxOiRes,
      mexcDetRes,
      mexcTickRes,
      bgContractRes,
      bgTickRes,
    ] = await Promise.allSettled([
      fetch('https://fapi.binance.com/fapi/v1/exchangeInfo', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://fapi.binance.com/fapi/v1/ticker/24hr', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://fapi.binance.com/fapi/v1/premiumIndex', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://api.bybit.com/v5/market/instruments-info?category=linear&limit=1000', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://api.bybit.com/v5/market/tickers?category=linear', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://www.okx.com/api/v5/public/instruments?instType=SWAP', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://www.okx.com/api/v5/market/tickers?instType=SWAP', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://www.okx.com/api/v5/public/open-interest?instType=SWAP', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://contract.mexc.com/api/v1/contract/detail', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://contract.mexc.com/api/v1/contract/ticker', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://api.bitget.com/api/v2/mix/market/contracts?productType=USDT-FUTURES', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
      fetch('https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES', { signal: AbortSignal.timeout(7000) }).then((r) => r.json()),
    ]);

    // 1. Binance USD-M Futures (strictly PERPETUAL + USDT + TRADING)
    if (binInfoRes.status === 'fulfilled' && binTickRes.status === 'fulfilled') {
      const info = binInfoRes.value as {
        symbols?: Array<{ symbol: string; baseAsset: string; quoteAsset: string; contractType: string; status: string }>;
      };
      const ticks = (Array.isArray(binTickRes.value) ? binTickRes.value : []) as Array<{
        symbol: string;
        lastPrice: string;
        priceChangePercent: string;
        quoteVolume: string;
      }>;
      const prems = (
        binPremRes.status === 'fulfilled' && Array.isArray(binPremRes.value) ? binPremRes.value : []
      ) as Array<{ symbol: string; markPrice: string; lastFundingRate: string }>;

      const tickMap = new Map(ticks.map((t) => [t.symbol, t]));
      const premMap = new Map(prems.map((p) => [p.symbol, p]));

      for (const s of info.symbols || []) {
        if (s.contractType !== 'PERPETUAL' || s.quoteAsset !== 'USDT' || s.status !== 'TRADING') continue;
        const tk = tickMap.get(s.symbol);
        const pm = premMap.get(s.symbol);
        const lastPrice = Number(tk?.lastPrice || 0);
        if (!Number.isFinite(lastPrice) || lastPrice <= 0) continue;
        const fundRate = pm ? Number(pm.lastFundingRate) : null;
        merged.set(s.symbol, {
          symbol: s.symbol,
          baseAsset: s.baseAsset,
          quoteAsset: 'USDT',
          exchanges: ['binance'],
          lastPrice,
          change24h: Number(tk?.priceChangePercent || 0) || 0,
          volume24hUsd: Number(tk?.quoteVolume || 0) || 0,
          markPrice: pm ? Number(pm.markPrice) || null : null,
          fundingRate: fundRate,
          openInterestUsd: null,
          fundingByExchange: fundRate !== null ? { binance: fundRate } : {},
          openInterestByExchange: {},
        });
      }
    }

    // 1b. Bybit V5 Linear USDT Perpetual
    if (bybInstRes.status === 'fulfilled' && bybTickRes.status === 'fulfilled') {
      const list = ((bybInstRes.value as { result?: { list?: Array<{ symbol: string; baseCoin: string; quoteCoin: string; contractType: string; status: string }> } }).result?.list || []);
      const ticks = ((bybTickRes.value as {
        result?: {
          list?: Array<{
            symbol: string;
            lastPrice: string;
            price24hPcnt: string;
            turnover24h: string;
            markPrice?: string;
            fundingRate?: string;
            openInterestValue?: string;
          }>;
        };
      }).result?.list || []);
      const tickMap = new Map(ticks.map((t) => [t.symbol, t]));

      for (const c of list) {
        if (c.contractType !== 'LinearPerpetual' || c.quoteCoin !== 'USDT' || c.status !== 'Trading') continue;
        const tk = tickMap.get(c.symbol);
        const lastPrice = Number(tk?.lastPrice || 0);
        if (!Number.isFinite(lastPrice) || lastPrice <= 0) continue;
        const oiUsd = tk?.openInterestValue ? Number(tk.openInterestValue) : null;
        const fr = tk?.fundingRate !== undefined && tk.fundingRate !== '' ? Number(tk.fundingRate) : null;
        const existing = merged.get(c.symbol);
        if (existing) {
          if (!existing.exchanges.includes('bybit')) existing.exchanges.push('bybit');
          existing.bybitSymbol = c.symbol;
          existing.volume24hUsd += Number(tk?.turnover24h || 0) || 0;
          if (fr !== null) {
            existing.fundingByExchange = { ...(existing.fundingByExchange || {}), bybit: fr };
            if (existing.fundingRate === null) existing.fundingRate = fr;
          }
          if (oiUsd !== null && Number.isFinite(oiUsd)) {
            existing.openInterestByExchange = { ...(existing.openInterestByExchange || {}), bybit: oiUsd };
            if (!existing.openInterestUsd) existing.openInterestUsd = oiUsd;
          }
          if (existing.markPrice === null && tk?.markPrice) existing.markPrice = Number(tk.markPrice);
        } else {
          merged.set(c.symbol, {
            symbol: c.symbol,
            baseAsset: c.baseCoin.toUpperCase(),
            quoteAsset: 'USDT',
            exchanges: ['bybit'],
            lastPrice,
            change24h: Number(tk?.price24hPcnt || 0) * 100,
            volume24hUsd: Number(tk?.turnover24h || 0) || 0,
            markPrice: tk?.markPrice ? Number(tk.markPrice) : null,
            fundingRate: fr,
            openInterestUsd: oiUsd,
            bybitSymbol: c.symbol,
            fundingByExchange: fr !== null ? { bybit: fr } : {},
            openInterestByExchange: oiUsd !== null ? { bybit: oiUsd } : {},
          });
        }
      }
    }

    // 1c. OKX V5 USDT-Margined SWAP Perpetual
    if (okxInstRes.status === 'fulfilled' && okxTickRes.status === 'fulfilled') {
      const insts = ((okxInstRes.value as { data?: Array<{ instId: string; ctVal?: string; ctType?: string; settleCcy?: string; state?: string }> }).data || []);
      const ticks = ((okxTickRes.value as { data?: Array<{ instId: string; last: string; open24h: string; volCcy24h: string }> }).data || []);
      const ois = ((okxOiRes.status === 'fulfilled' ? (okxOiRes.value as { data?: Array<{ instId: string; oiUsd?: string }> }).data : []) || []);
      const tickMap = new Map(ticks.map((t) => [t.instId, t]));
      const oiMap = new Map(ois.map((o) => [o.instId, Number(o.oiUsd || 0)]));

      for (const c of insts) {
        if (c.ctType !== 'linear' || c.settleCcy !== 'USDT' || c.state !== 'live' || !c.instId.endsWith('-USDT-SWAP')) continue;
        const base = c.instId.split('-')[0].toUpperCase();
        const canonical = `${base}USDT`;
        const tk = tickMap.get(c.instId);
        const lastPrice = Number(tk?.last || 0);
        if (!Number.isFinite(lastPrice) || lastPrice <= 0) continue;
        const ctVal = Number(c.ctVal || 1) || 1;
        const open24h = Number(tk?.open24h || 0);
        const changePct = open24h > 0 ? ((lastPrice - open24h) / open24h) * 100 : 0;
        const volUsd = (Number(tk?.volCcy24h || 0) || 0) * lastPrice;
        const oiUsd = oiMap.get(c.instId) || null;
        const existing = merged.get(canonical);
        if (existing) {
          if (!existing.exchanges.includes('okx')) existing.exchanges.push('okx');
          existing.okxInstId = c.instId;
          existing.okxContractVal = ctVal;
          existing.volume24hUsd += volUsd;
          if (oiUsd && Number.isFinite(oiUsd)) {
            existing.openInterestByExchange = { ...(existing.openInterestByExchange || {}), okx: oiUsd };
            if (!existing.openInterestUsd) existing.openInterestUsd = oiUsd;
          }
        } else {
          merged.set(canonical, {
            symbol: canonical,
            baseAsset: base,
            quoteAsset: 'USDT',
            exchanges: ['okx'],
            lastPrice,
            change24h: changePct,
            volume24hUsd: volUsd,
            markPrice: null,
            fundingRate: null,
            openInterestUsd: oiUsd,
            okxInstId: c.instId,
            okxContractVal: ctVal,
            openInterestByExchange: oiUsd ? { okx: oiUsd } : {},
          });
        }
      }
    }

    // 2. MEXC USDT Perpetual Futures
    if (mexcDetRes.status === 'fulfilled' && mexcTickRes.status === 'fulfilled') {
      const det = mexcDetRes.value as {
        data?: Array<{ symbol: string; baseCoin: string; quoteCoin: string; state: number; contractSize: number }>;
      };
      const ticks = (mexcTickRes.value as {
        data?: Array<{
          symbol: string;
          lastPrice: number;
          amount24: number;
          riseFallRate: number;
          fairPrice: number;
          fundingRate: number;
          holdVol: number;
        }>;
      }).data || [];
      const tickMap = new Map(ticks.map((t) => [t.symbol, t]));

      for (const c of det.data || []) {
        if (c.quoteCoin !== 'USDT' || c.state !== 0) continue;
        const canonical = `${c.baseCoin}USDT`.toUpperCase();
        const tk = tickMap.get(c.symbol);
        const lastPrice = Number(tk?.lastPrice || 0);
        if (!Number.isFinite(lastPrice) || lastPrice <= 0) continue;
        const contractSize = Number(c.contractSize || 1);
        const oiUsd = tk?.holdVol ? Number(tk.holdVol) * contractSize * lastPrice : null;

        const existing = merged.get(canonical);
        if (existing) {
          if (!existing.exchanges.includes('mexc')) existing.exchanges.push('mexc');
          existing.mexcSymbol = c.symbol;
          existing.mexcContractSize = contractSize;
          existing.volume24hUsd += Number(tk?.amount24 || 0) || 0;
          if (!existing.openInterestUsd && oiUsd) existing.openInterestUsd = oiUsd;
        } else {
          merged.set(canonical, {
            symbol: canonical,
            baseAsset: c.baseCoin.toUpperCase(),
            quoteAsset: 'USDT',
            exchanges: ['mexc'],
            lastPrice,
            change24h: Number(tk?.riseFallRate || 0) * 100,
            volume24hUsd: Number(tk?.amount24 || 0) || 0,
            markPrice: tk?.fairPrice ? Number(tk.fairPrice) : null,
            fundingRate: tk?.fundingRate !== undefined ? Number(tk.fundingRate) : null,
            openInterestUsd: oiUsd,
            mexcSymbol: c.symbol,
            mexcContractSize: contractSize,
          });
        }
      }
    }

    // 3. Bitget USDT-FUTURES
    if (bgContractRes.status === 'fulfilled' && bgTickRes.status === 'fulfilled') {
      const contracts = ((bgContractRes.value as { data?: Array<{ symbol: string; baseCoin: string; quoteCoin: string; symbolStatus: string }> }).data || []);
      const ticks = ((bgTickRes.value as {
        data?: Array<{
          symbol: string;
          lastPr: string;
          usdtVolume: string;
          change24h: string;
          markPrice: string;
          fundingRate: string;
          holdingAmount?: string;
        }>;
      }).data || []);
      const tickMap = new Map(ticks.map((t) => [t.symbol, t]));

      for (const c of contracts) {
        if (c.quoteCoin !== 'USDT' || c.symbolStatus !== 'normal') continue;
        const tk = tickMap.get(c.symbol);
        const lastPrice = Number(tk?.lastPr || 0);
        if (!Number.isFinite(lastPrice) || lastPrice <= 0) continue;

        const existing = merged.get(c.symbol);
        if (existing) {
          if (!existing.exchanges.includes('bitget')) existing.exchanges.push('bitget');
          existing.volume24hUsd += Number(tk?.usdtVolume || 0) || 0;
          if (existing.fundingRate === null && tk?.fundingRate) existing.fundingRate = Number(tk.fundingRate);
          if (existing.markPrice === null && tk?.markPrice) existing.markPrice = Number(tk.markPrice);
        } else {
          merged.set(c.symbol, {
            symbol: c.symbol,
            baseAsset: c.baseCoin.toUpperCase(),
            quoteAsset: 'USDT',
            exchanges: ['bitget'],
            lastPrice,
            change24h: Number(tk?.change24h || 0) * 100,
            volume24hUsd: Number(tk?.usdtVolume || 0) || 0,
            markPrice: tk?.markPrice ? Number(tk.markPrice) : null,
            fundingRate: tk?.fundingRate ? Number(tk.fundingRate) : null,
            openInterestUsd: tk?.holdingAmount ? Number(tk.holdingAmount) * lastPrice : null,
          });
        }
      }
    }

    const items = Array.from(merged.values())
      .filter((it) => it.volume24hUsd > 0)
      .sort((a, b) => b.volume24hUsd - a.volume24hUsd)
      .slice(0, 350);

    catalogCache = {
      fetchedAt: Date.now(),
      items,
      bySymbol: new Map(items.map((it) => [it.symbol, it])),
    };
    return items;
  })().finally(() => {
    catalogInflight = null;
  });

  return catalogInflight;
}

export async function resolveFuturesSymbolInfo(symbol: string): Promise<DataViewSymbolInfo> {
  const clean = symbol.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const canonical = clean.endsWith('USDT') ? clean : `${clean}USDT`;
  const catalog = await getDataViewSymbolsCatalog();
  const hit = catalogCache?.bySymbol.get(canonical) || catalog.find((s) => s.symbol === canonical);
  if (hit) return hit;

  const baseAsset = canonical.replace(/USDT$/, '');
  return {
    symbol: canonical,
    baseAsset,
    quoteAsset: 'USDT',
    exchanges: ['binance', 'bybit', 'okx', 'mexc', 'bitget'],
    lastPrice: 0,
    change24h: 0,
    volume24hUsd: 0,
    markPrice: null,
    fundingRate: null,
    openInterestUsd: null,
    mexcSymbol: `${baseAsset}_USDT`,
    mexcContractSize: 1,
    okxInstId: `${baseAsset}-USDT-SWAP`,
    okxContractVal: baseAsset === 'BTC' ? 0.01 : 0.1,
    bybitSymbol: canonical,
  };
}

// ============================================================================
// Historical Klines Loader (Futures-Only)
// ============================================================================

export async function fetchFuturesKlines(
  symbol: string,
  exchangeMode: DataViewExchangeMode,
  timeframe: DataViewTimeframe,
  limit = 220,
): Promise<DataViewCandle[]> {
  const symInfo = await resolveFuturesSymbolInfo(symbol);
  const cappedLimit = Math.min(Math.max(limit, 30), 300);

  const tryBinance = async (): Promise<DataViewCandle[]> => {
    const resp = await fetch(
      `https://fapi.binance.com/fapi/v1/klines?symbol=${encodeURIComponent(symInfo.symbol)}&interval=${encodeURIComponent(timeframe)}&limit=${cappedLimit}`,
      { signal: AbortSignal.timeout(7000) },
    );
    if (!resp.ok) throw new Error(`Binance Futures klines HTTP ${resp.status}`);
    const rows = (await resp.json()) as Array<Array<string | number>>;
    if (!Array.isArray(rows) || rows.length === 0) throw new Error('Empty Binance klines');
    const rawCandles: DataViewCandle[] = rows.map((r) => {
      const vol = Number(r[5]) || 0;
      const buyVol = Number(r[9]) || 0;
      const sellVol = Math.max(0, vol - buyVol);
      const { delta } = computeOrderFlowDelta(buyVol, sellVol);
      return {
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: vol,
        quoteVolume: Number(r[7]) || 0,
        buyVolume: buyVol,
        sellVolume: sellVol,
        delta,
        cvd: null,
        isLiveOrderFlow: true, // Binance Futures REST provides genuine takerBuyBaseVolume
        whaleTradeCount: 0,
        absorptionCount: 0,
      };
    });
    return computeCvdSeries(rawCandles);
  };

  const tryMexc = async (): Promise<DataViewCandle[]> => {
    const mexcSym = symInfo.mexcSymbol || `${symInfo.baseAsset}_USDT`;
    const contractSize = symInfo.mexcContractSize || 1;
    const { interval, aggSeconds } = mapMexcInterval(timeframe);
    const stepSec = timeframe === '3m' ? 60 : aggSeconds;
    const endSec = Math.floor(Date.now() / 1000);
    const startSec = endSec - stepSec * (timeframe === '3m' ? cappedLimit * 3 : cappedLimit);
    const resp = await fetch(
      `https://contract.mexc.com/api/v1/contract/kline/${encodeURIComponent(mexcSym)}?interval=${interval}&start=${startSec}&end=${endSec}`,
      { signal: AbortSignal.timeout(7000) },
    );
    if (!resp.ok) throw new Error(`MEXC Futures klines HTTP ${resp.status}`);
    const json = (await resp.json()) as {
      data?: {
        time: number[];
        open: number[];
        high: number[];
        low: number[];
        close: number[];
        vol: number[];
        amount: number[];
      };
    };
    const d = json.data;
    if (!d || !Array.isArray(d.time) || d.time.length === 0) {
      throw new Error('Empty MEXC klines');
    }
    const baseCandles: DataViewCandle[] = d.time.map((t, idx) => ({
      time: Number(t),
      open: Number(d.open[idx]),
      high: Number(d.high[idx]),
      low: Number(d.low[idx]),
      close: Number(d.close[idx]),
      volume: (Number(d.vol[idx]) || 0) * contractSize,
      quoteVolume: Number(d.amount?.[idx] || 0),
      buyVolume: null,
      sellVolume: null,
      delta: null,
      cvd: null,
      isLiveOrderFlow: false,
      whaleTradeCount: 0,
      absorptionCount: 0,
    }));

    if (timeframe === '3m') {
      const buckets = new Map<number, DataViewCandle>();
      for (const c of baseCandles) {
        const bTime = Math.floor(c.time / 180) * 180;
        const ex = buckets.get(bTime);
        if (!ex) buckets.set(bTime, { ...c, time: bTime });
        else {
          ex.high = Math.max(ex.high, c.high);
          ex.low = Math.min(ex.low, c.low);
          ex.close = c.close;
          ex.volume += c.volume;
          ex.quoteVolume += c.quoteVolume;
        }
      }
      return Array.from(buckets.values()).sort((a, b) => a.time - b.time).slice(-cappedLimit);
    }
    return baseCandles.slice(-cappedLimit);
  };

  const tryBitget = async (): Promise<DataViewCandle[]> => {
    const { rest } = mapBitgetInterval(timeframe);
    const resp = await fetch(
      `https://api.bitget.com/api/v2/mix/market/candles?symbol=${encodeURIComponent(symInfo.symbol)}&productType=USDT-FUTURES&granularity=${encodeURIComponent(rest)}&limit=${cappedLimit}`,
      { signal: AbortSignal.timeout(7000) },
    );
    if (!resp.ok) throw new Error(`Bitget Futures klines HTTP ${resp.status}`);
    const json = (await resp.json()) as { data?: Array<Array<string>> };
    const rows = json.data || [];
    if (!Array.isArray(rows) || rows.length === 0) throw new Error('Empty Bitget klines');
    return rows
      .map((r) => ({
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]) || 0,
        quoteVolume: Number(r[6]) || 0,
        buyVolume: null,
        sellVolume: null,
        delta: null,
        cvd: null,
        isLiveOrderFlow: false,
        whaleTradeCount: 0,
        absorptionCount: 0,
      }))
      .sort((a, b) => a.time - b.time);
  };

  const mapBybitTf = (tf: DataViewTimeframe): string => {
    switch (tf) {
      case '1m': return '1';
      case '3m': return '3';
      case '5m': return '5';
      case '15m': return '15';
      case '30m': return '30';
      case '1h': return '60';
      case '4h': return '240';
      case '1d': return 'D';
    }
  };

  const tryBybit = async (): Promise<DataViewCandle[]> => {
    const iv = mapBybitTf(timeframe);
    const resp = await fetch(
      `https://api.bybit.com/v5/market/kline?category=linear&symbol=${encodeURIComponent(symInfo.bybitSymbol || symInfo.symbol)}&interval=${iv}&limit=${cappedLimit}`,
      { signal: AbortSignal.timeout(7000) },
    );
    if (!resp.ok) throw new Error(`Bybit Futures klines HTTP ${resp.status}`);
    const json = (await resp.json()) as { result?: { list?: Array<string[]> } };
    const rows = json.result?.list || [];
    if (rows.length === 0) throw new Error('Empty Bybit klines');
    return rows
      .map((r) => ({
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]) || 0,
        quoteVolume: Number(r[6]) || 0,
        buyVolume: null,
        sellVolume: null,
        delta: null,
        cvd: null,
        isLiveOrderFlow: false,
        whaleTradeCount: 0,
        absorptionCount: 0,
      }))
      .sort((a, b) => a.time - b.time);
  };

  const mapOkxTf = (tf: DataViewTimeframe): string => {
    switch (tf) {
      case '1m': return '1m';
      case '3m': return '3m';
      case '5m': return '5m';
      case '15m': return '15m';
      case '30m': return '30m';
      case '1h': return '1H';
      case '4h': return '4H';
      case '1d': return '1Dutc';
    }
  };

  const tryOkx = async (): Promise<DataViewCandle[]> => {
    const instId = symInfo.okxInstId || `${symInfo.baseAsset}-USDT-SWAP`;
    const ctVal = symInfo.okxContractVal || 1;
    const bar = mapOkxTf(timeframe);
    const resp = await fetch(
      `https://www.okx.com/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${encodeURIComponent(bar)}&limit=${cappedLimit}`,
      { signal: AbortSignal.timeout(7000) },
    );
    if (!resp.ok) throw new Error(`OKX Futures klines HTTP ${resp.status}`);
    const json = (await resp.json()) as { data?: Array<string[]> };
    const rows = json.data || [];
    if (rows.length === 0) throw new Error('Empty OKX klines');
    return rows
      .map((r) => ({
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: (Number(r[5]) || 0) * ctVal,
        quoteVolume: Number(r[7]) || (Number(r[5]) || 0) * ctVal * Number(r[4]),
        buyVolume: null,
        sellVolume: null,
        delta: null,
        cvd: null,
        isLiveOrderFlow: false,
        whaleTradeCount: 0,
        absorptionCount: 0,
      }))
      .sort((a, b) => a.time - b.time);
  };

  if (exchangeMode === 'binance') return tryBinance();
  if (exchangeMode === 'bybit') return tryBybit();
  if (exchangeMode === 'okx') return tryOkx();
  if (exchangeMode === 'mexc') return tryMexc();
  if (exchangeMode === 'bitget') return tryBitget();

  // Combined mode: prefer Binance Futures (includes historical takerBuyVolume), fallback to Bybit / OKX / Bitget / MEXC
  if (symInfo.exchanges.includes('binance')) {
    try {
      return await tryBinance();
    } catch {
      // fall through
    }
  }
  if (symInfo.exchanges.includes('bybit')) {
    try {
      return await tryBybit();
    } catch {
      // fall through
    }
  }
  if (symInfo.exchanges.includes('okx')) {
    try {
      return await tryOkx();
    } catch {
      // fall through
    }
  }
  if (symInfo.exchanges.includes('bitget')) {
    try {
      return await tryBitget();
    } catch {
      // fall through
    }
  }
  return tryMexc();
}

// ============================================================================
// Live Multi-Exchange Session Manager (In-Memory Ring Buffers, Zero Firestore Writes)
// ============================================================================

interface VenueBookState {
  bids: Map<number, number>; // price -> baseQty
  asks: Map<number, number>; // price -> baseQty
  lastUpdateId: number;
  prevU: number;
  synced: boolean;
  buffer: Array<{ U: number; u: number; pu: number; b: [string, string][]; a: [string, string][] }>;
  resyncing: boolean;
}

interface VenueHealthRuntime {
  exchange: DataViewExchange;
  state: 'connected' | 'connecting' | 'reconnecting' | 'stale' | 'offline';
  lastMessageAt: number | null;
  reconnectCount: number;
  sequenceGaps: number;
  msgCountWindow: number;
  msgsPerSec: number;
  note?: string;
}

class DataViewSymbolSession {
  readonly key: string;
  readonly symbolInfo: DataViewSymbolInfo;
  readonly exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  whaleThresholdUsd: number;

  readonly sessionStartedAt = Date.now();
  readonly clients = new Set<WebSocket>();
  lastSubscriberLeftAt: number | null = null;

  candles: DataViewCandle[] = [];
  candlesLoaded = false;

  // Per-exchange live L2 books
  readonly books = new Map<DataViewExchange, VenueBookState>();
  // Footprint accumulation keyed by candle openTime (sec) -> Map<bucketPrice, { bidVol, askVol }>
  readonly footprintBuckets = new Map<number, Map<number, { bidVol: number; askVol: number }>>();
  readonly footprintOhlc = new Map<number, { open: number; high: number; low: number; close: number }>();

  recentTrades: DataViewTrade[] = [];
  executedWhales: DataViewWhaleOrder[] = [];
  restingWhales: DataViewWhaleOrder[] = [];
  heatmapFrames: DataViewHeatmapFrame[] = [];
  liquidityDeltas: DataViewLiquidityDeltaEvent[] = [];
  absorptions: DataViewAbsorptionEvent[] = [];

  heatmapStep = 10;
  private prevBucketTotals = new Map<string, { bidUsd: number; askUsd: number }>();
  private lastRestingWhaleSizes = new Map<string, number>();

  // Rolling 10s aggressive trade window for real absorption detection
  private absorptionWindow: Array<{ ts: number; price: number; side: 'buy' | 'sell'; usd: number }> = [];
  private lastAbsorptionTs = 0;

  // Rolling 60s trade flow metrics
  private flowWindow: Array<{ ts: number; baseQty: number; usd: number; side: 'buy' | 'sell' }> = [];
  private sessionCvdBase = 0;

  // Queued delta items for 250ms WS broadcast
  private pendingTrades: DataViewTrade[] = [];
  private pendingDeltas: DataViewLiquidityDeltaEvent[] = [];
  private pendingNewFrame: DataViewHeatmapFrame | null = null;
  private dirty = false;

  // Metadata telemetry
  markPrice: number | null = null;
  fundingRate: number | null = null;
  openInterestUsd: number | null = null;

  readonly health = new Map<DataViewExchange, VenueHealthRuntime>();
  private cleanups: Array<() => void> = [];
  private heatmapTimer: ReturnType<typeof setInterval> | null = null;
  private broadcastTimer: ReturnType<typeof setInterval> | null = null;
  private healthTimer: ReturnType<typeof setInterval> | null = null;
  private disposed = false;

  constructor(
    key: string,
    symbolInfo: DataViewSymbolInfo,
    exchangeMode: DataViewExchangeMode,
    timeframe: DataViewTimeframe,
    whaleThresholdUsd: number,
  ) {
    this.key = key;
    this.symbolInfo = symbolInfo;
    this.exchangeMode = exchangeMode;
    this.timeframe = timeframe;
    this.whaleThresholdUsd = whaleThresholdUsd;
    this.markPrice = symbolInfo.markPrice;
    this.fundingRate = symbolInfo.fundingRate;
    this.openInterestUsd = symbolInfo.openInterestUsd;
    if (symbolInfo.lastPrice > 0) {
      this.heatmapStep = computeAdaptivePriceStep(symbolInfo.lastPrice);
    }

    const activeExchanges: DataViewExchange[] =
      exchangeMode === 'combined'
        ? ['binance', 'bybit', 'okx', 'mexc', 'bitget']
        : [exchangeMode];

    for (const ex of activeExchanges) {
      this.books.set(ex, {
        bids: new Map(),
        asks: new Map(),
        lastUpdateId: 0,
        prevU: 0,
        synced: false,
        buffer: [],
        resyncing: false,
      });
      this.health.set(ex, {
        exchange: ex,
        state: 'connecting',
        lastMessageAt: null,
        reconnectCount: 0,
        sequenceGaps: 0,
        msgCountWindow: 0,
        msgsPerSec: 0,
      });
    }
  }

  async start(): Promise<void> {
    const initialCandles = await fetchFuturesKlines(
      this.symbolInfo.symbol,
      this.exchangeMode,
      this.timeframe,
      200,
    ).catch(() => []);
    this.candles = initialCandles;
    this.candlesLoaded = true;
    try {
      getMarketStorage().saveCandlesBatch(
        this.symbolInfo.symbol,
        this.exchangeMode,
        this.timeframe,
        initialCandles,
      );
    } catch {
      // non-fatal
    }
    if (initialCandles.length > 0) {
      const last = initialCandles[initialCandles.length - 1];
      this.heatmapStep = computeAdaptivePriceStep(last.close);
      if (last.cvd !== null) {
        this.sessionCvdBase = last.cvd;
      }
    }

    const activeExchanges = Array.from(this.books.keys());
    const seedPromises: Promise<unknown>[] = [];
    for (const ex of activeExchanges) {
      if (ex === 'binance') {
        seedPromises.push(this.seedBinanceRecentTrades());
        seedPromises.push(this.syncBinanceDepthSnapshot());
        this.connectBinanceWs();
      } else if (ex === 'bybit') {
        seedPromises.push(this.seedBybitRest());
        this.connectBybitWs();
      } else if (ex === 'okx') {
        seedPromises.push(this.seedOkxRest());
        this.connectOkxWs();
      } else if (ex === 'mexc') {
        seedPromises.push(this.seedMexcRest());
        this.connectMexcWs();
      } else if (ex === 'bitget') {
        seedPromises.push(this.seedBitgetRest());
        this.connectBitgetWs();
      }
    }
    await Promise.allSettled(seedPromises);
    this.captureHeatmapFrame();

    // Real Heatmap Snapshot Sampler every 2s (collects live order book depth only from session start)
    this.heatmapTimer = setInterval(() => {
      if (this.disposed) return;
      this.captureHeatmapFrame();
    }, 2000);
    if (this.heatmapTimer.unref) this.heatmapTimer.unref();

    // 250ms WebSocket push flush
    this.broadcastTimer = setInterval(() => {
      if (this.disposed || this.clients.size === 0 || !this.dirty) return;
      this.flushToClients();
    }, 250);
    if (this.broadcastTimer.unref) this.broadcastTimer.unref();

    // 2s Health & stale watchdog
    this.healthTimer = setInterval(() => {
      if (this.disposed) return;
      const now = Date.now();
      for (const h of this.health.values()) {
        h.msgsPerSec = Number((h.msgCountWindow / 2).toFixed(1));
        h.msgCountWindow = 0;
        if (h.lastMessageAt && now - h.lastMessageAt > 15_000 && h.state === 'connected') {
          h.state = 'stale';
        }
      }
    }, 2000);
    if (this.healthTimer.unref) this.healthTimer.unref();
  }

  dispose(): void {
    this.disposed = true;
    if (this.heatmapTimer) clearInterval(this.heatmapTimer);
    if (this.broadcastTimer) clearInterval(this.broadcastTimer);
    if (this.healthTimer) clearInterval(this.healthTimer);
    for (const fn of this.cleanups) {
      try {
        fn();
      } catch {
        // ignore
      }
    }
    this.cleanups = [];
  }

  async switchTimeframe(nextTf: DataViewTimeframe): Promise<void> {
    if (this.timeframe === nextTf) return;
    this.timeframe = nextTf;
    this.footprintBuckets.clear();
    this.footprintOhlc.clear();
    this.candles = await fetchFuturesKlines(this.symbolInfo.symbol, this.exchangeMode, nextTf, 200).catch(
      () => this.candles,
    );
    this.dirty = true;
  }

  // -------------------------------------------------------------------------
  // Initial REST Seeds + Upstream WebSockets
  // -------------------------------------------------------------------------

  private async seedBinanceRecentTrades(): Promise<void> {
    try {
      const resp = await fetch(
        `https://fapi.binance.com/fapi/v1/aggTrades?symbol=${encodeURIComponent(this.symbolInfo.symbol)}&limit=60`,
        { signal: AbortSignal.timeout(5000) },
      );
      if (!resp.ok) return;
      const rows = (await resp.json()) as Array<{
        a: number;
        p: string;
        q: string;
        T: number;
        m: boolean;
      }>;
      if (!Array.isArray(rows)) return;
      for (const r of rows) {
        const price = Number(r.p);
        const { baseQty, usdValue } = normalizeTradeVolume(Number(r.q), price, 1);
        const side: 'buy' | 'sell' = r.m ? 'sell' : 'buy';
        const isWhale = usdValue >= this.whaleThresholdUsd;
        const trade: DataViewTrade = {
          id: `bin-${r.a}`,
          exchange: 'binance',
          symbol: this.symbolInfo.symbol,
          price,
          baseQty,
          usdValue,
          side,
          timestamp: r.T,
          isWhale,
        };
        this.pushSeedTrade(trade);
      }
    } catch {
      // non-fatal
    }
  }

  private async syncBinanceDepthSnapshot(): Promise<void> {
    const book = this.books.get('binance');
    if (!book || book.resyncing || this.disposed) return;
    book.resyncing = true;
    try {
      const resp = await fetch(
        `https://fapi.binance.com/fapi/v1/depth?symbol=${encodeURIComponent(this.symbolInfo.symbol)}&limit=500`,
        { signal: AbortSignal.timeout(6000) },
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const snap = (await resp.json()) as {
        lastUpdateId: number;
        bids: [string, string][];
        asks: [string, string][];
      };
      book.bids.clear();
      book.asks.clear();
      for (const [p, q] of snap.bids || []) {
        const pn = Number(p);
        const qn = Number(q);
        if (pn > 0 && qn > 0) book.bids.set(pn, qn);
      }
      for (const [p, q] of snap.asks || []) {
        const pn = Number(p);
        const qn = Number(q);
        if (pn > 0 && qn > 0) book.asks.set(pn, qn);
      }
      book.lastUpdateId = snap.lastUpdateId;
      book.prevU = 0;
      book.synced = true;

      // Apply buffered depth updates after snapshot
      for (const ev of book.buffer) {
        if (ev.u < book.lastUpdateId) continue;
        if (book.prevU === 0) {
          if (ev.U <= book.lastUpdateId && ev.u >= book.lastUpdateId) {
            this.applyBookDeltas(book, ev.b, ev.a);
            book.prevU = ev.u;
          }
        } else if (ev.pu === book.prevU) {
          this.applyBookDeltas(book, ev.b, ev.a);
          book.prevU = ev.u;
        }
      }
      book.buffer = [];
      this.dirty = true;
    } catch {
      book.synced = false;
    } finally {
      book.resyncing = false;
    }
  }

  private applyBookDeltas(book: VenueBookState, bids: [string, string][], asks: [string, string][]): void {
    for (const [p, q] of bids || []) {
      const pn = Number(p);
      const qn = Number(q);
      if (!Number.isFinite(pn) || pn <= 0) continue;
      if (qn <= 0) book.bids.delete(pn);
      else book.bids.set(pn, qn);
    }
    for (const [p, q] of asks || []) {
      const pn = Number(p);
      const qn = Number(q);
      if (!Number.isFinite(pn) || pn <= 0) continue;
      if (qn <= 0) book.asks.delete(pn);
      else book.asks.set(pn, qn);
    }
  }

  private connectBinanceWs(): void {
    const lowerSym = this.symbolInfo.symbol.toLowerCase();
    let ws: WebSocket | null = null;
    let closed = false;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let watchdog: ReturnType<typeof setInterval> | null = null;

    const open = () => {
      if (closed || this.disposed) return;
      const h = this.health.get('binance')!;
      h.state = retries > 0 ? 'reconnecting' : 'connecting';
      const book = this.books.get('binance')!;
      book.synced = false;
      book.buffer = [];

      ws = new WebSocket('wss://fstream.binance.com/stream');
      ws.on('open', () => {
        if (closed || this.disposed) return;
        retries = 0;
        h.state = 'connected';
        h.lastMessageAt = Date.now();
        ws?.send(
          JSON.stringify({
            method: 'SUBSCRIBE',
            params: [`${lowerSym}@aggTrade`, `${lowerSym}@depth@100ms`, `${lowerSym}@markPrice@1s`],
            id: 1,
          }),
        );
        this.syncBinanceDepthSnapshot();
      });

      ws.on('message', (raw) => {
        const now = Date.now();
        h.lastMessageAt = now;
        h.state = 'connected';
        h.msgCountWindow += 1;
        try {
          const msg = JSON.parse(String(raw)) as {
            stream?: string;
            data?: Record<string, unknown>;
          };
          if (!msg.stream || !msg.data) return;
          const d = msg.data;

          if (msg.stream.endsWith('@aggTrade')) {
            const price = Number(d.p);
            const { baseQty, usdValue } = normalizeTradeVolume(Number(d.q), price, 1);
            if (price > 0 && baseQty > 0) {
              this.ingestTrade({
                id: `bin-${d.a}-${d.T}`,
                exchange: 'binance',
                symbol: this.symbolInfo.symbol,
                price,
                baseQty,
                usdValue,
                side: d.m ? 'sell' : 'buy',
                timestamp: Number(d.T) || now,
                isWhale: usdValue >= this.whaleThresholdUsd,
              });
            }
          } else if (msg.stream.includes('@depth')) {
            const ev = {
              U: Number(d.U),
              u: Number(d.u),
              pu: Number(d.pu),
              b: (d.b as [string, string][]) || [],
              a: (d.a as [string, string][]) || [],
            };
            if (!book.synced) {
              book.buffer.push(ev);
              if (book.buffer.length > 300) book.buffer.shift();
              return;
            }
            if (ev.u < book.lastUpdateId) return;
            if (book.prevU === 0) {
              if (ev.U <= book.lastUpdateId && ev.u >= book.lastUpdateId) {
                this.applyBookDeltas(book, ev.b, ev.a);
                book.prevU = ev.u;
                this.dirty = true;
              }
            } else if (ev.pu === book.prevU) {
              this.applyBookDeltas(book, ev.b, ev.a);
              book.prevU = ev.u;
              this.dirty = true;
            } else {
              // Sequence gap detected: increment metric & trigger fresh snapshot resync
              h.sequenceGaps += 1;
              book.synced = false;
              book.buffer = [ev];
              this.syncBinanceDepthSnapshot();
            }
          } else if (msg.stream.includes('@markPrice')) {
            if (d.p) this.markPrice = Number(d.p);
            if (d.r !== undefined) {
              this.fundingRate = Number(d.r);
              evaluateFundingAlerts(this.symbolInfo.symbol, this.fundingRate, 'binance');
            }
          }
        } catch {
          // ignore malformed packet
        }
      });

      ws.on('error', () => {
        try {
          ws?.close();
        } catch {
          // ignore
        }
      });

      ws.on('close', () => {
        if (closed || this.disposed) return;
        retries += 1;
        h.reconnectCount += 1;
        h.state = retries > 6 ? 'offline' : 'reconnecting';
        const delay = Math.min(1200 * 2 ** Math.min(retries, 4), 20_000);
        timer = setTimeout(open, delay);
      });
    };

    open();
    watchdog = setInterval(() => {
      if (closed || this.disposed) return;
      const h = this.health.get('binance');
      if (h?.lastMessageAt && Date.now() - h.lastMessageAt > 20_000) {
        try {
          ws?.terminate();
        } catch {
          // ignore
        }
      }
    }, 10_000);

    this.cleanups.push(() => {
      closed = true;
      if (timer) clearTimeout(timer);
      if (watchdog) clearInterval(watchdog);
      try {
        ws?.terminate();
      } catch {
        // ignore
      }
    });
  }

  private async seedMexcRest(): Promise<void> {
    const mexcSym = this.symbolInfo.mexcSymbol || `${this.symbolInfo.baseAsset}_USDT`;
    const mult = this.symbolInfo.mexcContractSize || 1;
    try {
      const [depthRes, dealsRes] = await Promise.allSettled([
        fetch(`https://contract.mexc.com/api/v1/contract/depth/${encodeURIComponent(mexcSym)}?limit=60`, {
          signal: AbortSignal.timeout(5000),
        }).then((r) => r.json()),
        fetch(`https://contract.mexc.com/api/v1/contract/deals/${encodeURIComponent(mexcSym)}`, {
          signal: AbortSignal.timeout(5000),
        }).then((r) => r.json()),
      ]);

      const book = this.books.get('mexc');
      if (book && depthRes.status === 'fulfilled') {
        const d = (depthRes.value as { data?: { bids?: number[][]; asks?: number[][] } }).data;
        if (d) {
          book.bids.clear();
          book.asks.clear();
          for (const [p, v] of d.bids || []) {
            if (p > 0 && v > 0) book.bids.set(Number(p), Number(v) * mult);
          }
          for (const [p, v] of d.asks || []) {
            if (p > 0 && v > 0) book.asks.set(Number(p), Number(v) * mult);
          }
          book.synced = true;
          this.dirty = true;
        }
      }

      if (dealsRes.status === 'fulfilled') {
        const deals = ((dealsRes.value as { data?: Array<{ p: number; v: number; T: number; t: number }> }).data || []);
        for (const dl of deals.slice(-40)) {
          const price = Number(dl.p);
          const { baseQty, usdValue } = normalizeTradeVolume(Number(dl.v), price, mult);
          if (price > 0 && baseQty > 0) {
            this.pushSeedTrade({
              id: `mexc-${dl.t}-${price}`,
              exchange: 'mexc',
              symbol: this.symbolInfo.symbol,
              price,
              baseQty,
              usdValue,
              side: dl.T === 1 ? 'buy' : 'sell',
              timestamp: Number(dl.t),
              isWhale: usdValue >= this.whaleThresholdUsd,
            });
          }
        }
      }
    } catch {
      // non-fatal
    }
  }

  private connectMexcWs(): void {
    const mexcSym = this.symbolInfo.mexcSymbol || `${this.symbolInfo.baseAsset}_USDT`;
    const mult = this.symbolInfo.mexcContractSize || 1;
    let ws: WebSocket | null = null;
    let closed = false;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const open = () => {
      if (closed || this.disposed) return;
      const h = this.health.get('mexc')!;
      h.state = retries > 0 ? 'reconnecting' : 'connecting';
      const book = this.books.get('mexc')!;

      ws = new WebSocket('wss://contract.mexc.com/edge');
      ws.on('open', () => {
        if (closed || this.disposed) return;
        retries = 0;
        h.state = 'connected';
        h.lastMessageAt = Date.now();
        ws?.send(JSON.stringify({ method: 'sub.deal', param: { symbol: mexcSym } }));
        ws?.send(JSON.stringify({ method: 'sub.depth.full', param: { symbol: mexcSym, limit: 20 } }));
      });

      ws.on('message', (raw) => {
        const now = Date.now();
        h.lastMessageAt = now;
        h.state = 'connected';
        h.msgCountWindow += 1;
        try {
          const msg = JSON.parse(String(raw)) as {
            channel?: string;
            data?: unknown;
          };
          if (msg.channel === 'pong') return;
          if (msg.channel === 'push.deal' && msg.data) {
            const deals = Array.isArray(msg.data) ? msg.data : [msg.data];
            for (const dl of deals as Array<{ p: number; v: number; T: number; t: number }>) {
              const price = Number(dl.p);
              const { baseQty, usdValue } = normalizeTradeVolume(Number(dl.v), price, mult);
              if (price > 0 && baseQty > 0) {
                this.ingestTrade({
                  id: `mexc-${dl.t}-${Math.random().toString(36).slice(2, 6)}`,
                  exchange: 'mexc',
                  symbol: this.symbolInfo.symbol,
                  price,
                  baseQty,
                  usdValue,
                  side: dl.T === 1 ? 'buy' : 'sell',
                  timestamp: Number(dl.t) || now,
                  isWhale: usdValue >= this.whaleThresholdUsd,
                });
              }
            }
          } else if (msg.channel === 'push.depth.full' && msg.data) {
            const d = msg.data as { bids?: number[][]; asks?: number[][] };
            book.bids.clear();
            book.asks.clear();
            for (const [p, v] of d.bids || []) {
              if (p > 0 && v > 0) book.bids.set(Number(p), Number(v) * mult);
            }
            for (const [p, v] of d.asks || []) {
              if (p > 0 && v > 0) book.asks.set(Number(p), Number(v) * mult);
            }
            book.synced = true;
            this.dirty = true;
          }
        } catch {
          // ignore
        }
      });

      ws.on('error', () => {
        try {
          ws?.close();
        } catch {
          // ignore
        }
      });

      ws.on('close', () => {
        if (closed || this.disposed) return;
        retries += 1;
        h.reconnectCount += 1;
        h.state = retries > 6 ? 'offline' : 'reconnecting';
        timer = setTimeout(open, Math.min(1500 * 2 ** Math.min(retries, 4), 20_000));
      });
    };

    open();
    pingTimer = setInterval(() => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ method: 'ping' }));
      }
    }, 15_000);

    this.cleanups.push(() => {
      closed = true;
      if (timer) clearTimeout(timer);
      if (pingTimer) clearInterval(pingTimer);
      try {
        ws?.terminate();
      } catch {
        // ignore
      }
    });
  }

  private async seedBitgetRest(): Promise<void> {
    try {
      const [depthRes, fillsRes] = await Promise.allSettled([
        fetch(
          `https://api.bitget.com/api/v2/mix/market/merge-depth?productType=USDT-FUTURES&symbol=${encodeURIComponent(this.symbolInfo.symbol)}&limit=100`,
          { signal: AbortSignal.timeout(5000) },
        ).then((r) => r.json()),
        fetch(
          `https://api.bitget.com/api/v2/mix/market/fills?symbol=${encodeURIComponent(this.symbolInfo.symbol)}&productType=USDT-FUTURES&limit=60`,
          { signal: AbortSignal.timeout(5000) },
        ).then((r) => r.json()),
      ]);

      const book = this.books.get('bitget');
      if (book && depthRes.status === 'fulfilled') {
        const d = (depthRes.value as { data?: { bids?: [string, string][]; asks?: [string, string][] } }).data;
        if (d) {
          book.bids.clear();
          book.asks.clear();
          for (const [p, q] of d.bids || []) {
            const pn = Number(p);
            const qn = Number(q);
            if (pn > 0 && qn > 0) book.bids.set(pn, qn);
          }
          for (const [p, q] of d.asks || []) {
            const pn = Number(p);
            const qn = Number(q);
            if (pn > 0 && qn > 0) book.asks.set(pn, qn);
          }
          book.synced = true;
          this.dirty = true;
        }
      }

      if (fillsRes.status === 'fulfilled') {
        const rows = ((fillsRes.value as { data?: Array<{ price: string; size: string; side: string; ts: string; tradeId?: string }> }).data || []);
        for (const r of rows) {
          const price = Number(r.price);
          const { baseQty, usdValue } = normalizeTradeVolume(Number(r.size), price, 1);
          if (price > 0 && baseQty > 0) {
            this.pushSeedTrade({
              id: `bg-${r.tradeId || r.ts}-${price}`,
              exchange: 'bitget',
              symbol: this.symbolInfo.symbol,
              price,
              baseQty,
              usdValue,
              side: r.side === 'sell' ? 'sell' : 'buy',
              timestamp: Number(r.ts),
              isWhale: usdValue >= this.whaleThresholdUsd,
            });
          }
        }
      }
    } catch {
      // non-fatal
    }
  }

  private connectBitgetWs(): void {
    let ws: WebSocket | null = null;
    let closed = false;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const open = () => {
      if (closed || this.disposed) return;
      const h = this.health.get('bitget')!;
      h.state = retries > 0 ? 'reconnecting' : 'connecting';
      const book = this.books.get('bitget')!;

      ws = new WebSocket('wss://ws.bitget.com/v2/ws/public');
      ws.on('open', () => {
        if (closed || this.disposed) return;
        retries = 0;
        h.state = 'connected';
        h.lastMessageAt = Date.now();
        ws?.send(
          JSON.stringify({
            op: 'subscribe',
            args: [
              { instType: 'USDT-FUTURES', channel: 'trade', instId: this.symbolInfo.symbol },
              { instType: 'USDT-FUTURES', channel: 'books15', instId: this.symbolInfo.symbol },
            ],
          }),
        );
      });

      ws.on('message', (raw) => {
        const now = Date.now();
        h.lastMessageAt = now;
        h.state = 'connected';
        h.msgCountWindow += 1;
        const txt = String(raw);
        if (txt === 'pong') return;
        try {
          const msg = JSON.parse(txt) as {
            action?: string;
            arg?: { channel?: string };
            data?: unknown[];
          };
          if (!msg.arg?.channel || !Array.isArray(msg.data)) return;

          if (msg.arg.channel === 'trade') {
            for (const t of msg.data as Array<{ px: string; sz: string; side: string; ts: string; tradeId?: string }>) {
              const price = Number(t.px);
              const { baseQty, usdValue } = normalizeTradeVolume(Number(t.sz), price, 1);
              if (price > 0 && baseQty > 0) {
                this.ingestTrade({
                  id: `bg-${t.tradeId || t.ts}`,
                  exchange: 'bitget',
                  symbol: this.symbolInfo.symbol,
                  price,
                  baseQty,
                  usdValue,
                  side: t.side === 'sell' ? 'sell' : 'buy',
                  timestamp: Number(t.ts) || now,
                  isWhale: usdValue >= this.whaleThresholdUsd,
                });
              }
            }
          } else if (msg.arg.channel === 'books15' || msg.arg.channel === 'books') {
            for (const b of msg.data as Array<{ bids?: [string, string][]; asks?: [string, string][] }>) {
              if (msg.action === 'snapshot' || msg.arg.channel === 'books15') {
                book.bids.clear();
                book.asks.clear();
              }
              this.applyBookDeltas(book, b.bids || [], b.asks || []);
              book.synced = true;
              this.dirty = true;
            }
          }
        } catch {
          // ignore
        }
      });

      ws.on('error', () => {
        try {
          ws?.close();
        } catch {
          // ignore
        }
      });

      ws.on('close', () => {
        if (closed || this.disposed) return;
        retries += 1;
        h.reconnectCount += 1;
        h.state = retries > 6 ? 'offline' : 'reconnecting';
        timer = setTimeout(open, Math.min(1500 * 2 ** Math.min(retries, 4), 20_000));
      });
    };

    open();
    pingTimer = setInterval(() => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send('ping');
      }
    }, 24_000);

    this.cleanups.push(() => {
      closed = true;
      if (timer) clearTimeout(timer);
      if (pingTimer) clearInterval(pingTimer);
      try {
        ws?.terminate();
      } catch {
        // ignore
      }
    });
  }

  private async seedBybitRest(): Promise<void> {
    const sym = this.symbolInfo.bybitSymbol || this.symbolInfo.symbol;
    try {
      const [depthRes, tradesRes] = await Promise.allSettled([
        fetch(`https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${encodeURIComponent(sym)}&limit=50`, {
          signal: AbortSignal.timeout(5000),
        }).then((r) => r.json()),
        fetch(`https://api.bybit.com/v5/market/recent-trade?category=linear&symbol=${encodeURIComponent(sym)}&limit=50`, {
          signal: AbortSignal.timeout(5000),
        }).then((r) => r.json()),
      ]);

      const book = this.books.get('bybit');
      if (book && depthRes.status === 'fulfilled') {
        const res = (depthRes.value as { result?: { b?: [string, string][]; a?: [string, string][] } }).result;
        if (res) {
          book.bids.clear();
          book.asks.clear();
          for (const [p, q] of res.b || []) {
            const pn = Number(p);
            const qn = Number(q);
            if (pn > 0 && qn > 0) book.bids.set(pn, qn);
          }
          for (const [p, q] of res.a || []) {
            const pn = Number(p);
            const qn = Number(q);
            if (pn > 0 && qn > 0) book.asks.set(pn, qn);
          }
          book.synced = true;
          this.dirty = true;
        }
      }

      if (tradesRes.status === 'fulfilled') {
        const list = ((tradesRes.value as { result?: { list?: Array<{ execId?: string; price: string; size: string; side: string; time: string }> } }).result?.list || []);
        for (const t of list) {
          const price = Number(t.price);
          const { baseQty, usdValue } = normalizeTradeVolume(Number(t.size), price, 1);
          if (price > 0 && baseQty > 0) {
            this.pushSeedTrade({
              id: `byb-${t.execId || t.time}-${price}`,
              exchange: 'bybit',
              symbol: this.symbolInfo.symbol,
              price,
              baseQty,
              usdValue,
              side: t.side === 'Sell' ? 'sell' : 'buy',
              timestamp: Number(t.time),
              isWhale: usdValue >= this.whaleThresholdUsd,
            });
          }
        }
      }
    } catch {
      // non-fatal
    }
  }

  private connectBybitWs(): void {
    const sym = this.symbolInfo.bybitSymbol || this.symbolInfo.symbol;
    let ws: WebSocket | null = null;
    let closed = false;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const open = () => {
      if (closed || this.disposed) return;
      const h = this.health.get('bybit')!;
      h.state = retries > 0 ? 'reconnecting' : 'connecting';
      const book = this.books.get('bybit')!;

      ws = new WebSocket('wss://stream.bybit.com/v5/public/linear');
      ws.on('open', () => {
        if (closed || this.disposed) return;
        retries = 0;
        h.state = 'connected';
        h.lastMessageAt = Date.now();
        ws?.send(
          JSON.stringify({
            op: 'subscribe',
            args: [`publicTrade.${sym}`, `orderbook.50.${sym}`, `tickers.${sym}`],
          }),
        );
      });

      ws.on('message', (raw) => {
        const now = Date.now();
        h.lastMessageAt = now;
        h.state = 'connected';
        h.msgCountWindow += 1;
        try {
          const msg = JSON.parse(String(raw)) as {
            topic?: string;
            type?: 'snapshot' | 'delta';
            data?: unknown;
          };
          if (!msg.topic || !msg.data) return;

          if (msg.topic.startsWith('publicTrade.')) {
            const rows = Array.isArray(msg.data) ? msg.data : [msg.data];
            for (const t of rows as Array<{ i?: string; T?: number; p?: string; v?: string; S?: string }>) {
              const price = Number(t.p);
              const { baseQty, usdValue } = normalizeTradeVolume(Number(t.v), price, 1);
              if (price > 0 && baseQty > 0) {
                this.ingestTrade({
                  id: `byb-${t.i || t.T}-${price}`,
                  exchange: 'bybit',
                  symbol: this.symbolInfo.symbol,
                  price,
                  baseQty,
                  usdValue,
                  side: t.S === 'Sell' ? 'sell' : 'buy',
                  timestamp: Number(t.T) || now,
                  isWhale: usdValue >= this.whaleThresholdUsd,
                });
              }
            }
          } else if (msg.topic.startsWith('orderbook.')) {
            const d = msg.data as { b?: [string, string][]; a?: [string, string][] };
            if (msg.type === 'snapshot') {
              book.bids.clear();
              book.asks.clear();
            }
            this.applyBookDeltas(book, d.b || [], d.a || []);
            book.synced = true;
            this.dirty = true;
          } else if (msg.topic.startsWith('tickers.')) {
            const d = msg.data as { markPrice?: string; fundingRate?: string; openInterestValue?: string };
            if (d.markPrice && !this.markPrice) this.markPrice = Number(d.markPrice);
            if (d.fundingRate !== undefined && this.fundingRate === null) this.fundingRate = Number(d.fundingRate);
            if (d.openInterestValue && !this.openInterestUsd) this.openInterestUsd = Number(d.openInterestValue);
          }
        } catch {
          // ignore
        }
      });

      ws.on('error', () => {
        try {
          ws?.close();
        } catch {
          // ignore
        }
      });

      ws.on('close', () => {
        if (closed || this.disposed) return;
        retries += 1;
        h.reconnectCount += 1;
        h.state = retries > 6 ? 'offline' : 'reconnecting';
        timer = setTimeout(open, Math.min(1500 * 2 ** Math.min(retries, 4), 20_000));
      });
    };

    open();
    pingTimer = setInterval(() => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ op: 'ping' }));
      }
    }, 20_000);

    this.cleanups.push(() => {
      closed = true;
      if (timer) clearTimeout(timer);
      if (pingTimer) clearInterval(pingTimer);
      try {
        ws?.terminate();
      } catch {
        // ignore
      }
    });
  }

  private async seedOkxRest(): Promise<void> {
    const instId = this.symbolInfo.okxInstId || `${this.symbolInfo.baseAsset}-USDT-SWAP`;
    const ctVal = this.symbolInfo.okxContractVal || (this.symbolInfo.baseAsset === 'BTC' ? 0.01 : 0.1);
    try {
      const [bookRes, tradesRes] = await Promise.allSettled([
        fetch(`https://www.okx.com/api/v5/market/books?instId=${encodeURIComponent(instId)}&sz=50`, {
          signal: AbortSignal.timeout(5000),
        }).then((r) => r.json()),
        fetch(`https://www.okx.com/api/v5/market/trades?instId=${encodeURIComponent(instId)}&limit=50`, {
          signal: AbortSignal.timeout(5000),
        }).then((r) => r.json()),
      ]);

      const book = this.books.get('okx');
      if (book && bookRes.status === 'fulfilled') {
        const d = (bookRes.value as { data?: Array<{ bids?: string[][]; asks?: string[][] }> }).data?.[0];
        if (d) {
          book.bids.clear();
          book.asks.clear();
          for (const lv of d.bids || []) {
            const p = Number(lv[0]);
            const q = Number(lv[1]) * ctVal;
            if (p > 0 && q > 0) book.bids.set(p, q);
          }
          for (const lv of d.asks || []) {
            const p = Number(lv[0]);
            const q = Number(lv[1]) * ctVal;
            if (p > 0 && q > 0) book.asks.set(p, q);
          }
          book.synced = true;
          this.dirty = true;
        }
      }

      if (tradesRes.status === 'fulfilled') {
        const rows = ((tradesRes.value as { data?: Array<{ tradeId?: string; px: string; sz: string; side: string; ts: string }> }).data || []);
        for (const r of rows) {
          const price = Number(r.px);
          const { baseQty, usdValue } = normalizeTradeVolume(Number(r.sz), price, ctVal);
          if (price > 0 && baseQty > 0) {
            this.pushSeedTrade({
              id: `okx-${r.tradeId || r.ts}-${price}`,
              exchange: 'okx',
              symbol: this.symbolInfo.symbol,
              price,
              baseQty,
              usdValue,
              side: r.side === 'sell' ? 'sell' : 'buy',
              timestamp: Number(r.ts),
              isWhale: usdValue >= this.whaleThresholdUsd,
            });
          }
        }
      }
    } catch {
      // non-fatal
    }
  }

  private connectOkxWs(): void {
    const instId = this.symbolInfo.okxInstId || `${this.symbolInfo.baseAsset}-USDT-SWAP`;
    const ctVal = this.symbolInfo.okxContractVal || (this.symbolInfo.baseAsset === 'BTC' ? 0.01 : 0.1);
    let ws: WebSocket | null = null;
    let closed = false;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const open = () => {
      if (closed || this.disposed) return;
      const h = this.health.get('okx')!;
      h.state = retries > 0 ? 'reconnecting' : 'connecting';
      const book = this.books.get('okx')!;

      ws = new WebSocket('wss://ws.okx.com:8443/ws/v5/public');
      ws.on('open', () => {
        if (closed || this.disposed) return;
        retries = 0;
        h.state = 'connected';
        h.lastMessageAt = Date.now();
        ws?.send(
          JSON.stringify({
            op: 'subscribe',
            args: [
              { channel: 'trades', instId },
              { channel: 'books', instId },
            ],
          }),
        );
      });

      ws.on('message', (raw) => {
        const now = Date.now();
        h.lastMessageAt = now;
        h.state = 'connected';
        h.msgCountWindow += 1;
        const txt = String(raw);
        if (txt === 'pong') return;
        try {
          const msg = JSON.parse(txt) as {
            action?: 'snapshot' | 'update';
            arg?: { channel?: string };
            data?: unknown[];
          };
          if (!msg.arg?.channel || !Array.isArray(msg.data)) return;

          if (msg.arg.channel === 'trades') {
            for (const t of msg.data as Array<{ tradeId?: string; px: string; sz: string; side: string; ts: string }>) {
              const price = Number(t.px);
              const { baseQty, usdValue } = normalizeTradeVolume(Number(t.sz), price, ctVal);
              if (price > 0 && baseQty > 0) {
                this.ingestTrade({
                  id: `okx-${t.tradeId || t.ts}`,
                  exchange: 'okx',
                  symbol: this.symbolInfo.symbol,
                  price,
                  baseQty,
                  usdValue,
                  side: t.side === 'sell' ? 'sell' : 'buy',
                  timestamp: Number(t.ts) || now,
                  isWhale: usdValue >= this.whaleThresholdUsd,
                });
              }
            }
          } else if (msg.arg.channel === 'books') {
            for (const b of msg.data as Array<{ bids?: string[][]; asks?: string[][] }>) {
              if (msg.action === 'snapshot') {
                book.bids.clear();
                book.asks.clear();
              }
              for (const lv of b.bids || []) {
                const p = Number(lv[0]);
                const q = Number(lv[1]) * ctVal;
                if (!Number.isFinite(p) || p <= 0) continue;
                if (q <= 0) book.bids.delete(p);
                else book.bids.set(p, q);
              }
              for (const lv of b.asks || []) {
                const p = Number(lv[0]);
                const q = Number(lv[1]) * ctVal;
                if (!Number.isFinite(p) || p <= 0) continue;
                if (q <= 0) book.asks.delete(p);
                else book.asks.set(p, q);
              }
              book.synced = true;
              this.dirty = true;
            }
          }
        } catch {
          // ignore
        }
      });

      ws.on('error', () => {
        try {
          ws?.close();
        } catch {
          // ignore
        }
      });

      ws.on('close', () => {
        if (closed || this.disposed) return;
        retries += 1;
        h.reconnectCount += 1;
        h.state = retries > 6 ? 'offline' : 'reconnecting';
        timer = setTimeout(open, Math.min(1500 * 2 ** Math.min(retries, 4), 20_000));
      });
    };

    open();
    pingTimer = setInterval(() => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send('ping');
      }
    }, 22_000);

    this.cleanups.push(() => {
      closed = true;
      if (timer) clearTimeout(timer);
      if (pingTimer) clearInterval(pingTimer);
      try {
        ws?.terminate();
      } catch {
        // ignore
      }
    });
  }

  // -------------------------------------------------------------------------
  // Real-Time Order Flow, Footprint, Whale, and Heatmap Ingestion
  // -------------------------------------------------------------------------

  private pushSeedTrade(trade: DataViewTrade): void {
    this.recentTrades.unshift(trade);
    if (this.recentTrades.length > 120) this.recentTrades.length = 120;
    if (trade.isWhale) {
      this.executedWhales.unshift({
        id: trade.id,
        status: 'EXECUTED',
        exchange: trade.exchange,
        symbol: trade.symbol,
        side: trade.side,
        price: trade.price,
        baseQty: trade.baseQty,
        usdValue: trade.usdValue,
        timestamp: trade.timestamp,
      });
      if (this.executedWhales.length > 80) this.executedWhales.length = 80;
    }
  }

  private ingestTrade(trade: DataViewTrade): void {
    this.recentTrades.unshift(trade);
    if (this.recentTrades.length > 240) this.recentTrades.length = 240;

    this.pendingTrades.push(trade);
    if (this.pendingTrades.length > 100) this.pendingTrades.shift();

    this.flowWindow.push({
      ts: trade.timestamp,
      baseQty: trade.baseQty,
      usdValue: trade.usdValue,
      side: trade.side,
    } as never);
    // Keep last 60s
    const cutoff = Date.now() - 60_000;
    while (this.flowWindow.length > 0 && this.flowWindow[0].ts < cutoff) {
      this.flowWindow.shift();
    }

    if (trade.isWhale) {
      this.executedWhales.unshift({
        id: trade.id,
        status: 'EXECUTED',
        exchange: trade.exchange,
        symbol: trade.symbol,
        side: trade.side,
        price: trade.price,
        baseQty: trade.baseQty,
        usdValue: trade.usdValue,
        timestamp: trade.timestamp,
      });
      if (this.executedWhales.length > 80) this.executedWhales.length = 80;
      try {
        getMarketStorage().saveWhaleTrade(trade);
      } catch {
        // non-fatal
      }
    }

    try {
      evaluateTradeAndPriceAlerts(trade);
    } catch {
      // non-fatal
    }

    // Update live candlestick OHLCV + Buy/Sell Delta + CVD
    const tfSec = timeframeToSeconds(this.timeframe);
    const bucketSec = Math.floor(trade.timestamp / 1000 / tfSec) * tfSec;
    if (this.candles.length > 0) {
      let last = this.candles[this.candles.length - 1];
      if (bucketSec > last.time) {
        const nextBar: DataViewCandle = {
          time: bucketSec,
          open: trade.price,
          high: trade.price,
          low: trade.price,
          close: trade.price,
          volume: 0,
          quoteVolume: 0,
          buyVolume: 0,
          sellVolume: 0,
          delta: 0,
          cvd: this.sessionCvdBase,
          isLiveOrderFlow: true,
          whaleTradeCount: 0,
          absorptionCount: 0,
        };
        this.candles.push(nextBar);
        if (this.candles.length > 320) this.candles.shift();
        last = nextBar;
      }
      if (bucketSec === last.time) {
        last.high = Math.max(last.high, trade.price);
        last.low = Math.min(last.low, trade.price);
        last.close = trade.price;
        last.volume += trade.baseQty;
        last.quoteVolume += trade.usdValue;
        const prevBuy = last.buyVolume ?? 0;
        const prevSell = last.sellVolume ?? 0;
        last.buyVolume = prevBuy + (trade.side === 'buy' ? trade.baseQty : 0);
        last.sellVolume = prevSell + (trade.side === 'sell' ? trade.baseQty : 0);
        last.delta = last.buyVolume - last.sellVolume;
        const signedDelta = trade.side === 'buy' ? trade.baseQty : -trade.baseQty;
        this.sessionCvdBase += signedDelta;
        last.cvd = Number(this.sessionCvdBase.toFixed(6));
        last.isLiveOrderFlow = true;
        if (trade.isWhale) last.whaleTradeCount += 1;
      }
    }

    // Accumulate live price-level Footprint bucket
    const step = this.heatmapStep || computeAdaptivePriceStep(trade.price);
    const qPrice = quantizePriceLevel(trade.price, step);
    let fpMap = this.footprintBuckets.get(bucketSec);
    if (!fpMap) {
      fpMap = new Map();
      this.footprintBuckets.set(bucketSec, fpMap);
      this.footprintOhlc.set(bucketSec, {
        open: trade.price,
        high: trade.price,
        low: trade.price,
        close: trade.price,
      });
      if (this.footprintBuckets.size > 40) {
        const oldest = Array.from(this.footprintBuckets.keys()).sort((a, b) => a - b)[0];
        this.footprintBuckets.delete(oldest);
        this.footprintOhlc.delete(oldest);
      }
    }
    const ohlc = this.footprintOhlc.get(bucketSec)!;
    ohlc.high = Math.max(ohlc.high, trade.price);
    ohlc.low = Math.min(ohlc.low, trade.price);
    ohlc.close = trade.price;

    const curLvl = fpMap.get(qPrice) || { bidVol: 0, askVol: 0 };
    if (trade.side === 'buy') curLvl.askVol += trade.baseQty;
    else curLvl.bidVol += trade.baseQty;
    fpMap.set(qPrice, curLvl);

    // Real-time Liquidity Absorption Detection (high opposing volume absorbed in tight price band)
    this.evaluateAbsorption(trade, bucketSec);
    this.dirty = true;
  }

  private evaluateAbsorption(trade: DataViewTrade, bucketSec: number): void {
    const now = trade.timestamp;
    this.absorptionWindow.push({ ts: now, price: trade.price, side: trade.side, usd: trade.usdValue });
    const cutoff = now - 10_000;
    while (this.absorptionWindow.length > 0 && this.absorptionWindow[0].ts < cutoff) {
      this.absorptionWindow.shift();
    }
    if (now - this.lastAbsorptionTs < 15_000 || this.absorptionWindow.length < 10) return;

    let minP = Infinity;
    let maxP = -Infinity;
    let buyUsd = 0;
    let sellUsd = 0;
    for (const ev of this.absorptionWindow) {
      if (ev.price < minP) minP = ev.price;
      if (ev.price > maxP) maxP = ev.price;
      if (ev.side === 'buy') buyUsd += ev.usd;
      else sellUsd += ev.usd;
    }
    const bandPct = minP > 0 ? ((maxP - minP) / minP) * 100 : 99;
    const minVolUsd = Math.max(this.whaleThresholdUsd * 1.6, 180_000);
    // Tight price range (<0.07%) while heavy one-sided aggressive orders hit a resting wall
    if (bandPct <= 0.07) {
      if (buyUsd >= minVolUsd && buyUsd > sellUsd * 2.2) {
        this.lastAbsorptionTs = now;
        this.absorptions.unshift({
          id: `abs-${now}`,
          time: bucketSec,
          timestamp: now,
          price: trade.price,
          absorbedSide: 'buy',
          volumeUsd: buyUsd,
          exchange: this.exchangeMode,
        });
        if (this.absorptions.length > 40) this.absorptions.length = 40;
        const bar = this.candles.find((c) => c.time === bucketSec);
        if (bar) bar.absorptionCount += 1;
      } else if (sellUsd >= minVolUsd && sellUsd > buyUsd * 2.2) {
        this.lastAbsorptionTs = now;
        this.absorptions.unshift({
          id: `abs-${now}`,
          time: bucketSec,
          timestamp: now,
          price: trade.price,
          absorbedSide: 'sell',
          volumeUsd: sellUsd,
          exchange: this.exchangeMode,
        });
        if (this.absorptions.length > 40) this.absorptions.length = 40;
        const bar = this.candles.find((c) => c.time === bucketSec);
        if (bar) bar.absorptionCount += 1;
      }
    }
  }

  private buildCombinedOrderBook(): DataViewOrderBook {
    const bidsList: DataViewOrderBookLevel[] = [];
    const asksList: DataViewOrderBookLevel[] = [];
    const whaleFloor = this.whaleThresholdUsd * 1.25;
    const nextResting: DataViewWhaleOrder[] = [];
    const now = Date.now();

    for (const [ex, book] of this.books.entries()) {
      for (const [price, qty] of book.bids.entries()) {
        const usd = price * qty;
        const isWhaleWall = usd >= whaleFloor;
        bidsList.push({ price, baseQty: qty, usdValue: usd, exchange: ex, isWhaleWall });
        if (isWhaleWall) {
          const wallKey = `${ex}:bid:${price}`;
          const prevUsd = this.lastRestingWhaleSizes.get(wallKey);
          const behavior =
            prevUsd === undefined
              ? 'STACKING'
              : usd > prevUsd * 1.08
                ? 'STACKING'
                : usd < prevUsd * 0.92
                  ? 'PULLING'
                  : 'STEADY';
          this.lastRestingWhaleSizes.set(wallKey, usd);
          nextResting.push({
            id: wallKey,
            status: 'RESTING',
            exchange: ex,
            symbol: this.symbolInfo.symbol,
            side: 'buy',
            price,
            baseQty: qty,
            usdValue: usd,
            timestamp: now,
            liquidityBehavior: behavior,
          });
        }
      }
      for (const [price, qty] of book.asks.entries()) {
        const usd = price * qty;
        const isWhaleWall = usd >= whaleFloor;
        asksList.push({ price, baseQty: qty, usdValue: usd, exchange: ex, isWhaleWall });
        if (isWhaleWall) {
          const wallKey = `${ex}:ask:${price}`;
          const prevUsd = this.lastRestingWhaleSizes.get(wallKey);
          const behavior =
            prevUsd === undefined
              ? 'STACKING'
              : usd > prevUsd * 1.08
                ? 'STACKING'
                : usd < prevUsd * 0.92
                  ? 'PULLING'
                  : 'STEADY';
          this.lastRestingWhaleSizes.set(wallKey, usd);
          nextResting.push({
            id: wallKey,
            status: 'RESTING',
            exchange: ex,
            symbol: this.symbolInfo.symbol,
            side: 'sell',
            price,
            baseQty: qty,
            usdValue: usd,
            timestamp: now,
            liquidityBehavior: behavior,
          });
        }
      }
    }

    bidsList.sort((a, b) => b.price - a.price);
    asksList.sort((a, b) => a.price - b.price);

    // Merge identical price levels when in combined mode for cleaner ladder
    const mergeSide = (arr: DataViewOrderBookLevel[], desc: boolean): DataViewOrderBookLevel[] => {
      const m = new Map<number, DataViewOrderBookLevel>();
      for (const lv of arr) {
        const ex = m.get(lv.price);
        if (!ex) {
          m.set(lv.price, { ...lv, exchange: this.exchangeMode === 'combined' ? 'combined' : lv.exchange });
        } else {
          ex.baseQty += lv.baseQty;
          ex.usdValue += lv.usdValue;
          ex.isWhaleWall = ex.usdValue >= whaleFloor;
        }
      }
      return Array.from(m.values())
        .sort((a, b) => (desc ? b.price - a.price : a.price - b.price))
        .slice(0, 35);
    };

    const topBids = mergeSide(bidsList, true);
    const topAsks = mergeSide(asksList, false);
    const bestBid = topBids[0]?.price ?? null;
    const bestAsk = topAsks[0]?.price ?? null;
    const spread = bestBid !== null && bestAsk !== null ? bestAsk - bestBid : null;
    const mid = bestBid !== null && bestAsk !== null ? (bestBid + bestAsk) / 2 : null;
    const spreadBps = spread !== null && mid && mid > 0 ? (spread / mid) * 10_000 : null;

    const totalBidUsd = topBids.reduce((acc, b) => acc + b.usdValue, 0);
    const totalAskUsd = topAsks.reduce((acc, a) => acc + a.usdValue, 0);
    const tot = totalBidUsd + totalAskUsd;
    const bidAskImbalancePct = tot > 0 ? ((totalBidUsd - totalAskUsd) / tot) * 100 : 0;

    this.restingWhales = nextResting.sort((a, b) => b.usdValue - a.usdValue).slice(0, 40);

    const perVenueSummary: NonNullable<DataViewOrderBook['perVenueSummary']> = {};
    for (const [ex, book] of this.books.entries()) {
      let exBestBid: number | null = null;
      let exBestAsk: number | null = null;
      let exBidUsd = 0;
      let exAskUsd = 0;
      for (const [price, qty] of book.bids.entries()) {
        if (exBestBid === null || price > exBestBid) exBestBid = price;
        exBidUsd += price * qty;
      }
      for (const [price, qty] of book.asks.entries()) {
        if (exBestAsk === null || price < exBestAsk) exBestAsk = price;
        exAskUsd += price * qty;
      }
      perVenueSummary[ex] = {
        bestBid: exBestBid,
        bestAsk: exBestAsk,
        totalBidUsd: exBidUsd,
        totalAskUsd: exAskUsd,
        levelsCount: book.bids.size + book.asks.size,
      };
    }

    return {
      symbol: this.symbolInfo.symbol,
      exchangeMode: this.exchangeMode,
      timestamp: now,
      bestBid,
      bestAsk,
      spread,
      spreadBps,
      totalBidUsd,
      totalAskUsd,
      bidAskImbalancePct,
      bids: topBids,
      asks: topAsks,
      perVenueSummary,
    };
  }

  private captureHeatmapFrame(): void {
    const ob = this.buildCombinedOrderBook();
    const mid =
      ob.bestBid && ob.bestAsk
        ? (ob.bestBid + ob.bestAsk) / 2
        : this.candles[this.candles.length - 1]?.close || this.symbolInfo.lastPrice;
    if (!mid || mid <= 0) return;

    const step = this.heatmapStep || computeAdaptivePriceStep(mid);
    const bucketMap = new Map<
      number,
      { bidUsd: number; askUsd: number; topBidEx: DataViewExchange; topBidUsd: number; topAskEx: DataViewExchange; topAskUsd: number }
    >();
    const fallbackEx: DataViewExchange = this.exchangeMode === 'combined' ? 'binance' : this.exchangeMode;

    for (const [ex, book] of this.books.entries()) {
      for (const [p, q] of book.bids.entries()) {
        if (Math.abs(p - mid) / mid > 0.03) continue; // Keep heatmap focused +/-3% around live mid
        const qp = quantizePriceLevel(p, step);
        const usd = p * q;
        const cur = bucketMap.get(qp) || {
          bidUsd: 0,
          askUsd: 0,
          topBidEx: ex,
          topBidUsd: 0,
          topAskEx: ex,
          topAskUsd: 0,
        };
        cur.bidUsd += usd;
        if (usd >= cur.topBidUsd) {
          cur.topBidUsd = usd;
          cur.topBidEx = ex;
        }
        bucketMap.set(qp, cur);
      }
      for (const [p, q] of book.asks.entries()) {
        if (Math.abs(p - mid) / mid > 0.03) continue;
        const qp = quantizePriceLevel(p, step);
        const usd = p * q;
        const cur = bucketMap.get(qp) || {
          bidUsd: 0,
          askUsd: 0,
          topBidEx: ex,
          topBidUsd: 0,
          topAskEx: ex,
          topAskUsd: 0,
        };
        cur.askUsd += usd;
        if (usd >= cur.topAskUsd) {
          cur.topAskUsd = usd;
          cur.topAskEx = ex;
        }
        bucketMap.set(qp, cur);
      }
    }

    if (bucketMap.size === 0) return;
    const now = Date.now();
    const minDeltaReport = Math.max(this.whaleThresholdUsd * 0.45, 45_000);

    // Track real additions vs cancellations (Pulling & Stacking) between consecutive L2 depth frames
    if (this.prevBucketTotals.size > 0) {
      for (const [p, val] of bucketMap.entries()) {
        const key = String(p);
        const prev = this.prevBucketTotals.get(key) || { bidUsd: 0, askUsd: 0 };
        const bidDiff = val.bidUsd - prev.bidUsd;
        const askDiff = val.askUsd - prev.askUsd;
        if (Math.abs(bidDiff) >= minDeltaReport) {
          const ev: DataViewLiquidityDeltaEvent = {
            id: `ld-b-${now}-${p}`,
            exchange: this.exchangeMode === 'combined' ? (val.topBidEx || fallbackEx) : this.exchangeMode,
            side: 'bid',
            action: bidDiff > 0 ? 'added' : 'cancelled',
            price: p,
            deltaUsd: bidDiff,
            totalUsd: val.bidUsd,
            timestamp: now,
          };
          this.liquidityDeltas.unshift(ev);
          this.pendingDeltas.push(ev);
        }
        if (Math.abs(askDiff) >= minDeltaReport) {
          const ev: DataViewLiquidityDeltaEvent = {
            id: `ld-a-${now}-${p}`,
            exchange: this.exchangeMode === 'combined' ? (val.topAskEx || fallbackEx) : this.exchangeMode,
            side: 'ask',
            action: askDiff > 0 ? 'added' : 'cancelled',
            price: p,
            deltaUsd: askDiff,
            totalUsd: val.askUsd,
            timestamp: now,
          };
          this.liquidityDeltas.unshift(ev);
          this.pendingDeltas.push(ev);
        }
      }
      if (this.liquidityDeltas.length > 60) this.liquidityDeltas.length = 60;
      if (this.pendingDeltas.length > 30) this.pendingDeltas = this.pendingDeltas.slice(-30);
    }

    this.prevBucketTotals = new Map(
      Array.from(bucketMap.entries()).map(([p, v]) => [String(p), { bidUsd: v.bidUsd, askUsd: v.askUsd }]),
    );

    const levels: Array<[number, number, number]> = Array.from(bucketMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([p, v]) => [p, Math.round(v.bidUsd), Math.round(v.askUsd)]);

    const frame: DataViewHeatmapFrame = { timestamp: now, midPrice: mid, step, levels };
    this.heatmapFrames.push(frame);
    if (this.heatmapFrames.length > 300) this.heatmapFrames.shift();
    this.pendingNewFrame = frame;
    this.dirty = true;

    // Throttled 30s snapshot persistence into structured storage (never raw WS flood)
    try {
      const storage = getMarketStorage();
      storage.saveOrderBookSnapshot(ob);
      storage.saveHeatmapSnapshot(this.symbolInfo.symbol, this.exchangeMode, frame);
      storage.saveWhaleOrderObservations(this.restingWhales);
      if (this.candles.length > 0) {
        storage.saveCandlesBatch(
          this.symbolInfo.symbol,
          this.exchangeMode,
          this.timeframe,
          this.candles.slice(-6),
        );
      }
    } catch {
      // non-fatal
    }
  }

  private getOrderFlowSummary(): DataViewOrderFlowSummary {
    const now = Date.now();
    const cutoff = now - 60_000;
    let buyBase = 0;
    let sellBase = 0;
    let buyUsd = 0;
    let sellUsd = 0;
    let count = 0;
    for (const f of this.flowWindow as unknown as Array<{ ts: number; baseQty: number; usdValue: number; side: 'buy' | 'sell' }>) {
      if (f.ts < cutoff) continue;
      count += 1;
      if (f.side === 'buy') {
        buyBase += f.baseQty;
        buyUsd += f.usdValue;
      } else {
        sellBase += f.baseQty;
        sellUsd += f.usdValue;
      }
    }
    const { buyPct, sellPct } = computeOrderFlowDelta(buyUsd, sellUsd);
    return {
      windowSec: 60,
      aggressiveBuyVol: buyBase,
      aggressiveSellVol: sellBase,
      aggressiveBuyUsd: buyUsd,
      aggressiveSellUsd: sellUsd,
      netDeltaBase: buyBase - sellBase,
      netDeltaUsd: buyUsd - sellUsd,
      cvdBase: this.sessionCvdBase,
      buyPressurePct: buyPct,
      sellPressurePct: sellPct,
      tradesPerSec: Number((count / 60).toFixed(2)),
      sessionStartedAt: this.sessionStartedAt,
    };
  }

  private getFootprintCandles(): DataViewFootprintCandle[] {
    const times = Array.from(this.footprintBuckets.keys()).sort((a, b) => a - b).slice(-14);
    return times.map((t) => {
      const ohlc = this.footprintOhlc.get(t) || { open: 0, high: 0, low: 0, close: 0 };
      return finalizeFootprintCandle(
        t,
        ohlc.open,
        ohlc.high,
        ohlc.low,
        ohlc.close,
        this.heatmapStep,
        this.footprintBuckets.get(t)!,
      );
    });
  }

  private getHealthSnapshot(): DataViewVenueHealth[] {
    const now = Date.now();
    return Array.from(this.health.values()).map((h) => ({
      exchange: h.exchange,
      state: h.state,
      lastMessageAt: h.lastMessageAt,
      lastMessageAgeMs: h.lastMessageAt ? now - h.lastMessageAt : null,
      reconnectCount: h.reconnectCount,
      sequenceGaps: h.sequenceGaps,
      msgsPerSec: h.msgsPerSec,
      note: h.note,
    }));
  }

  getBootstrapPayload(): DataViewBootstrapPayload {
    const orderBook = this.buildCombinedOrderBook();
    return {
      symbol: this.symbolInfo.symbol,
      exchangeMode: this.exchangeMode,
      timeframe: this.timeframe,
      whaleThresholdUsd: this.whaleThresholdUsd,
      sessionStartedAt: this.sessionStartedAt,
      candles: this.candles,
      orderBook,
      heatmapStep: this.heatmapStep,
      heatmapFrames: this.heatmapFrames,
      liquidityDeltas: this.liquidityDeltas,
      recentTrades: this.recentTrades.slice(0, 180),
      executedWhales: this.executedWhales.slice(0, 50),
      restingWhales: this.restingWhales.slice(0, 30),
      footprintCandles: this.getFootprintCandles(),
      absorptions: this.absorptions.slice(0, 25),
      orderFlow: this.getOrderFlowSummary(),
      health: this.getHealthSnapshot(),
      fundingRate: this.fundingRate,
      markPrice: this.markPrice,
      openInterestUsd: this.openInterestUsd,
      notes: {
        historicalHeatmap:
          'Liquidity Heatmap renders exclusively real L2 order-book snapshots recorded from session connection forward (exchanges do not provide historical resting limit-book heatmaps).',
        historicalFootprint:
          'Price-level Footprint clusters accumulate strictly from live Futures trade streams upon connection.',
        historicalOrderFlow:
          this.exchangeMode === 'binance' || (this.exchangeMode === 'combined' && this.symbolInfo.exchanges.includes('binance'))
            ? 'Historical Binance USD-M klines include real taker-buy vs taker-sell volume; live candles aggregate real-time WebSocket trades.'
            : 'Historical MEXC/Bitget klines provide total volume only; Buy/Sell Delta and CVD compute live from incoming Futures trades.',
      },
    };
  }

  private flushToClients(): void {
    this.dirty = false;
    const fpList = this.getFootprintCandles();
    const orderBook = this.buildCombinedOrderBook();
    const msg: DataViewWsMessage = {
      type: 'tick',
      payload: {
        symbol: this.symbolInfo.symbol,
        exchangeMode: this.exchangeMode,
        timeframe: this.timeframe,
        latestCandle: this.candles.length > 0 ? this.candles[this.candles.length - 1] : null,
        orderBook,
        newHeatmapFrame: this.pendingNewFrame,
        liquidityDeltas: this.pendingDeltas.splice(0, this.pendingDeltas.length),
        newTrades: this.pendingTrades.splice(0, this.pendingTrades.length),
        executedWhales: this.executedWhales.slice(0, 50),
        restingWhales: this.restingWhales.slice(0, 30),
        latestFootprint: fpList.length > 0 ? fpList[fpList.length - 1] : null,
        absorptions: this.absorptions.slice(0, 25),
        orderFlow: this.getOrderFlowSummary(),
        health: this.getHealthSnapshot(),
      },
    };
    this.pendingNewFrame = null;
    const raw = JSON.stringify(msg);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(raw);
        } catch {
          // ignore
        }
      }
    }
  }
}

// ============================================================================
// Global Session Registry & WebSocket Upgrade Handler
// ============================================================================

const activeSessions = new Map<string, DataViewSymbolSession>();

export async function getOrCreateDataViewSession(
  symbol: string,
  exchangeMode: DataViewExchangeMode,
  timeframe: DataViewTimeframe,
  whaleThresholdUsd = 100_000,
): Promise<DataViewSymbolSession> {
  const symInfo = await resolveFuturesSymbolInfo(symbol);
  const key = `${symInfo.symbol}:${exchangeMode}`;
  let session = activeSessions.get(key);
  if (!session) {
    session = new DataViewSymbolSession(key, symInfo, exchangeMode, timeframe, whaleThresholdUsd);
    activeSessions.set(key, session);
    await session.start();
  } else {
    session.lastSubscriberLeftAt = null;
    session.whaleThresholdUsd = whaleThresholdUsd;
    if (session.timeframe !== timeframe) {
      await session.switchTimeframe(timeframe);
    }
  }
  return session;
}

// Prune idle sessions 60 seconds after all subscribers disconnect
const sessionPruneTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, session] of activeSessions.entries()) {
    if (session.clients.size === 0 && session.lastSubscriberLeftAt && now - session.lastSubscriberLeftAt > 60_000) {
      session.dispose();
      activeSessions.delete(key);
    }
  }
}, 15_000);
if (sessionPruneTimer.unref) sessionPruneTimer.unref();

export function stopAllDataViewSessions(): void {
  for (const session of activeSessions.values()) {
    session.dispose();
  }
  activeSessions.clear();
}

export type DataViewAccessVerifier = (
  token: string | null,
  sessionId: string | null,
  feature: 'deep-data' | 'data-view',
) => Promise<{
  allowed: boolean;
  status: number;
  error?: string;
  code?: string;
  whaleThresholdUsd: number;
  userEmail?: string | null;
}>;

export function attachDataViewWebSocketServer(
  httpServer: { on: (event: string, listener: (req: IncomingMessage, socket: Duplex, head: Buffer) => void) => void },
  verifyAccess: DataViewAccessVerifier,
): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });
  const authenticatedSockets = new Set<{
    ws: WebSocket;
    emailLower: string;
    sessionId: string;
  }>();

  registerSessionInvalidationHook((emailLower, activeSessionId, reason) => {
    for (const entry of Array.from(authenticatedSockets)) {
      if (entry.emailLower !== emailLower) continue;
      if (activeSessionId && entry.sessionId === activeSessionId) continue;
      try {
        if (entry.ws.readyState === WebSocket.OPEN) {
          entry.ws.send(
            JSON.stringify({
              type: 'error',
              code: reason,
              error:
                reason === 'SESSION_REPLACED'
                  ? 'Signed in on another device/browser. Live stream closed.'
                  : 'Session ended.',
            }),
          );
          entry.ws.close(4001, reason);
        }
      } catch {
        // ignore
      } finally {
        authenticatedSockets.delete(entry);
      }
    }
  });

  httpServer.on('upgrade', async (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const reqUrl = req.url || '';
    if (!reqUrl.startsWith('/ws/data-view')) {
      return; // Leave all other upgrade paths (e.g. Vite HMR) untouched!
    }
    try {
      const parsed = new URL(reqUrl, 'http://localhost');
      const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
      const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1] || null;
      const token = parsed.searchParams.get('token') || bearer;
      const headerSession = typeof req.headers['x-session-id'] === 'string' ? req.headers['x-session-id'].trim() : '';
      const sessionId = parsed.searchParams.get('sessionId') || headerSession || null;
      const feature = parsed.searchParams.get('feature') === 'deep-data' ? 'deep-data' : 'data-view';

      const access = await verifyAccess(token, sessionId, feature);
      if (!access.allowed) {
        socket.write(
          `HTTP/1.1 ${access.status} ${access.status === 401 ? 'Unauthorized' : 'Forbidden'}\r\nConnection: close\r\n\r\n`,
        );
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req, access.whaleThresholdUsd, access.userEmail || '', sessionId || '');
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on(
    'connection',
    (
      ws: WebSocket,
      _req: IncomingMessage,
      defaultWhaleUsd: number,
      userEmail = '',
      sessionId = '',
    ) => {
      let currentSession: DataViewSymbolSession | null = null;
      const socketEntry =
        userEmail && sessionId
          ? { ws, emailLower: userEmail.trim().toLowerCase(), sessionId }
          : null;
      if (socketEntry) {
        authenticatedSockets.add(socketEntry);
      }

      const detach = () => {
        if (socketEntry) {
          authenticatedSockets.delete(socketEntry);
        }
        if (currentSession) {
          currentSession.clients.delete(ws);
          if (currentSession.clients.size === 0) {
            currentSession.lastSubscriberLeftAt = Date.now();
          }
          currentSession = null;
        }
      };

      ws.on('message', async (raw) => {
        try {
          const msg = JSON.parse(String(raw)) as {
            type?: string;
            symbol?: string;
            exchange?: DataViewExchangeMode;
            timeframe?: DataViewTimeframe;
            whaleThresholdUsd?: number;
          };
          if (msg.type === 'ping') {
            ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
            return;
          }
          if (msg.type === 'subscribe') {
            const symbol = String(msg.symbol || 'BTCUSDT').toUpperCase().replace(/[^A-Z0-9]/g, '');
            const exchange = parseExchangeMode(msg.exchange, 'combined');
            const validTfs: DataViewTimeframe[] = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d'];
            const tf: DataViewTimeframe = validTfs.includes(msg.timeframe as DataViewTimeframe)
              ? (msg.timeframe as DataViewTimeframe)
              : '1m';
            const whaleUsd =
              typeof msg.whaleThresholdUsd === 'number' && Number.isFinite(msg.whaleThresholdUsd)
                ? Math.max(5000, Math.min(10_000_000, msg.whaleThresholdUsd))
                : defaultWhaleUsd || 100_000;

            detach();
            if (socketEntry) {
              authenticatedSockets.add(socketEntry);
            }
            const session = await getOrCreateDataViewSession(symbol, exchange, tf, whaleUsd);
            currentSession = session;
            session.clients.add(ws);
            session.lastSubscriberLeftAt = null;
            if (ws.readyState === WebSocket.OPEN) {
              const snap: DataViewWsMessage = {
                type: 'snapshot',
                payload: session.getBootstrapPayload(),
              };
              ws.send(JSON.stringify(snap));
            }
          }
        } catch (err) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'error',
                error: err instanceof Error ? err.message : 'Subscription failed.',
              }),
            );
          }
        }
      });

      ws.on('close', detach);
      ws.on('error', detach);
    },
  );

  return wss;
}
