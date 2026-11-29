'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import styles from '../registration-growth/growth.module.css';
import { formatRupiah, formatWib, formatWibDate } from '../tryout-lifecycle/format';
import { PayoutDialog } from './payout-dialog';
import { HolidayManager } from './holiday-manager';
import { ProviderChip, STATUS_LABEL, type PrizeRow, type PrizeStatus, type Summary } from './types';

interface Props { tryouts: Array<{ id: string; title: string }> }
interface ListResponse { items: PrizeRow[]; total: number; page: number; limit: number }

/** Manual prize payout tracker. It records transfers made outside JITU; it never moves money. */
export function PrizeDistribution({ tryouts }: Props) {
  const [filters, setFilters] = useState({ tryoutId: '', status: '', provider: '', claimedFrom: '', claimedTo: '', deadlineFrom: '', deadlineTo: '', overdue: false });
  const [page, setPage] = useState(0), [refresh, setRefresh] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null), [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [dialog, setDialog] = useState<{ mode: 'detail' | 'transferred' | 'failed'; id: string } | null>(null);
  const request = useRef(0);
  const load = useCallback(async () => {
    const generation = ++request.current;
    const query = new URLSearchParams({ page: String(page), limit: '50' });
    (Object.entries(filters) as Array<[string, string | boolean]>).forEach(([key, value]) => { if (value) query.set(key, value === true ? 'true' : String(value)); });
    setLoading(true); setError('');
    try {
      const [list, totals] = await Promise.all([
        api.get<ListResponse>(`/team/control-center/prizes?${query}`, { force: true }),
        api.get<Summary>(`/team/control-center/prizes/summary${filters.tryoutId ? `?tryoutId=${encodeURIComponent(filters.tryoutId)}` : ''}`, { force: true }),
      ]);
      if (generation === request.current) { setData(list); setSummary(totals); }
    } catch (cause) { if (generation === request.current) setError(cause instanceof Error ? cause.message : 'Data hadiah gagal dimuat.'); }
    finally { if (generation === request.current) setLoading(false); }
  }, [filters, page]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 200); return () => { clearTimeout(timer); request.current += 1; }; }, [load, refresh]);
  const set = (patch: Partial<typeof filters>) => { setFilters(value => ({ ...value, ...patch })); setPage(0); };

  const metrics: Array<[string, string]> = summary ? [
    ['Total pemenang', String(summary.totalWinners)], ['Belum diklaim', String(summary.unclaimed)], ['Menunggu transfer', String(summary.pendingTransfers)],
    ['Transfer selesai', String(summary.completedTransfers)], ['Transfer bermasalah', String(summary.failedTransfers)], ['Terlambat', String(summary.overdueTransfers)],
    ['Total anggaran hadiah', formatRupiah(summary.totalPrizeBudget)], ['Total sudah ditransfer', formatRupiah(summary.totalTransferred)], ['Sisa hadiah', formatRupiah(summary.outstandingAmount)],
  ] : [];

  return <section className={styles.section} aria-label="Distribusi hadiah">
    <h3>Distribusi Hadiah</h3>
    <p className={styles.muted}>Pencatatan manual. Transfer dilakukan di luar sistem; status baru berubah setelah admin mengonfirmasi.</p>
    {metrics.length > 0 && <div className={styles.metrics}>{metrics.map(([label, value]) => <div className={styles.metric} key={label}><span className={styles.muted}>{label}</span><strong style={{ fontSize: value.startsWith('Rp') ? '1.05rem' : undefined }}>{value}</strong></div>)}</div>}
    <div className={styles.toolbar}>
      <label className="field-label">Tryout<select className="field-input" value={filters.tryoutId} onChange={e => set({ tryoutId: e.target.value })}><option value="">Semua tryout</option>{tryouts.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <label className="field-label">Status<select className="field-input" value={filters.status} onChange={e => set({ status: e.target.value })}><option value="">Semua</option>{(Object.keys(STATUS_LABEL) as PrizeStatus[]).map(key => <option key={key} value={key}>{STATUS_LABEL[key]}</option>)}</select></label>
      <label className="field-label">E-wallet<select className="field-input" value={filters.provider} onChange={e => set({ provider: e.target.value })}><option value="">Semua</option><option value="GOPAY">GoPay</option><option value="OVO">OVO</option><option value="DANA">DANA</option></select></label>
      <label className="field-label">Klaim dari<input type="date" className="field-input" value={filters.claimedFrom} onChange={e => set({ claimedFrom: e.target.value })} /></label>
      <label className="field-label">Klaim sampai<input type="date" className="field-input" value={filters.claimedTo} onChange={e => set({ claimedTo: e.target.value })} /></label>
      <label className="field-label">Batas dari<input type="date" className="field-input" value={filters.deadlineFrom} onChange={e => set({ deadlineFrom: e.target.value })} /></label>
      <label className="field-label">Batas sampai<input type="date" className="field-input" value={filters.deadlineTo} onChange={e => set({ deadlineTo: e.target.value })} /></label>
      <label className="control-check"><input type="checkbox" checked={filters.overdue} onChange={e => set({ overdue: e.target.checked })} /> Hanya yang terlambat</label>
      <button type="button" className="button button-secondary" disabled={loading} onClick={() => setRefresh(v => v + 1)}>Muat ulang</button>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {loading && !data ? <p>Memuat data hadiah...</p> : !data?.items.length ? <p>Belum ada hadiah yang sesuai filter.</p> :
      <div className={styles.tableWrap} style={{ maxHeight: '32rem' }}><table className={styles.table}>
        <thead><tr><th>Tryout</th><th>Peserta</th><th>Peringkat</th><th>Hadiah</th><th>E-wallet</th><th>Nomor</th><th>Nama akun</th><th>Diklaim</th><th>Batas transfer</th><th>Status</th><th>Ditransfer</th><th>Aksi</th></tr></thead>
        <tbody>{data.items.map(row => <tr key={row.id} style={row.overdue ? { background: 'color-mix(in srgb, var(--danger, #dc2626) 12%, transparent)' } : undefined}>
          <td>{row.tryoutName}</td><td>{row.participantName}<div className={styles.muted}>{row.participantEmail}</div></td><td>#{row.rank}</td><td>{formatRupiah(row.prizeAmount)}</td>
          <td>{row.provider ? <ProviderChip provider={row.provider} /> : '-'}</td><td>{row.accountNumber ?? '-'}</td><td>{row.accountHolderName ?? '-'}</td>
          <td>{formatWib(row.claimedAt)}</td>
          <td>{formatWibDate(row.transferDeadline)}{row.overdue && <div className={styles.urgent}>Terlambat</div>}</td>
          <td>{STATUS_LABEL[row.status]}{row.status === 'TRANSFER_FAILED' && row.correctionRequested && <div className={styles.muted}>Menunggu koreksi peserta</div>}</td>
          <td>{formatWib(row.transferredAt)}</td>
          <td><div style={{ display: 'flex', gap: '.4rem' }}>
            <button type="button" className="table-action-btn" onClick={() => setDialog({ mode: 'detail', id: row.id })}>Detail</button>
            {row.status === 'PENDING_TRANSFER' && <><button type="button" className="table-action-btn" onClick={() => setDialog({ mode: 'transferred', id: row.id })}>Tandai ditransfer</button>
              <button type="button" className="table-action-btn" onClick={() => setDialog({ mode: 'failed', id: row.id })}>Tandai gagal</button></>}
          </div></td>
        </tr>)}</tbody></table></div>}
    <div className={styles.actions}><button type="button" className="button button-secondary" disabled={page === 0 || loading} onClick={() => setPage(v => v - 1)}>Sebelumnya</button>
      <span>Halaman {page + 1}{data ? ` · ${data.total} hadiah` : ''}</span>
      <button type="button" className="button button-secondary" disabled={loading || !data || (page + 1) * data.limit >= data.total} onClick={() => setPage(v => v + 1)}>Berikutnya</button></div>
    <HolidayManager />
    {dialog && <PayoutDialog key={`${dialog.mode}:${dialog.id}`} mode={dialog.mode} claimId={dialog.id} onClose={() => setDialog(null)} onChanged={() => { setDialog(null); setRefresh(v => v + 1); }} />}
  </section>;
}
