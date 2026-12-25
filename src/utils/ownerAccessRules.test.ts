import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FIXED_OWNER_EMAILS,
  applyManualEntitlementMutation,
  computeExpiryIso,
  createDefaultPaymentSettings,
  evaluateFeatureAccess,
  isAuthorizedOwnerEmail,
  isEntitlementActive,
  isValidPaymentTxid,
  isValidTrc20WalletAddress,
} from './ownerAccessRules.ts';

test('fixed dual-owner rule grants access ONLY to the two verified Owner emails', () => {
  assert.deepEqual(FIXED_OWNER_EMAILS, ['niqashrose@gmail.com', 'niqashrose12@gmail.com']);
  assert.equal(isAuthorizedOwnerEmail('niqashrose@gmail.com', true), true);
  assert.equal(isAuthorizedOwnerEmail('NIQASHROSE12@GMAIL.COM', true), true);

  // Unverified owner email or non-owner emails must be rejected
  assert.equal(isAuthorizedOwnerEmail('niqashrose@gmail.com', false), false);
  assert.equal(isAuthorizedOwnerEmail('member@gmail.com', true), false);
  assert.equal(isAuthorizedOwnerEmail('niqashrose+fake@gmail.com', true), false);
  assert.equal(isAuthorizedOwnerEmail('', true), false);
  assert.equal(isAuthorizedOwnerEmail(null, true), false);
});

test('default payment settings lock Deep Data and Data View at $150 with no fake wallet', () => {
  const defaults = createDefaultPaymentSettings();
  assert.equal(defaults.defaultPriceUsd, 150);
  assert.equal(defaults.deepDataLockedByDefault, true);
  assert.equal(defaults.dataViewLockedByDefault, true);
  assert.equal(defaults.trc20WalletAddress, '');
  assert.equal(defaults.network, 'TRC20');
  assert.equal(defaults.asset, 'USDT');
});

test('validates Binance USDT TRC20 addresses and TXIDs strictly', () => {
  assert.equal(isValidTrc20WalletAddress('T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb'), true);
  assert.equal(isValidTrc20WalletAddress('0x742d35Cc6634C0532925a3b844Bc454e4438f44e'), false);
  assert.equal(isValidTrc20WalletAddress('TShortAddress123'), false);
  assert.equal(isValidTrc20WalletAddress(''), false);

  assert.equal(isValidPaymentTxid('a1b2c3d4e5f678901234567890abcdef'), true);
  assert.equal(isValidPaymentTxid('too-short'), false);
  assert.equal(isValidPaymentTxid('invalid spaces in txid hash 1234567890'), false);
});

test('Deep Data and Data View can be unlocked independently, combined, expired, and revoked', () => {
  const now = Date.UTC(2026, 5, 1, 12, 0, 0);
  const settings = createDefaultPaymentSettings();
  const baseEntitlement = {
    emailLower: 'trader@gmail.com',
    deepDataUnlocked: false,
    deepDataExpiresAt: null,
    dataViewUnlocked: false,
    dataViewExpiresAt: null,
    updatedBy: 'system',
    updatedAt: new Date(now).toISOString(),
  };

  // Locked by default for members
  assert.equal(
    evaluateFeatureAccess({
      feature: 'deep-data',
      isOwner: false,
      memberStatus: 'active',
      settings,
      entitlement: baseEntitlement,
      nowMs: now,
    }).allowed,
    false,
  );
  assert.equal(
    evaluateFeatureAccess({
      feature: 'data-view',
      isOwner: false,
      memberStatus: 'active',
      settings,
      entitlement: baseEntitlement,
      nowMs: now,
    }).allowed,
    false,
  );

  // Unlock Deep Data only -> Data View stays locked
  const futureIso = computeExpiryIso(30, now);
  const deepOnly = applyManualEntitlementMutation({
    current: baseEntitlement,
    feature: 'deep-data',
    action: 'unlock',
    expiresAt: futureIso,
    actorEmail: 'niqashrose@gmail.com',
  });
  assert.equal(
    evaluateFeatureAccess({
      feature: 'deep-data',
      isOwner: false,
      memberStatus: 'active',
      settings,
      entitlement: deepOnly,
      nowMs: now,
    }).allowed,
    true,
  );
  assert.equal(
    evaluateFeatureAccess({
      feature: 'data-view',
      isOwner: false,
      memberStatus: 'active',
      settings,
      entitlement: deepOnly,
      nowMs: now,
    }).allowed,
    false,
  );

  // Expired entitlement denies access
  const expiredMs = now + 31 * 86_400_000;
  assert.equal(isEntitlementActive(deepOnly.deepDataUnlocked, deepOnly.deepDataExpiresAt, expiredMs), false);
  assert.equal(
    evaluateFeatureAccess({
      feature: 'deep-data',
      isOwner: false,
      memberStatus: 'active',
      settings,
      entitlement: deepOnly,
      nowMs: expiredMs,
    }).allowed,
    false,
  );

  // Unlock both -> both allowed, then locked member denies both
  const bothUnlocked = applyManualEntitlementMutation({
    current: baseEntitlement,
    feature: 'both',
    action: 'unlock',
    expiresAt: null, // lifetime
    actorEmail: 'niqashrose12@gmail.com',
  });
  assert.equal(
    evaluateFeatureAccess({
      feature: 'data-view',
      isOwner: false,
      memberStatus: 'active',
      settings,
      entitlement: bothUnlocked,
      nowMs: now,
    }).allowed,
    true,
  );
  const suspendedEval = evaluateFeatureAccess({
    feature: 'data-view',
    isOwner: false,
    memberStatus: 'locked',
    settings,
    entitlement: bothUnlocked,
    nowMs: now,
  });
  assert.equal(suspendedEval.allowed, false);
  assert.equal(suspendedEval.reason, 'member_suspended');

  // Revoke Data View keeps Deep Data intact
  const revokedDataView = applyManualEntitlementMutation({
    current: bothUnlocked,
    feature: 'data-view',
    action: 'revoke',
    expiresAt: null,
    actorEmail: 'niqashrose@gmail.com',
  });
  assert.equal(revokedDataView.deepDataUnlocked, true);
  assert.equal(revokedDataView.dataViewUnlocked, false);

  // Fixed Owner always allowed even with empty entitlement
  assert.equal(
    evaluateFeatureAccess({
      feature: 'deep-data',
      isOwner: true,
      memberStatus: 'active',
      settings,
      entitlement: null,
      nowMs: now,
    }).allowed,
    true,
  );
});
