import type {
  MembershipPlan,
  MemberAccountStatus,
  MemberEntitlementState,
  OwnerPaymentSettings,
  PremiumFeatureKey,
  PremiumFeatureSelection,
} from '../types/ownerPanel.ts';

export const FIXED_OWNER_EMAILS = [
  'niqashrose@gmail.com',
  'niqashrose12@gmail.com',
] as const;

export const DEFAULT_PREMIUM_PRICE_USD = 150;

export const DEFAULT_MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: 'deep-data-150',
    name: 'Deep Data Access',
    description:
      'Unlock real-time institutional liquidity heatmaps, resting order book whale walls, and historical DeepMap replay.',
    featureScope: 'deep-data',
    priceUsd: DEFAULT_PREMIUM_PRICE_USD,
    durationDays: 30,
    badge: 'Institutional Heatmap',
    active: true,
  },
  {
    id: 'data-view-150',
    name: 'Data View Pro',
    description:
      'Unlock multi-exchange perpetual candlestick flow, footprint bars, CVD metrics, liquidations, and derivatives screener.',
    featureScope: 'data-view',
    priceUsd: DEFAULT_PREMIUM_PRICE_USD,
    durationDays: 30,
    badge: 'Order Flow & Derivatives',
    active: true,
  },
  {
    id: 'bundle-all-access',
    name: 'Full Desk Bundle (Deep Data + Data View)',
    description:
      'Combined access to both Deep Data heatmaps and Data View order-flow terminal under a single verified subscription.',
    featureScope: 'both',
    priceUsd: 250,
    durationDays: 30,
    badge: 'Combined Desk',
    active: true,
  },
];

export function createDefaultPaymentSettings(): OwnerPaymentSettings {
  return {
    trc20WalletAddress: '',
    network: 'TRC20',
    asset: 'USDT',
    defaultPriceUsd: DEFAULT_PREMIUM_PRICE_USD,
    deepDataLockedByDefault: true,
    dataViewLockedByDefault: true,
    paymentInstructions:
      'Send exact USDT via the TRON (TRC20) network to the official Binance wallet address shown above, then submit your TXID hash below. An authorized Owner will manually verify and unlock your requested feature.',
    plans: DEFAULT_MEMBERSHIP_PLANS.map((p) => ({ ...p })),
    updatedBy: 'system',
    updatedAt: new Date(0).toISOString(),
  };
}

/**
 * Strictly determines Owner privileges from verified Gmail identity ONLY.
 * Never allows member or client payloads to promote themselves to Owner.
 */
export function isAuthorizedOwnerEmail(
  email: string | null | undefined,
  emailVerified = true,
): boolean {
  if (!emailVerified || !email) return false;
  const normalized = email.trim().toLowerCase();
  return (FIXED_OWNER_EMAILS as readonly string[]).includes(normalized);
}

/**
 * Validates TRON USDT TRC20 address format (Base58Check starting with 'T', 34 chars).
 */
export function isValidTrc20WalletAddress(address: string | null | undefined): boolean {
  if (!address || typeof address !== 'string') return false;
  const trimmed = address.trim();
  return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(trimmed);
}

/**
 * Validates a blockchain transaction hash / TXID submitted by a member.
 */
export function isValidPaymentTxid(txid: string | null | undefined): boolean {
  if (!txid || typeof txid !== 'string') return false;
  const trimmed = txid.trim();
  return /^[a-zA-Z0-9_-]{16,128}$/.test(trimmed);
}

export function normalizeGmail(email: string | null | undefined): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function isValidGmailFormat(email: string | null | undefined): boolean {
  const norm = normalizeGmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(norm) && norm.length <= 160;
}

export function computeExpiryIso(durationDays: number | null | undefined, nowMs = Date.now()): string | null {
  if (durationDays === null || durationDays === undefined || durationDays <= 0) {
    return null;
  }
  const safeDays = Math.min(3650, Math.max(1, Math.round(durationDays)));
  return new Date(nowMs + safeDays * 86_400_000).toISOString();
}

export function isEntitlementActive(
  unlocked: boolean,
  expiresAt: string | null | undefined,
  nowMs = Date.now(),
): boolean {
  if (!unlocked) return false;
  if (!expiresAt) return true;
  const expMs = Date.parse(expiresAt);
  if (!Number.isFinite(expMs)) return false;
  return expMs > nowMs;
}

export interface FeatureAccessEvaluation {
  allowed: boolean;
  reason?: 'auth_required' | 'member_suspended' | 'premium_locked';
  deepDataActive: boolean;
  dataViewActive: boolean;
}

export function evaluateFeatureAccess(params: {
  feature: PremiumFeatureKey;
  isOwner: boolean;
  memberStatus: MemberAccountStatus;
  settings: Pick<OwnerPaymentSettings, 'deepDataLockedByDefault' | 'dataViewLockedByDefault'>;
  entitlement: Pick<
    MemberEntitlementState,
    'deepDataUnlocked' | 'deepDataExpiresAt' | 'dataViewUnlocked' | 'dataViewExpiresAt'
  > | null;
  nowMs?: number;
}): FeatureAccessEvaluation {
  const nowMs = params.nowMs ?? Date.now();

  if (params.isOwner) {
    return {
      allowed: true,
      deepDataActive: true,
      dataViewActive: true,
    };
  }

  if (params.memberStatus === 'locked') {
    return {
      allowed: false,
      reason: 'member_suspended',
      deepDataActive: false,
      dataViewActive: false,
    };
  }

  const deepUnlocked = params.entitlement
    ? isEntitlementActive(params.entitlement.deepDataUnlocked, params.entitlement.deepDataExpiresAt, nowMs)
    : false;
  const dataViewUnlocked = params.entitlement
    ? isEntitlementActive(params.entitlement.dataViewUnlocked, params.entitlement.dataViewExpiresAt, nowMs)
    : false;

  const deepDataActive = !params.settings.deepDataLockedByDefault || deepUnlocked;
  const dataViewActive = !params.settings.dataViewLockedByDefault || dataViewUnlocked;

  const targetActive = params.feature === 'deep-data' ? deepDataActive : dataViewActive;

  return {
    allowed: targetActive,
    reason: targetActive ? undefined : 'premium_locked',
    deepDataActive,
    dataViewActive,
  };
}

export function applyManualEntitlementMutation(params: {
  current: MemberEntitlementState;
  feature: PremiumFeatureSelection;
  action: 'unlock' | 'lock' | 'revoke';
  expiresAt: string | null;
  actorEmail: string;
  nowIso?: string;
}): MemberEntitlementState {
  const nowIso = params.nowIso || new Date().toISOString();
  const next: MemberEntitlementState = { ...params.current, updatedBy: params.actorEmail, updatedAt: nowIso };
  const grant = params.action === 'unlock';

  if (params.feature === 'deep-data' || params.feature === 'both') {
    next.deepDataUnlocked = grant;
    next.deepDataExpiresAt = grant ? params.expiresAt : null;
  }
  if (params.feature === 'data-view' || params.feature === 'both') {
    next.dataViewUnlocked = grant;
    next.dataViewExpiresAt = grant ? params.expiresAt : null;
  }
  return next;
}
