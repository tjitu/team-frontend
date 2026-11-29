'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import styles from '../registration-growth/growth.module.css';
import { ChecklistView, type LifecycleChecklistItem } from './lifecycle-checklist';
import { formatRupiah, fromJakartaInput, toJakartaInput } from './format';

interface Lifecycle {
  managed: boolean; published: boolean; registrationState: 'OPEN' | 'CLOSED'; registrationOpen: boolean;
  registrationOpensAt: string | null; registrationClosesAt: string | null; registrationOpenedAt: string | null;
  examStart: string | null; examEnd: string | null; resultReleaseAt: string | null;
  campaignPublished: boolean; campaignPublishedAt: string | null;
  methodSettings: { free: boolean; coin: boolean; premium: boolean }; fullyFree: boolean; fullyFreeFlag: boolean; solutionPrice: number;
  communityUrl: string; communityUrlOverride: string | null; resultsPublished: boolean; resultsPublishedAt: string | null;
  prize: { enabled: boolean; winnerCount: number; type: string; info: string; claimOpen: boolean; tiers: Array<{ rank: number; amount: number }>; budget: number };
  leaderboardHighlightCount: number;
  version: number;
}
interface Readiness { examEnded: boolean; activeAttempts: number; finishedAttempts: number; lateAttempts: number; pendingVerifications: number;
  prizeProblem: string | null; prizeValid: boolean; scoringReady: boolean; leaderboardReady: boolean; ready: boolean; alreadyPublished: boolean }
interface Payload { lifecycle: Lifecycle; readiness: Readiness; growth: { campaignUrl: string; curationStatus: string; isPublic: boolean }; checklist: LifecycleChecklistItem[] }

const base = (id: string) => `/team/control-center/tryouts/${encodeURIComponent(id)}/lifecycle`;

/** Publication, registration, results and prize configuration for one tryout. Business rules are enforced server-side. */
export function LifecycleSection({ tryoutId, disabled }: { tryoutId: string; disabled?: boolean }) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [retry, setRetry] = useState(0);
  const [form, setForm] = useState<{ free: boolean; coin: boolean; premium: boolean; fullyFree: boolean; opens: string; closes: string; release: string;
    highlightCount: number; community: string; prizeEnabled: boolean; winners: number; prizeType: string; prizeInfo: string; claimOpen: boolean; tiers: string[] } | null>(null);

  const hydrate = useCallback((payload: Payload) => {
    const l = payload.lifecycle;
    setData(payload);
    setForm({
      free: l.methodSettings.free, coin: l.methodSettings.coin, premium: l.methodSettings.premium, fullyFree: l.fullyFreeFlag,
      opens: toJakartaInput(l.registrationOpensAt), closes: toJakartaInput(l.registrationClosesAt), release: toJakartaInput(l.resultReleaseAt),
      community: l.communityUrlOverride ?? '', prizeEnabled: l.prize.enabled, winners: l.prize.winnerCount, prizeType: l.prize.type, prizeInfo: l.prize.info,
      claimOpen: l.prize.claimOpen, highlightCount: l.leaderboardHighlightCount ?? 10,
      tiers: Array.from({ length: l.prize.winnerCount }, (_, index) => String(l.prize.tiers.find(tier => tier.rank === index + 1)?.amount ?? '')),
    });
  }, []);
  const load = useCallback(async () => {
    setError('');
    try { hydrate(await api.get<Payload>(base(tryoutId), { force: true })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Siklus tryout gagal dimuat.'); }
  }, [tryoutId, hydrate]);
  useEffect(() => { setData(null); void load(); }, [load, retry]);

  const budget = useMemo(() => (form?.tiers ?? []).reduce((sum, value) => sum + (Number(value) || 0), 0), [form?.tiers]);
  if (!data || !form) return <section className={styles.settings}><h3>Siklus Tryout</h3>{error ? <p role="alert" className={styles.error}>{error} <button type="button" className="table-action-btn" onClick={() => setRetry(v => v + 1)}>Muat ulang</button></p> : <p>Memuat siklus tryout...</p>}</section>;
  const { lifecycle: l, readiness: r, growth } = data;
  const locked = Boolean(disabled) || busy;
  const set = (patch: Partial<typeof form>) => setForm(value => value && ({ ...value, ...patch }));

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true); setError(''); setNotice('');
    try { await action(); await load(); setNotice(success); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Tindakan gagal.'); }
    finally { setBusy(false); }
  }
  function save() {
    if (!form) return;
    const tiers = form.tiers.map((value, index) => ({ rank: index + 1, amount: Number(value) })).filter(tier => tier.amount > 0);
    return run(() => api.patch(base(tryoutId), {
      version: l.version, freeEnabled: form.free, coinEnabled: form.coin, premiumEnabled: form.premium, fullyFree: form.fullyFree,
      registrationOpensAt: fromJakartaInput(form.opens), registrationClosesAt: fromJakartaInput(form.closes), resultReleaseAt: fromJakartaInput(form.release),
      communityUrl: form.community.trim() || null, leaderboardHighlightCount: form.highlightCount,
      ...(l.resultsPublished ? { prizeClaimOpen: form.claimOpen } : {
        prizeEnabled: form.prizeEnabled, prizeWinnerCount: form.winners, prizeType: form.prizeType.trim() || 'Saldo E-Wallet', prizeInfo: form.prizeInfo.trim() || null,
        prizeClaimOpen: form.claimOpen, prizeTiers: form.prizeEnabled ? tiers : [] }),
    }), 'Pengaturan siklus tersimpan.');
  }
  function resizeTiers(count: number) {
    const size = Math.min(100, Math.max(1, Math.floor(count) || 1));
    setForm(value => value && ({ ...value, winners: size, tiers: Array.from({ length: size }, (_, index) => value.tiers[index] ?? '') }));
  }
  const paidAvailable = l.solutionPrice > 0;

  return <fieldset className={styles.settings} disabled={locked}>
    <legend>Siklus Tryout</legend>
    {!l.managed && <p className={styles.muted}>Tryout lama: pendaftaran terbuka sampai ujian berakhir dan hasil rilis otomatis saat ujian berakhir.
      {' '}<button type="button" className="table-action-btn" onClick={() => { if (window.confirm('Aktifkan siklus terkelola? Hasil tidak akan dirilis otomatis lagi dan harus dipublikasikan admin.')) void run(() => api.patch(base(tryoutId), { version: l.version, managed: true }), 'Siklus terkelola aktif.'); }}>Aktifkan siklus terkelola</button></p>}
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {notice && <p role="status">{notice}</p>}

    <h4>Publikasi &amp; Jadwal</h4>
    <p className={styles.muted}>Katalog: {growth.curationStatus === 'PUBLISHED' && growth.isPublic ? 'Dipublikasikan' : 'Belum dipublikasikan'} · Ujian {l.examStart ? new Date(l.examStart).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }) : '-'} s.d. {l.examEnd ? new Date(l.examEnd).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }) : '-'} WIB</p>
    <div className={styles.grid}>
      <label className="field-label">Pendaftaran dibuka (WIB, default H-2)<input className="field-input" type="datetime-local" value={form.opens} onChange={e => set({ opens: e.target.value })} /></label>
      <label className="field-label">Pendaftaran ditutup (WIB, default akhir ujian)<input className="field-input" type="datetime-local" value={form.closes} onChange={e => set({ closes: e.target.value })} /></label>
      <label className="field-label">Rilis hasil (WIB, default H+1)<input className="field-input" type="datetime-local" value={form.release} onChange={e => set({ release: e.target.value })} /></label>
    </div>

    <h4>Pendaftaran &amp; Growth</h4>
    <div className={styles.requirements}>
      <label className="control-check"><input type="checkbox" checked={form.free} onChange={e => set({ free: e.target.checked })} /> Pendaftaran Gratis</label>
      <label className="control-check"><input type="checkbox" checked={form.coin} disabled={!paidAvailable} onChange={e => set({ coin: e.target.checked })} /> Pendaftaran Coin{!paidAvailable && ' (tidak tersedia: biaya pembahasan 0)'}</label>
      <label className="control-check"><input type="checkbox" checked={form.premium} disabled={!paidAvailable} onChange={e => set({ premium: e.target.checked })} /> Pendaftaran Premium{!paidAvailable && ' (tidak tersedia: biaya pembahasan 0)'}</label>
    </div>
    <label className="field-label">Link Komunitas JITU tryout ini (opsional, kosong = pakai link default)<input className="field-input" type="url" value={form.community} placeholder="https://chat.whatsapp.com/..." onChange={e => set({ community: e.target.value })} /></label>
    <p className={styles.muted}>URL kampanye Instagram: {growth.campaignUrl ? <a href={growth.campaignUrl} target="_blank" rel="noopener noreferrer">{growth.campaignUrl}</a> : 'belum diisi (atur di Pendaftaran Gratis)'}.
      {' '}Simpan perubahan tryout lebih dulu bila URL baru diubah.</p>
    <div className={styles.actions}>
      <button type="button" className="button button-secondary" disabled={l.registrationState === 'OPEN' && l.campaignPublished}
        onClick={() => void run(() => api.post(`${base(tryoutId)}/campaign-confirmation`, { confirmed: !l.campaignPublished }), l.campaignPublished ? 'Konfirmasi kampanye dibatalkan.' : 'Kampanye terkonfirmasi dipublikasikan.')}>
        {l.campaignPublished ? 'Batalkan konfirmasi kampanye' : 'Konfirmasi kampanye Instagram sudah terbit'}</button>
      {l.registrationState === 'OPEN'
        ? <button type="button" className="button button-secondary" onClick={() => void run(() => api.post(`${base(tryoutId)}/registration/close`, {}), 'Pendaftaran ditutup.')}>Tutup pendaftaran</button>
        : <button type="button" className="button button-primary" onClick={() => void run(() => api.post(`${base(tryoutId)}/registration/open`, {}), 'Pendaftaran dibuka untuk semua metode.')}>Buka pendaftaran</button>}
    </div>
    <p className={styles.muted}>Status: {l.registrationOpen ? 'Terbuka' : l.registrationState === 'OPEN' ? 'Menunggu jadwal / sudah lewat' : 'Tertutup'}
      {l.registrationOpenedAt && ` · dibuka ${new Date(l.registrationOpenedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' })} WIB`}</p>

    <h4>Hasil &amp; Pembahasan</h4>
    <label className="control-check"><input type="checkbox" checked={form.fullyFree} onChange={e => set({ fullyFree: e.target.checked })} /> Tryout sepenuhnya gratis (semua peserta terdaftar mendapat pembahasan)</label>
    <p className={styles.muted}>Tanpa opsi ini: peserta Gratis hanya mendapat skor, ranking, dan leaderboard; Coin dan Premium mendapat pembahasan sesuai hak masing-masing.{l.fullyFree && ' Saat ini diperlakukan sepenuhnya gratis.'}</p>
    <ul className={styles.muted}>
      <li>Ujian selesai: {r.examEnded ? 'ya' : 'belum'} · Peserta aktif: {r.activeAttempts} · Selesai: {r.finishedAttempts}{r.lateAttempts > 0 && ` · Terlambat (tidak diperingkat): ${r.lateAttempts}`}</li>
      <li>Skor IRT final: {r.scoringReady ? 'siap' : 'belum siap'} · Leaderboard: {r.leaderboardReady ? 'siap' : 'belum siap'} · Menunggu verifikasi: {r.pendingVerifications}</li>
      {r.prizeProblem && <li className={styles.error}>{r.prizeProblem}</li>}
    </ul>
    {l.resultsPublished
      ? <p role="status">Hasil dipublikasikan {l.resultsPublishedAt && new Date(l.resultsPublishedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' })} WIB.</p>
      : <div className={styles.actions}>
        <button type="button" className="button button-primary" disabled={!r.examEnded || !r.prizeValid || (r.activeAttempts > 0)}
          onClick={() => { if (window.confirm('Publikasikan skor IRT, ranking, pembahasan, dan pemenang sekarang? Tindakan ini tidak dapat dibatalkan.')) void run(() => api.post(`${base(tryoutId)}/results/publish`, {}), 'Hasil dipublikasikan.'); }}>Publikasikan hasil</button>
        {r.activeAttempts > 0 && r.examEnded && <button type="button" className="button button-secondary"
          onClick={() => { if (window.confirm(`Masih ada ${r.activeAttempts} peserta yang sedang mengerjakan. Tetap publikasikan?`)) void run(() => api.post(`${base(tryoutId)}/results/publish`, { force: true }), 'Hasil dipublikasikan.'); }}>Publikasikan paksa</button>}
      </div>}

    <h4>Leaderboard</h4>
    <label className="field-label">Jumlah peringkat teratas yang disorot
      <input className="field-input" type="number" min={0} max={100} step={1} value={form.highlightCount}
        onChange={e => set({ highlightCount: Number(e.target.value) })} />
    </label>
    <p className={styles.muted}>Isi 5 untuk menyorot 5 besar, 10 untuk 10 besar, atau 0 untuk menonaktifkan. Berlaku untuk peringkat nasional tryout ini dan tetap bisa diubah setelah hasil final.</p>

    <h4>Hadiah</h4>
    <label className="control-check"><input type="checkbox" checked={form.prizeEnabled} disabled={l.resultsPublished} onChange={e => set({ prizeEnabled: e.target.checked })} /> Aktifkan hadiah</label>
    {form.prizeEnabled && <>
      <div className={styles.grid}>
        <label className="field-label">Jumlah pemenang<input className="field-input" type="number" min={1} max={100} value={form.winners} disabled={l.resultsPublished} onChange={e => resizeTiers(Number(e.target.value))} /></label>
        <label className="field-label">Jenis hadiah<input className="field-input" maxLength={80} value={form.prizeType} disabled={l.resultsPublished} onChange={e => set({ prizeType: e.target.value })} /></label>
        <label className="field-label">Catatan hadiah (opsional)<input className="field-input" maxLength={500} value={form.prizeInfo} disabled={l.resultsPublished} onChange={e => set({ prizeInfo: e.target.value })} /></label>
      </div>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Peringkat</th><th>Nominal (Rp)</th></tr></thead>
        <tbody>{form.tiers.map((value, index) => <tr key={index}><td>#{index + 1}</td>
          <td><input className="field-input" type="number" min={1} max={100000000} step={1000} value={value} disabled={l.resultsPublished} aria-label={`Nominal hadiah peringkat ${index + 1}`}
            onChange={e => set({ tiers: form.tiers.map((item, position) => position === index ? e.target.value : item) })} /></td></tr>)}</tbody></table></div>
      <p><strong>Total anggaran hadiah: {formatRupiah(budget)}</strong></p>
      <label className="control-check"><input type="checkbox" checked={form.claimOpen} onChange={e => set({ claimOpen: e.target.checked })} /> Klaim hadiah dibuka</label>
    </>}

    <div className={styles.actions}><button type="button" className="button button-primary" onClick={() => void save()}>Simpan pengaturan siklus</button></div>

    <h4>Checklist Operasional</h4>
    <ChecklistView items={data.checklist} />
  </fieldset>;
}
