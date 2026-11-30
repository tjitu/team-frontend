export type VerificationStatus = 'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED';
export type SocialItem = 'follow' | 'likeTag' | 'repost';
export type AdminItem = 'follow' | 'like' | 'tag' | 'repost' | 'community';
export interface ParticipantDetails { phoneNumber: string; email: string; school: string }
export interface GrowthConfig {
  enabled: boolean; manualVerification: boolean; profileUrl: string; campaignUrl: string;
  items: Record<'follow' | 'likeTag' | 'repost', { enabled: boolean; required: boolean }>;
  prize: { enabled: boolean; winners: number; type: string; info: string };
  community: { enabled: boolean; url: string };
}
export interface GrowthConfiguration { config: GrowthConfig; version: number }
export interface VerificationRow {
  id: string; userId: string; name: string; email: string; instagramUsername: string | null;
  status: VerificationStatus; submittedAt: string; version: number; approvalMethod: string | null;
  repostEnabled: boolean; repostChecked: boolean;
  contactDetails?: Partial<ParticipantDetails>;
  registrationMethod?: 'FREE' | 'COIN' | 'PREMIUM' | null;
  verifiedAt?: string | null;
}
export interface VerificationDetail extends VerificationRow {
  submittedChecklist: Partial<Record<SocialItem, boolean>>;
  adminChecklist: Partial<Record<AdminItem, boolean>>;
  configSnapshot: GrowthConfig; verifiedAt: string | null; verifiedBy: string | null;
  rejectionReasons: string[];
}
export interface VerificationHistory {
  id: string; action: string; actorId: string; createdAt: string;
  after: { status: VerificationStatus; rejectionReasons: string[]; instagramUsername: string | null };
}
export interface VerificationQueue {
  items: VerificationRow[]; summary: { total: number; pending: number; approved: number; rejected: number };
  page: number; limit: number;
}
export const statusLabels: Record<VerificationStatus, string> = {
  PENDING_VERIFICATION: 'Menunggu verifikasi', APPROVED: 'Disetujui', REJECTED: 'Ditolak',
};
export const rejectionOptions = [
  'Belum follow Instagram @jituptn.', 'Belum like postingan tryout.', 'Belum tag 3 teman.',
  'Belum repost campaign.', 'Username Instagram tidak ditemukan.',
  'Aktivitas Instagram tidak dapat diverifikasi.',
  'Akun Instagram privat sehingga tidak dapat diperiksa.',
];
export const formatGrowthDate = (value: string) => new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
}).format(new Date(value));
export function verificationItems(config: GrowthConfig): Array<{ key: AdminItem; label: string; required: boolean }> {
  const result: Array<{ key: AdminItem; label: string; required: boolean }> = [];
  if (config.items.follow.enabled) result.push({ key: 'follow', label: 'Follow Instagram @jituptn', required: config.items.follow.required });
  const likeTag = config.items.likeTag, repost = config.items.repost;
  if (likeTag.enabled || repost?.enabled) result.push({ key: 'like', label: 'Like postingan campaign',
    required: (likeTag.enabled && likeTag.required) || Boolean(repost?.enabled && repost.required) });
  if (likeTag.enabled) result.push({ key: 'tag', label: 'Tag 3 teman di postingan campaign', required: likeTag.required });
  if (repost?.enabled) result.push({ key: 'repost', label: 'Repost campaign', required: repost.required });
  return result;
}
