import { useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import type {
  DataViewAbsorptionEvent,
  DataViewExchange,
  DataViewLiquidityDeltaEvent,
  DataViewOrderBook,
  DataViewOrderFlowSummary,
  DataViewTrade,
  DataViewVenueHealth,
  DataViewWhaleOrder,
} from '../types/dataView';

interface DeepMapSidebarProps {
  orderBook: DataViewOrderBook;
  liquidityDeltas: DataViewLiquidityDeltaEvent[];
  restingWhales: DataViewWhaleOrder[];
  recentTrades: DataViewTrade[];
  executedWhales: DataViewWhaleOrder[];
  absorptions: DataViewAbsorptionEvent[];
  orderFlow: DataViewOrderFlowSummary;
  health: DataViewVenueHealth[];
  whaleThresholdUsd: number;
  playbackMode: boolean;
}

type SidebarTab = 'book' | 'tape' | 'flow';

function fmtPrice(p: number | null): string {
  if (p === null || !Number.isFinite(p)) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 10) return p.toFixed(3);
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

function fmtUsd(v: number): string {
  if (!Number.isFinite(v)) return '$0';
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

const VENUE_ORDER: DataViewExchange[] = ['binance', 'bybit', 'okx', 'mexc', 'bitget'];

export function DeepMapSidebar({
  orderBook,
  liquidityDeltas,
  restingWhales,
  recentTrades,
  executedWhales,
  absorptions,
  orderFlow,
  health,
  whaleThresholdUsd,
  playbackMode,
}: DeepMapSidebarProps) {
  const [tab, setTab] = useState<SidebarTab>('book');
  const [whaleOnlyTape, setWhaleOnlyTape] = useState(false);

  const displayAsks = orderBook.asks.slice(0, 14).reverse();
  const displayBids = orderBook.bids.slice(0, 14);
  const maxLevelUsd = Math.max(
    1,
    ...displayAsks.map((a) => a.usdValue),
    ...displayBids.map((b) => b.usdValue),
  );

  const totalBook = Math.max(1, orderBook.totalBidUsd + orderBook.totalAskUsd);
  const bidSharePct = (orderBook.totalBidUsd / totalBook) * 100;
  const askSharePct = 100 - bidSharePct;

  const tapeList = whaleOnlyTape
    ? executedWhales.map((w) => ({
        id: w.id,
        exchange: w.exchange,
        symbol: w.symbol,
        price: w.price,
        baseQty: w.baseQty,
        usdValue: w.usdValue,
        side: w.side,
        timestamp: w.timestamp,
        isWhale: true,
      }))
    : recentTrades;

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-xl border border-[#1E232D] bg-[#0E1117]">
      {/* Coinglass-Style Dark Tab Bar */}
      <div className="border-b border-[#1E232D] bg-[#0B0E14] p-1.5">
        <div className="grid grid-cols-3 gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('book')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 transition cursor-pointer ${
              tab === 'book'
                ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F] shadow-sm'
                : 'text-[#9BA3B0] hover:text-[#EAECEF] border border-transparent'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-[#9BA3B0]" />
            <span>Order Book</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('tape')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 transition cursor-pointer ${
              tab === 'tape'
                ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F] shadow-sm'
                : 'text-[#9BA3B0] hover:text-[#EAECEF] border border-transparent'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#9BA3B0]" />
            <span>Trades ({tapeList.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('flow')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 transition cursor-pointer ${
              tab === 'flow'
                ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F] shadow-sm'
                : 'text-[#9BA3B0] hover:text-[#EAECEF] border border-transparent'
            }`}
          >
            <Activity className="h-3.5 w-3.5 text-[#9BA3B0]" />
            <span>Order Flow</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#1B2029]">
        {tab === 'book' && (
          <>
            {/* Bid/Ask Pressure Bar */}
            <div className="p-3 space-y-2 bg-[#0B0E14]">
              <div className="flex items-center justify-between text-[11.5px] font-mono-tabular">
                <span className="text-[#16C784] font-medium">
                  Bids {fmtUsd(orderBook.totalBidUsd)} ({bidSharePct.toFixed(1)}%)
                </span>
                <span className="text-[#8B93A3]">
                  Imb {orderBook.bidAskImbalancePct >= 0 ? '+' : ''}
                  {orderBook.bidAskImbalancePct.toFixed(1)}%
                </span>
                <span className="text-[#EA3943] font-medium">
                  Asks {fmtUsd(orderBook.totalAskUsd)} ({askSharePct.toFixed(1)}%)
                </span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#161A22]">
                <div
                  className="bg-[#16C784] transition-all"
                  style={{ width: `${bidSharePct}%` }}
                />
                <div
                  className="bg-[#EA3943] transition-all"
                  style={{ width: `${askSharePct}%` }}
                />
              </div>
            </div>

            {/* Separated Per-Exchange Venue Summary */}
            {orderBook.perVenueSummary && Object.keys(orderBook.perVenueSummary).length > 0 && (
              <div className="p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#8B93A3]">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Layers className="h-3 w-3 text-[#9BA3B0]" />
                    Separated Exchange Depth
                  </span>
                  <span>No Double-Count</span>
                </div>
                <div className="grid grid-cols-1 gap-1 font-mono-tabular text-[11.5px]">
                  {VENUE_ORDER.map((ex) => {
                    const info = orderBook.perVenueSummary?.[ex];
                    if (!info) return null;
                    return (
                      <div
                        key={ex}
                        className="flex items-center justify-between rounded-md border border-[#1E232D] bg-[#12161E] px-2.5 py-1.5"
                      >
                        <span className="font-semibold uppercase text-[#EAECEF] w-14">{ex}</span>
                        <span className="text-[#16C784] font-medium">
                          {fmtPrice(info.bestBid)} ({fmtUsd(info.totalBidUsd)})
                        </span>
                        <span className="text-[#EA3943] font-medium">
                          {fmtPrice(info.bestAsk)} ({fmtUsd(info.totalAskUsd)})
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DOM Ladder */}
            <div className="p-3 space-y-1 font-mono-tabular text-[11.5px]">
              <div className="grid grid-cols-4 pb-1 text-[10px] uppercase tracking-wider text-slate-400">
                <span>Price</span>
                <span className="text-right">Qty</span>
                <span className="text-right">Notional</span>
                <span className="text-right">L2 Δ</span>
              </div>

              {/* Asks */}
              <div className="space-y-0.5">
                {displayAsks.map((lvl, idx) => {
                  const pct = Math.min(100, (lvl.usdValue / maxLevelUsd) * 100);
                  return (
                    <div
                      key={`a-${lvl.price}-${idx}`}
                      className="relative grid grid-cols-4 items-center px-1.5 py-0.5 rounded overflow-hidden"
                    >
                      <div
                        className="pointer-events-none absolute inset-y-0 right-0 bg-amber-500/18"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative z-10 text-amber-300 font-semibold">
                        {fmtPrice(lvl.price)}
                      </span>
                      <span className="relative z-10 text-right text-slate-300">
                        {lvl.baseQty.toFixed(2)}
                      </span>
                      <span
                        className={`relative z-10 text-right ${
                          lvl.isWhaleWall ? 'text-yellow-300 font-bold' : 'text-slate-200'
                        }`}
                      >
                        {fmtUsd(lvl.usdValue)}
                      </span>
                      <span
                        className={`relative z-10 text-right text-[10.5px] ${
                          (lvl.deltaUsd || 0) > 0
                            ? 'text-emerald-300'
                            : (lvl.deltaUsd || 0) < 0
                              ? 'text-rose-300'
                              : 'text-slate-500'
                        }`}
                      >
                        {lvl.deltaUsd ? `${lvl.deltaUsd > 0 ? '+' : ''}${fmtUsd(lvl.deltaUsd)}` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Spread Divider */}
              <div className="my-1.5 flex items-center justify-between rounded-md border border-[#232834] bg-[#161A22] px-2.5 py-1 text-[11.5px]">
                <span className="text-[#8B93A3] uppercase">Spread</span>
                <span className="text-[#EAECEF] font-semibold">
                  {orderBook.spread !== null ? fmtPrice(orderBook.spread) : '—'}
                  {orderBook.spreadBps !== null ? ` (${orderBook.spreadBps.toFixed(2)} bps)` : ''}
                </span>
              </div>

              {/* Bids */}
              <div className="space-y-0.5">
                {displayBids.map((lvl, idx) => {
                  const pct = Math.min(100, (lvl.usdValue / maxLevelUsd) * 100);
                  return (
                    <div
                      key={`b-${lvl.price}-${idx}`}
                      className="relative grid grid-cols-4 items-center px-1.5 py-0.5 rounded overflow-hidden"
                    >
                      <div
                        className="pointer-events-none absolute inset-y-0 right-0 bg-sky-500/18"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative z-10 text-sky-300 font-semibold">
                        {fmtPrice(lvl.price)}
                      </span>
                      <span className="relative z-10 text-right text-slate-300">
                        {lvl.baseQty.toFixed(2)}
                      </span>
                      <span
                        className={`relative z-10 text-right ${
                          lvl.isWhaleWall ? 'text-cyan-200 font-bold' : 'text-slate-200'
                        }`}
                      >
                        {fmtUsd(lvl.usdValue)}
                      </span>
                      <span
                        className={`relative z-10 text-right text-[10.5px] ${
                          (lvl.deltaUsd || 0) > 0
                            ? 'text-emerald-300'
                            : (lvl.deltaUsd || 0) < 0
                              ? 'text-rose-300'
                              : 'text-slate-500'
                        }`}
                      >
                        {lvl.deltaUsd ? `${lvl.deltaUsd > 0 ? '+' : ''}${fmtUsd(lvl.deltaUsd)}` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Resting Walls & Stacking/Pulling Events */}
            {!playbackMode && (restingWhales.length > 0 || liquidityDeltas.length > 0) && (
              <div className="p-3 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Resting Liquidity Walls & Changes
                </div>
                {restingWhales.slice(0, 6).map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-md border border-[#1E232D] bg-[#12161E] px-2.5 py-1.5 font-mono-tabular text-[11.5px]"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          w.side === 'buy'
                            ? 'bg-[#16C784]/15 text-[#16C784]'
                            : 'bg-[#EA3943]/15 text-[#EA3943]'
                        }`}
                      >
                        {w.side === 'buy' ? 'BID' : 'ASK'}
                      </span>
                      <span className="text-[#EAECEF] font-semibold">{fmtPrice(w.price)}</span>
                      <span className="text-[#8B93A3] uppercase">{w.exchange}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#D6DBE3]">{fmtUsd(w.usdValue)}</span>
                      {w.liquidityBehavior && (
                        <span
                          className={`text-[10.5px] font-medium ${
                            w.liquidityBehavior === 'STACKING'
                              ? 'text-[#16C784]'
                              : w.liquidityBehavior === 'PULLING'
                                ? 'text-[#EA3943]'
                                : 'text-[#8B93A3]'
                          }`}
                        >
                          {w.liquidityBehavior}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'tape' && (
          <div className="p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#8B93A3] font-medium">
                Executed Trade Tape
              </span>
              <button
                type="button"
                onClick={() => setWhaleOnlyTape((v) => !v)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  whaleOnlyTape
                    ? 'border-[#2B313F] bg-[#080A0F] text-white font-semibold'
                    : 'border-[#232834] bg-[#161A22] text-[#9BA3B0] hover:text-[#EAECEF]'
                }`}
              >
                {whaleOnlyTape ? `Whales >= ${fmtUsd(whaleThresholdUsd)}` : 'Show Whales Only'}
              </button>
            </div>

            {tapeList.length === 0 ? (
              <div className="rounded-lg border border-[#1E232D] bg-[#12161E] p-4 text-center text-xs text-[#8B93A3]">
                {whaleOnlyTape
                  ? `Waiting for aggressive prints >= ${fmtUsd(whaleThresholdUsd)}...`
                  : 'Waiting for executed trades...'}
              </div>
            ) : (
              <div className="space-y-1 font-mono-tabular text-[11.5px]">
                {tapeList.slice(0, 80).map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between rounded-md border px-2 py-1 ${
                      t.isWhale || t.usdValue >= whaleThresholdUsd
                        ? 'border-amber-400/35 bg-[#1B1710]'
                        : 'border-[#1E232D] bg-[#12161E]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {t.side === 'buy' ? (
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#16C784] shrink-0" />
                      ) : (
                        <ArrowDownRight className="h-3.5 w-3.5 text-[#EA3943] shrink-0" />
                      )}
                      <span className="text-[10.5px] text-[#8B93A3]">
                        {new Date(t.timestamp).toLocaleTimeString([], { hour12: false })}
                      </span>
                      <span className="rounded bg-[#1C212C] px-1.5 py-0.5 text-[10px] uppercase text-[#C4CBD6]">
                        {t.exchange.slice(0, 4)}
                      </span>
                    </div>
                    <span
                      className={
                        t.side === 'buy' ? 'text-[#16C784] font-medium' : 'text-[#EA3943] font-medium'
                      }
                    >
                      {fmtPrice(t.price)}
                    </span>
                    <span className="text-[#EAECEF] font-medium">{fmtUsd(t.usdValue)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Absorption Events */}
            {absorptions.length > 0 && (
              <div className="pt-2 border-t border-[#1E232D] space-y-1.5">
                <div className="text-[11px] uppercase tracking-wider text-[#8B93A3] font-medium">
                  Detected Liquidity Absorptions
                </div>
                {absorptions.slice(0, 10).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-md border border-[#1E232D] bg-[#12161E] px-2.5 py-1.5 font-mono-tabular text-[11.5px]"
                  >
                    <span className={a.absorbedSide === 'buy' ? 'text-[#EA3943]' : 'text-[#16C784]'}>
                      {a.absorbedSide === 'buy' ? 'Buyers Absorbed' : 'Sellers Absorbed'}
                    </span>
                    <span className="text-[#D6DBE3]">{fmtPrice(a.price)}</span>
                    <span className="text-[#EAECEF] font-medium">{fmtUsd(a.volumeUsd)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'flow' && (
          <div className="p-3 space-y-4">
            {/* 60s Order Flow & CVD */}
            <div className="rounded-lg border border-[#1E232D] bg-[#12161E] p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#8B93A3]">
                <span>{orderFlow.windowSec}s Aggressive Flow</span>
                <span className="font-mono-tabular text-[#EAECEF]">
                  {orderFlow.tradesPerSec.toFixed(1)} trades/s
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono-tabular text-xs">
                <div className="rounded border border-emerald-500/25 bg-emerald-500/8 p-2">
                  <div className="text-[10px] text-emerald-300 uppercase">Buy Volume</div>
                  <div className="text-sm font-bold text-white">{fmtUsd(orderFlow.aggressiveBuyUsd)}</div>
                  <div className="text-[10.5px] text-slate-400">
                    {orderFlow.buyPressurePct.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded border border-rose-500/25 bg-rose-500/8 p-2">
                  <div className="text-[10px] text-rose-300 uppercase">Sell Volume</div>
                  <div className="text-sm font-bold text-white">{fmtUsd(orderFlow.aggressiveSellUsd)}</div>
                  <div className="text-[10.5px] text-slate-400">
                    {orderFlow.sellPressurePct.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="bg-emerald-500 transition-all"
                  style={{ width: `${orderFlow.buyPressurePct}%` }}
                />
                <div
                  className="bg-rose-500 transition-all"
                  style={{ width: `${orderFlow.sellPressurePct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 font-mono-tabular text-[11px]">
                <div>
                  <span className="text-slate-400 block">Net Delta (60s)</span>
                  <span
                    className={`font-bold ${
                      orderFlow.netDeltaUsd >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {orderFlow.netDeltaUsd >= 0 ? '+' : ''}
                    {fmtUsd(orderFlow.netDeltaUsd)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block">Session CVD (Base)</span>
                  <span
                    className={`font-bold ${
                      orderFlow.cvdBase >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {orderFlow.cvdBase >= 0 ? '+' : ''}
                    {orderFlow.cvdBase.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Direct 5-Exchange WS Feed Health */}
            <div className="space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-[#8B93A3] font-medium">
                Direct Exchange Streams (USDT-M Perp)
              </div>
              <div className="space-y-1.5 font-mono-tabular text-[11.5px]">
                {health.map((h) => (
                  <div
                    key={h.exchange}
                    className="flex items-center justify-between rounded-md border border-[#1E232D] bg-[#12161E] px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          h.state === 'connected'
                            ? 'bg-[#16C784]'
                            : h.state === 'reconnecting' || h.state === 'connecting'
                              ? 'bg-amber-400'
                              : 'bg-[#EA3943]'
                        }`}
                      />
                      <span className="font-semibold uppercase text-[#EAECEF]">{h.exchange}</span>
                    </div>
                    <div className="text-right text-[#D6DBE3]">
                      <span>{h.msgsPerSec}/s</span>
                      <span className="ml-2 text-[#7D8595]">
                        gaps:{h.sequenceGaps} · rec:{h.reconnectCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
