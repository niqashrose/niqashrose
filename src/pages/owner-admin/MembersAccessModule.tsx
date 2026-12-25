import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  History,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { getStoredSessionId } from '../../lib/sessionAuth';
import type {
  EntitlementHistoryEntry,
  MemberAccountStatus,
  MemberDirectoryRecord,
  PaymentRequestRecord,
  PremiumFeatureSelection,
} from '../../types/ownerPanel';

interface MembersAccessModuleProps {
  user: User;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  onStatsRefresh?: () => void;
}

type DurationPreset = '7' | '30' | '90' | '365' | 'lifetime' | 'custom';

export function MembersAccessModule({
  user,
  onNotify,
  onError,
  onStatsRefresh,
}: MembersAccessModuleProps) {
  const [members, setMembers] = useState<MemberDirectoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MemberAccountStatus>('all');

  // Add Member form
  const [newEmail, setNewEmail] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  // Selected member details & entitlement editor
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [memberHistory, setMemberHistory] = useState<EntitlementHistoryEntry[]>([]);
  const [memberPayments, setMemberPayments] = useState<PaymentRequestRecord[]>([]);

  const [durationPreset, setDurationPreset] = useState<DurationPreset>('30');
  const [customExpiresAt, setCustomExpiresAt] = useState('');
  const [entitlementNote, setEntitlementNote] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const getHeaders = useCallback(async () => {
    const token = await user.getIdToken();
    const sid = getStoredSessionId(user.uid);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    if (sid) headers['X-Session-Id'] = sid;
    return headers;
  }, [user]);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getHeaders();
      const qs = new URLSearchParams();
      if (searchQuery.trim()) qs.set('q', searchQuery.trim());
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      const resp = await fetch(`/api/owner/members?${qs.toString()}`, { headers });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        members?: MemberDirectoryRecord[];
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || 'Failed to load members.');
      }
      const list = Array.isArray(json.members) ? json.members : [];
      setMembers(list);
      if (list.length > 0 && (!selectedEmail || !list.some((m) => m.email === selectedEmail))) {
        setSelectedEmail(list[0].email);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to fetch member directory.');
    } finally {
      setLoading(false);
    }
  }, [getHeaders, searchQuery, statusFilter, selectedEmail, onError]);

  const loadMemberDetail = useCallback(
    async (email: string) => {
      setDetailLoading(true);
      try {
        const headers = await getHeaders();
        const resp = await fetch(`/api/owner/members/${encodeURIComponent(email)}`, { headers });
        const json = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          member?: MemberDirectoryRecord;
          history?: EntitlementHistoryEntry[];
          paymentRequests?: PaymentRequestRecord[];
          error?: string;
        };
        if (!resp.ok || !json.ok) {
          throw new Error(json.error || 'Unable to load member history.');
        }
        setMemberHistory(Array.isArray(json.history) ? json.history : []);
        setMemberPayments(Array.isArray(json.paymentRequests) ? json.paymentRequests : []);
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Unable to load member access history.');
      } finally {
        setDetailLoading(false);
      }
    },
    [getHeaders, onError],
  );

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    if (selectedEmail) {
      void loadMemberDetail(selectedEmail);
    } else {
      setMemberHistory([]);
      setMemberPayments([]);
    }
  }, [selectedEmail, loadMemberDetail]);

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      onError('Enter a valid member Gmail address.');
      return;
    }
    setAddingMember(true);
    try {
      const headers = await getHeaders();
      const resp = await fetch('/api/owner/members', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleaned,
          displayName: newDisplayName.trim(),
          notes: newNotes.trim(),
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        member?: MemberDirectoryRecord;
        error?: string;
      };
      if (!resp.ok || !json.ok || !json.member) {
        throw new Error(json.error || 'Failed to register member.');
      }
      setNewEmail('');
      setNewDisplayName('');
      setNewNotes('');
      setSelectedEmail(json.member.email);
      onNotify(`Member ${json.member.email} added (Deep Data & Data View locked by default at $150).`);
      await loadMembers();
      onStatsRefresh?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to register member.');
    } finally {
      setAddingMember(false);
    }
  };

  const applyEntitlement = async (
    targetEmail: string,
    feature: PremiumFeatureSelection,
    action: 'unlock' | 'lock' | 'revoke',
  ) => {
    const key = `${feature}:${action}`;
    setBusyAction(key);
    try {
      const headers = await getHeaders();
      const payload: Record<string, unknown> = {
        email: targetEmail,
        feature,
        action,
        note: entitlementNote.trim() || undefined,
      };
      if (action === 'unlock') {
        if (durationPreset === 'lifetime') {
          payload.lifetime = true;
        } else if (durationPreset === 'custom') {
          if (!customExpiresAt) {
            throw new Error('Select a custom expiration date and time first.');
          }
          payload.customExpiresAt = new Date(customExpiresAt).toISOString();
        } else {
          payload.durationDays = Number(durationPreset);
        }
      }

      const resp = await fetch('/api/owner/members/entitlement', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        member?: MemberDirectoryRecord;
        history?: EntitlementHistoryEntry[];
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || 'Failed to update feature entitlement.');
      }
      setEntitlementNote('');
      onNotify(
        `${action === 'unlock' ? 'Unlocked' : action === 'lock' ? 'Locked' : 'Revoked'} ${feature} for ${targetEmail}.`,
      );
      await loadMembers();
      await loadMemberDetail(targetEmail);
      onStatsRefresh?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update entitlement.');
    } finally {
      setBusyAction(null);
    }
  };

  const toggleAccountStatus = async (member: MemberDirectoryRecord) => {
    const nextStatus: MemberAccountStatus = member.status === 'locked' ? 'active' : 'locked';
    setBusyAction(`status:${member.email}`);
    try {
      const headers = await getHeaders();
      const resp = await fetch(`/api/owner/members/${encodeURIComponent(member.email)}/status`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || 'Failed to update member status.');
      }
      onNotify(
        nextStatus === 'locked'
          ? `Member ${member.email} locked and any active session signed out.`
          : `Member ${member.email} reactivated.`,
      );
      await loadMembers();
      await loadMemberDetail(member.email);
      onStatsRefresh?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update member status.');
    } finally {
      setBusyAction(null);
    }
  };

  const selectedMember = members.find((m) => m.email === selectedEmail) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <Users className="h-6 w-6 text-cyan-400" />
            Members &amp; Manual Unlock Control
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Search members by Gmail, manually unlock or lock Deep Data and Data View independently or together, set expiry durations, and inspect access history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadMembers()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0A1328] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-cyan-300' : ''}`} />
          <span>Refresh Directory</span>
        </button>
      </div>

      {/* Add / Pre-Register Gmail Member */}
      <form
        onSubmit={handleAddMember}
        className="rounded-2xl border border-slate-800 bg-[#0A1328] p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <UserPlus className="h-4 w-4" />
          <span>Find or Pre-Register Member by Gmail</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="member@gmail.com"
            className="md:col-span-4 rounded-xl border border-slate-700 bg-[#050B18] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <input
            type="text"
            value={newDisplayName}
            onChange={(e) => setNewDisplayName(e.target.value)}
            placeholder="Display Name (optional)"
            className="md:col-span-3 rounded-xl border border-slate-700 bg-[#050B18] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Internal note (optional)"
            className="md:col-span-3 rounded-xl border border-slate-700 bg-[#050B18] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingMember}
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{addingMember ? 'Adding...' : 'Add Gmail'}</span>
          </button>
        </div>
      </form>

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search members by Gmail or name..."
            className="w-full rounded-xl border border-slate-800 bg-[#0A1328] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'active', 'locked'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                statusFilter === tab
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-slate-800 bg-[#0A1328] text-slate-300 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Directory + Manual Unlock Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Member List */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-800 bg-[#0A1328] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
            <span>Registered Members ({members.length})</span>
            <span>Click to manage</span>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-400">Loading members...</div>
          ) : members.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#050B18] p-6 text-center text-sm text-slate-400">
              No members matched this search. Real members are added automatically when they sign in with Google or when pre-registered above.
            </div>
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {members.map((m) => {
                const isSelected = m.email === selectedEmail;
                return (
                  <button
                    key={m.email}
                    type="button"
                    onClick={() => setSelectedEmail(m.email)}
                    className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/15'
                        : 'border-slate-800 bg-[#050B18] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{m.email}</div>
                        <div className="text-xs text-slate-400 truncate">
                          {m.displayName || 'Google Member'} · Last seen{' '}
                          {new Date(m.lastLoginAt).toLocaleDateString()}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          m.role === 'owner'
                            ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                            : m.status === 'locked'
                              ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {m.role === 'owner' ? 'Fixed Owner' : m.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                          m.deepDataActive
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {m.deepDataActive ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        Deep Data
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                          m.dataViewActive
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {m.dataViewActive ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        Data View
                      </span>
                      {m.pendingPaymentsCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-amber-200">
                          <Clock className="h-3 w-3" />
                          {m.pendingPaymentsCount} Pending TXID
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Manual Entitlement & Access History Detail */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-5">
          {!selectedMember ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Select a member on the left to manage Deep Data, Data View, expiry duration, or account lock status.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-bold text-white break-all">
                      {selectedMember.email}
                    </h2>
                    {selectedMember.role === 'owner' && (
                      <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-200">
                        Unrestricted Owner
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Created {new Date(selectedMember.createdAt).toLocaleString()} · Approved Payments:{' '}
                    {selectedMember.approvedPaymentsCount}
                  </p>
                </div>

                {selectedMember.role !== 'owner' && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void toggleAccountStatus(selectedMember)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                      selectedMember.status === 'locked'
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                        : 'border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                    }`}
                  >
                    {selectedMember.status === 'locked' ? (
                      <>
                        <UserCheck className="h-4 w-4" />
                        <span>Activate Member</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-4 w-4" />
                        <span>Lock Account &amp; Kick</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Current Deep Data / Data View Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`rounded-xl border p-4 space-y-1 ${
                    selectedMember.deepDataActive
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-slate-800 bg-[#050B18]'
                  }`}
                >
                  <div className="text-xs uppercase tracking-wider text-slate-400">Deep Data Access</div>
                  <div className="text-base font-bold text-white flex items-center gap-2">
                    {selectedMember.deepDataActive ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span>Unlocked</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4 text-slate-500" />
                        <span>Locked</span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-slate-300">
                    {selectedMember.role === 'owner'
                      ? 'Always unlocked (Fixed Owner)'
                      : selectedMember.entitlements.deepDataExpiresAt
                        ? `Expires: ${new Date(selectedMember.entitlements.deepDataExpiresAt).toLocaleString()}`
                        : selectedMember.deepDataActive
                          ? 'Duration: Lifetime'
                          : 'Default $150 gate'}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-4 space-y-1 ${
                    selectedMember.dataViewActive
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-slate-800 bg-[#050B18]'
                  }`}
                >
                  <div className="text-xs uppercase tracking-wider text-slate-400">Data View Access</div>
                  <div className="text-base font-bold text-white flex items-center gap-2">
                    {selectedMember.dataViewActive ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span>Unlocked</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4 text-slate-500" />
                        <span>Locked</span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-slate-300">
                    {selectedMember.role === 'owner'
                      ? 'Always unlocked (Fixed Owner)'
                      : selectedMember.entitlements.dataViewExpiresAt
                        ? `Expires: ${new Date(selectedMember.entitlements.dataViewExpiresAt).toLocaleString()}`
                        : selectedMember.dataViewActive
                          ? 'Duration: Lifetime'
                          : 'Default $150 gate'}
                  </div>
                </div>
              </div>

              {/* Manual Unlock / Lock Controls */}
              {selectedMember.role !== 'owner' && (
                <div className="rounded-xl border border-slate-800 bg-[#050B18] p-4 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    <KeyRound className="h-4 w-4" />
                    <span>Manual Unlock &amp; Expiry Controls</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Access Duration / Expiry
                      </label>
                      <select
                        value={durationPreset}
                        onChange={(e) => setDurationPreset(e.target.value as DurationPreset)}
                        className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="7">7 Days</option>
                        <option value="30">30 Days (1 Month)</option>
                        <option value="90">90 Days (3 Months)</option>
                        <option value="365">365 Days (1 Year)</option>
                        <option value="lifetime">Lifetime (No Expiry)</option>
                        <option value="custom">Custom Expiry Date</option>
                      </select>
                    </div>

                    {durationPreset === 'custom' ? (
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Custom Expiry Date &amp; Time
                        </label>
                        <input
                          type="datetime-local"
                          value={customExpiresAt}
                          onChange={(e) => setCustomExpiresAt(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Audit Log Note (optional)
                        </label>
                        <input
                          type="text"
                          value={entitlementNote}
                          onChange={(e) => setEntitlementNote(e.target.value)}
                          placeholder="Reason / verified Binance order ref..."
                          className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {durationPreset === 'custom' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Audit Log Note (optional)
                      </label>
                      <input
                        type="text"
                        value={entitlementNote}
                        onChange={(e) => setEntitlementNote(e.target.value)}
                        placeholder="Reason / verified Binance order ref..."
                        className="w-full rounded-lg border border-slate-700 bg-[#0A1328] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void applyEntitlement(selectedMember.email, 'deep-data', 'unlock')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Unlock Deep Data
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void applyEntitlement(selectedMember.email, 'data-view', 'unlock')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-2 text-xs font-bold text-white hover:bg-cyan-500 disabled:opacity-50 cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Unlock Data View
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void applyEntitlement(selectedMember.email, 'both', 'unlock')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Unlock Both
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void applyEntitlement(selectedMember.email, 'deep-data', 'lock')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Lock Deep Data
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void applyEntitlement(selectedMember.email, 'data-view', 'lock')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Lock Data View
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void applyEntitlement(selectedMember.email, 'both', 'revoke')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/60 bg-rose-600/25 px-3 py-2 text-xs font-bold text-rose-100 hover:bg-rose-600/40 disabled:opacity-50 cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Revoke All Access
                    </button>
                  </div>
                </div>
              )}

              {/* Member Access & Payment History */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <History className="h-4 w-4 text-cyan-400" />
                  <span>Access History &amp; Payment Trail ({memberHistory.length})</span>
                </div>

                {detailLoading ? (
                  <div className="text-xs text-slate-400 py-4">Loading member history...</div>
                ) : memberHistory.length === 0 && memberPayments.length === 0 ? (
                  <div className="rounded-xl border border-slate-800 bg-[#050B18] p-4 text-xs text-slate-400">
                    No manual access changes or payment submissions recorded for this member yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {memberHistory.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-semibold uppercase text-cyan-300">
                            {h.action.replace('_', ' ')}
                          </span>{' '}
                          <span className="text-white font-medium">({h.feature})</span>
                          {h.note && <span className="text-slate-400"> — {h.note}</span>}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          by {h.actorEmail} · {new Date(h.createdAt).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
