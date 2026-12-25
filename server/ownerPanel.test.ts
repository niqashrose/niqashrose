import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { OwnerPanelStore } from './ownerPanelStore.ts';

function setupStore(): OwnerPanelStore {
  const db = new DatabaseSync(':memory:');
  return new OwnerPanelStore(db);
}

test('OwnerPanelStore enforces $150 default lock and strictly manual TRC20 approval flow', () => {
  const store = setupStore();
  const memberEmail = 'alpha.trader@gmail.com';
  store.upsertMemberOnLogin({ uid: 'uid-member-1', email: memberEmail, displayName: 'Alpha Trader' });

  // 1. Both Deep Data and Data View are locked by default for members
  const initialDeep = store.evaluateMemberFeatureAccess({
    email: memberEmail,
    emailVerified: true,
    feature: 'deep-data',
  });
  const initialData = store.evaluateMemberFeatureAccess({
    email: memberEmail,
    emailVerified: true,
    feature: 'data-view',
  });
  assert.equal(initialDeep.allowed, false);
  assert.equal(initialDeep.reason, 'premium_locked');
  assert.equal(initialData.allowed, false);
  assert.equal(initialDeep.settings.defaultPriceUsd, 150);

  // 2. Submitting TXID fails until Owner saves a valid Binance USDT TRC20 address
  assert.throws(() => {
    store.submitPaymentRequest({
      uid: 'uid-member-1',
      email: memberEmail,
      featureRequested: 'deep-data',
      txid: '1234567890abcdef1234567890abcdef',
    });
  }, /not configured/i);

  // 3. Owner configures valid TRC20 wallet address
  const savedSettings = store.updatePaymentSettings({
    trc20WalletAddress: 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb',
    defaultPriceUsd: 150,
    actorUid: 'owner-uid-1',
    actorEmail: 'niqashrose@gmail.com',
  });
  assert.equal(savedSettings.trc20WalletAddress, 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb');

  // 4. Member submits TXID -> status must be pending AND feature MUST remain locked
  const reqRecord = store.submitPaymentRequest({
    uid: 'uid-member-1',
    email: memberEmail,
    featureRequested: 'deep-data',
    planId: 'deep-data-150',
    txid: 'txid_binance_trc20_998877665544332211',
    memberNote: 'Sent $150 USDT TRC20',
  });
  assert.equal(reqRecord.status, 'pending');
  assert.equal(reqRecord.amountUsd, 150);

  const afterTxidDeep = store.evaluateMemberFeatureAccess({
    email: memberEmail,
    emailVerified: true,
    feature: 'deep-data',
  });
  assert.equal(afterTxidDeep.allowed, false);

  // Duplicate TXID rejected
  assert.throws(() => {
    store.submitPaymentRequest({
      uid: 'uid-member-1',
      email: memberEmail,
      featureRequested: 'data-view',
      txid: 'txid_binance_trc20_998877665544332211',
    });
  }, /already been submitted/i);

  // 5. Second Owner (niqashrose12@gmail.com) manually approves TXID -> Deep Data unlocks, Data View stays locked
  const reviewRes = store.reviewPaymentRequest({
    requestId: reqRecord.id,
    decision: 'approve',
    durationDaysOverride: 30,
    actorUid: 'owner-uid-2',
    actorEmail: 'niqashrose12@gmail.com',
  });
  assert.equal(reviewRes.request.status, 'approved');
  assert.equal(reviewRes.member.deepDataActive, true);
  assert.equal(reviewRes.member.dataViewActive, false);

  const afterApproveDeep = store.evaluateMemberFeatureAccess({
    email: memberEmail,
    emailVerified: true,
    feature: 'deep-data',
  });
  const afterApproveData = store.evaluateMemberFeatureAccess({
    email: memberEmail,
    emailVerified: true,
    feature: 'data-view',
  });
  assert.equal(afterApproveDeep.allowed, true);
  assert.equal(afterApproveData.allowed, false);

  // 6. Audit logs and member entitlement history recorded both Owner actions
  const history = store.getMemberHistory(memberEmail);
  assert.equal(history.length, 1);
  assert.equal(history[0].action, 'payment_approved');
  assert.equal(history[0].actorEmail, 'niqashrose12@gmail.com');

  const auditLogs = store.listAuditLogs(20);
  assert.ok(auditLogs.some((a) => a.action === 'UPDATE_TRC20_WALLET'));
  assert.ok(auditLogs.some((a) => a.action === 'PAYMENT_APPROVED_UNLOCK'));
});

test('Owner can manually unlock, revoke, suspend member, and Owners retain full access', () => {
  const store = setupStore();
  const memberEmail = 'vip.user@gmail.com';
  store.upsertMemberOnLogin({ uid: 'uid-vip', email: memberEmail });

  // Grant Data View only
  const granted = store.setMemberFeatureEntitlement({
    email: memberEmail,
    feature: 'data-view',
    action: 'unlock',
    durationDays: 60,
    note: 'VIP Desk Access',
    actorUid: 'owner-1',
    actorEmail: 'niqashrose@gmail.com',
  });
  assert.equal(granted.dataViewActive, true);
  assert.equal(granted.deepDataActive, false);

  // Suspend member -> denies access immediately
  const suspended = store.setMemberAccountStatus({
    email: memberEmail,
    status: 'locked',
    notes: 'Account under review',
    actorUid: 'owner-2',
    actorEmail: 'niqashrose12@gmail.com',
  });
  assert.equal(suspended.member.status, 'locked');
  const suspendedEval = store.evaluateMemberFeatureAccess({
    email: memberEmail,
    emailVerified: true,
    feature: 'data-view',
  });
  assert.equal(suspendedEval.allowed, false);
  assert.equal(suspendedEval.reason, 'member_suspended');

  // Re-activate & revoke Data View
  store.setMemberAccountStatus({
    email: memberEmail,
    status: 'active',
    actorUid: 'owner-1',
    actorEmail: 'niqashrose@gmail.com',
  });
  const revoked = store.setMemberFeatureEntitlement({
    email: memberEmail,
    feature: 'data-view',
    action: 'revoke',
    actorUid: 'owner-1',
    actorEmail: 'niqashrose@gmail.com',
  });
  assert.equal(revoked.dataViewActive, false);

  // Both fixed Owners always pass feature evaluation
  for (const ownerEmail of ['niqashrose@gmail.com', 'niqashrose12@gmail.com']) {
    const ownerDeep = store.evaluateMemberFeatureAccess({
      email: ownerEmail,
      emailVerified: true,
      feature: 'deep-data',
    });
    const ownerData = store.evaluateMemberFeatureAccess({
      email: ownerEmail,
      emailVerified: true,
      feature: 'data-view',
    });
    assert.equal(ownerDeep.isOwner, true);
    assert.equal(ownerDeep.allowed, true);
    assert.equal(ownerData.allowed, true);
  }
});
