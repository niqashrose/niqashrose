import { useState } from 'react';
import { CandlestickChart, Plus, Save, Send, ShieldCheck, Trash2 } from 'lucide-react';
import { DEFAULT_DATA_VIEW_CONFIG, type DataViewConfig, type SiteConfig } from '../../types/cms';
import type { DataViewExchangeMode, DataViewTimeframe } from '../../types/dataView';

interface DataViewModuleProps {
  draft: SiteConfig;
  setDraft: (fn: (prev: SiteConfig) => SiteConfig) => void;
  onSaveDraft: () => Promise<void>;
  onPublishDirect: (nextConfig: SiteConfig, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  saving: boolean;
}

const MODULE_LABELS: Array<{ key: keyof DataViewConfig['modules']; label: string; desc: string }> = [
  { key: 'candlestickChart', label: 'Main Candlestick Chart', desc: 'Interactive OHLCV candlesticks with Buy/Sell & CVD overlays' },
  { key: 'orderFlow', label: 'Order Flow Delta & Pressure', desc: 'Aggressive market buy vs sell volume and rolling net delta' },
  { key: 'liquidityHeatmap', label: 'L2 Liquidity Heatmap & Ladder', desc: 'Live resting order-book depth heatmap + stacking/pulling log' },
  { key: 'whaleOrders', label: 'Large Whale Orders & Tape', desc: 'Executed whale prints vs resting limit walls above threshold' },
  { key: 'footprintChart', label: 'Footprint Bid × Ask Clusters', desc: 'Price-level bid/ask volume, POC highlight, and diagonal imbalances' },
  { key: 'cvdPanel', label: 'CVD (Cumulative Volume Delta)', desc: 'Session cumulative delta curve & metric card' },
  { key: 'marketActivity', label: 'Market Speed & Absorption', desc: 'Trades/sec velocity and live bid/ask absorption detector' },
];

export function DataViewModule({
  draft,
  setDraft,
  onSaveDraft,
  onPublishDirect,
  onNotify,
  onError,
  saving,
}: DataViewModuleProps) {
  const cfg: DataViewConfig = draft.dataView || DEFAULT_DATA_VIEW_CONFIG;
  const [newEmail, setNewEmail] = useState('');

  const updateDataView = (patch: Partial<DataViewConfig>) => {
    setDraft((prev) => ({
      ...prev,
      dataView: {
        ...(prev.dataView || DEFAULT_DATA_VIEW_CONFIG),
        ...patch,
      },
    }));
  };

  const updateModuleFlag = (key: keyof DataViewConfig['modules'], val: boolean) => {
    setDraft((prev) => {
      const cur = prev.dataView || DEFAULT_DATA_VIEW_CONFIG;
      return {
        ...prev,
        dataView: {
          ...cur,
          modules: {
            ...cur.modules,
            [key]: val,
          },
        },
      };
    });
  };

  const handleAddEmail = () => {
    const clean = newEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      onError('Enter a valid member email address.');
      return;
    }
    if (cfg.allowedEmails.includes(clean)) {
      onNotify(`${clean} is already in the allowlist.`);
      setNewEmail('');
      return;
    }
    updateDataView({ allowedEmails: [...cfg.allowedEmails, clean] });
    setNewEmail('');
    onNotify(`Added ${clean} to draft allowlist. Click "Publish DATA VIEW Live" to enforce.`);
  };

  const handleRemoveEmail = (email: string) => {
    updateDataView({
      allowedEmails: cfg.allowedEmails.filter((e) => e !== email),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <CandlestickChart className="h-6 w-6 text-cyan-400" />
            DATA VIEW Access & Workspace Controls
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Control server-enforced visibility, member allowlist, default Futures stream settings, and available institutional panels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveDraft()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050B18] px-4 py-2 text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onPublishDirect(draft, 'DATA VIEW Access Policy Update')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {saving ? 'Publishing...' : 'Publish DATA VIEW Live'}
          </button>
        </div>
      </div>

      {/* Global Toggle & Access Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
            Access Enforcement Policy
          </h2>

          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050B18] p-4 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">Enable DATA VIEW Section</div>
              <div className="text-xs text-slate-400">
                When disabled, public & member API/WebSocket streams return 403 (Admins can still preview).
              </div>
            </div>
            <input
              type="checkbox"
              checked={cfg.enabled}
              onChange={(e) => updateDataView({ enabled: e.target.checked })}
              className="h-4 w-4 accent-cyan-400"
            />
          </label>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Who Can Access DATA VIEW
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'public', label: 'Public Visitors', desc: 'Open access on website' },
                { id: 'members', label: 'Allowed Members', desc: 'Verified email allowlist' },
                { id: 'admin-only', label: 'Owner Admin Only', desc: 'Admins only' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    updateDataView({ accessMode: opt.id as DataViewConfig['accessMode'] })
                  }
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    cfg.accessMode === opt.id
                      ? 'border-cyan-500 bg-cyan-950/35 text-white'
                      : 'border-slate-800 bg-[#050B18] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Member Email Allowlist */}
          <div className="space-y-2.5 pt-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Authorized Member Emails ({cfg.allowedEmails.length})
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddEmail();
                  }
                }}
                placeholder="member@domain.com"
                className="flex-1 rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddEmail}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
            {cfg.allowedEmails.length === 0 ? (
              <p className="text-xs text-slate-400">
                No member emails added yet. Administrators always retain access regardless of allowlist.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-xl border border-slate-800 bg-[#050B18] p-2.5">
                {cfg.allowedEmails.map((email) => (
                  <div
                    key={email}
                    className="flex items-center justify-between rounded-lg bg-[#0A1328] px-3 py-1.5 text-xs text-slate-200"
                  >
                    <span className="font-mono-tabular">{email}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEmail(email)}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      aria-label={`Remove ${email}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Default Workspace & Module Visibility */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Default Stream & Module Permissions
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Default Futures Symbol
              </label>
              <input
                type="text"
                value={cfg.defaultSymbol}
                onChange={(e) =>
                  updateDataView({
                    defaultSymbol: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 font-mono-tabular text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Default Exchange Mode
              </label>
              <select
                value={cfg.defaultExchange}
                onChange={(e) =>
                  updateDataView({ defaultExchange: e.target.value as DataViewExchangeMode })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="combined">Combined (All 5 Exchanges)</option>
                <option value="binance">Binance Perpetual</option>
                <option value="bybit">Bybit Perpetual</option>
                <option value="okx">OKX Swap Perpetual</option>
                <option value="mexc">MEXC Perpetual</option>
                <option value="bitget">Bitget Perpetual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Default Timeframe
              </label>
              <select
                value={cfg.defaultTimeframe}
                onChange={(e) =>
                  updateDataView({ defaultTimeframe: e.target.value as DataViewTimeframe })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 font-mono-tabular text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                {(['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d'] as DataViewTimeframe[]).map(
                  (tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Default Whale Threshold (USD)
              </label>
              <input
                type="number"
                min={5000}
                step={5000}
                value={cfg.whaleThresholdUsd}
                onChange={(e) =>
                  updateDataView({
                    whaleThresholdUsd: Math.max(5000, Number(e.target.value) || 100000),
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#050B18] px-3 py-2 font-mono-tabular text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Enabled DATA VIEW Modules
            </label>
            <div className="space-y-2">
              {MODULE_LABELS.map((m) => (
                <label
                  key={m.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-3.5 py-2.5 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{m.label}</div>
                    <div className="text-xs text-slate-400">{m.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={cfg.modules[m.key]}
                    onChange={(e) => updateModuleFlag(m.key, e.target.checked)}
                    className="h-4 w-4 accent-cyan-400 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
