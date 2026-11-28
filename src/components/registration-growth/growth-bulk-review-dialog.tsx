'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { OperationalDialog } from '../ui/operational-dialog';
import { isBulkReviewReady, submitBulkApprovals, type BulkReviewEntry } from './growth-bulk-review';
import { verificationItems, type AdminItem, type VerificationDetail } from './types';
import styles from './growth.module.css';

export function GrowthBulkReviewDialog({ tryoutId, ids, onClose }: {
  tryoutId: string; ids: string[]; onClose: (changed: boolean) => void;
}) {
  const titleId = useId();
  const [entries, setEntries] = useState<BulkReviewEntry[]>(ids.map(id => ({ id, checks: {} })));
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(0);
  const saving = useRef(false);
  const path = `/team/control-center/tryouts/${encodeURIComponent(tryoutId)}/registrations`;
  const fetchEntry = useCallback(async (id: string): Promise<BulkReviewEntry> => {
    try {
      const { registration } = await api.get<{ registration: VerificationDetail }>(`${path}/${encodeURIComponent(id)}`, { force: true });
      return { id, registration, checks: registration.adminChecklist,
        error: registration.status !== 'PENDING_VERIFICATION' ? 'Status sudah berubah. Keluarkan dari pilihan ini.' : undefined };
    } catch (cause) { return { id, checks: {}, error: cause instanceof Error ? cause.message : 'Pengajuan gagal dimuat.' }; }
  }, [path]);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      for (let index = 0; index < ids.length; index += 4) {
        const batch = await Promise.all(ids.slice(index, index + 4).map(fetchEntry));
        if (cancelled) return;
        setEntries(value => value.map(entry => batch.find(item => item.id === entry.id) ?? entry));
      }
      if (!cancelled) setLoading(false);
    }
    void load();
    return () => { cancelled = true; };
  }, [ids, fetchEntry]);
  function check(id: string, key: AdminItem, checked: boolean) {
    setEntries(value => value.map(entry => entry.id === id ? { ...entry, checks: { ...entry.checks, [key]: checked } } : entry));
  }
  async function reload(id: string) {
    setLoading(true);
    const entry = await fetchEntry(id);
    setEntries(value => value.map(item => item.id === id ? entry : item));
    setLoading(false);
  }
  async function approve() {
    if (saving.current || loading || !entries.length || !entries.every(isBulkReviewReady)) return;
    saving.current = true; setBusy(true);
    try {
      await submitBulkApprovals(entries, entry => api.post(`${path}/${encodeURIComponent(entry.id)}/review`, {
        action: 'APPROVE', version: entry.registration!.version, checklist: entry.checks,
      }), (id, error) => {
        if (error) setEntries(value => value.map(entry => entry.id === id ? { ...entry, error } : entry));
        else { setEntries(value => value.filter(entry => entry.id !== id)); setCompleted(value => value + 1); }
      });
    } finally { saving.current = false; setBusy(false); }
  }
  const ready = entries.filter(isBulkReviewReady).length;
  return <OperationalDialog wide labelledBy={titleId} busy={busy} onClose={() => onClose(completed > 0)}>
    <header className={styles.header}><div><h3 id={titleId}>Verifikasi beberapa pendaftaran</h3>
      <p className={styles.muted}>Periksa checklist setiap peserta di sini, lalu setujui pilihan dalam satu langkah.</p></div>
      <button className="button button-secondary" type="button" disabled={busy} onClick={() => onClose(completed > 0)}>Tutup</button></header>
    <div className={styles.reviewBody} aria-busy={loading || busy}>
      {loading && <p role="status">Memuat pengajuan...</p>}
      {completed > 0 && <p role="status">{completed} pendaftaran berhasil disetujui.</p>}
      {!entries.length && <p>Semua pilihan telah diproses.</p>}
      {entries.map(entry => <article key={entry.id} className={styles.bulkCard}>
        <h4>{entry.registration?.name ?? 'Pengajuan belum dimuat'}</h4>
        {entry.error && <p role="alert" className={styles.error}>{entry.error}</p>}
        {entry.registration && <>
          <p className={styles.muted}>{entry.registration.email}<br />WhatsApp: {entry.registration.contactDetails?.phoneNumber ?? '—'}<br />Sekolah: {entry.registration.contactDetails?.school ?? '—'}</p>
          <nav className={styles.links} aria-label={`Tautan ${entry.registration.name}`}>
            {entry.registration.instagramUsername && <a href={`https://www.instagram.com/${encodeURIComponent(entry.registration.instagramUsername)}/`} target="_blank" rel="noopener noreferrer">@{entry.registration.instagramUsername}</a>}
            <a href={entry.registration.configSnapshot.profileUrl} target="_blank" rel="noopener noreferrer">Profil JITU</a>
            {entry.registration.configSnapshot.campaignUrl && <a href={entry.registration.configSnapshot.campaignUrl} target="_blank" rel="noopener noreferrer">Postingan kampanye</a>}
            {entry.registration.configSnapshot.items.community?.enabled && <a href={entry.registration.configSnapshot.community.url} target="_blank" rel="noopener noreferrer">Komunitas JITU</a>}
          </nav>
          <fieldset className={styles.checklist} disabled={busy || loading || entry.registration.status !== 'PENDING_VERIFICATION'}><legend>Pemeriksaan admin untuk {entry.registration.name}</legend>
            {verificationItems(entry.registration.configSnapshot).map(item => <label key={item.key}><input type="checkbox" checked={Boolean(entry.checks[item.key])}
              onChange={event => check(entry.id, item.key, event.target.checked)} /><span>{item.label}{!item.required && ' · opsional'}</span></label>)}
          </fieldset>
        </>}
        {entry.error && <button className="button button-secondary" type="button" disabled={busy || loading} onClick={() => void reload(entry.id)}>Muat ulang pengajuan</button>}
        <button className="table-action-btn" type="button" disabled={busy || loading} onClick={() => setEntries(value => value.filter(item => item.id !== entry.id))}>Keluarkan dari pilihan</button>
      </article>)}
    </div>
    <footer className={styles.bulkFooter}><span>{ready} dari {entries.length} pilihan siap disetujui</span>
      <button className="button button-primary" type="button" disabled={loading || busy || !entries.length || ready !== entries.length}
        onClick={() => void approve()}>{busy ? 'Menyetujui...' : `Setujui ${entries.length} pendaftaran`}</button></footer>
  </OperationalDialog>;
}
