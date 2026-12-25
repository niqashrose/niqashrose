import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  Send,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { dataPlatformApiUrl } from '../data-platform/apiClient';
import { getStoredSessionId } from '../lib/sessionAuth';
import type { DataViewAccessStatus } from '../types/dataView';
import type {
  MemberPremiumStatusResponse,
  MembershipPlan,
  PremiumFeatureKey,
  PremiumFeatureSelection,
} from '../types/ownerPanel';

interface PremiumAccessGateProps {
  feature: PremiumFeatureKey;
  user: User;
  access: DataViewAccessStatus | null;
  onRefreshAccess: () => void;
  onSignOut: () => Promise<void>;
  onBackToMainSite?: () => void;
  isDedicatedHost?: boolean;
}

export function PremiumAccessGate({
  feature,
  user,
  access,
  onRefreshAccess,
  onSignOut,
  onBackToMainSite,
  isDedicatedHost = false,
}: PremiumAccessGateProps) {
  const [statusData, setStatusData] = useState<MemberPremiumStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedFeature, setSelectedFeature] = useState<PremiumFeatureSelection>(feature);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [txid, setTxid] = useState('');
  const [memberNote, setMemberNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const featureTitle = feature === 'deep-data' ? 'Deep Data (Bookmap Heatmap)' : 'Data View Terminal';

  const getHeaders = useCallback(async () => {
    const token = await user.getIdToken();
    const sid = getStoredSessionId(user.uid);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (sid) headers['X-Session-Id'] = sid;
    return headers;
  }, [user]);

  const loadPremiumStatus = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const headers = await getHeaders();
      const resp = await fetch(dataPlatformApiUrl('/api/member/premium-status'), { headers });
      const json = (await resp.json().catch(() => ({}))) as Partial<MemberPremiumStatusResponse> & {
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || `Unable to load membership status (HTTP ${resp.status}).`);
      }
      const typed = json as MemberPremiumStatusResponse;
      setStatusData(typed);

      const matchingPlan =
        typed.plans.find((p) => p.featureScope === feature) ||
        typed.plans.find((p) => p.featureScope === 'both') ||
        typed.plans[0];
      if (matchingPlan) {
        setSelectedPlanId((prev) => prev || matchingPlan.id);
        setSelectedFeature((prev) => prev || matchingPlan.featureScope);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load payment instructions.');
    } finally {
      setLoading(false);
    }
  }, [feature, getHeaders]);

  useEffect(() => {
    void loadPremiumStatus();
  }, [loadPremiumStatus]);

  const handleCopyWallet = async () => {
    const wallet = statusData?.trc20WalletAddress?.trim();
    if (!wallet) return;
    try {
      await navigator.clipboard.writeText(wallet);
      setCopiedWallet(true);
      window.setTimeout(() => setCopiedWallet(false), 2200);
    } catch {
      setSubmitError('Clipboard permission blocked. Please copy the TRC20 address manually.');
    }
  };

  const handleSelectPlan = (plan: MembershipPlan) => {
    setSelectedPlanId(plan.id);
    setSelectedFeature(plan.featureScope);
    setSubmitError(null);
    setSubmitMessage(null);
  };

  const handleSubmitTxid = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitMessage(null);
    const cleaned = txid.trim();
    if (cleaned.length < 16) {
      setSubmitError('Please enter your valid Binance TRC20 Transaction ID (TXID / Hash).');
      return;
    }

    setSubmitting(true);
    try {
      const headers = await getHeaders();
      const resp = await fetch(dataPlatformApiUrl('/api/member/payment-requests'), {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          featureRequested: selectedFeature,
          planId: selectedPlanId || undefined,
          txid: cleaned,
          memberNote: memberNote.trim(),
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || 'Unable to submit TXID verification request.');
      }
      setTxid('');
      setMemberNote('');
      setSubmitMessage(
        json.message ||
          'TXID submitted. Access stays locked until manually verified and approved by an Owner.',
      );
      await loadPremiumStatus();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit TXID.');
    } finally {
      setSubmitting(false);
    }
  };

  const isAccountSuspended =
    access?.reason === 'member_suspended' || statusData?.memberStatus === 'locked';
  const isAdminOnlyOrDisabled = access?.reason === 'disabled' || access?.reason === 'admin_only';
  const activePlan =
    statusData?.plans.find((p) => p.id === selectedPlanId) ||
    statusData?.plans.find((p) => p.featureScope === selectedFeature) ||
    null;
  const displayPriceUsd = activePlan?.priceUsd ?? statusData?.premiumPriceUsd ?? access?.premiumPriceUsd ?? 150;
  const trc20Wallet = statusData?.trc20WalletAddress?.trim() || '';

  return (
    <div className="w-full max-w-4xl rounded-2xl border border-cyan-500/30 bg-[#050D1E] p-5 sm:p-8 shadow-2xl space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/10 text-amber-300">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-widest text-cyan-400">
              Trade With Rose · Premium Institutional Access
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              {isAccountSuspended
                ? 'Member Account Locked'
                : isAdminOnlyOrDisabled
                  ? access?.reason === 'disabled'
                    ? `${featureTitle} Temporarily Paused`
                    : 'Owner Access Only'
                  : `Unlock ${featureTitle}`}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Signed in as <span className="text-white font-medium">{user.email}</span>
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 shrink-0 self-start sm:self-center">
          <span className="text-xs text-cyan-200 uppercase tracking-wider">Access Fee</span>
          <span className="font-mono-tabular text-lg font-bold text-white">
            ${displayPriceUsd} <span className="text-xs font-normal text-cyan-300">USDT</span>
          </span>
        </div>
      </div>

      {/* Status Notices */}
      {isAccountSuspended ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-3 text-rose-100">
          <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-sm space-y-1">
            <div className="font-semibold">This member account is locked by an Owner.</div>
            <p className="text-rose-200/80 text-xs">
              Premium terminals and playback remain suspended until an authorized Owner reactivates your Gmail account.
            </p>
          </div>
        </div>
      ) : isAdminOnlyOrDisabled ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-amber-100">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            {access?.reason === 'disabled'
              ? 'This terminal is temporarily paused by the platform Owner.'
              : 'Access mode is currently restricted to Owner accounts only.'}
          </div>
        </div>
      ) : null}

      {/* Dual Feature Entitlement Status */}
      {statusData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            className={`rounded-xl border p-3.5 flex items-center justify-between ${
              statusData.deepDataAllowed
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-slate-800 bg-[#081228]'
            }`}
          >
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">Deep Data</div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {statusData.deepDataAllowed ? 'Unlocked & Active' : 'Locked ($150 Premium)'}
              </div>
              {statusData.deepDataExpiresAt && statusData.deepDataAllowed && (
                <div className="text-[11px] text-emerald-300 mt-0.5">
                  Expires {new Date(statusData.deepDataExpiresAt).toLocaleDateString()}
                </div>
              )}
            </div>
            {statusData.deepDataAllowed ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
            ) : (
              <Lock className="h-4 w-4 text-slate-500 shrink-0" />
            )}
          </div>

          <div
            className={`rounded-xl border p-3.5 flex items-center justify-between ${
              statusData.dataViewAllowed
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-slate-800 bg-[#081228]'
            }`}
          >
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400">Data View</div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {statusData.dataViewAllowed ? 'Unlocked & Active' : 'Locked ($150 Premium)'}
              </div>
              {statusData.dataViewExpiresAt && statusData.dataViewAllowed && (
                <div className="text-[11px] text-emerald-300 mt-0.5">
                  Expires {new Date(statusData.dataViewExpiresAt).toLocaleDateString()}
                </div>
              )}
            </div>
            {statusData.dataViewAllowed ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
            ) : (
              <Lock className="h-4 w-4 text-slate-500 shrink-0" />
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-slate-800 bg-[#081228] p-5 text-sm text-slate-300">
          Loading Binance USDT (TRC20) payment instructions and verification status...
        </div>
      )}

      {loadError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {loadError}
        </div>
      )}

      {/* Binance TRC20 Payment Checkout */}
      {!loading && statusData && !isAccountSuspended && !isAdminOnlyOrDisabled && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Plan + Binance TRC20 Wallet Address */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-xl border border-slate-800 bg-[#081228] p-4 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                1. Choose Feature Access
              </div>
              {statusData.plans.length > 0 ? (
                <div className="space-y-2">
                  {statusData.plans.map((plan) => {
                    const active = selectedPlanId === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => handleSelectPlan(plan)}
                        className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/15 shadow-sm'
                            : 'border-slate-800 bg-[#050C1C] hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white">{plan.name}</span>
                          <span className="font-mono-tabular text-sm font-bold text-cyan-300">
                            ${plan.priceUsd} USDT
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{plan.description}</p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'deep-data', label: 'Deep Data' },
                      { id: 'data-view', label: 'Data View' },
                      { id: 'both', label: 'Both' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedFeature(item.id)}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                        selectedFeature === item.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-slate-800 bg-[#050C1C] text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-[#0A1328] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <Wallet className="h-4 w-4" />
                  <span>2. Binance USDT (TRC20) Address</span>
                </div>
                <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-mono-tabular text-amber-200 border border-amber-400/30">
                  TRC20 ONLY
                </span>
              </div>

              {trc20Wallet ? (
                <div className="space-y-2.5">
                  <div className="rounded-lg border border-slate-700/80 bg-[#030916] px-3 py-2.5 flex items-center justify-between gap-2">
                    <code className="text-xs sm:text-sm font-mono-tabular text-emerald-300 break-all select-all">
                      {trc20Wallet}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyWallet}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      {copiedWallet ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {statusData.paymentInstructions}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100 leading-relaxed">
                  The platform Owner has not configured a Binance USDT (TRC20) wallet address yet. Please contact support or wait for the Owner to publish the payment address in the Owner Panel.
                </div>
              )}
            </div>
          </div>

          {/* Right: Submit TXID for Manual Owner Approval */}
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleSubmitTxid}
              className="rounded-xl border border-slate-800 bg-[#081228] p-4 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                <KeyRound className="h-4 w-4" />
                <span>3. Submit Transaction ID (TXID)</span>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#050C1C] px-3 py-2 text-[11px] text-slate-300 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Manual verification security: submitting a TXID creates a{' '}
                  <strong className="text-white">Pending</strong> verification request. Deep Data
                  and Data View stay locked until an authorized Owner manually verifies the on-chain
                  transfer.
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Binance TRC20 Transaction ID (TXID / Hash)
                </label>
                <input
                  type="text"
                  value={txid}
                  onChange={(e) => setTxid(e.target.value)}
                  placeholder="Enter full TRC20 TXID (min 16 characters)"
                  disabled={!trc20Wallet || submitting}
                  className="w-full rounded-lg border border-slate-700 bg-[#040A18] px-3 py-2.5 text-sm font-mono-tabular text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Optional Note (Telegram / Sender Info)
                </label>
                <input
                  type="text"
                  value={memberNote}
                  onChange={(e) => setMemberNote(e.target.value)}
                  placeholder="Optional reference for Owner verification"
                  disabled={!trc20Wallet || submitting}
                  className="w-full rounded-lg border border-slate-700 bg-[#040A18] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
                />
              </div>

              {submitError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {submitError}
                </div>
              )}

              {submitMessage && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                  {submitMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={!trc20Wallet || submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Submitting TXID...' : 'Submit TXID for Manual Approval'}</span>
              </button>
            </form>

            {/* Member's Submitted Payment Requests */}
            <div className="rounded-xl border border-slate-800 bg-[#081228] p-4 space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Your Payment Verification History
              </div>
              {statusData.paymentRequests.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No TXID payment requests submitted from {user.email} yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {statusData.paymentRequests.map((reqItem) => (
                    <div
                      key={reqItem.id}
                      className="rounded-lg border border-slate-800 bg-[#050C1C] p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">
                          {reqItem.featureRequested.toUpperCase()} · ${reqItem.amountUsd} USDT
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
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
                          <span className="capitalize">{reqItem.status}</span>
                        </span>
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400 truncate">
                        TXID: {reqItem.txid}
                      </div>
                      {reqItem.rejectionReason && (
                        <div className="text-[11px] text-rose-300">
                          Reason: {reqItem.rejectionReason}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onRefreshAccess();
              void loadPremiumStatus();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs sm:text-sm font-medium text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Re-check Access Status</span>
          </button>

          {!isDedicatedHost && onBackToMainSite && (
            <button
              type="button"
              onClick={onBackToMainSite}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Main Website</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs sm:text-sm font-medium text-rose-200 hover:bg-rose-500/25 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
