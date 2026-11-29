export type PrizeStatus = 'UNCLAIMED' | 'PENDING_TRANSFER' | 'TRANSFERRED' | 'TRANSFER_FAILED';
export type Provider = 'GOPAY' | 'OVO' | 'DANA';

export interface PrizeRow {
  id: string; tryoutId: string; tryoutName: string; userId: string; participantName: string; participantEmail: string; rank: number;
  prizeAmount: number; status: PrizeStatus; provider: Provider | null; accountNumber: string | null; accountHolderName: string | null;
  claimedAt: string | null; transferDeadline: string | null; transferredAt: string | null; transferredAmount: number | null;
  transactionReference: string | null; receiptUrl: string | null; failureReason: string | null; correctionRequested: boolean; version: number; overdue: boolean;
}
export interface Summary {
  totalWinners: number; unclaimed: number; pendingTransfers: number; completedTransfers: number; failedTransfers: number; overdueTransfers: number;
  totalPrizeBudget: number; totalTransferred: number; outstandingAmount: number;
}
export interface PrizeDetail {
  claim: PrizeRow & { prizeAmountNumber: number; transferredBy: string | null; failedAt: string | null; claimedAt: string | null };
  history: Array<{ id: string; action: string; actorId: string; createdAt: string; before: unknown; after: Record<string, unknown> }>;
}

export const STATUS_LABEL: Record<PrizeStatus, string> = {
  UNCLAIMED: 'Belum Diklaim', PENDING_TRANSFER: 'Menunggu Transfer', TRANSFERRED: 'Hadiah Telah Ditransfer', TRANSFER_FAILED: 'Transfer Bermasalah',
};
const BRAND: Record<Provider, { label: string; color: string }> = {
  GOPAY: { label: 'GoPay', color: '#00AED6' }, OVO: { label: 'OVO', color: '#4C3494' }, DANA: { label: 'DANA', color: '#118EEA' },
};

/** Brand-colored provider mark. Replace with official logo files in /public/logos/ewallet when available. */
export function ProviderChip({ provider }: { provider: Provider }) {
  const brand = BRAND[provider];
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem', fontWeight: 700 }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/logos/ewallet/${provider.toLowerCase()}.svg`} alt="" height={16} style={{ height: 16, width: 'auto' }} onError={event => { event.currentTarget.style.display = 'none'; }} />
    <span style={{ color: brand.color }}>{brand.label}</span>
  </span>;
}
