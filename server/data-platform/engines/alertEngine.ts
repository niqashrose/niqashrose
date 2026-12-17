import { getMarketStorage } from '../storage/marketStorage.ts';
import type { LiquidationEvent, DataViewTrade } from '../../../src/types/dataView.ts';

function canTrigger(lastTriggeredAt: string | null, cooldownMin: number): boolean {
  if (!lastTriggeredAt) return true;
  const elapsedMs = Date.now() - Date.parse(lastTriggeredAt);
  return Number.isFinite(elapsedMs) && elapsedMs >= cooldownMin * 60_000;
}

export function evaluateTradeAndPriceAlerts(trade: DataViewTrade): void {
  const storage = getMarketStorage();
  const rules = storage.getAllActiveAlerts();
  if (rules.length === 0) return;

  for (const r of rules) {
    if (r.symbol !== trade.symbol) continue;
    if (r.exchange !== 'combined' && r.exchange !== trade.exchange) continue;
    if (!canTrigger(r.lastTriggeredAt, r.cooldownMin)) continue;

    if (r.metric === 'price_above' && trade.price >= r.threshold) {
      storage.recordTriggeredAlert(
        r.uid,
        r,
        trade.price,
        `${trade.symbol} on ${trade.exchange.toUpperCase()} crossed above $${r.threshold.toLocaleString()} ($${trade.price.toFixed(2)}).`,
      );
    } else if (r.metric === 'price_below' && trade.price <= r.threshold) {
      storage.recordTriggeredAlert(
        r.uid,
        r,
        trade.price,
        `${trade.symbol} on ${trade.exchange.toUpperCase()} dropped below $${r.threshold.toLocaleString()} ($${trade.price.toFixed(2)}).`,
      );
    } else if (r.metric === 'whale_trade_above' && trade.usdValue >= r.threshold) {
      storage.recordTriggeredAlert(
        r.uid,
        r,
        trade.usdValue,
        `Whale ${trade.side.toUpperCase()} fill $${Math.round(trade.usdValue).toLocaleString()} on ${trade.exchange.toUpperCase()} ${trade.symbol} @ $${trade.price}.`,
      );
    }
  }
}

export function evaluateFundingAlerts(symbol: string, fundingRate: number, exchange: string): void {
  const storage = getMarketStorage();
  const rules = storage.getAllActiveAlerts();
  if (rules.length === 0) return;

  const fundingPct = fundingRate * 100;
  for (const r of rules) {
    if (r.symbol !== symbol) continue;
    if (!canTrigger(r.lastTriggeredAt, r.cooldownMin)) continue;

    if (r.metric === 'funding_above' && fundingPct >= r.threshold) {
      storage.recordTriggeredAlert(
        r.uid,
        r,
        fundingPct,
        `${symbol} (${exchange.toUpperCase()}) funding rate reached +${fundingPct.toFixed(4)}% (threshold ${r.threshold}%).`,
      );
    } else if (r.metric === 'funding_below' && fundingPct <= r.threshold) {
      storage.recordTriggeredAlert(
        r.uid,
        r,
        fundingPct,
        `${symbol} (${exchange.toUpperCase()}) funding rate fell to ${fundingPct.toFixed(4)}% (threshold ${r.threshold}%).`,
      );
    }
  }
}

export function evaluateLiquidationAlerts(ev: LiquidationEvent): void {
  const storage = getMarketStorage();
  const rules = storage.getAllActiveAlerts();
  if (rules.length === 0) return;

  for (const r of rules) {
    if (r.symbol !== 'ALL' && r.symbol !== ev.symbol) continue;
    if (r.exchange !== 'combined' && r.exchange !== ev.exchange) continue;
    if (!canTrigger(r.lastTriggeredAt, r.cooldownMin)) continue;

    if (r.metric === 'liquidation_above' && ev.usdValue >= r.threshold) {
      storage.recordTriggeredAlert(
        r.uid,
        r,
        ev.usdValue,
        `Forced ${ev.side.toUpperCase()} liquidation $${Math.round(ev.usdValue).toLocaleString()} on ${ev.exchange.toUpperCase()} ${ev.symbol} @ $${ev.price}.`,
      );
    }
  }
}
