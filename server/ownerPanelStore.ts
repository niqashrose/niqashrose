import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type {
  ActiveSessionSummary,
  EntitlementHistoryEntry,
  MemberAccountStatus,
  MemberDirectoryRecord,
  MemberEntitlementState,
  MembershipPlan,
  OwnerAuditEntry,
  OwnerOverviewStats,
  OwnerPaymentSettings,
  PaymentRequestRecord,
  PaymentRequestStatus,
  PremiumFeatureKey,
  PremiumFeatureSelection,
} from '../src/types/ownerPanel.ts';
import {
  DEFAULT_MEMBERSHIP_PLANS,
  DEFAULT_PREMIUM_PRICE_USD,
  FIXED_OWNER_EMAILS,
  applyManualEntitlementMutation,
  computeExpiryIso,
  createDefaultPaymentSettings,
  evaluateFeatureAccess,
  isAuthorizedOwnerEmail,
  isEntitlementActive,
  isValidGmailFormat,
  isValidPaymentTxid,
  isValidTrc20WalletAddress,
  normalizeGmail,
} from '../src/utils/ownerAccessRules.ts';
import { getMarketStorage } from './data-platform/storage/marketStorage.ts';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

function sanitizePlans(raw: unknown): MembershipPlan[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_MEMBERSHIP_PLANS.map((p) => ({ ...p }));
  }
  const clean: MembershipPlan[] = [];
  for (const item of raw.slice(0, 12)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<MembershipPlan>;
    const featureScope: PremiumFeatureSelection =
      rec.featureScope === 'deep-data' || rec.featureScope === 'data-view' || rec.featureScope === 'both'
        ? rec.featureScope
        : 'deep-data';
    const priceNum = Number(rec.priceUsd);
    const priceUsd =
      Number.isFinite(priceNum) && priceNum >= 1 && priceNum <= 100_000
        ? Math.round(priceNum * 100) / 100
        : DEFAULT_PREMIUM_PRICE_USD;
    const durationDays =
      rec.durationDays === null || rec.durationDays === undefined || Number(rec.durationDays) <= 0
        ? null
        : Math.min(3650, Math.max(1, Math.round(Number(rec.durationDays))));
    const id = String(rec.id || `plan_${clean.length + 1}`)
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64);
    const name = String(rec.name || 'Premium Access').trim().slice(0, 80);
    if (!id || !name) continue;
    clean.push({
      id,
      name,
      description: String(rec.description || '').trim().slice(0, 240),
      featureScope,
      priceUsd,
      durationDays,
      badge: rec.badge ? String(rec.badge).trim().slice(0, 40) : undefined,
      active: rec.active !== false,
    });
  }
  return clean.length > 0 ? clean : DEFAULT_MEMBERSHIP_PLANS.map((p) => ({ ...p }));
}

export class OwnerPanelStore {
  private db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS members (
        email_lower TEXT PRIMARY KEY,
        uid TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL,
        display_name TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        last_login_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_members_status ON members (status);

      CREATE TABLE IF NOT EXISTS member_entitlements (
        email_lower TEXT PRIMARY KEY,
        deep_data_unlocked INTEGER NOT NULL DEFAULT 0,
        deep_data_expires_at TEXT,
        data_view_unlocked INTEGER NOT NULL DEFAULT 0,
        data_view_expires_at TEXT,
        updated_by TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS entitlement_history (
        id TEXT PRIMARY KEY,
        email_lower TEXT NOT NULL,
        feature TEXT NOT NULL,
        action TEXT NOT NULL,
        expires_at TEXT,
        note TEXT NOT NULL DEFAULT '',
        actor_email TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_ent_history_email
        ON entitlement_history (email_lower, created_at DESC);

      CREATE TABLE IF NOT EXISTS payment_settings (
        id TEXT PRIMARY KEY,
        trc20_wallet_address TEXT NOT NULL DEFAULT '',
        network TEXT NOT NULL DEFAULT 'TRC20',
        asset TEXT NOT NULL DEFAULT 'USDT',
        default_price_usd REAL NOT NULL DEFAULT 150,
        deep_data_locked_by_default INTEGER NOT NULL DEFAULT 1,
        data_view_locked_by_default INTEGER NOT NULL DEFAULT 1,
        payment_instructions TEXT NOT NULL DEFAULT '',
        plans_json TEXT NOT NULL,
        updated_by TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS payment_requests (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL,
        email_lower TEXT NOT NULL,
        feature_requested TEXT NOT NULL,
        plan_id TEXT NOT NULL,
        amount_usd REAL NOT NULL,
        network TEXT NOT NULL DEFAULT 'TRC20',
        wallet_address_used TEXT NOT NULL,
        txid TEXT NOT NULL,
        member_note TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending',
        reviewed_by TEXT,
        reviewed_at TEXT,
        rejection_reason TEXT,
        granted_days INTEGER,
        created_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_requests_txid ON payment_requests (txid);
      CREATE INDEX IF NOT EXISTS idx_payment_requests_status
        ON payment_requests (status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_payment_requests_email
        ON payment_requests (email_lower, created_at DESC);

      CREATE TABLE IF NOT EXISTS owner_audit_logs (
        id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        target TEXT NOT NULL,
        details TEXT NOT NULL DEFAULT '',
        actor_uid TEXT NOT NULL,
        actor_email TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_owner_audit_ts
        ON owner_audit_logs (created_at DESC);
    `);

    const existingSettings = this.db
      .prepare(`SELECT id FROM payment_settings WHERE id = 'main'`)
      .get();
    if (!existingSettings) {
      const def = createDefaultPaymentSettings();
      this.db
        .prepare(
          `INSERT INTO payment_settings (
            id, trc20_wallet_address, network, asset, default_price_usd,
            deep_data_locked_by_default, data_view_locked_by_default,
            payment_instructions, plans_json, updated_by, updated_at
          ) VALUES ('main', ?, 'TRC20', 'USDT', ?, 1, 1, ?, ?, ?, ?)`,
        )
        .run(
          def.trc20WalletAddress,
          def.defaultPriceUsd,
          def.paymentInstructions,
          JSON.stringify(def.plans),
          def.updatedBy,
          new Date().toISOString(),
        );
    }
  }

  private runInTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      this.db.exec('COMMIT;');
      return result;
    } catch (err) {
      try {
        this.db.exec('ROLLBACK;');
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  recordAudit(params: {
    action: string;
    target: string;
    details: string;
    actorUid: string;
    actorEmail: string;
  }): OwnerAuditEntry {
    const entry: OwnerAuditEntry = {
      id: makeId('audit'),
      action: params.action.trim().slice(0, 120),
      target: params.target.trim().slice(0, 160),
      details: params.details.trim().slice(0, 500),
      actorUid: params.actorUid.trim().slice(0, 128),
      actorEmail: normalizeGmail(params.actorEmail).slice(0, 160),
      createdAt: new Date().toISOString(),
    };
    this.db
      .prepare(
        `INSERT INTO owner_audit_logs (id, action, target, details, actor_uid, actor_email, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        entry.id,
        entry.action,
        entry.target,
        entry.details,
        entry.actorUid,
        entry.actorEmail,
        entry.createdAt,
      );
    return entry;
  }

  listAuditLogs(limit = 120, search = ''): OwnerAuditEntry[] {
    const cleanLimit = Math.min(300, Math.max(1, limit));
    const q = search.trim().toLowerCase();
    const rows = q
      ? (this.db
          .prepare(
            `SELECT id, action, target, details, actor_uid, actor_email, created_at
             FROM owner_audit_logs
             WHERE lower(action) LIKE ? OR lower(target) LIKE ? OR lower(details) LIKE ? OR lower(actor_email) LIKE ?
             ORDER BY created_at DESC LIMIT ?`,
          )
          .all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, cleanLimit) as Array<{
          id: string;
          action: string;
          target: string;
          details: string;
          actor_uid: string;
          actor_email: string;
          created_at: string;
        }>)
      : (this.db
          .prepare(
            `SELECT id, action, target, details, actor_uid, actor_email, created_at
             FROM owner_audit_logs
             ORDER BY created_at DESC LIMIT ?`,
          )
          .all(cleanLimit) as Array<{
          id: string;
          action: string;
          target: string;
          details: string;
          actor_uid: string;
          actor_email: string;
          created_at: string;
        }>);

    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      target: r.target,
      details: r.details,
      actorUid: r.actor_uid,
      actorEmail: r.actor_email,
      createdAt: r.created_at,
    }));
  }

  upsertMemberOnLogin(params: {
    uid: string;
    email: string;
    displayName?: string;
  }): MemberDirectoryRecord {
    const emailLower = normalizeGmail(params.email);
    const nowIso = new Date().toISOString();
    const displayName = (params.displayName || '').trim().slice(0, 120);
    const existing = this.db
      .prepare(`SELECT email_lower FROM members WHERE email_lower = ?`)
      .get(emailLower);

    if (existing) {
      this.db
        .prepare(
          `UPDATE members
           SET uid = CASE WHEN ? != '' THEN ? ELSE uid END,
               email = ?,
               display_name = CASE WHEN ? != '' THEN ? ELSE display_name END,
               last_login_at = ?
           WHERE email_lower = ?`,
        )
        .run(
          params.uid,
          params.uid,
          params.email.trim(),
          displayName,
          displayName,
          nowIso,
          emailLower,
        );
    } else {
      this.db
        .prepare(
          `INSERT INTO members (email_lower, uid, email, display_name, status, notes, created_at, last_login_at)
           VALUES (?, ?, ?, ?, 'active', '', ?, ?)`,
        )
        .run(emailLower, params.uid || '', params.email.trim(), displayName, nowIso, nowIso);
    }

    return this.getMemberRecord(emailLower)!;
  }

  registerMemberByOwner(params: {
    email: string;
    displayName?: string;
    notes?: string;
    actorUid: string;
    actorEmail: string;
  }): MemberDirectoryRecord {
    const emailLower = normalizeGmail(params.email);
    if (!isValidGmailFormat(emailLower)) {
      throw new Error('Please enter a valid Gmail / email address.');
    }
    const nowIso = new Date().toISOString();
    const cleanName = (params.displayName || '').trim().slice(0, 120);
    const cleanNotes = (params.notes || '').trim().slice(0, 400);

    this.runInTransaction(() => {
      const existing = this.db
        .prepare(`SELECT email_lower FROM members WHERE email_lower = ?`)
        .get(emailLower);
      if (existing) {
        this.db
          .prepare(
            `UPDATE members
             SET display_name = CASE WHEN ? != '' THEN ? ELSE display_name END,
                 notes = CASE WHEN ? != '' THEN ? ELSE notes END
             WHERE email_lower = ?`,
          )
          .run(cleanName, cleanName, cleanNotes, cleanNotes, emailLower);
      } else {
        this.db
          .prepare(
            `INSERT INTO members (email_lower, uid, email, display_name, status, notes, created_at, last_login_at)
             VALUES (?, '', ?, ?, 'active', ?, ?, ?)`,
          )
          .run(emailLower, emailLower, cleanName, cleanNotes, nowIso, nowIso);
      }
      this.recordAudit({
        action: 'MEMBER_REGISTERED',
        target: emailLower,
        details: cleanName ? `Owner added member (${cleanName})` : 'Owner registered member Gmail',
        actorUid: params.actorUid,
        actorEmail: params.actorEmail,
      });
    });

    return this.getMemberRecord(emailLower)!;
  }

  getMemberEntitlement(emailLowerInput: string): MemberEntitlementState {
    const emailLower = normalizeGmail(emailLowerInput);
    const row = this.db
      .prepare(
        `SELECT email_lower, deep_data_unlocked, deep_data_expires_at,
                data_view_unlocked, data_view_expires_at, updated_by, updated_at
         FROM member_entitlements WHERE email_lower = ?`,
      )
      .get(emailLower) as
      | {
          email_lower: string;
          deep_data_unlocked: number;
          deep_data_expires_at: string | null;
          data_view_unlocked: number;
          data_view_expires_at: string | null;
          updated_by: string;
          updated_at: string;
        }
      | undefined;

    if (!row) {
      return {
        emailLower,
        deepDataUnlocked: false,
        deepDataExpiresAt: null,
        dataViewUnlocked: false,
        dataViewExpiresAt: null,
        updatedBy: 'system',
        updatedAt: new Date(0).toISOString(),
      };
    }

    return {
      emailLower: row.email_lower,
      deepDataUnlocked: Boolean(row.deep_data_unlocked),
      deepDataExpiresAt: row.deep_data_expires_at || null,
      dataViewUnlocked: Boolean(row.data_view_unlocked),
      dataViewExpiresAt: row.data_view_expires_at || null,
      updatedBy: row.updated_by,
      updatedAt: row.updated_at,
    };
  }

  getMemberRecord(emailInput: string): MemberDirectoryRecord | null {
    const emailLower = normalizeGmail(emailInput);
    const row = this.db
      .prepare(
        `SELECT email_lower, uid, email, display_name, status, notes, created_at, last_login_at
         FROM members WHERE email_lower = ?`,
      )
      .get(emailLower) as
      | {
          email_lower: string;
          uid: string;
          email: string;
          display_name: string;
          status: string;
          notes: string;
          created_at: string;
          last_login_at: string;
        }
      | undefined;

    if (!row) return null;
    const ent = this.getMemberEntitlement(emailLower);
    const payStats = this.db
      .prepare(
        `SELECT
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_cnt,
           SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_cnt
         FROM payment_requests WHERE email_lower = ?`,
      )
      .get(emailLower) as { pending_cnt: number | null; approved_cnt: number | null } | undefined;

    const isOwner = isAuthorizedOwnerEmail(row.email, true);
    const nowMs = Date.now();
    return {
      emailLower: row.email_lower,
      uid: row.uid,
      email: row.email,
      displayName: row.display_name,
      role: isOwner ? 'owner' : 'member',
      status: row.status === 'locked' && !isOwner ? 'locked' : 'active',
      notes: row.notes,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      entitlements: ent,
      deepDataActive: isOwner || isEntitlementActive(ent.deepDataUnlocked, ent.deepDataExpiresAt, nowMs),
      dataViewActive: isOwner || isEntitlementActive(ent.dataViewUnlocked, ent.dataViewExpiresAt, nowMs),
      pendingPaymentsCount: Number(payStats?.pending_cnt || 0),
      approvedPaymentsCount: Number(payStats?.approved_cnt || 0),
    };
  }

  listMembers(params: { search?: string; status?: 'all' | MemberAccountStatus } = {}): MemberDirectoryRecord[] {
    const q = (params.search || '').trim().toLowerCase();
    const statusFilter = params.status === 'active' || params.status === 'locked' ? params.status : 'all';

    const whereClauses: string[] = [];
    const args: Array<string> = [];
    if (q) {
      whereClauses.push(`(lower(email) LIKE ? OR lower(display_name) LIKE ?)`);
      args.push(`%${q}%`, `%${q}%`);
    }
    if (statusFilter !== 'all') {
      whereClauses.push(`status = ?`);
      args.push(statusFilter);
    }

    const sql = `SELECT email_lower FROM members ${
      whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : ''
    } ORDER BY last_login_at DESC LIMIT 300`;

    const rows = this.db.prepare(sql).all(...args) as Array<{ email_lower: string }>;
    return rows
      .map((r) => this.getMemberRecord(r.email_lower))
      .filter((m): m is MemberDirectoryRecord => m !== null);
  }

  getMemberHistory(emailInput: string, limit = 60): EntitlementHistoryEntry[] {
    const emailLower = normalizeGmail(emailInput);
    const rows = this.db
      .prepare(
        `SELECT id, email_lower, feature, action, expires_at, note, actor_email, created_at
         FROM entitlement_history
         WHERE email_lower = ?
         ORDER BY created_at DESC LIMIT ?`,
      )
      .all(emailLower, Math.min(200, Math.max(1, limit))) as Array<{
      id: string;
      email_lower: string;
      feature: EntitlementHistoryEntry['feature'];
      action: EntitlementHistoryEntry['action'];
      expires_at: string | null;
      note: string;
      actor_email: string;
      created_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      emailLower: r.email_lower,
      feature: r.feature,
      action: r.action,
      expiresAt: r.expires_at || null,
      note: r.note,
      actorEmail: r.actor_email,
      createdAt: r.created_at,
    }));
  }

  getPaymentSettings(): OwnerPaymentSettings {
    const row = this.db
      .prepare(
        `SELECT trc20_wallet_address, network, asset, default_price_usd,
                deep_data_locked_by_default, data_view_locked_by_default,
                payment_instructions, plans_json, updated_by, updated_at
         FROM payment_settings WHERE id = 'main'`,
      )
      .get() as
      | {
          trc20_wallet_address: string;
          network: string;
          asset: string;
          default_price_usd: number;
          deep_data_locked_by_default: number;
          data_view_locked_by_default: number;
          payment_instructions: string;
          plans_json: string;
          updated_by: string;
          updated_at: string;
        }
      | undefined;

    if (!row) {
      return createDefaultPaymentSettings();
    }

    let parsedPlans: unknown = [];
    try {
      parsedPlans = JSON.parse(row.plans_json);
    } catch {
      parsedPlans = [];
    }

    return {
      trc20WalletAddress: row.trc20_wallet_address || '',
      network: 'TRC20',
      asset: 'USDT',
      defaultPriceUsd: Number(row.default_price_usd) > 0 ? Number(row.default_price_usd) : DEFAULT_PREMIUM_PRICE_USD,
      deepDataLockedByDefault: row.deep_data_locked_by_default !== 0,
      dataViewLockedByDefault: row.data_view_locked_by_default !== 0,
      paymentInstructions: row.payment_instructions || createDefaultPaymentSettings().paymentInstructions,
      plans: sanitizePlans(parsedPlans),
      updatedBy: row.updated_by,
      updatedAt: row.updated_at,
    };
  }

  updatePaymentSettings(params: {
    trc20WalletAddress?: string;
    defaultPriceUsd?: number;
    deepDataLockedByDefault?: boolean;
    dataViewLockedByDefault?: boolean;
    paymentInstructions?: string;
    plans?: MembershipPlan[];
    actorUid: string;
    actorEmail: string;
  }): OwnerPaymentSettings {
    const current = this.getPaymentSettings();
    const nextWallet =
      params.trc20WalletAddress !== undefined
        ? params.trc20WalletAddress.trim()
        : current.trc20WalletAddress;

    if (nextWallet !== '' && !isValidTrc20WalletAddress(nextWallet)) {
      throw new Error(
        'Invalid Binance USDT TRC20 wallet address. TRC20 addresses must start with "T" and be 34 Base58 characters.',
      );
    }

    const priceCandidate =
      params.defaultPriceUsd !== undefined ? Number(params.defaultPriceUsd) : current.defaultPriceUsd;
    if (!Number.isFinite(priceCandidate) || priceCandidate < 1 || priceCandidate > 100_000) {
      throw new Error('Default premium price must be between $1 and $100,000 USD.');
    }

    const nextDeepLocked =
      params.deepDataLockedByDefault !== undefined
        ? Boolean(params.deepDataLockedByDefault)
        : current.deepDataLockedByDefault;
    const nextDataViewLocked =
      params.dataViewLockedByDefault !== undefined
        ? Boolean(params.dataViewLockedByDefault)
        : current.dataViewLockedByDefault;
    const nextInstructions =
      params.paymentInstructions !== undefined
        ? params.paymentInstructions.trim().slice(0, 600)
        : current.paymentInstructions;
    const nextPlans = params.plans !== undefined ? sanitizePlans(params.plans) : current.plans;
    const nowIso = new Date().toISOString();

    this.runInTransaction(() => {
      this.db
        .prepare(
          `UPDATE payment_settings
           SET trc20_wallet_address = ?,
               default_price_usd = ?,
               deep_data_locked_by_default = ?,
               data_view_locked_by_default = ?,
               payment_instructions = ?,
               plans_json = ?,
               updated_by = ?,
               updated_at = ?
           WHERE id = 'main'`,
        )
        .run(
          nextWallet,
          Math.round(priceCandidate * 100) / 100,
          nextDeepLocked ? 1 : 0,
          nextDataViewLocked ? 1 : 0,
          nextInstructions,
          JSON.stringify(nextPlans),
          normalizeGmail(params.actorEmail),
          nowIso,
        );

      const walletChanged = nextWallet !== current.trc20WalletAddress;
      this.recordAudit({
        action: walletChanged ? 'UPDATE_TRC20_WALLET' : 'UPDATE_PAYMENT_SETTINGS',
        target: nextWallet ? `TRC20:${nextWallet.slice(0, 6)}...${nextWallet.slice(-4)}` : 'Payment Settings',
        details: `Price $${priceCandidate} | DeepDataLocked=${nextDeepLocked} | DataViewLocked=${nextDataViewLocked}`,
        actorUid: params.actorUid,
        actorEmail: params.actorEmail,
      });
    });

    return this.getPaymentSettings();
  }

  evaluateMemberFeatureAccess(params: {
    email: string;
    emailVerified: boolean;
    feature: PremiumFeatureKey;
  }) {
    const isOwner = isAuthorizedOwnerEmail(params.email, params.emailVerified);
    const emailLower = normalizeGmail(params.email);
    const member = this.getMemberRecord(emailLower);
    const settings = this.getPaymentSettings();
    const entitlement = this.getMemberEntitlement(emailLower);
    const evalResult = evaluateFeatureAccess({
      feature: params.feature,
      isOwner,
      memberStatus: member?.status || 'active',
      settings,
      entitlement,
    });
    return {
      ...evalResult,
      isOwner,
      memberStatus: member?.status || 'active',
      entitlement,
      settings,
    };
  }

  submitPaymentRequest(params: {
    uid: string;
    email: string;
    featureRequested: PremiumFeatureSelection;
    planId?: string;
    txid: string;
    memberNote?: string;
  }): PaymentRequestRecord {
    const settings = this.getPaymentSettings();
    if (!isValidTrc20WalletAddress(settings.trc20WalletAddress)) {
      throw new Error(
        'The official Binance USDT (TRC20) wallet address is not configured yet. Please contact the Owner before sending funds.',
      );
    }
    const cleanTxid = params.txid.trim();
    if (!isValidPaymentTxid(cleanTxid)) {
      throw new Error(
        'Please enter a valid Binance USDT (TRC20) Transaction ID (TXID hash, 16-128 alphanumeric characters).',
      );
    }

    const emailLower = normalizeGmail(params.email);
    if (!isValidGmailFormat(emailLower)) {
      throw new Error('Verified member Gmail is required.');
    }

    const matchedPlan =
      settings.plans.find((p) => p.id === params.planId && p.active) ||
      settings.plans.find((p) => p.featureScope === params.featureRequested && p.active) ||
      null;

    const featureScope: PremiumFeatureSelection = matchedPlan
      ? matchedPlan.featureScope
      : params.featureRequested === 'deep-data' ||
          params.featureRequested === 'data-view' ||
          params.featureRequested === 'both'
        ? params.featureRequested
        : 'deep-data';

    const amountUsd = matchedPlan ? matchedPlan.priceUsd : settings.defaultPriceUsd;
    const planId = matchedPlan ? matchedPlan.id : `custom-${featureScope}`;
    const grantedDays = matchedPlan ? matchedPlan.durationDays : 30;

    const duplicate = this.db
      .prepare(`SELECT id FROM payment_requests WHERE txid = ?`)
      .get(cleanTxid);
    if (duplicate) {
      throw new Error('This Transaction ID (TXID) has already been submitted for verification.');
    }

    // Ensure member record exists
    this.upsertMemberOnLogin({ uid: params.uid, email: params.email });

    const id = makeId('pay');
    const nowIso = new Date().toISOString();
    const note = (params.memberNote || '').trim().slice(0, 300);

    // Strictly inserts 'pending' record ONLY. Never unlocks features upon TXID submission.
    this.db
      .prepare(
        `INSERT INTO payment_requests (
          id, uid, email, email_lower, feature_requested, plan_id,
          amount_usd, network, wallet_address_used, txid, member_note,
          status, reviewed_by, reviewed_at, rejection_reason, granted_days, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'TRC20', ?, ?, ?, 'pending', NULL, NULL, NULL, ?, ?)`,
      )
      .run(
        id,
        params.uid,
        params.email.trim(),
        emailLower,
        featureScope,
        planId,
        amountUsd,
        settings.trc20WalletAddress,
        cleanTxid,
        note,
        grantedDays,
        nowIso,
      );

    return this.getPaymentRequestById(id)!;
  }

  private mapPaymentRow(r: {
    id: string;
    uid: string;
    email: string;
    email_lower: string;
    feature_requested: string;
    plan_id: string;
    amount_usd: number;
    network: string;
    wallet_address_used: string;
    txid: string;
    member_note: string;
    status: string;
    reviewed_by: string | null;
    reviewed_at: string | null;
    rejection_reason: string | null;
    granted_days: number | null;
    created_at: string;
  }): PaymentRequestRecord {
    return {
      id: r.id,
      uid: r.uid,
      email: r.email,
      emailLower: r.email_lower,
      featureRequested:
        r.feature_requested === 'data-view' || r.feature_requested === 'both'
          ? r.feature_requested
          : 'deep-data',
      planId: r.plan_id,
      amountUsd: Number(r.amount_usd),
      network: 'TRC20',
      walletAddressUsed: r.wallet_address_used,
      txid: r.txid,
      memberNote: r.member_note || '',
      status:
        r.status === 'approved' || r.status === 'rejected'
          ? r.status
          : 'pending',
      reviewedBy: r.reviewed_by || null,
      reviewedAt: r.reviewed_at || null,
      rejectionReason: r.rejection_reason || null,
      grantedDays: r.granted_days === null || r.granted_days === undefined ? null : Number(r.granted_days),
      createdAt: r.created_at,
    };
  }

  getPaymentRequestById(id: string): PaymentRequestRecord | null {
    const row = this.db
      .prepare(`SELECT * FROM payment_requests WHERE id = ?`)
      .get(id) as Parameters<OwnerPanelStore['mapPaymentRow']>[0] | undefined;
    return row ? this.mapPaymentRow(row) : null;
  }

  listPaymentRequests(params: {
    status?: 'all' | PaymentRequestStatus;
    email?: string;
    limit?: number;
  } = {}): PaymentRequestRecord[] {
    const where: string[] = [];
    const args: Array<string | number> = [];
    if (params.status && params.status !== 'all') {
      where.push(`status = ?`);
      args.push(params.status);
    }
    if (params.email) {
      where.push(`email_lower = ?`);
      args.push(normalizeGmail(params.email));
    }
    const limit = Math.min(300, Math.max(1, params.limit ?? 150));
    const rows = this.db
      .prepare(
        `SELECT * FROM payment_requests ${
          where.length ? `WHERE ${where.join(' AND ')}` : ''
        } ORDER BY created_at DESC LIMIT ?`,
      )
      .all(...args, limit) as Array<Parameters<OwnerPanelStore['mapPaymentRow']>[0]>;

    return rows.map((r) => this.mapPaymentRow(r));
  }

  reviewPaymentRequest(params: {
    requestId: string;
    decision: 'approve' | 'reject';
    durationDaysOverride?: number | null;
    lifetime?: boolean;
    rejectionReason?: string;
    actorUid: string;
    actorEmail: string;
  }): { request: PaymentRequestRecord; member: MemberDirectoryRecord } {
    const actorEmail = normalizeGmail(params.actorEmail);
    const nowIso = new Date().toISOString();

    return this.runInTransaction(() => {
      const reqRecord = this.getPaymentRequestById(params.requestId);
      if (!reqRecord) {
        throw new Error('Payment request not found.');
      }
      if (reqRecord.status !== 'pending') {
        throw new Error(`Payment request has already been ${reqRecord.status}.`);
      }

      if (params.decision === 'reject') {
        const reason = (params.rejectionReason || 'Transaction could not be verified on TRC20.').trim().slice(0, 300);
        this.db
          .prepare(
            `UPDATE payment_requests
             SET status = 'rejected', reviewed_by = ?, reviewed_at = ?, rejection_reason = ?
             WHERE id = ?`,
          )
          .run(actorEmail, nowIso, reason, reqRecord.id);

        this.db
          .prepare(
            `INSERT INTO entitlement_history (id, email_lower, feature, action, expires_at, note, actor_email, created_at)
             VALUES (?, ?, ?, 'payment_rejected', NULL, ?, ?, ?)`,
          )
          .run(
            makeId('hist'),
            reqRecord.emailLower,
            reqRecord.featureRequested,
            `TXID ${reqRecord.txid} rejected: ${reason}`,
            actorEmail,
            nowIso,
          );

        this.recordAudit({
          action: 'PAYMENT_REJECTED',
          target: reqRecord.emailLower,
          details: `Rejected ${reqRecord.featureRequested} ($${reqRecord.amountUsd}) TXID ${reqRecord.txid} — ${reason}`,
          actorUid: params.actorUid,
          actorEmail,
        });
      } else {
        const effectiveDays = params.lifetime
          ? null
          : params.durationDaysOverride !== undefined
            ? params.durationDaysOverride
            : reqRecord.grantedDays;
        const expiresAt = computeExpiryIso(effectiveDays);

        this.db
          .prepare(
            `UPDATE payment_requests
             SET status = 'approved', reviewed_by = ?, reviewed_at = ?, granted_days = ?, rejection_reason = NULL
             WHERE id = ?`,
          )
          .run(actorEmail, nowIso, effectiveDays, reqRecord.id);

        const currentEnt = this.getMemberEntitlement(reqRecord.emailLower);
        const nextEnt = applyManualEntitlementMutation({
          current: currentEnt,
          feature: reqRecord.featureRequested,
          action: 'unlock',
          expiresAt,
          actorEmail,
          nowIso,
        });
        this.saveEntitlementRow(nextEnt);

        this.db
          .prepare(
            `INSERT INTO entitlement_history (id, email_lower, feature, action, expires_at, note, actor_email, created_at)
             VALUES (?, ?, ?, 'payment_approved', ?, ?, ?, ?)`,
          )
          .run(
            makeId('hist'),
            reqRecord.emailLower,
            reqRecord.featureRequested,
            expiresAt,
            `Verified TRC20 TXID ${reqRecord.txid} ($${reqRecord.amountUsd})`,
            actorEmail,
            nowIso,
          );

        this.recordAudit({
          action: 'PAYMENT_APPROVED_UNLOCK',
          target: reqRecord.emailLower,
          details: `Approved TXID ${reqRecord.txid} ($${reqRecord.amountUsd}) -> Unlocked ${reqRecord.featureRequested} (${expiresAt ? `until ${expiresAt}` : 'Lifetime'})`,
          actorUid: params.actorUid,
          actorEmail,
        });
      }

      const updatedReq = this.getPaymentRequestById(reqRecord.id)!;
      const member =
        this.getMemberRecord(reqRecord.emailLower) ||
        this.upsertMemberOnLogin({ uid: reqRecord.uid, email: reqRecord.email });
      return { request: updatedReq, member };
    });
  }

  private saveEntitlementRow(ent: MemberEntitlementState): void {
    this.db
      .prepare(
        `INSERT INTO member_entitlements (
          email_lower, deep_data_unlocked, deep_data_expires_at,
          data_view_unlocked, data_view_expires_at, updated_by, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(email_lower) DO UPDATE SET
          deep_data_unlocked = excluded.deep_data_unlocked,
          deep_data_expires_at = excluded.deep_data_expires_at,
          data_view_unlocked = excluded.data_view_unlocked,
          data_view_expires_at = excluded.data_view_expires_at,
          updated_by = excluded.updated_by,
          updated_at = excluded.updated_at`,
      )
      .run(
        ent.emailLower,
        ent.deepDataUnlocked ? 1 : 0,
        ent.deepDataExpiresAt,
        ent.dataViewUnlocked ? 1 : 0,
        ent.dataViewExpiresAt,
        ent.updatedBy,
        ent.updatedAt,
      );
  }

  setMemberFeatureEntitlement(params: {
    email: string;
    feature: PremiumFeatureSelection;
    action: 'unlock' | 'lock' | 'revoke';
    durationDays?: number | null;
    customExpiresAt?: string | null;
    lifetime?: boolean;
    note?: string;
    actorUid: string;
    actorEmail: string;
  }): MemberDirectoryRecord {
    const emailLower = normalizeGmail(params.email);
    if (!isValidGmailFormat(emailLower)) {
      throw new Error('Valid member Gmail address required.');
    }
    const actorEmail = normalizeGmail(params.actorEmail);
    const nowIso = new Date().toISOString();

    let expiresAt: string | null = null;
    if (params.action === 'unlock') {
      if (params.lifetime) {
        expiresAt = null;
      } else if (params.customExpiresAt) {
        const parsedMs = Date.parse(params.customExpiresAt);
        if (!Number.isFinite(parsedMs) || parsedMs <= Date.now()) {
          throw new Error('Custom expiry date must be a valid future date.');
        }
        expiresAt = new Date(parsedMs).toISOString();
      } else if (params.durationDays && Number(params.durationDays) > 0) {
        expiresAt = computeExpiryIso(Number(params.durationDays));
      } else {
        expiresAt = null;
      }
    }

    return this.runInTransaction(() => {
      const existingMember = this.getMemberRecord(emailLower);
      if (!existingMember) {
        this.db
          .prepare(
            `INSERT INTO members (email_lower, uid, email, display_name, status, notes, created_at, last_login_at)
             VALUES (?, '', ?, '', 'active', '', ?, ?)`,
          )
          .run(emailLower, emailLower, nowIso, nowIso);
      }

      const currentEnt = this.getMemberEntitlement(emailLower);
      const nextEnt = applyManualEntitlementMutation({
        current: currentEnt,
        feature: params.feature,
        action: params.action,
        expiresAt,
        actorEmail,
        nowIso,
      });
      this.saveEntitlementRow(nextEnt);

      const cleanNote = (params.note || '').trim().slice(0, 300) ||
        (params.action === 'unlock'
          ? `Manual Owner unlock (${expiresAt ? `until ${expiresAt}` : 'Lifetime'})`
          : 'Manual Owner access revoke/lock');

      this.db
        .prepare(
          `INSERT INTO entitlement_history (id, email_lower, feature, action, expires_at, note, actor_email, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          makeId('hist'),
          emailLower,
          params.feature,
          params.action,
          expiresAt,
          cleanNote,
          actorEmail,
          nowIso,
        );

      this.recordAudit({
        action: params.action === 'unlock' ? 'MANUAL_UNLOCK' : 'MANUAL_REVOKE',
        target: emailLower,
        details: `${params.action.toUpperCase()} ${params.feature} — ${cleanNote}`,
        actorUid: params.actorUid,
        actorEmail,
      });

      return this.getMemberRecord(emailLower)!;
    });
  }

  setMemberAccountStatus(params: {
    email: string;
    status: MemberAccountStatus;
    notes?: string;
    actorUid: string;
    actorEmail: string;
  }): { member: MemberDirectoryRecord; sessionRevoked: boolean } {
    const emailLower = normalizeGmail(params.email);
    if (!isValidGmailFormat(emailLower)) {
      throw new Error('Valid member Gmail required.');
    }
    if (isAuthorizedOwnerEmail(emailLower, true) && params.status === 'locked') {
      throw new Error('Protected Owner accounts cannot be locked.');
    }

    const actorEmail = normalizeGmail(params.actorEmail);
    const nowIso = new Date().toISOString();
    let sessionRevoked = false;

    const member = this.runInTransaction(() => {
      const existingMember = this.getMemberRecord(emailLower);
      if (!existingMember) {
        this.db
          .prepare(
            `INSERT INTO members (email_lower, uid, email, display_name, status, notes, created_at, last_login_at)
             VALUES (?, '', ?, '', ?, ?, ?, ?)`,
          )
          .run(
            emailLower,
            emailLower,
            params.status,
            (params.notes || '').trim().slice(0, 400),
            nowIso,
            nowIso,
          );
      } else {
        this.db
          .prepare(
            `UPDATE members
             SET status = ?,
                 notes = CASE WHEN ? IS NOT NULL THEN ? ELSE notes END
             WHERE email_lower = ?`,
          )
          .run(
            params.status,
            params.notes !== undefined ? 1 : null,
            (params.notes ?? existingMember.notes).trim().slice(0, 400),
            emailLower,
          );
      }

      this.db
        .prepare(
          `INSERT INTO entitlement_history (id, email_lower, feature, action, expires_at, note, actor_email, created_at)
           VALUES (?, ?, 'account', ?, NULL, ?, ?, ?)`,
        )
        .run(
          makeId('hist'),
          emailLower,
          params.status === 'locked' ? 'account_locked' : 'account_activated',
          (params.notes || '').trim().slice(0, 300) ||
            `Owner set account status to ${params.status}`,
          actorEmail,
          nowIso,
        );

      if (params.status === 'locked') {
        try {
          const res = this.db
            .prepare(
              `UPDATE user_sessions SET status = 'logged_out', revoked_at = ?
               WHERE email_lower = ? AND status = 'active'`,
            )
            .run(Date.now(), emailLower);
          sessionRevoked = Number(res.changes || 0) > 0;
        } catch {
          // user_sessions table may not exist in isolated unit test DB
        }
      }

      this.recordAudit({
        action: params.status === 'locked' ? 'LOCK_MEMBER' : 'ACTIVATE_MEMBER',
        target: emailLower,
        details: params.notes ? params.notes.trim().slice(0, 300) : `Status -> ${params.status}`,
        actorUid: params.actorUid,
        actorEmail,
      });

      return this.getMemberRecord(emailLower)!;
    });

    return { member, sessionRevoked };
  }

  listSessions(): ActiveSessionSummary[] {
    try {
      const rows = this.db
        .prepare(
          `SELECT email_lower, uid, email, device_label, status, created_at, last_seen_at, revoked_at
           FROM user_sessions ORDER BY last_seen_at DESC LIMIT 200`,
        )
        .all() as Array<{
        email_lower: string;
        uid: string;
        email: string;
        device_label: string;
        status: string;
        created_at: number;
        last_seen_at: number;
        revoked_at: number | null;
      }>;
      return rows.map((r) => ({
        emailLower: r.email_lower,
        uid: r.uid,
        email: r.email,
        role: isAuthorizedOwnerEmail(r.email, true) ? 'owner' : 'member',
        deviceLabel: r.device_label || 'Web Browser',
        status: r.status,
        createdAt: Number(r.created_at),
        lastSeenAt: Number(r.last_seen_at),
        revokedAt: r.revoked_at ? Number(r.revoked_at) : null,
      }));
    } catch {
      return [];
    }
  }

  forceRevokeSessionByEmail(params: {
    email: string;
    actorUid: string;
    actorEmail: string;
  }): { revoked: boolean } {
    const emailLower = normalizeGmail(params.email);
    try {
      const res = this.db
        .prepare(
          `UPDATE user_sessions SET status = 'logged_out', revoked_at = ?
           WHERE email_lower = ? AND status = 'active'`,
        )
        .run(Date.now(), emailLower);
      const revoked = Number(res.changes || 0) > 0;
      if (revoked) {
        this.recordAudit({
          action: 'FORCE_REVOKE_SESSION',
          target: emailLower,
          details: 'Owner terminated active device session',
          actorUid: params.actorUid,
          actorEmail: params.actorEmail,
        });
      }
      return { revoked };
    } catch {
      return { revoked: false };
    }
  }

  getOverviewStats(): OwnerOverviewStats {
    const memberCounts = this.db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'locked' THEN 1 ELSE 0 END) AS locked_cnt
         FROM members`,
      )
      .get() as { total: number; locked_cnt: number | null };

    const entRows = this.db
      .prepare(
        `SELECT email_lower, deep_data_unlocked, deep_data_expires_at,
                data_view_unlocked, data_view_expires_at
         FROM member_entitlements`,
      )
      .all() as Array<{
      email_lower: string;
      deep_data_unlocked: number;
      deep_data_expires_at: string | null;
      data_view_unlocked: number;
      data_view_expires_at: string | null;
    }>;

    const nowMs = Date.now();
    let deepDataUnlockedCount = 0;
    let dataViewUnlockedCount = 0;
    for (const r of entRows) {
      if (isEntitlementActive(Boolean(r.deep_data_unlocked), r.deep_data_expires_at, nowMs)) {
        deepDataUnlockedCount += 1;
      }
      if (isEntitlementActive(Boolean(r.data_view_unlocked), r.data_view_expires_at, nowMs)) {
        dataViewUnlockedCount += 1;
      }
    }

    const payAgg = this.db
      .prepare(
        `SELECT
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_cnt,
           SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_cnt,
           SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_cnt,
           SUM(CASE WHEN status = 'approved' THEN amount_usd ELSE 0 END) AS approved_usd
         FROM payment_requests`,
      )
      .get() as {
      pending_cnt: number | null;
      approved_cnt: number | null;
      rejected_cnt: number | null;
      approved_usd: number | null;
    };

    let activeSessionsCount = 0;
    try {
      const sess = this.db
        .prepare(`SELECT COUNT(*) AS cnt FROM user_sessions WHERE status = 'active'`)
        .get() as { cnt: number };
      activeSessionsCount = Number(sess?.cnt || 0);
    } catch {
      activeSessionsCount = 0;
    }

    const settings = this.getPaymentSettings();
    const totalMembers = Number(memberCounts?.total || 0);
    const lockedMembers = Number(memberCounts?.locked_cnt || 0);

    return {
      fixedOwners: [...FIXED_OWNER_EMAILS],
      totalMembers,
      activeMembers: Math.max(0, totalMembers - lockedMembers),
      lockedMembers,
      deepDataUnlockedCount,
      dataViewUnlockedCount,
      pendingPaymentsCount: Number(payAgg?.pending_cnt || 0),
      approvedPaymentsCount: Number(payAgg?.approved_cnt || 0),
      rejectedPaymentsCount: Number(payAgg?.rejected_cnt || 0),
      approvedRevenueUsd: Math.round(Number(payAgg?.approved_usd || 0) * 100) / 100,
      activeSessionsCount,
      premiumPriceUsd: settings.defaultPriceUsd,
      trc20Configured: isValidTrc20WalletAddress(settings.trc20WalletAddress),
      deepDataLockedByDefault: settings.deepDataLockedByDefault,
      dataViewLockedByDefault: settings.dataViewLockedByDefault,
      recentAuditLogs: this.listAuditLogs(12),
    };
  }
}

let storeInstance: OwnerPanelStore | null = null;

export function getOwnerPanelStore(): OwnerPanelStore {
  const activeDb = getMarketStorage().getDatabase();
  if (!storeInstance) {
    storeInstance = new OwnerPanelStore(activeDb);
  }
  return storeInstance;
}

export function resetOwnerPanelStore(): void {
  storeInstance = null;
}

