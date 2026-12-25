export type PremiumFeatureKey = 'deep-data' | 'data-view';
export type PremiumFeatureSelection = PremiumFeatureKey | 'both';

export type MemberAccountStatus = 'active' | 'locked';
export type PaymentRequestStatus = 'pending' | 'approved' | 'rejected';

export interface MembershipPlan {
  id: string;
  name: string;
  description: string;
  featureScope: PremiumFeatureSelection;
  priceUsd: number;
  durationDays: number | null; // null = lifetime
  badge?: string;
  active: boolean;
}

export interface OwnerPaymentSettings {
  trc20WalletAddress: string;
  network: 'TRC20';
  asset: 'USDT';
  defaultPriceUsd: number;
  deepDataLockedByDefault: boolean;
  dataViewLockedByDefault: boolean;
  paymentInstructions: string;
  plans: MembershipPlan[];
  updatedBy: string;
  updatedAt: string;
}

export interface MemberEntitlementState {
  emailLower: string;
  deepDataUnlocked: boolean;
  deepDataExpiresAt: string | null;
  dataViewUnlocked: boolean;
  dataViewExpiresAt: string | null;
  updatedBy: string;
  updatedAt: string;
}

export interface EntitlementHistoryEntry {
  id: string;
  emailLower: string;
  feature: PremiumFeatureSelection | 'account';
  action:
    | 'unlock'
    | 'lock'
    | 'revoke'
    | 'payment_approved'
    | 'payment_rejected'
    | 'account_locked'
    | 'account_activated';
  expiresAt: string | null;
  note: string;
  actorEmail: string;
  createdAt: string;
}

export interface PaymentRequestRecord {
  id: string;
  uid: string;
  email: string;
  emailLower: string;
  featureRequested: PremiumFeatureSelection;
  planId: string;
  amountUsd: number;
  network: 'TRC20';
  walletAddressUsed: string;
  txid: string;
  memberNote: string;
  status: PaymentRequestStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  grantedDays: number | null;
  createdAt: string;
}

export interface MemberDirectoryRecord {
  emailLower: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'member';
  status: MemberAccountStatus;
  notes: string;
  createdAt: string;
  lastLoginAt: string;
  entitlements: MemberEntitlementState;
  deepDataActive: boolean;
  dataViewActive: boolean;
  pendingPaymentsCount: number;
  approvedPaymentsCount: number;
}

export interface ActiveSessionSummary {
  emailLower: string;
  uid: string;
  email: string;
  role: 'owner' | 'member';
  deviceLabel: string;
  status: string;
  createdAt: number;
  lastSeenAt: number;
  revokedAt: number | null;
}

export interface OwnerAuditEntry {
  id: string;
  action: string;
  target: string;
  details: string;
  actorUid: string;
  actorEmail: string;
  createdAt: string;
}

export interface OwnerOverviewStats {
  fixedOwners: string[];
  totalMembers: number;
  activeMembers: number;
  lockedMembers: number;
  deepDataUnlockedCount: number;
  dataViewUnlockedCount: number;
  pendingPaymentsCount: number;
  approvedPaymentsCount: number;
  rejectedPaymentsCount: number;
  approvedRevenueUsd: number;
  activeSessionsCount: number;
  premiumPriceUsd: number;
  trc20Configured: boolean;
  deepDataLockedByDefault: boolean;
  dataViewLockedByDefault: boolean;
  recentAuditLogs: OwnerAuditEntry[];
}

export interface MemberPremiumStatusResponse {
  ok: true;
  email: string;
  uid: string;
  isOwner: boolean;
  memberStatus: MemberAccountStatus;
  deepDataAllowed: boolean;
  dataViewAllowed: boolean;
  deepDataLockedByDefault: boolean;
  dataViewLockedByDefault: boolean;
  deepDataExpiresAt: string | null;
  dataViewExpiresAt: string | null;
  premiumPriceUsd: number;
  trc20WalletAddress: string;
  network: 'TRC20';
  asset: 'USDT';
  paymentInstructions: string;
  plans: MembershipPlan[];
  paymentRequests: PaymentRequestRecord[];
}
