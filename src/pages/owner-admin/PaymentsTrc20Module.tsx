import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import { getStoredSessionId } from '../../lib/sessionAuth';
import type {
  MembershipPlan,
  OwnerPaymentSettings,
  PaymentRequestRecord,
  PaymentRequestStatus,
  PremiumFeatureSelection,
} from '../../types/ownerPanel';

interface PaymentsTrc20ModuleProps {
  user: User;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  onStatsRefresh?: () => void;
}

export function PaymentsTrc20Module({
  user,
  onNotify,
  onError,
  onStatsRefresh,
}: PaymentsTrc20ModuleProps) {
  const [settings, setSettings] = useState<OwnerPaymentSettings | null>(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [defaultPriceUsd, setDefaultPriceUsd] = useState(150);
  const [deepDataLocked, setDeepDataLocked] = useState(true);
  const [dataViewLocked, setDataViewLocked] = useState(true);
  const [paymentInstructions, setPaymentInstructions] = useState('');
  const [plans, setPlans] = useState<MembershipPlan[]>([]);

  const [payments, setPayments] = useState<PaymentRequestRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | PaymentRequestStatus>('all');
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Per-request review controls
  const [durationOverrides, setDurationOverrides] = useState<Record<string, string>>({});
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [copiedTxid, setCopiedTxid] = useState<string | null>(null);

  const getHeaders = useCallback(async () => {
    const token = await user.getIdToken();
    const sid = getStoredSessionId(user.uid);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    if (sid) headers['X-Session-Id'] = sid;
    return headers;
  }, [user]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getHeaders();
      const [settingsResp, paymentsResp] = await Promise.all([
        fetch('/api/owner/payment-settings', { headers }),
        fetch(`/api/owner/payments?status=${encodeURIComponent(filterStatus)}`, { headers }),
      ]);

      const settingsJson = (await settingsResp.json().catch(() => ({}))) as {
        ok?: boolean;
        settings?: OwnerPaymentSettings;
        error?: string;
      };
      if (!settingsResp.ok || !settingsJson.ok || !settingsJson.settings) {
        throw new Error(settingsJson.error || 'Failed to load payment settings.');
      }
      const s = settingsJson.settings;
      setSettings(s);
      setWalletAddress(s.trc20WalletAddress || '');
      setDefaultPriceUsd(s.defaultPriceUsd || 150);
      setDeepDataLocked(s.deepDataLockedByDefault);
      setDataViewLocked(s.dataViewLockedByDefault);
      setPaymentInstructions(s.paymentInstructions || '');
      setPlans(Array.isArray(s.plans) ? s.plans : []);

      const paymentsJson = (await paymentsResp.json().catch(() => ({}))) as {
        ok?: boolean;
        payments?: PaymentRequestRecord[];
        error?: string;
      };
      if (!paymentsResp.ok || !paymentsJson.ok) {
        throw new Error(paymentsJson.error || 'Failed to load payment requests.');
      }
      setPayments(Array.isArray(paymentsJson.payments) ? paymentsJson.payments : []);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to load Binance TRC20 management.');
    } finally {
      setLoading(false);
    }
  }, [getHeaders, filterStatus, onError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const headers = await getHeaders();
      const resp = await fetch('/api/owner/payment-settings', {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trc20WalletAddress: walletAddress.trim(),
          defaultPriceUsd: Number(defaultPriceUsd) || 150,
          deepDataLockedByDefault: deepDataLocked,
          dataViewLockedByDefault: dataViewLocked,
          paymentInstructions: paymentInstructions.trim(),
          plans,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        settings?: OwnerPaymentSettings;
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || 'Failed to save Binance TRC20 payment settings.');
      }
      onNotify('Binance USDT (TRC20) wallet address, $150 pricing, and plans saved.');
      await loadData();
      onStatsRefresh?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error saving payment settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddPlan = () => {
    setPlans((prev) => [
      ...prev,
      {
        id: `plan-${Date.now()}`,
        name: 'Custom Institutional Plan',
        description: 'Manual Owner-verified USDT (TRC20) membership tier.',
        featureScope: 'deep-data',
        priceUsd: Number(defaultPriceUsd) || 150,
        durationDays: 30,
        active: true,
      },
    ]);
  };

  const updatePlan = (idx: number, patch: Partial<MembershipPlan>) => {
    setPlans((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const removePlan = (idx: number) => {
    setPlans((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReviewPayment = async (
    reqItem: PaymentRequestRecord,
    decision: 'approve' | 'reject',
  ) => {
    setReviewingId(reqItem.id);
    try {
      const headers = await getHeaders();
      const durValue = durationOverrides[reqItem.id] || 'plan';
      const body: Record<string, unknown> = { decision };
      if (decision === 'approve') {
        if (durValue === 'lifetime') {
          body.lifetime = true;
        } else if (durValue !== 'plan') {
          body.durationDaysOverride = Number(durValue);
        }
      } else {
        body.rejectionReason =
          (rejectionReasons[reqItem.id] || '').trim() ||
          'TXID not verified on Binance TRC20 network.';
      }

      const resp = await fetch(`/api/owner/payments/${encodeURIComponent(reqItem.id)}/review`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || `Failed to ${decision} payment request.`);
      }
      onNotify(
        decision === 'approve'
          ? `Approved TXID for ${reqItem.email} and unlocked ${reqItem.featureRequested}.`
          : `Rejected payment request from ${reqItem.email}.`,
      );
      await loadData();
      onStatsRefresh?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to review payment.');
    } finally {
      setReviewingId(null);
    }
  };

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTxid(id);
      window.setTimeout(() => setCopiedTxid(null), 1800);
    } catch {
      onError('Clipboard access blocked.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <Wallet className="h-6 w-6 text-amber-300" />
            Binance USDT (TRC20) &amp; Membership Plans
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure your Binance TRC20 wallet address, default $150 Deep Data &amp; Data View locks, editable membership plans, and manually verify member TXIDs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0A1328] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-cyan-300' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Payment Settings & Wallet Address Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <CreditCard className="h-4 w-4 text-amber-300" />
            <span>Payment Settings (Binance USDT · TRC20)</span>
          </div>
          {settings && (
            <span className="text-xs text-slate-400">
              Last updated by {settings.updatedBy}
            </span>
          )}
        </div>

        {!walletAddress.trim() && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-100 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              No Binance USDT (TRC20) wallet address is published yet. Members see a notice until you enter and save your valid TRC20 address (starts with &quot;T&quot;, 34 characters).
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Binance USDT (TRC20) Wallet Address
            </label>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              placeholder="e.g. TYour34CharBinanceTRC20AddressHere"
              className="w-full rounded-xl border border-slate-700 bg-[#050B18] px-3.5 py-2.5 text-sm font-mono-tabular text-emerald-300 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Default Premium Price (USD)
            </label>
            <input
              type="number"
              min={1}
              max={100000}
              value={defaultPriceUsd}
              onChange={(e) => setDefaultPriceUsd(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-[#050B18] px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">Lock Deep Data by Default</div>
              <div className="text-xs text-slate-400">
                Requires manual Owner unlock or verified $150 payment.
              </div>
            </div>
            <input
              type="checkbox"
              checked={deepDataLocked}
              onChange={(e) => setDeepDataLocked(e.target.checked)}
              className="h-4 w-4 accent-cyan-400"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">Lock Data View by Default</div>
              <div className="text-xs text-slate-400">
                Requires manual Owner unlock or verified $150 payment.
              </div>
            </div>
            <input
              type="checkbox"
              checked={dataViewLocked}
              onChange={(e) => setDataViewLocked(e.target.checked)}
              className="h-4 w-4 accent-cyan-400"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Member Payment Instructions
          </label>
          <textarea
            rows={2}
            value={paymentInstructions}
            onChange={(e) => setPaymentInstructions(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-[#050B18] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>

        {/* Membership Plans Editor */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Membership Plans &amp; Pricing ({plans.length})
            </div>
            <button
              type="button"
              onClick={handleAddPlan}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Plan</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {plans.map((plan, idx) => (
              <div
                key={plan.id}
                className="rounded-xl border border-slate-800 bg-[#050B18] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={plan.name}
                    onChange={(e) => updatePlan(idx, { name: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-700 bg-[#0A1328] px-2.5 py-1.5 text-sm font-semibold text-white"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plan.active}
                      onChange={(e) => updatePlan(idx, { active: e.target.checked })}
                      className="accent-cyan-400"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() => removePlan(idx)}
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    aria-label="Delete plan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  value={plan.description}
                  onChange={(e) => updatePlan(idx, { description: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-2.5 py-1.5 text-xs text-slate-200"
                />

                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={plan.featureScope}
                    onChange={(e) =>
                      updatePlan(idx, { featureScope: e.target.value as PremiumFeatureSelection })
                    }
                    className="rounded-lg border border-slate-700 bg-[#0A1328] px-2 py-1.5 text-xs text-white"
                  >
                    <option value="deep-data">Deep Data</option>
                    <option value="data-view">Data View</option>
                    <option value="both">Both Features</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={plan.priceUsd}
                    onChange={(e) => updatePlan(idx, { priceUsd: Number(e.target.value) || 150 })}
                    placeholder="Price USD"
                    className="rounded-lg border border-slate-700 bg-[#0A1328] px-2 py-1.5 text-xs font-mono-tabular text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={plan.durationDays ?? ''}
                    onChange={(e) =>
                      updatePlan(idx, {
                        durationDays: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Days (blank=Life)"
                    className="rounded-lg border border-slate-700 bg-[#0A1328] px-2 py-1.5 text-xs font-mono-tabular text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{savingSettings ? 'Saving Payment Settings...' : 'Save Payment Settings & Plans'}</span>
          </button>
        </div>
      </form>

      {/* Manual Payment Requests Verification Queue */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Binance TRC20 Payment Requests ({payments.length})
            </h2>
            <p className="text-xs text-slate-400">
              Submitted TXIDs stay Pending until an Owner manually approves or rejects them.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  filterStatus === st
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-800 bg-[#050B18] text-slate-300 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-400">Loading payment requests...</div>
        ) : payments.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#050B18] p-6 text-center text-sm text-slate-400">
            No {filterStatus === 'all' ? '' : filterStatus} Binance TRC20 payment submissions found.
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((reqItem) => (
              <div
                key={reqItem.id}
                className="rounded-xl border border-slate-800 bg-[#050B18] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{reqItem.email}</span>
                      <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase text-cyan-300 border border-cyan-500/30">
                        {reqItem.featureRequested} · ${reqItem.amountUsd} USDT
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                          reqItem.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : reqItem.status === 'rejected'
                              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {reqItem.status === 'approved' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : reqItem.status === 'rejected' ? (
                          <XCircle className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {reqItem.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-slate-300">
                      <span className="break-all">TXID: {reqItem.txid}</span>
                      <button
                        type="button"
                        onClick={() => void copyText(reqItem.id, reqItem.txid)}
                        className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-cyan-300 hover:border-cyan-400 cursor-pointer"
                      >
                        {copiedTxid === reqItem.id ? (
                          <>
                            <Check className="h-3 w-3" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy TXID
                          </>
                        )}
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Submitted {new Date(reqItem.createdAt).toLocaleString()} · Wallet:{' '}
                      <span className="font-mono-tabular">{reqItem.walletAddressUsed}</span>
                      {reqItem.memberNote ? ` · Note: "${reqItem.memberNote}"` : ''}
                    </div>
                    {reqItem.reviewedBy && (
                      <div className="text-[11px] text-slate-400">
                        Reviewed by <span className="text-slate-200">{reqItem.reviewedBy}</span> on{' '}
                        {reqItem.reviewedAt ? new Date(reqItem.reviewedAt).toLocaleString() : ''}
                        {reqItem.rejectionReason ? ` · Reason: ${reqItem.rejectionReason}` : ''}
                      </div>
                    )}
                  </div>
                </div>

                {reqItem.status === 'pending' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 pt-2 border-t border-slate-800/80">
                    <select
                      value={durationOverrides[reqItem.id] || 'plan'}
                      onChange={(e) =>
                        setDurationOverrides((prev) => ({ ...prev, [reqItem.id]: e.target.value }))
                      }
                      className="lg:col-span-3 rounded-lg border border-slate-700 bg-[#0A1328] px-2.5 py-2 text-xs text-white"
                    >
                      <option value="plan">Use Plan Default Duration</option>
                      <option value="7">Grant 7 Days</option>
                      <option value="30">Grant 30 Days</option>
                      <option value="90">Grant 90 Days</option>
                      <option value="365">Grant 365 Days</option>
                      <option value="lifetime">Grant Lifetime</option>
                    </select>

                    <input
                      type="text"
                      value={rejectionReasons[reqItem.id] || ''}
                      onChange={(e) =>
                        setRejectionReasons((prev) => ({ ...prev, [reqItem.id]: e.target.value }))
                      }
                      placeholder="Rejection reason (if rejecting)..."
                      className="lg:col-span-5 rounded-lg border border-slate-700 bg-[#0A1328] px-3 py-2 text-xs text-white placeholder:text-slate-500"
                    />

                    <button
                      type="button"
                      disabled={reviewingId === reqItem.id}
                      onClick={() => void handleReviewPayment(reqItem, 'approve')}
                      className="lg:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve &amp; Unlock
                    </button>

                    <button
                      type="button"
                      disabled={reviewingId === reqItem.id}
                      onClick={() => void handleReviewPayment(reqItem, 'reject')}
                      className="lg:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
