'use client';

import { useId, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { OperationalDialog } from './ui/operational-dialog';
import styles from './registration-growth/growth.module.css';

interface RemovalTarget {
  userId: string;
  name: string;
  attemptId?: string;
  verificationId?: string;
  version?: number;
}

export function registrationRemovalPath(tryoutId: string, target: RemovalTarget) {
  const query = new URLSearchParams();
  if (target.attemptId) query.set('attemptId', target.attemptId);
  if (target.verificationId) query.set('verificationId', target.verificationId);
  if (target.version) query.set('version', String(target.version));
  return `/team/control-center/tryouts/${encodeURIComponent(tryoutId)}/participants/${encodeURIComponent(target.userId)}/registration?${query}`;
}

export function RemoveTryoutRegistration({ tryoutId, participant, disabled, onRemoved }: {
  tryoutId: string; participant: RemovalTarget; disabled?: boolean; onRemoved: () => void | Promise<void>;
}) {
  const titleId = useId();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const submitting = useRef(false);
  async function remove() {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    try {
      await api.delete(registrationRemovalPath(tryoutId, participant));
      setOpen(false);
      await onRemoved();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Pendaftaran gagal dihapus. Coba lagi.'); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <>
    <button type="button" className="table-action-btn danger-action" disabled={disabled || busy}
      onClick={() => { setError(''); setOpen(true); }}>Hapus pendaftaran</button>
    {open && <OperationalDialog labelledBy={titleId} busy={busy} onClose={() => setOpen(false)}>
      <header className={styles.header}><h3 id={titleId}>Hapus pendaftaran {participant.name}?</h3></header>
      <div className={styles.reviewBody}>
        <p>Pendaftaran, pengajuan verifikasi, jawaban, dan hasil pengerjaan peserta untuk tryout ini akan dihapus. Tindakan ini tidak dapat dibatalkan.</p>
        <p>Hak pembahasan yang sudah dibeli tetap tersimpan. Coin tidak dikembalikan. Peserta bisa mendaftar lagi selama pendaftaran masih dibuka.</p>
        <p className={styles.muted}>Pendaftaran yang sudah terkait hasil final atau hadiah tidak dapat dihapus.</p>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <button type="button" className="button button-secondary" disabled={busy} onClick={() => setOpen(false)}>Batal</button>
          <button type="button" className="button danger-action" disabled={busy} onClick={() => void remove()}>{busy ? 'Menghapus...' : 'Hapus pendaftaran'}</button>
        </div>
      </div>
    </OperationalDialog>}
  </>;
}
