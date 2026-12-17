import { useEffect, useRef } from 'react';
import {
  Activity,
  BarChart2,
  BarChart3,
  Bell,
  BookOpen,
  CandlestickChart,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  GitCompare,
  Grid3X3,
  History,
  Layers,
  LayoutDashboard,
  Scale,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type DataViewSectionId =
  | 'overview'
  | 'liquidation'
  | 'liquidation-heatmap'
  | 'open-interest'
  | 'funding-rate'
  | 'long-short-ratio'
  | 'long-short-accounts'
  | 'volume-profile'
  | 'whale-orders'
  | 'whale-trades'
  | 'order-book'
  | 'liquidity-heatmap'
  | 'cvd-delta'
  | 'footprint'
  | 'market-screener'
  | 'exchange-comparison'
  | 'historical-data'
  | 'alerts-settings';

export type DataViewNavCategory =
  | 'Terminal & Flow'
  | 'Derivatives & Positioning'
  | 'Liquidations'
  | 'Liquidity & Profile'
  | 'Screener & Storage';

export interface DataViewNavSection {
  id: DataViewSectionId;
  label: string;
  category: DataViewNavCategory;
  icon: LucideIcon;
  status: 'live' | 'derived' | 'estimated';
  description: string;
}

export const DATA_VIEW_SECTIONS: DataViewNavSection[] = [
  {
    id: 'overview',
    label: 'Terminal Overview',
    category: 'Terminal & Flow',
    icon: LayoutDashboard,
    status: 'live',
    description: 'Full institutional candlestick, order flow, whale walls, liquidity heatmap, and footprint workspace.',
  },
  {
    id: 'liquidation',
    label: 'Liquidations',
    category: 'Liquidations',
    icon: Flame,
    status: 'live',
    description: 'Real-time forced Futures liquidation events streamed from Binance, Bybit, and OKX.',
  },
  {
    id: 'liquidation-heatmap',
    label: 'Liquidation Map (Est.)',
    category: 'Liquidations',
    icon: BarChart3,
    status: 'estimated',
    description: 'Calculated estimate of leverage liquidation price clusters from Open Interest and OHLCV swings.',
  },
  {
    id: 'open-interest',
    label: 'Open Interest',
    category: 'Derivatives & Positioning',
    icon: Layers,
    status: 'live',
    description: 'Multi-exchange USDT Perpetual Open Interest comparison and historical OI series.',
  },
  {
    id: 'funding-rate',
    label: 'Funding Rate',
    category: 'Derivatives & Positioning',
    icon: Coins,
    status: 'live',
    description: 'Real-time 8h funding rates, mark-index basis spread, annualized carry, and historical settlements.',
  },
  {
    id: 'long-short-ratio',
    label: 'Long/Short Positions',
    category: 'Derivatives & Positioning',
    icon: Scale,
    status: 'live',
    description: 'Top-trader position Long/Short ratios and aggressive taker Buy/Sell ratio.',
  },
  {
    id: 'long-short-accounts',
    label: 'Long/Short Accounts',
    category: 'Derivatives & Positioning',
    icon: Users,
    status: 'live',
    description: 'Exchange-reported net long vs short trader account ratios across Binance, Bybit, and OKX.',
  },
  {
    id: 'volume-profile',
    label: 'Volume & Market Profile',
    category: 'Liquidity & Profile',
    icon: BarChart2,
    status: 'derived',
    description: 'Derived POC, Value Area (VAH/VAL 70%), High/Low Volume Nodes, and TPO structure.',
  },
  {
    id: 'whale-orders',
    label: 'Whale Orders',
    category: 'Liquidity & Profile',
    icon: ShieldAlert,
    status: 'live',
    description: 'Live L2 resting whale limit walls and stacking/pulling liquidity state.',
  },
  {
    id: 'whale-trades',
    label: 'Whale Trades',
    category: 'Terminal & Flow',
    icon: TrendingUp,
    status: 'live',
    description: 'Large executed perpetual market fills and live institutional trade tape.',
  },
  {
    id: 'order-book',
    label: 'Order Book',
    category: 'Liquidity & Profile',
    icon: BookOpen,
    status: 'live',
    description: 'Synchronized 5-exchange L2 depth ladder, bid/ask spread, and stacking/pulling deltas.',
  },
  {
    id: 'liquidity-heatmap',
    label: 'Liquidity Heatmap',
    category: 'Liquidity & Profile',
    icon: Flame,
    status: 'live',
    description: 'Live session L2 resting liquidity depth heatmap over mid-price trajectory.',
  },
  {
    id: 'cvd-delta',
    label: 'CVD & Delta',
    category: 'Terminal & Flow',
    icon: Activity,
    status: 'live',
    description: 'Aggressive buy vs sell pressure, rolling net delta, and session CVD curve.',
  },
  {
    id: 'footprint',
    label: 'Footprint',
    category: 'Terminal & Flow',
    icon: Grid3X3,
    status: 'live',
    description: 'Bid × Ask volume clusters, Point of Control (POC), and 3x diagonal imbalances.',
  },
  {
    id: 'market-screener',
    label: 'Market Screener',
    category: 'Screener & Storage',
    icon: Search,
    status: 'live',
    description: 'Live USDT Perpetual contract screener across Binance, Bybit, OKX, MEXC, and Bitget.',
  },
  {
    id: 'exchange-comparison',
    label: 'Exchange Comparison',
    category: 'Screener & Storage',
    icon: GitCompare,
    status: 'live',
    description: 'Real-time WebSocket feed telemetry, latency, and per-exchange order flow across all 5 venues.',
  },
  {
    id: 'historical-data',
    label: 'Historical & Archive',
    category: 'Screener & Storage',
    icon: History,
    status: 'live',
    description: 'Auditable exchange OHLCV candles, SQLite retention warehouse queries, and CSV export.',
  },
  {
    id: 'alerts-settings',
    label: 'Alerts & Platform',
    category: 'Screener & Storage',
    icon: Bell,
    status: 'live',
    description: 'Custom market alert rules, retention policy diagnostics, and standalone deployment health.',
  },
];

export const DATA_VIEW_SECTION_IDS = new Set<string>(DATA_VIEW_SECTIONS.map((s) => s.id));

interface DataViewTopNavProps {
  activeSection: DataViewSectionId;
  onSelectSection: (section: DataViewSectionId) => void;
}

export function DataViewTopNav({ activeSection, onSelectSection }: DataViewTopNavProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeBtn = tabRefs.current[activeSection];
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [activeSection]);

  const scrollByAmount = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <nav
      aria-label="Data Intelligence Platform Sections"
      className="relative rounded-xl border border-[#232834] bg-[#161A22]"
    >
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => scrollByAmount(-300)}
          aria-label="Scroll navigation left"
          className="hidden md:inline-flex shrink-0 items-center justify-center self-stretch border-r border-[#232834] px-2.5 text-[#8B93A3] hover:bg-[#0E1117] hover:text-white transition cursor-pointer rounded-l-xl"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          ref={scrollerRef}
          role="tablist"
          aria-label="Data Intelligence Modules"
          className="twr-tabs-scroll flex flex-1 items-center gap-1 overflow-x-auto scroll-smooth px-1.5 py-1.5"
        >
          {DATA_VIEW_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                ref={(el) => {
                  tabRefs.current[sec.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={sec.description}
                onClick={() => onSelectSection(sec.id)}
                className={`group relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs sm:text-[13px] font-semibold transition-all duration-150 cursor-pointer min-h-[36px] border ${
                  isActive
                    ? 'border-[#2B313F] bg-[#080A0F] text-white shadow-sm'
                    : 'border-transparent text-[#9BA3B0] hover:bg-[#0E1117]/60 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive
                      ? 'text-white'
                      : sec.status === 'estimated'
                        ? 'text-amber-400/80 group-hover:text-amber-300'
                        : 'text-[#8B93A3] group-hover:text-white'
                  }`}
                />
                <span>{sec.label}</span>
                {sec.status === 'estimated' ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0"
                    title="Calculated mathematical estimate (not confirmed exchange order flow)"
                  />
                ) : sec.status === 'derived' ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shrink-0"
                    title="Derived from live verified exchange candles and footprint buckets"
                  />
                ) : (
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-[#16C784]' : 'bg-[#16C784]/70'
                    }`}
                    title="Connected to live exchange feeds"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollByAmount(300)}
          aria-label="Scroll navigation right"
          className="hidden md:inline-flex shrink-0 items-center justify-center self-stretch border-l border-[#232834] px-2.5 text-[#8B93A3] hover:bg-[#0E1117] hover:text-white transition cursor-pointer rounded-r-xl"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}

export { CandlestickChart as DataViewHeaderIcon };
