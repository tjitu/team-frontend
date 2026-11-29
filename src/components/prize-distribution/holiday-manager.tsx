'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import styles from '../registration-growth/growth.module.css';

interface Holiday { date: string; name: string }

/** Public holidays excluded from the 15-business-day transfer deadline (weekends are always excluded). */
export function HolidayManager() {
  const [items, setItems] = useState<Holiday[]>([]);
  const [date, setDate] = useState(''), [name, setName] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { api.get<Holiday[]>('/team/control-center/prizes/holidays', { force: true }).then(setItems).catch(cause => setError(cause instanceof Error ? cause.message : 'Hari libur gagal dimuat.')); }, []);
  async function run(action: () => Promise<Holiday[]>) {
    setBusy(true); setError('');
    try { setItems(await action()); setDate(''); setName(''); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Tindakan gagal.'); }
    finally { setBusy(false); }
  }
  return <details className={styles.history}><summary>Hari libur nasional ({items.length})</summary>
    <p className={styles.muted}>Dipakai menghitung batas 15 hari kerja. Perubahan hanya memengaruhi klaim baru.</p>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <div className={styles.toolbar}>
      <label className="field-label">Tanggal<input type="date" className="field-input" value={date} onChange={e => setDate(e.target.value)} /></label>
      <label className="field-label">Nama<input className="field-input" maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
      <button type="button" className="button button-secondary" disabled={busy || !date || !name.trim()} onClick={() => void run(() => api.post<Holiday[]>('/team/control-center/prizes/holidays', { date, name: name.trim() }))}>Tambah</button>
    </div>
    <ul>{items.map(item => <li key={item.date}>{item.date} · {item.name}{' '}
      <button type="button" className="table-action-btn" disabled={busy} onClick={() => void run(() => api.delete<Holiday[]>(`/team/control-center/prizes/holidays/${item.date}`))}>Hapus</button></li>)}</ul>
  </details>;
}
