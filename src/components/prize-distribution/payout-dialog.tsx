'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import styles from '../registration-growth/growth.module.css';
import { formatRupiah, formatWib, fromJakartaInput, toJakartaInput } from '../tryout-lifecycle/format';
import { ProviderChip, STATUS_LABEL, type PrizeDetail } from './types';

export function PayoutDialog({ mode, claimId, onClose, onChanged }: {
  mode: 'detail' | 'transferred' | 'failed'; claimId: string; onClose: () => void; onChanged: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<PrizeDetail | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [retry, setRetry] = useState(0);
  const [amount, setAmount] = useState(''), [when, setWhen] = useState(toJakartaInput(new Date().toISOString())), [reference, setReference] = useState(''), [receipt, setReceipt] = useState('');
  const [reason, setReason] = useState(''), [allowCorrection, setAllowCorrection] = useState(true), [confirmed, setConfirmed] = useState(false);
  const path = `/team/control-center/prizes/${encodeURIComponent(claimId)}`;
  useEffect(() => { dialog.current?.showModal(); return () => { dialog.current?.close(); }; }, []);
  useEffect(() => {
    let cancelled = false; setDetail(null); setError('');
    api.get<PrizeDetail>(path, { force: true }).then(value => {
      if (!cancelled) { setDetail(value); setAmount(String(value.claim.prizeAmount ?? value.claim.prizeAmountNumber)); }
    }).catch(cause => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Klaim gagal dimuat.'); });
    return () => { cancelled = true; };
  }, [path, retry]);
  const claim = detail?.claim;

  async function submit(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); onChanged(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Tindakan gagal.'); }
    finally { setBusy(false); }
  }
  const transferReady = confirmed && Number(amount) > 0 && when && (!receipt || /^https:\/\/\S+$/.test(receipt.trim()));
  const title = mode === 'transferred' ? 'Tandai Sudah Ditransfer' : mode === 'failed' ? 'Tandai Transfer Bermasalah' : 'Detail Hadiah';

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="payout-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <header className={styles.header}><div><h3 id="payout-title">{title}</h3>{claim && <p>{claim.participantName}<br /><span className={styles.muted}>{claim.tryoutName} · peringkat #{claim.rank}</span></p>}</div>
      <button className="button button-secondary" type="button" disabled={busy} onClick={onClose}>Tutup</button></header>
    {error && <p role="alert" className={styles.error}>{error} <button type="button" className="table-action-btn" onClick={() => setRetry(v => v + 1)}>Muat ulang</button></p>}
    {!claim ? <p>Memuat klaim...</p> : <>
      <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '.35rem 1rem', fontSize: '.85rem' }}>
        <dt>Status</dt><dd>{STATUS_LABEL[claim.status]}</dd>
        <dt>Nominal hadiah</dt><dd>{formatRupiah(claim.prizeAmount)}</dd>
        <dt>E-wallet</dt><dd>{claim.provider ? <ProviderChip provider={claim.provider} /> : '-'}</dd>
        <dt>Nomor e-wallet</dt><dd>{claim.accountNumber ?? '-'}</dd>
        <dt>Nama pemilik akun</dt><dd>{claim.accountHolderName ?? '-'}</dd>
        <dt>Diklaim</dt><dd>{formatWib(claim.claimedAt)}</dd>
        <dt>Batas transfer</dt><dd>{formatWib(claim.transferDeadline)}{claim.overdue ? ' (terlambat)' : ''}</dd>
        {claim.status === 'TRANSFERRED' && <><dt>Ditransfer</dt><dd>{formatWib(claim.transferredAt)} · {formatRupiah(claim.transferredAmount)}</dd>
          <dt>Referensi</dt><dd>{claim.transactionReference ?? '-'}</dd>
          <dt>Bukti</dt><dd>{claim.receiptUrl ? <a href={claim.receiptUrl} target="_blank" rel="noopener noreferrer">Buka bukti transfer</a> : '-'}</dd></>}
        {claim.failureReason && <><dt>Alasan gagal</dt><dd>{claim.failureReason}</dd></>}
      </dl>

      {mode === 'transferred' && <form className={styles.checklist} onSubmit={event => { event.preventDefault(); if (!transferReady) return;
        void submit(() => api.post(`${path}/transferred`, { version: claim.version, amount: Number(amount), transferDate: fromJakartaInput(when),
          reference: reference.trim() || undefined, receiptUrl: receipt.trim() || undefined })); }}>
        <label className="field-label">Nominal ditransfer (Rp)<input className="field-input" type="number" min={1} required value={amount} onChange={e => setAmount(e.target.value)} /></label>
        <label className="field-label">Tanggal transfer (WIB)<input className="field-input" type="datetime-local" required value={when} onChange={e => setWhen(e.target.value)} /></label>
        <label className="field-label">Referensi transaksi (opsional)<input className="field-input" maxLength={100} value={reference} onChange={e => setReference(e.target.value)} /></label>
        <label className="field-label">Tautan bukti transfer HTTPS (opsional)<input className="field-input" type="url" value={receipt} onChange={e => setReceipt(e.target.value)} /></label>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> Saya sudah mentransfer {formatRupiah(Number(amount))} ke {claim.provider} {claim.accountNumber} a.n. {claim.accountHolderName}. Peserta akan diberi tahu.</label>
        <div className={styles.actions}><button className="button button-primary" type="submit" disabled={busy || !transferReady}>{busy ? 'Menyimpan...' : 'Konfirmasi transfer'}</button></div>
      </form>}

      {mode === 'failed' && <form className={styles.checklist} onSubmit={event => { event.preventDefault(); if (reason.trim().length < 3 || !confirmed) return;
        void submit(() => api.post(`${path}/failed`, { version: claim.version, reason: reason.trim(), allowCorrection })); }}>
        <label className="field-label">Alasan transfer bermasalah<textarea className="field-input" required minLength={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label>
        <label><input type="checkbox" checked={allowCorrection} onChange={e => setAllowCorrection(e.target.checked)} /> Izinkan peserta memperbarui data e-wallet</label>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> Saya konfirmasi transfer ini bermasalah. Peserta akan diberi tahu.</label>
        <div className={styles.actions}><button className="button button-primary" type="submit" disabled={busy || reason.trim().length < 3 || !confirmed}>{busy ? 'Menyimpan...' : 'Simpan status gagal'}</button></div>
      </form>}

      {mode === 'detail' && claim.status === 'TRANSFER_FAILED' && !claim.correctionRequested &&
        <div className={styles.actions}><button type="button" className="button button-secondary" disabled={busy}
          onClick={() => void submit(() => api.post(`${path}/request-correction`, { version: claim.version }))}>Minta peserta perbarui data e-wallet</button></div>}

      <details className={styles.history} open={mode === 'detail'}><summary>Riwayat klaim ({detail.history.length})</summary>
        {detail.history.map(item => <p key={item.id}><strong>{item.action}</strong> · {formatWib(item.createdAt)} WIB<br /><span className={styles.muted}>Oleh {item.actorId}</span></p>)}
      </details>
    </>}
  </dialog>;
}
