import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Bell, Database, Globe, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  AlertMetricType,
  DataViewExchangeMode,
  StorageDiagnostics,
  TriggeredAlertEvent,
  UserAlertRule,
} from '../../types/dataView';
import { dataPlatformApiUrl } from '../apiClient';

interface HealthDiagnosticsResponse {
  ok: boolean;
  readOnly: boolean;
  exchanges: string[];
  liquidationStreams: Record<string, string>;
  storage: StorageDiagnostics;
  deployment: {
    standalonePort: number;
    storageDriver: string;
    targetDomain: string;
  };
  uptimeSec: number;
}

interface AlertsSettingsViewProps {
  user: User | null;
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  onSignIn: () => Promise<void>;
}

const METRIC_LABELS: Record<AlertMetricType, string> = {
  price_above: 'Price Crosses Above (USD)',
  price_below: 'Price Drops Below (USD)',
  whale_trade_above: 'Whale Market Fill >= (USD)',
  liquidation_above: 'Forced Liquidation >= (USD)',
  funding_above: '8h Funding >= (%)',
  funding_below: '8h Funding <= (%)',
};

export function AlertsSettingsView({
  user,
  symbol,
  exchangeMode,
  onSignIn,
}: AlertsSettingsViewProps) {
  const [health, setHealth] = useState<HealthDiagnosticsResponse | null>(null);
  const [rules, setRules] = useState<UserAlertRule[]>([]);
  const [history, setHistory] = useState<TriggeredAlertEvent[]>([]);
  const [metric, setMetric] = useState<AlertMetricType>('price_above');
  const [alertSymbol, setAlertSymbol] = useState(symbol);
  const [threshold, setThreshold] = useState('100000');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAlertSymbol(symbol);
  }, [symbol]);

  const loadHealth = useCallback(async () => {
    try {
      const resp = await fetch(dataPlatformApiUrl('/api/data-platform/health'));
      if (resp.ok) {
        setHealth((await resp.json()) as HealthDiagnosticsResponse);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const resp = await fetch(dataPlatformApiUrl('/api/data-platform/alerts'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        const json = (await resp.json()) as {
          rules?: UserAlertRule[];
          history?: TriggeredAlertEvent[];
        };
        setRules(Array.isArray(json.rules) ? json.rules : []);
        setHistory(Array.isArray(json.history) ? json.history : []);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    void loadHealth();
    void loadAlerts();
  }, [loadHealth, loadAlerts]);

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const resp = await fetch(dataPlatformApiUrl('/api/data-platform/alerts'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          symbol: alertSymbol.trim().toUpperCase() || symbol,
          exchange: exchangeMode,
          metric,
          threshold: Number(threshold),
          cooldownMin: 15,
          note,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { error?: string };
      if (!resp.ok) throw new Error(json.error || `HTTP ${resp.status}`);
      setNote('');
      await loadAlerts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create alert rule.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    if (!user) return;
    const token = await user.getIdToken();
    await fetch(dataPlatformApiUrl(`/api/data-platform/alerts/${encodeURIComponent(id)}`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ enabled }),
    });
    await loadAlerts();
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    const token = await user.getIdToken();
    await fetch(dataPlatformApiUrl(`/api/data-platform/alerts/${encodeURIComponent(id)}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadAlerts();
  };

  return (
    <div className="space-y-5">
      {/* Custom Alerts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 rounded-xl border border-slate-800/90 bg-[#061024] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Bell className="h-4 w-4 text-cyan-400" />
              Real-Time Market Alert Rules
            </h3>
            <span className="text-xs font-mono-tabular text-slate-400">SQLite Persisted</span>
          </div>

          {!user ? (
            <div className="rounded-xl border border-cyan-500/25 bg-[#040B1A] p-5 text-center space-y-3">
              <p className="text-xs sm:text-sm text-slate-300">
                Sign in with your Google account to save server-evaluated price, whale trade, liquidation, and funding rate alerts.
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                Sign In to Configure Alerts
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleCreateAlert(e)} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 mb-1">Contract Symbol</label>
                  <input
                    type="text"
                    value={alertSymbol}
                    onChange={(e) => setAlertSymbol(e.target.value.toUpperCase())}
                    placeholder="BTCUSDT"
                    className="w-full rounded-lg border border-slate-700 bg-[#040B1A] px-3 py-2 font-mono-tabular text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Condition Metric</label>
                  <select
                    value={metric}
                    onChange={(e) => setMetric(e.target.value as AlertMetricType)}
                    className="w-full rounded-lg border border-slate-700 bg-[#040B1A] px-2.5 py-2 text-white focus:border-cyan-500 focus:outline-none"
                  >
                    {Object.entries(METRIC_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-400 mb-1">Threshold Value</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#040B1A] px-3 py-2 font-mono-tabular text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Label / Note (Optional)</label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Breakout level"
                    className="w-full rounded-lg border border-slate-700 bg-[#040B1A] px-3 py-2 text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              {error && <p className="text-rose-400">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {submitting ? 'Saving Rule...' : 'Create Alert Rule'}
              </button>
            </form>
          )}
        </div>

        <div className="xl:col-span-7 rounded-xl border border-slate-800/90 bg-[#061024] p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-white">
            Active Rules ({rules.length}) &amp; Triggered History ({history.length})
          </h3>
          {!user ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Authenticate above to inspect your persisted alert rules and recent triggers.
            </div>
          ) : (
            <div className="space-y-3 max-h-[340px] overflow-y-auto">
              {rules.length === 0 ? (
                <div className="rounded-lg border border-slate-800 bg-[#040B1A] p-4 text-xs text-slate-400">
                  No custom alerts configured yet.
                </div>
              ) : (
                rules.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#040B1A] px-3 py-2.5 text-xs font-mono-tabular"
                  >
                    <div>
                      <span className="font-bold text-white">{r.symbol}</span>{' '}
                      <span className="text-cyan-300">{METRIC_LABELS[r.metric]}</span>{' '}
                      <span className="font-bold text-amber-300">{r.threshold}</span>
                      {r.note && <span className="ml-2 text-slate-400">({r.note})</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Triggers: {r.triggerCount}</span>
                      <button
                        type="button"
                        onClick={() => void handleToggle(r.id, !r.enabled)}
                        className={`rounded px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          r.enabled
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {r.enabled ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(r.id)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        aria-label="Delete alert"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              {history.length > 0 && (
                <div className="pt-2 space-y-1.5 border-t border-slate-800">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Recent Triggered Events
                  </div>
                  {history.slice(0, 12).map((h) => (
                    <div
                      key={h.id}
                      className="rounded-lg border border-amber-500/20 bg-amber-950/15 px-3 py-2 text-xs text-slate-200 flex items-center justify-between gap-2"
                    >
                      <span>{h.message}</span>
                      <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
                        {new Date(h.triggeredAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tiered Data Warehouse & Standalone Architecture Readiness */}
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-cyan-400" />
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Data Warehouse Retention &amp; Standalone Deployment Status
              </h3>
              <p className="text-xs text-slate-400">
                {health?.storage.productionBlueprint ||
                  'SQLite WAL time-series warehouse with automatic tiered retention pruning.'}
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-1.5 font-mono-tabular text-xs text-emerald-300">
            <Globe className="h-3.5 w-3.5" />
            <span>
              Target Domain: {health?.deployment.targetDomain || 'data.tradewithrose.com'} ·{' '}
              {health ? `${(health.storage.dbSizeBytes / 1024).toFixed(1)} KB DB` : 'Loading...'}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono-tabular text-xs">
            <thead className="bg-[#050D1E] text-slate-400 uppercase">
              <tr>
                <th className="px-3 py-2">Storage Table</th>
                <th className="px-3 py-2">Dataset Purpose</th>
                <th className="px-3 py-2">Retention Window</th>
                <th className="px-3 py-2 text-right">Stored Rows</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(health?.storage.retentionPolicy || []).map((row) => (
                <tr key={row.table} className="hover:bg-slate-800/30">
                  <td className="px-3 py-2 font-bold text-cyan-300">{row.table}</td>
                  <td className="px-3 py-2 text-slate-300 font-sans">{row.purpose}</td>
                  <td className="px-3 py-2 text-slate-300">{row.retention}</td>
                  <td className="px-3 py-2 text-right font-bold text-white">
                    {row.rowCount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
