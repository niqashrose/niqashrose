import express from 'express';
import type { Response } from 'express';
import {
  broadcastSessionInvalidation,
  requireAuthenticatedAdminSession,
  requireAuthenticatedSession,
  type SessionAuthenticatedRequest,
} from './authSession.ts';
import { getOwnerPanelStore } from './ownerPanelStore.ts';
import type {
  MemberAccountStatus,
  MembershipPlan,
  PaymentRequestStatus,
  PremiumFeatureSelection,
} from '../src/types/ownerPanel.ts';
import { FIXED_OWNER_EMAILS, normalizeGmail } from '../src/utils/ownerAccessRules.ts';

export function createOwnerPanelRouter(): express.Router {
  const router = express.Router();

  // ============================================================================
  // Authenticated Member Premium Status & Binance TRC20 TXID Submission
  // ============================================================================

  router.get(
    '/api/member/premium-status',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const store = getOwnerPanelStore();
      store.upsertMemberOnLogin({ uid: user.uid, email: user.email });

      const evalDeep = store.evaluateMemberFeatureAccess({
        email: user.email,
        emailVerified: user.emailVerified,
        feature: 'deep-data',
      });
      const evalData = store.evaluateMemberFeatureAccess({
        email: user.email,
        emailVerified: user.emailVerified,
        feature: 'data-view',
      });

      const settings = evalDeep.settings;
      const requests = store.listPaymentRequests({ email: user.email, limit: 40 });

      res.json({
        ok: true,
        email: user.email,
        uid: user.uid,
        isOwner: evalDeep.isOwner,
        memberStatus: evalDeep.memberStatus,
        deepDataAllowed: evalDeep.allowed,
        dataViewAllowed: evalData.allowed,
        deepDataLockedByDefault: settings.deepDataLockedByDefault,
        dataViewLockedByDefault: settings.dataViewLockedByDefault,
        deepDataExpiresAt: evalDeep.entitlement.deepDataExpiresAt,
        dataViewExpiresAt: evalDeep.entitlement.dataViewExpiresAt,
        premiumPriceUsd: settings.defaultPriceUsd,
        trc20WalletAddress: settings.trc20WalletAddress,
        network: settings.network,
        asset: settings.asset,
        paymentInstructions: settings.paymentInstructions,
        plans: settings.plans.filter((p) => p.active),
        paymentRequests: requests,
      });
    },
  );

  router.post(
    '/api/member/payment-requests',
    requireAuthenticatedSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const user = req.authUser!;
      const body = (req.body || {}) as {
        featureRequested?: string;
        planId?: string;
        txid?: string;
        memberNote?: string;
      };
      const rawFeature = String(body.featureRequested || 'deep-data').trim();
      const featureRequested: PremiumFeatureSelection =
        rawFeature === 'data-view' || rawFeature === 'both' ? rawFeature : 'deep-data';

      try {
        const created = getOwnerPanelStore().submitPaymentRequest({
          uid: user.uid,
          email: user.email,
          featureRequested,
          planId: typeof body.planId === 'string' ? body.planId.trim() : undefined,
          txid: typeof body.txid === 'string' ? body.txid : '',
          memberNote: typeof body.memberNote === 'string' ? body.memberNote : '',
        });
        res.status(201).json({
          ok: true,
          request: created,
          message:
            'Payment TXID submitted for manual Owner verification. Features remain locked until verified and approved by an Owner.',
        });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to submit payment request.',
        });
      }
    },
  );

  // ============================================================================
  // Owner-Only Management Endpoints (Strictly Fixed Dual-Owner Verification)
  // ============================================================================

  router.get(
    '/api/owner/overview',
    requireAuthenticatedAdminSession,
    (_req: SessionAuthenticatedRequest, res: Response) => {
      const stats = getOwnerPanelStore().getOverviewStats();
      res.json({ ok: true, stats });
    },
  );

  router.get(
    '/api/owner/members',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const search = typeof req.query.q === 'string' ? req.query.q : '';
      const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all';
      const status: 'all' | MemberAccountStatus =
        rawStatus === 'active' || rawStatus === 'locked' ? rawStatus : 'all';
      const members = getOwnerPanelStore().listMembers({ search, status });
      res.json({ ok: true, members });
    },
  );

  router.get(
    '/api/owner/members/:email',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const email = normalizeGmail(decodeURIComponent(String(req.params.email || '')));
      const store = getOwnerPanelStore();
      const member = store.getMemberRecord(email);
      if (!member) {
        res.status(404).json({ error: 'Member record not found.' });
        return;
      }
      const history = store.getMemberHistory(email, 80);
      const paymentRequests = store.listPaymentRequests({ email, limit: 80 });
      res.json({ ok: true, member, history, paymentRequests });
    },
  );

  router.post(
    '/api/owner/members',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const admin = req.adminUser!;
      const body = (req.body || {}) as {
        email?: unknown;
        displayName?: unknown;
        notes?: unknown;
        role?: unknown;
        isAdmin?: unknown;
      };
      if (body.role === 'owner' || body.role === 'admin' || body.isAdmin === true) {
        res.status(403).json({
          error:
            'Forbidden: Owner permissions are strictly locked to the two fixed Owner Gmail accounts and cannot be granted via API.',
        });
        return;
      }
      try {
        const member = getOwnerPanelStore().registerMemberByOwner({
          email: String(body.email || ''),
          displayName: typeof body.displayName === 'string' ? body.displayName : '',
          notes: typeof body.notes === 'string' ? body.notes : '',
          actorUid: admin.uid,
          actorEmail: admin.email,
        });
        res.status(201).json({ ok: true, member });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to register member.',
        });
      }
    },
  );

  router.post(
    '/api/owner/members/entitlement',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const admin = req.adminUser!;
      const body = (req.body || {}) as {
        email?: unknown;
        feature?: unknown;
        action?: unknown;
        durationDays?: unknown;
        customExpiresAt?: unknown;
        lifetime?: unknown;
        note?: unknown;
      };
      const feature: PremiumFeatureSelection =
        body.feature === 'deep-data' || body.feature === 'data-view' || body.feature === 'both'
          ? body.feature
          : 'deep-data';
      const action: 'unlock' | 'lock' | 'revoke' =
        body.action === 'unlock' || body.action === 'lock' ? body.action : 'revoke';

      try {
        const member = getOwnerPanelStore().setMemberFeatureEntitlement({
          email: String(body.email || ''),
          feature,
          action,
          durationDays:
            body.durationDays === null || body.durationDays === undefined
              ? null
              : Number(body.durationDays),
          customExpiresAt:
            typeof body.customExpiresAt === 'string' && body.customExpiresAt.trim()
              ? body.customExpiresAt.trim()
              : null,
          lifetime: Boolean(body.lifetime),
          note: typeof body.note === 'string' ? body.note : undefined,
          actorUid: admin.uid,
          actorEmail: admin.email,
        });
        const history = getOwnerPanelStore().getMemberHistory(member.email, 40);
        res.json({ ok: true, member, history });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed to update member feature access.',
        });
      }
    },
  );

  router.patch(
    '/api/owner/members/:email/status',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const admin = req.adminUser!;
      const email = normalizeGmail(decodeURIComponent(String(req.params.email || '')));
      const body = (req.body || {}) as { status?: unknown; notes?: unknown };
      const status: MemberAccountStatus = body.status === 'locked' ? 'locked' : 'active';

      try {
        const result = getOwnerPanelStore().setMemberAccountStatus({
          email,
          status,
          notes: typeof body.notes === 'string' ? body.notes : undefined,
          actorUid: admin.uid,
          actorEmail: admin.email,
        });
        if (result.sessionRevoked) {
          broadcastSessionInvalidation(email, null, 'SESSION_LOGGED_OUT');
        }
        res.json({ ok: true, ...result });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed to update member status.',
        });
      }
    },
  );

  router.get(
    '/api/owner/payments',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all';
      const status: 'all' | PaymentRequestStatus =
        rawStatus === 'pending' || rawStatus === 'approved' || rawStatus === 'rejected'
          ? rawStatus
          : 'all';
      const payments = getOwnerPanelStore().listPaymentRequests({ status, limit: 250 });
      res.json({ ok: true, payments });
    },
  );

  router.post(
    '/api/owner/payments/:id/review',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const admin = req.adminUser!;
      const requestId = String(req.params.id || '').trim();
      const body = (req.body || {}) as {
        decision?: unknown;
        durationDaysOverride?: unknown;
        lifetime?: unknown;
        rejectionReason?: unknown;
      };
      const decision: 'approve' | 'reject' = body.decision === 'approve' ? 'approve' : 'reject';

      try {
        const result = getOwnerPanelStore().reviewPaymentRequest({
          requestId,
          decision,
          durationDaysOverride:
            body.durationDaysOverride === undefined || body.durationDaysOverride === null
              ? undefined
              : Number(body.durationDaysOverride),
          lifetime: Boolean(body.lifetime),
          rejectionReason:
            typeof body.rejectionReason === 'string' ? body.rejectionReason : undefined,
          actorUid: admin.uid,
          actorEmail: admin.email,
        });
        res.json({ ok: true, ...result });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed to review payment request.',
        });
      }
    },
  );

  router.get(
    '/api/owner/payment-settings',
    requireAuthenticatedAdminSession,
    (_req: SessionAuthenticatedRequest, res: Response) => {
      res.json({ ok: true, settings: getOwnerPanelStore().getPaymentSettings() });
    },
  );

  router.put(
    '/api/owner/payment-settings',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const admin = req.adminUser!;
      const body = (req.body || {}) as {
        trc20WalletAddress?: unknown;
        defaultPriceUsd?: unknown;
        deepDataLockedByDefault?: unknown;
        dataViewLockedByDefault?: unknown;
        paymentInstructions?: unknown;
        plans?: unknown;
      };

      try {
        const settings = getOwnerPanelStore().updatePaymentSettings({
          trc20WalletAddress:
            typeof body.trc20WalletAddress === 'string' ? body.trc20WalletAddress : undefined,
          defaultPriceUsd:
            body.defaultPriceUsd !== undefined ? Number(body.defaultPriceUsd) : undefined,
          deepDataLockedByDefault:
            typeof body.deepDataLockedByDefault === 'boolean'
              ? body.deepDataLockedByDefault
              : undefined,
          dataViewLockedByDefault:
            typeof body.dataViewLockedByDefault === 'boolean'
              ? body.dataViewLockedByDefault
              : undefined,
          paymentInstructions:
            typeof body.paymentInstructions === 'string' ? body.paymentInstructions : undefined,
          plans: Array.isArray(body.plans) ? (body.plans as MembershipPlan[]) : undefined,
          actorUid: admin.uid,
          actorEmail: admin.email,
        });
        res.json({ ok: true, settings });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Failed to save Binance TRC20 settings.',
        });
      }
    },
  );

  router.get(
    '/api/owner/security',
    requireAuthenticatedAdminSession,
    (_req: SessionAuthenticatedRequest, res: Response) => {
      const store = getOwnerPanelStore();
      res.json({
        ok: true,
        fixedOwners: [...FIXED_OWNER_EMAILS],
        sessions: store.listSessions(),
        auditLogs: store.listAuditLogs(100),
      });
    },
  );

  router.post(
    '/api/owner/security/revoke-session',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const admin = req.adminUser!;
      const body = (req.body || {}) as { email?: unknown };
      const targetEmail = normalizeGmail(typeof body.email === 'string' ? body.email : '');
      if (!targetEmail) {
        res.status(400).json({ error: 'Target Gmail email is required.' });
        return;
      }
      const { revoked } = getOwnerPanelStore().forceRevokeSessionByEmail({
        email: targetEmail,
        actorUid: admin.uid,
        actorEmail: admin.email,
      });
      if (revoked) {
        broadcastSessionInvalidation(targetEmail, null, 'SESSION_LOGGED_OUT');
      }
      res.json({ ok: true, revoked, email: targetEmail });
    },
  );

  router.get(
    '/api/owner/audit-logs',
    requireAuthenticatedAdminSession,
    (req: SessionAuthenticatedRequest, res: Response) => {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const limit = Number(req.query.limit) || 150;
      const logs = getOwnerPanelStore().listAuditLogs(limit, q);
      res.json({ ok: true, logs });
    },
  );

  return router;
}
