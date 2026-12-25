import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { getStoredSessionId } from '../../lib/sessionAuth';
import type { ActiveSessionSummary, OwnerAuditEntry } from '../../types/ownerPanel';

interface SecurityPermissionsModuleProps {
  user: User;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

export function SecurityPermissionsModule({
  user,
  onNotify,
  onError,
}: SecurityPermissionsModuleProps) {
  const [fixedOwners, setFixedOwners] = useState<string[]>([]);
  const [sessions, setSessions] = useState<ActiveSessionSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<OwnerAuditEntry[]>([]);
  const [auditQuery, setAuditQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [revokingEmail, setRevokingEmail] = useState<string | null>(null);

  const getHeaders = useCallback(async () => {
    const token = await user.getIdToken();
    const sid = getStoredSessionId(user.uid);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    if (sid) headers['X-Session-Id'] = sid;
    return headers;
  }, [user]);

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getHeaders();
      const [secResp, logsResp] = await Promise.all([
        fetch('/api/owner/security', { headers }),
        fetch(
          `/api/owner/audit-logs?limit=150${auditQuery.trim() ? `&q=${encodeURIComponent(auditQuery.trim())}` : ''}`,
          { headers },
        ),
      ]);
      const secJson = (await secResp.json().catch(() => ({}))) as {
        ok?: boolean;
        fixedOwners?: string[];
        sessions?: ActiveSessionSummary[];
        error?: string;
      };
      if (!secResp.ok || !secJson.ok) {
        throw new Error(secJson.error || 'Failed to load security telemetry.');
      }
      setFixedOwners(Array.isArray(secJson.fixedOwners) ? secJson.fixedOwners : []);
      setSessions(Array.isArray(secJson.sessions) ? secJson.sessions : []);

      const logsJson = (await logsResp.json().catch(() => ({}))) as {
        ok?: boolean;
        logs?: OwnerAuditEntry[];
      };
      if (logsResp.ok && logsJson.ok) {
        setAuditLogs(Array.isArray(logsJson.logs) ? logsJson.logs : []);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to fetch Owner security state.');
    } finally {
      setLoading(false);
    }
  }, [getHeaders, auditQuery, onError]);

  useEffect(() => {
    void loadSecurity();
  }, [loadSecurity]);

  const handleForceRevoke = async (email: string) => {
    setRevokingEmail(email);
    try {
      const headers = await getHeaders();
      const resp = await fetch('/api/owner/security/revoke-session', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        revoked?: boolean;
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        throw new Error(json.error || 'Failed to revoke session.');
      }
      onNotify(`Session invalidated for ${email}.`);
      await loadSecurity();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to revoke session.');
    } finally {
      setRevokingEmail(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-amber-300" />
            Access Permissions, Security &amp; Audit Logs
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Verify fixed Owner identity rules, manage single-device login sessions, and inspect immutable Owner Panel audit records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadSecurity()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0A1328] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-cyan-300' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Fixed Dual-Owner Enforcement Card */}
      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-100">
          <Lock className="h-4 w-4 text-amber-300" />
          <span>Fixed Dual-Owner Identity Verification</span>
        </div>
        <p className="text-xs sm:text-sm text-amber-100/85 leading-relaxed">
          Full unrestricted Owner authority is permanently hard-pinned on the backend, Firestore Security Rules, and UI strictly to these two verified Gmail accounts. Self-promotion via API or database documents is blocked:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {(fixedOwners.length > 0
            ? fixedOwners
            : ['niqashrose@gmail.com', 'niqashrose12@gmail.com']
          ).map((ownerEmail) => (
            <div
              key={ownerEmail}
              className="rounded-xl border border-amber-400/40 bg-[#081022]/90 px-4 py-3 flex items-center justify-between gap-2"
            >
              <span className="font-mono-tabular text-sm font-semibold text-white">
                {ownerEmail}
              </span>
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 border border-amber-400/35">
                Equal Owner
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Active & Recent Sessions */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Smartphone className="h-4 w-4 text-cyan-400" />
          <span>Single-Device Login Sessions ({sessions.length})</span>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#050B18] p-5 text-sm text-slate-400">
            No recorded login sessions yet.
          </div>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {sessions.map((s) => (
              <div
                key={`${s.emailLower}:${s.createdAt}`}
                className="rounded-xl border border-slate-800 bg-[#050B18] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{s.email}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        s.role === 'owner'
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'bg-cyan-500/15 text-cyan-300'
                      }`}
                    >
                      {s.role}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        s.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Device: {s.deviceLabel || 'Web Browser'} · Last active{' '}
                    {new Date(s.lastSeenAt).toLocaleString()}
                  </div>
                </div>

                {s.status === 'active' && s.email.toLowerCase() !== (user.email || '').toLowerCase() && (
                  <button
                    type="button"
                    disabled={revokingEmail === s.email}
                    onClick={() => void handleForceRevoke(s.email)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{revokingEmail === s.email ? 'Revoking...' : 'Force Sign Out'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Backend Audit Log Stream */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Activity className="h-4 w-4 text-cyan-400" />
            <span>Owner Operations Audit Log ({auditLogs.length})</span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={auditQuery}
              onChange={(e) => setAuditQuery(e.target.value)}
              placeholder="Filter logs by Gmail or action..."
              className="w-full rounded-lg border border-slate-700 bg-[#050B18] pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {auditLogs.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#050B18] p-5 text-xs text-slate-400">
            No Owner actions logged matching filter.
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <span className="font-mono-tabular font-bold text-cyan-300">{log.action}</span>{' '}
                  <span className="text-white font-semibold">{log.target}</span>{' '}
                  <span className="text-slate-400">— {log.details}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {log.actorEmail} · {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
