export type DataViewExchange = 'binance' | 'bybit' | 'okx' | 'mexc' | 'bitget';
export type DataViewExchangeMode = 'combined' | DataViewExchange;
export type DataViewTimeframe = '1m' | '3m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';

export interface DataViewSymbolInfo {
  symbol: string; // Canonical USDT Perpetual symbol e.g. BTCUSDT
  baseAsset: string; // e.g. BTC
  quoteAsset: 'USDT';
  exchanges: DataViewExchange[];
  lastPrice: number;
  change24h: number;
  volume24hUsd: number;
  markPrice: number | null;
  fundingRate: number | null;
  openInterestUsd: number | null;
  openInterestByExchange?: Partial<Record<DataViewExchange, number>>;
  fundingByExchange?: Partial<Record<DataViewExchange, number>>;
  mexcSymbol?: string; // e.g. BTC_USDT
  mexcContractSize?: number;
  bybitSymbol?: string; // e.g. BTCUSDT
  okxInstId?: string; // e.g. BTC-USDT-SWAP
  okxContractVal?: number; // Base coin units per contract (ctVal)
}

export interface DataViewCandle {
  time: number; // Unix seconds (open time)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number; // Base asset qty
  quoteVolume: number; // USDT notional
  buyVolume: number | null; // Null when historical venue does not supply taker buy split
  sellVolume: number | null;
  delta: number | null;
  cvd: number | null;
  isLiveOrderFlow: boolean;
  whaleTradeCount: number;
  absorptionCount: number;
}

export interface DataViewTrade {
  id: string;
  exchange: DataViewExchange;
  symbol: string;
  price: number;
  baseQty: number;
  usdValue: number;
  side: 'buy' | 'sell'; // Aggressive taker side
  timestamp: number; // ms
  isWhale: boolean;
}

export interface DataViewOrderBookLevel {
  price: number;
  baseQty: number;
  usdValue: number;
  exchange: DataViewExchange | 'combined';
  deltaUsd?: number; // Positive = liquidity added (stacking), Negative = pulled/cancelled
  isWhaleWall?: boolean;
}

export interface DataViewOrderBook {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timestamp: number;
  bestBid: number | null;
  bestAsk: number | null;
  spread: number | null;
  spreadBps: number | null;
  totalBidUsd: number;
  totalAskUsd: number;
  bidAskImbalancePct: number; // -100..+100
  bids: DataViewOrderBookLevel[];
  asks: DataViewOrderBookLevel[];
  perVenueSummary?: Partial<
    Record<
      DataViewExchange,
      {
        bestBid: number | null;
        bestAsk: number | null;
        totalBidUsd: number;
        totalAskUsd: number;
        levelsCount: number;
      }
    >
  >;
}

export interface DataViewHeatmapFrame {
  timestamp: number; // ms
  midPrice: number;
  step: number;
  // Buckets of [price, bidUsd, askUsd]
  levels: Array<[number, number, number]>;
}

export interface DataViewLiquidityDeltaEvent {
  id: string;
  exchange: DataViewExchange;
  side: 'bid' | 'ask';
  action: 'added' | 'cancelled';
  price: number;
  deltaUsd: number;
  totalUsd: number;
  timestamp: number;
}

export interface DataViewWhaleOrder {
  id: string;
  status: 'EXECUTED' | 'RESTING';
  exchange: DataViewExchange;
  symbol: string;
  side: 'buy' | 'sell';
  price: number;
  baseQty: number;
  usdValue: number;
  timestamp: number;
  liquidityBehavior?: 'STACKING' | 'PULLING' | 'STEADY';
}

export interface DataViewFootprintLevel {
  price: number;
  bidVol: number; // Executed aggressive sells hitting bid
  askVol: number; // Executed aggressive buys lifting ask
  delta: number; // askVol - bidVol
  totalVol: number;
  imbalance: 'buy' | 'sell' | null;
}

export interface DataViewFootprintCandle {
  time: number; // Unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  step: number;
  pocPrice: number | null;
  totalBuyVol: number;
  totalSellVol: number;
  delta: number;
  stackedBuyImbalances: number;
  stackedSellImbalances: number;
  levels: DataViewFootprintLevel[];
}

export interface DataViewAbsorptionEvent {
  id: string;
  time: number; // candle unix seconds
  timestamp: number; // ms
  price: number;
  absorbedSide: 'buy' | 'sell'; // 'buy' = buyers absorbed by ask wall; 'sell' = sellers absorbed by bid wall
  volumeUsd: number;
  exchange: DataViewExchangeMode;
}

export interface DataViewVenueHealth {
  exchange: DataViewExchange;
  state: 'connected' | 'connecting' | 'reconnecting' | 'stale' | 'offline';
  lastMessageAt: number | null;
  lastMessageAgeMs: number | null;
  reconnectCount: number;
  sequenceGaps: number;
  msgsPerSec: number;
  note?: string;
}

export interface DataViewOrderFlowSummary {
  windowSec: number;
  aggressiveBuyVol: number;
  aggressiveSellVol: number;
  aggressiveBuyUsd: number;
  aggressiveSellUsd: number;
  netDeltaBase: number;
  netDeltaUsd: number;
  cvdBase: number;
  buyPressurePct: number;
  sellPressurePct: number;
  tradesPerSec: number;
  sessionStartedAt: number;
}

export interface DataViewAccessStatus {
  allowed: boolean;
  feature?: 'deep-data' | 'data-view';
  reason?:
    | 'disabled'
    | 'auth_required'
    | 'not_authorized'
    | 'admin_only'
    | 'session_replaced'
    | 'premium_locked'
    | 'member_suspended';
  code?: string;
  accessMode: 'public' | 'members' | 'admin-only';
  enabled: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  deepDataAllowed?: boolean;
  dataViewAllowed?: boolean;
  deepDataLocked?: boolean;
  dataViewLocked?: boolean;
  deepDataExpiresAt?: string | null;
  dataViewExpiresAt?: string | null;
  premiumPriceUsd?: number;
  memberStatus?: 'active' | 'locked';
  modules: {
    candlestickChart: boolean;
    orderFlow: boolean;
    liquidityHeatmap: boolean;
    whaleOrders: boolean;
    footprintChart: boolean;
    cvdPanel: boolean;
    marketActivity: boolean;
  };
  whaleThresholdUsd: number;
}

export interface DataViewBootstrapPayload {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  whaleThresholdUsd: number;
  sessionStartedAt: number;
  candles: DataViewCandle[];
  orderBook: DataViewOrderBook;
  heatmapStep: number;
  heatmapFrames: DataViewHeatmapFrame[];
  liquidityDeltas: DataViewLiquidityDeltaEvent[];
  recentTrades: DataViewTrade[];
  executedWhales: DataViewWhaleOrder[];
  restingWhales: DataViewWhaleOrder[];
  footprintCandles: DataViewFootprintCandle[];
  absorptions: DataViewAbsorptionEvent[];
  orderFlow: DataViewOrderFlowSummary;
  health: DataViewVenueHealth[];
  fundingRate: number | null;
  markPrice: number | null;
  openInterestUsd: number | null;
  notes: {
    historicalHeatmap: string;
    historicalFootprint: string;
    historicalOrderFlow: string;
  };
}

export type DataViewWsMessage =
  | { type: 'snapshot'; payload: DataViewBootstrapPayload }
  | {
      type: 'tick';
      payload: {
        symbol: string;
        exchangeMode: DataViewExchangeMode;
        timeframe: DataViewTimeframe;
        latestCandle: DataViewCandle | null;
        orderBook: DataViewOrderBook;
        newHeatmapFrame: DataViewHeatmapFrame | null;
        liquidityDeltas: DataViewLiquidityDeltaEvent[];
        newTrades: DataViewTrade[];
        executedWhales: DataViewWhaleOrder[];
        restingWhales: DataViewWhaleOrder[];
        latestFootprint: DataViewFootprintCandle | null;
        absorptions: DataViewAbsorptionEvent[];
        orderFlow: DataViewOrderFlowSummary;
        health: DataViewVenueHealth[];
      };
    }
  | { type: 'error'; error: string; code?: number };

// ============================================================================
// Independent Data Platform Extended Types (Liquidations, Derivatives, VP/MP, Alerts, Storage)
// ============================================================================

export interface LiquidationEvent {
  id: string;
  exchange: DataViewExchange;
  symbol: string;
  side: 'long' | 'short'; // 'long' = long position force-sold, 'short' = short position force-bought
  price: number;
  baseQty: number;
  usdValue: number;
  timestamp: number;
  source: 'live_ws' | 'rest_history';
  isWhale: boolean;
}

export interface LiquidationStats {
  windowLabel: string;
  totalUsd: number;
  longLiquidatedUsd: number;
  shortLiquidatedUsd: number;
  eventCount: number;
  largestEvent: LiquidationEvent | null;
  byExchange: Record<DataViewExchange, { count: number; totalUsd: number; longUsd: number; shortUsd: number }>;
  streamStatus: Record<'binance' | 'bybit' | 'okx', string>;
}

export interface EstimatedLiquidationBand {
  price: number;
  bandLow: number;
  bandHigh: number;
  estimatedLongLiqUsd: number;
  estimatedShortLiqUsd: number;
  dominantTier: '10x' | '25x' | '50x' | '100x';
  intensityPct: number; // 0..100
}

export interface EstimatedLiquidationMapPayload {
  symbol: string;
  currentPrice: number;
  openInterestUsd: number | null;
  longShortRatio: number | null;
  isEstimated: true;
  methodologyNote: string;
  bands: EstimatedLiquidationBand[];
  generatedAt: number;
}

export interface FundingHistoryPoint {
  timestamp: number;
  fundingRate: number;
  exchange: DataViewExchange;
}

export interface OpenInterestHistoryPoint {
  timestamp: number;
  openInterestBase: number;
  openInterestUsd: number;
  exchange: DataViewExchange;
}

export interface LongShortRatioPoint {
  timestamp: number;
  longRatio: number; // 0..1
  shortRatio: number; // 0..1
  longShortRatio: number; // >1 long heavy
  exchange: DataViewExchange;
  metricType: 'global_accounts' | 'top_positions' | 'top_accounts' | 'taker_buy_sell';
}

export interface DerivativesAnalyticsPayload {
  symbol: string;
  timeframe: string;
  fetchedAt: number;
  fundingHistory: FundingHistoryPoint[];
  oiHistory: OpenInterestHistoryPoint[];
  longShortPositions: LongShortRatioPoint[];
  longShortAccounts: LongShortRatioPoint[];
  takerBuySellRatio: LongShortRatioPoint[];
  venueComparison: Array<{
    exchange: DataViewExchange;
    fundingRate: number | null;
    annualizedFundingPct: number | null;
    markPrice: number | null;
    openInterestUsd: number | null;
    volume24hUsd: number | null;
    status: 'live' | 'partial' | 'unavailable';
  }>;
  notes: {
    funding: string;
    openInterest: string;
    longShort: string;
  };
}

export interface VolumeProfileLevel {
  price: number;
  volume: number;
  buyVolume: number;
  sellVolume: number;
  pctOfTotal: number;
  tpoCount: number;
  isValueArea: boolean;
  isPoc: boolean;
  nodeType: 'HVN' | 'LVN' | 'NORMAL';
}

export interface VolumeProfilePayload {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  candleCount: number;
  step: number;
  pocPrice: number;
  vahPrice: number;
  valPrice: number;
  totalVolume: number;
  valueAreaVolumePct: number;
  levels: VolumeProfileLevel[];
  hvnPrices: number[];
  lvnPrices: number[];
  sourceNote: string;
}

export type AlertMetricType =
  | 'price_above'
  | 'price_below'
  | 'funding_above'
  | 'funding_below'
  | 'whale_trade_above'
  | 'liquidation_above';

export interface UserAlertRule {
  id: string;
  symbol: string;
  exchange: DataViewExchangeMode;
  metric: AlertMetricType;
  threshold: number;
  enabled: boolean;
  cooldownMin: number;
  note: string;
  createdAt: string;
  lastTriggeredAt: string | null;
  triggerCount: number;
}

export interface TriggeredAlertEvent {
  id: string;
  ruleId: string;
  symbol: string;
  metric: AlertMetricType;
  threshold: number;
  observedValue: number;
  message: string;
  triggeredAt: string;
}

export interface StorageDiagnostics {
  driver: 'sqlite' | 'postgres-timescale';
  dbPath: string;
  dbSizeBytes: number;
  retentionPolicy: Array<{
    table: string;
    purpose: string;
    retention: string;
    rowCount: number;
  }>;
  productionBlueprint: string;
}

export interface DeepMapOrderBookReplayPoint {
  timestamp: number;
  bestBid: number | null;
  bestAsk: number | null;
  spreadBps: number | null;
  totalBidUsd: number;
  totalAskUsd: number;
  imbalancePct: number;
  bids: Array<[number, number]>;
  asks: Array<[number, number]>;
}

export interface DeepMapPlaybackPayload {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  hasRecordedSnapshots: boolean;
  recordedFrom: number | null;
  recordedTo: number | null;
  heatmapFrames: DataViewHeatmapFrame[];
  orderBookSnapshots: DeepMapOrderBookReplayPoint[];
  candles: DataViewCandle[];
  whaleTrades: DataViewTrade[];
  sourceNote: string;
}
