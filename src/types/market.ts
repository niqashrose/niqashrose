export type ExchangeId = 'binance' | 'bybit' | 'okx' | 'mexc';
export type ExchangeLabel = 'Binance' | 'Bybit' | 'OKX' | 'MEXC';
export type MarketCategory = 'spot' | 'futures';

export type KlineInterval =
  | '1m'
  | '3m'
  | '5m'
  | '15m'
  | '30m'
  | '1h'
  | '4h'
  | '12h'
  | '1d'
  | '1w'
  | '1M'
  | '1Y';

export const ALL_KLINE_INTERVALS: Array<{ value: KlineInterval; label: string; seconds: number }> = [
  { value: '1m', label: '1m', seconds: 60 },
  { value: '3m', label: '3m', seconds: 180 },
  { value: '5m', label: '5m', seconds: 300 },
  { value: '15m', label: '15m', seconds: 900 },
  { value: '30m', label: '30m', seconds: 1800 },
  { value: '1h', label: '1h', seconds: 3600 },
  { value: '4h', label: '4h', seconds: 14400 },
  { value: '12h', label: '12h', seconds: 43200 },
  { value: '1d', label: '1D', seconds: 86400 },
  { value: '1w', label: '1W', seconds: 604800 },
  { value: '1M', label: '1M', seconds: 2592000 },
  { value: '1Y', label: '1Y', seconds: 31536000 },
];

export interface MarketTickerItem {
  id: string; // e.g. "binance:spot:BTCUSDT"
  exchange: ExchangeLabel;
  exchangeId: ExchangeId;
  marketType: MarketCategory;
  contractType: 'SPOT' | 'USDT-PERP';
  pair: string; // BTCUSDT or BTC-USDT-SWAP
  displayPair: string; // BTC/USDT or BTC/USDT PERP
  baseSymbol: string; // BTC
  quoteSymbol: string; // USDT
  lastPrice: number;
  change24h: number;
  high24h: number | null;
  low24h: number | null;
  volume24hUsd: number;
  bidPrice: number | null;
  askPrice: number | null;
  volatilityPct: number | null;
  // Futures-only genuine fields (null for Spot or if exchange omits)
  markPrice: number | null;
  indexPrice: number | null;
  fundingRate: number | null;
  nextFundingTime: number | null;
  openInterestUsd: number | null;
  longShortRatio: number | null;
  tradingViewSymbol: string;
  updatedAt: string; // ISO timestamp from provider sync or live WS tick
  isLiveWs?: boolean;
  lastTickDir?: 'up' | 'down' | null;
}

export interface ProviderHealthStatus {
  id: string;
  name: string;
  marketType: 'spot' | 'futures' | 'global';
  status: 'live' | 'cached' | 'unavailable';
  count: number;
  lastUpdatedAt: string | null;
  error?: string;
}

export interface GlobalMarketSummary {
  btcDominance: number | null;
  ethDominance: number | null;
  totalMarketCapUsd: number | null;
  totalVolume24hUsd: number | null;
  marketCapChange24h: number | null;
  activeCryptocurrencies: number | null;
  marketsCount: number | null;
  source: string;
  updatedAt: string | null;
  status: 'live' | 'cached' | 'unavailable';
}

export interface TrendingCoinItem {
  id: string;
  name: string;
  symbol: string;
  marketCapRank: number | null;
  thumb: string;
  priceChange24h: number | null;
}

export interface MarketOverviewResponse {
  global: GlobalMarketSummary;
  trending: TrendingCoinItem[];
  providers: ProviderHealthStatus[];
  totalUniqueCoins: number;
  totalPairs: number;
}

export interface OhlcvCandle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface KlinesResponse {
  exchange: ExchangeLabel;
  marketType: MarketCategory;
  pair: string;
  interval: KlineInterval;
  source: string;
  updatedAt: string;
  candles: OhlcvCandle[];
}

export interface OrderBookLevel {
  price: number;
  size: number;
  notionalUsd: number;
}

export interface OrderBookSnapshot {
  exchange: ExchangeLabel;
  exchangeId: ExchangeId;
  marketType: MarketCategory;
  pair: string;
  source: string;
  isLiveWs: boolean;
  updatedAt: string;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
}

export interface LiveTradeTick {
  price: number;
  qty: number;
  side: 'buy' | 'sell';
  timestampMs: number;
}

export type WsConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'stale' | 'offline';

export type RsiCondition = 'overbought' | 'bullish' | 'neutral' | 'bearish' | 'oversold' | 'unavailable';

export interface RsiHeatmapItem {
  symbol: string;
  pair: string;
  displayPair: string;
  exchangeId: ExchangeId;
  exchange: ExchangeLabel;
  marketType: 'futures';
  contractType: 'USDT-PERP';
  lastPrice: number;
  change24h: number;
  volume24hUsd: number;
  rsi: number | null;
  prevRsi: number | null;
  condition: RsiCondition;
  candleTime: number | null;
  candleCount?: number;
}

export interface RsiHeatmapResponse {
  exchangeId: 'all' | ExchangeId;
  exchange: string;
  marketType: 'futures';
  timeframe: KlineInterval;
  period: number;
  overbought: number;
  oversold: number;
  status: 'live' | 'cached' | 'unavailable';
  source: string;
  updatedAt: string;
  items: RsiHeatmapItem[];
  providers?: ProviderHealthStatus[];
  error?: string;
}

export type BubbleTimeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '24h';

export interface FuturesBubbleItem {
  id: string;
  exchange: ExchangeLabel;
  exchangeId: ExchangeId;
  marketType: 'futures';
  contractType: 'USDT-PERP';
  pair: string;
  displayPair: string;
  baseSymbol: string;
  canonicalSymbol?: string;
  lastPrice: number;
  volume24hUsd: number;
  high24h: number | null;
  low24h: number | null;
  markPrice: number | null;
  indexPrice: number | null;
  fundingRate: number | null;
  openInterestUsd: number | null;
  tradingViewSymbol: string;
  changes: Record<BubbleTimeframe, number | null>;
  refOpens: Partial<Record<BubbleTimeframe, number>>;
  alertStatus?: 'bullish' | 'bearish' | null;
  updatedAt: string;
}

export interface FastMoveAlertBubble {
  id: string;
  baseSymbol: string;
  canonicalSymbol: string;
  exchangeId: ExchangeId;
  exchange: ExchangeLabel;
  marketType: 'futures';
  contractType: 'USDT-PERP';
  pair: string;
  displayPair: string;
  tradingViewSymbol: string;
  lastPrice: number;
  change60m: number;
  direction: 'bullish' | 'bearish';
  bubbleRadius: number;
}

export interface FuturesBubblesResponse {
  exchangeFilter: 'all' | ExchangeId;
  timeframe: BubbleTimeframe;
  marketType: 'futures';
  status: 'live' | 'cached' | 'unavailable';
  totalActiveContracts: number;
  items: FuturesBubbleItem[];
  providers: ProviderHealthStatus[];
  updatedAt: string;
  error?: string;
}

export interface LiveBubbleMarketCapResponse {
  status: 'live' | 'cached' | 'unavailable';
  source: string;
  updatedAt: string | null;
  marketCaps: Record<string, number>;
}

export type FvgScannerTimeframe = '3m' | '5m' | '15m' | '1h' | '1d';

export interface FvgScannerItem {
  id: string;
  symbol: string;
  tokenName: string;
  pair: string;
  displayPair: string;
  exchange: ExchangeLabel;
  exchangeId: ExchangeId;
  marketType: 'futures';
  lastPrice: number;
  change24h: number;
  volume24hUsd: number;
  tradingViewSymbol: string;
  timeframe: FvgScannerTimeframe;
  direction: 'bullish' | 'bearish';
  confirmed: true;
  gapBottom: number;
  gapTop: number;
  gapPct: number;
  remainingPct: number;
  breakLevel: number;
  breakTrigger: 'prev-candle' | 'swing';
  formedAt: number;
  barsAgo: number;
  candleTime: number;
}

export interface FvgScannerResponse {
  exchangeFilter: 'all' | ExchangeId;
  timeframe: FvgScannerTimeframe;
  marketType: 'futures';
  status: 'live' | 'cached' | 'unavailable';
  scannedCount: number;
  unconfirmedSkippedCount: number;
  bullish: FvgScannerItem[];
  bearish: FvgScannerItem[];
  providers: ProviderHealthStatus[];
  updatedAt: string;
  error?: string;
}

export interface TokenExchangeListingItem {
  exchangeId: string;
  exchange: string;
  marketType: 'spot' | 'futures';
  pair: string;
  baseSymbol: string;
  quoteAsset: string;
  lastPrice: number | null;
  volume24hUsd: number | null;
}

export interface TokenExchangeScannerResponse {
  symbol: string;
  querySymbol: string;
  spotCount: number;
  futuresCount: number;
  totalSpotVenuesScanned: number;
  totalFuturesVenuesScanned: number;
  spotExchanges: TokenExchangeListingItem[];
  futuresExchanges: TokenExchangeListingItem[];
  status: 'live' | 'cached' | 'unavailable';
  updatedAt: string;
  error?: string;
}

export interface ExchangeWallBreakdownItem {
  exchangeId: string;
  exchange: string;
  marketType: 'spot' | 'futures';
  pair: string;
  bidWallUsd: number;
  askWallUsd: number;
  totalWallUsd: number;
  bidPct: number;
  askPct: number;
  midPrice: number | null;
  longShortRatio: number | null;
}

export interface MarketWallAggregate {
  exchangeCount: number;
  longBuyUsd: number;
  shortSellUsd: number;
  totalUsd: number;
  longBuyPct: number;
  shortSellPct: number;
  dominantSide: 'buy' | 'sell' | 'neutral';
  avgLongShortRatio: number | null;
  exchanges: ExchangeWallBreakdownItem[];
}

export interface TokenMultiExchangeWallsResponse {
  symbol: string;
  querySymbol: string;
  lastPrice: number | null;
  change1hPct: number | null;
  change1hSource: string | null;
  futures: MarketWallAggregate; // Futures Bid/Ask Limit Wall (Long vs Short)
  spot: MarketWallAggregate; // Spot Bid/Ask Limit Wall (Buy vs Sell)
  futuresVol: MarketWallAggregate; // Futures Live Executed Buy vs Sell Volume
  spotVol: MarketWallAggregate; // Spot Live Executed Buy vs Sell Volume
  status: 'live' | 'cached' | 'unavailable';
  updatedAt: string;
  error?: string;
}

export interface Futures1hAlertItem {
  id: string;
  symbol: string;
  pair: string;
  exchangeId: ExchangeId;
  exchange: ExchangeLabel;
  direction: 'bullish' | 'bearish';
  currentChange1hPct: number;
  peakChange1hPct: number;
  lastPrice: number;
  triggeredAt: number;
  expiresAt: number;
  remainingMs: number;
}

export interface Futures1hAlertsResponse {
  thresholdPct: number;
  retentionMinutes: number;
  status: 'live' | 'cached' | 'unavailable';
  alerts: Futures1hAlertItem[];
  scannedCount: number;
  updatedAt: string;
  error?: string;
}

export interface LargeLimitOrderExchangeShare {
  exchangeId: string;
  exchange: string;
  usd: number;
  qtyBase: number;
  price: number;
}

export interface LargeLimitOrderLine {
  id: string;
  symbol: string;
  marketType: 'futures' | 'spot';
  side: 'bid' | 'ask'; // bid = Long/Buy limit order, ask = Short/Sell limit order
  price: number;
  bucketPrice: number;
  currentUsd: number;
  initialUsd: number;
  peakUsd: number;
  qtyBase: number;
  placedAtMs: number;
  lastSeenAtMs: number;
  exchangeCount: number;
  exchanges: LargeLimitOrderExchangeShare[];
}

export interface TokenLargeOrdersResponse {
  symbol: string;
  querySymbol: string;
  midPrice: number | null;
  futuresMinUsd?: number;
  spotMinUsd?: number;
  futuresExchangeCount: number;
  spotExchangeCount: number;
  futuresOrders: LargeLimitOrderLine[];
  spotOrders: LargeLimitOrderLine[];
  status: 'live' | 'cached' | 'unavailable';
  updatedAt: string;
  error?: string;
}




