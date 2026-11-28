import { verificationItems, type AdminItem, type VerificationDetail } from './types';

export interface BulkReviewEntry {
  id: string;
  registration?: VerificationDetail;
  checks: Partial<Record<AdminItem, boolean>>;
  error?: string;
}

export function isBulkReviewReady(entry: BulkReviewEntry): boolean {
  return entry.registration?.status === 'PENDING_VERIFICATION' &&
    verificationItems(entry.registration.configSnapshot).every(item => !item.required || entry.checks[item.key] === true);
}

export async function submitBulkApprovals(entries: BulkReviewEntry[], save: (entry: BulkReviewEntry) => Promise<unknown>,
  onResult: (id: string, error?: string) => void) {
  if (!entries.length || !entries.every(isBulkReviewReady)) return;
  for (const entry of entries) {
    try { await save(entry); onResult(entry.id); }
    catch (cause) { onResult(entry.id, cause instanceof Error ? cause.message : 'Persetujuan gagal disimpan.'); }
  }
}
