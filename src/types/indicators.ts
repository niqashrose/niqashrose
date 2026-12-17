import type { ExchangeId, KlineInterval, MarketCategory } from './market';

export type IndicatorId = 'fvg' | 'normalFvg' | 'liquidity' | 'volume' | 'vsa' | 'priceAction';

export interface VolumeConfig {
  enabled: boolean;
  visible: boolean;
  bullColor: string;
  bearColor: string;
  showMa: boolean;
  maPeriod: number;
}

export interface FVGConfig {
  enabled: boolean;
  visible: boolean;
  minGapPct: number;
  onlyUnfilled: boolean;
  showTimeframeLabel: boolean;
  bullColor: string;
  bearColor: string;
  partialColor: string;
  opacity: number;
}

export interface NormalFVGConfig {
  enabled: boolean;
  visible: boolean;
  enableHighBreak: boolean;
  enableLowBreak: boolean;
  minGapPct: number;
  onlyUnfilled: boolean;
  showLabels: boolean;
  bullColor: string;
  bearColor: string;
  opacity: number;
}

export interface LiquidityConfig {
  enabled: boolean;
  visible: boolean;
  swingLength: number;
  equalTolerancePct: number;
  showEqualLevels: boolean;
  showSweeps: boolean;
  showOrderBook: boolean;
  buySideColor: string;
  sellSideColor: string;
  sweepColor: string;
  orderBookColor: string;
}

export interface VSAConfig {
  enabled: boolean;
  visible: boolean;
  lookback: number;
  highVolMultiplier: number;
  lowVolMultiplier: number;
  wideSpreadMultiplier: number;
  narrowSpreadMultiplier: number;
  showVolumeTrend: boolean;
  showVolumeStrength: boolean;
  bullColor: string;
  bearColor: string;
  climaxColor: string;
  neutralColor: string;
}

export interface PriceActionConfig {
  enabled: boolean;
  visible: boolean;
  swingLength: number;
  showPatterns: boolean;
  showStructure: boolean;
  showTrendVisualization: boolean;
  showTrendRibbon: boolean;
  showProvisional: boolean;
  engulfingSensitivity: number;
  pinWickRatio: number;
  bullColor: string;
  bearColor: string;
  structureColor: string;
}

export interface IndicatorSettingsMap {
  fvg: FVGConfig;
  normalFvg: NormalFVGConfig;
  liquidity: LiquidityConfig;
  volume: VolumeConfig;
  vsa: VSAConfig;
  priceAction: PriceActionConfig;
}

export const DEFAULT_INDICATOR_SETTINGS: IndicatorSettingsMap = {
  fvg: {
    enabled: false,
    visible: true,
    minGapPct: 0.04,
    onlyUnfilled: false,
    showTimeframeLabel: true,
    bullColor: '#22C55E',
    bearColor: '#EF4444',
    partialColor: '#EAB308',
    opacity: 0.22,
  },
  normalFvg: {
    enabled: false,
    visible: true,
    enableHighBreak: true,
    enableLowBreak: true,
    minGapPct: 0.03,
    onlyUnfilled: false,
    showLabels: true,
    bullColor: '#10B981',
    bearColor: '#F43F5E',
    opacity: 0.25,
  },
  liquidity: {
    enabled: false,
    visible: true,
    swingLength: 4,
    equalTolerancePct: 0.14,
    showEqualLevels: true,
    showSweeps: true,
    showOrderBook: true,
    buySideColor: '#EAB308',
    sellSideColor: '#38BDF8',
    sweepColor: '#F97316',
    orderBookColor: '#06B6D4',
  },
  volume: {
    enabled: false,
    visible: true,
    bullColor: '#22C55E',
    bearColor: '#EF4444',
    showMa: false,
    maPeriod: 20,
  },
  vsa: {
    enabled: false,
    visible: true,
    lookback: 20,
    highVolMultiplier: 1.5,
    lowVolMultiplier: 0.65,
    wideSpreadMultiplier: 1.35,
    narrowSpreadMultiplier: 0.72,
    showVolumeTrend: true,
    showVolumeStrength: true,
    bullColor: '#22C55E',
    bearColor: '#EF4444',
    climaxColor: '#EAB308',
    neutralColor: '#38BDF8',
  },
  priceAction: {
    enabled: false,
    visible: true,
    swingLength: 4,
    showPatterns: true,
    showStructure: true,
    showTrendVisualization: true,
    showTrendRibbon: true,
    showProvisional: true,
    engulfingSensitivity: 1.0,
    pinWickRatio: 2.0,
    bullColor: '#22C55E',
    bearColor: '#EF4444',
    structureColor: '#EAB308',
  },
};

export interface FVGZone {
  id: string;
  direction: 'bullish' | 'bearish';
  startIndex: number;
  endIndex: number;
  startTime: number;
  top: number;
  bottom: number;
  remainingTop: number;
  remainingBottom: number;
  gapPct: number;
  status: 'fresh' | 'partial' | 'filled';
  fillPct: number;
  timeframe: KlineInterval;
  provisional: boolean;
}

export interface NormalFVGZone {
  id: string;
  mode: 'high-break' | 'low-break';
  direction: 'bullish' | 'bearish';
  startIndex: number;
  endIndex: number;
  startTime: number;
  top: number;
  bottom: number;
  remainingTop: number;
  remainingBottom: number;
  breakLevel: number;
  gapPct: number;
  status: 'fresh' | 'partial' | 'filled' | 'invalidated';
  fillPct: number;
  timeframe: KlineInterval;
  provisional: boolean;
}

export interface LiquidityLevel {
  id: string;
  type: 'swing-high' | 'swing-low' | 'eqh' | 'eql';
  side: 'buy-side' | 'sell-side';
  price: number;
  startIndex: number;
  endIndex: number;
  touches: number;
  swept: boolean;
  label: string;
  estimationTag: 'Chart Est.';
}

export interface LiquiditySweep {
  id: string;
  index: number;
  time: number;
  side: 'buy-side-sweep' | 'sell-side-sweep';
  levelPrice: number;
  wickExtreme: number;
  closePrice: number;
  provisional: boolean;
}

export type VSASignalKind =
  | 'stopping-volume'
  | 'buying-pressure'
  | 'selling-pressure'
  | 'no-demand'
  | 'no-supply'
  | 'absorption'
  | 'climactic-volume'
  | 'normal';

export interface VSABarResult {
  index: number;
  time: number;
  volume: number;
  avgVolume: number;
  volumeTrendEma: number;
  relativeVolume: number;
  spread: number;
  avgSpread: number;
  closePos: number;
  buyingPressurePct: number;
  netVolumeDelta: number;
  volumePressureTrend:
    | 'increasing-buy'
    | 'decreasing-buy'
    | 'increasing-sell'
    | 'decreasing-sell'
    | 'balanced';
  strengthTier: 'extreme' | 'high' | 'moderate' | 'low';
  supportsMove: boolean;
  signal: VSASignalKind;
  label: string;
  sentiment: 'bullish' | 'bearish' | 'warning' | 'neutral';
  provisional: boolean;
}

export type PriceActionPatternKind =
  | 'bull-engulfing'
  | 'bear-engulfing'
  | 'bull-pin'
  | 'bear-pin'
  | 'inside-bar'
  | 'outside-bar'
  | 'breakout'
  | 'breakdown';

export interface PriceActionMarker {
  id: string;
  index: number;
  time: number;
  price: number;
  direction: 'bullish' | 'bearish' | 'neutral';
  kind: PriceActionPatternKind;
  shortLabel: string;
  fullLabel: string;
  provisional: boolean;
}

export interface StructureEvent {
  id: string;
  kind: 'BOS' | 'CHOCH';
  direction: 'bullish' | 'bearish';
  fromIndex: number;
  toIndex: number;
  price: number;
  label: string;
  provisional: boolean;
}

export interface SwingPoint {
  index: number;
  time: number;
  price: number;
  kind: 'high' | 'low';
}

export interface TrendPivotNode {
  index: number;
  time: number;
  price: number;
  kind: 'high' | 'low';
  structureTag: 'HH' | 'HL' | 'LH' | 'LL' | 'H' | 'L';
  trendDirection: 'bullish' | 'bearish' | 'neutral';
}

export interface UserChartPreferences {
  interval: KlineInterval;
  exchangeId: ExchangeId;
  marketType: MarketCategory;
  pair: string;
  chartEngine: 'pro' | 'tradingview';
  showWatermarkLogo?: boolean;
  indicators: IndicatorSettingsMap;
}
