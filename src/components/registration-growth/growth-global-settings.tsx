'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import styles from './growth.module.css';

type Settings = { communityUrl: string; version: number };
const path = '/team/control-center/tryout-growth/settings';
export function GrowthGlobalSettings({ disabled, onSaved }: { disabled: boolean; onSaved?: (url: string) => void }) {
  const [state, setState] = useState<Settings | null>(null), [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState(false), [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    api.get<Settings>(path, { force: true }).then(value => {
      if (active) { setState(value); setUrl(value.communityUrl); setError(''); }
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Pengaturan global gagal dimuat.'); });
    return () => { active = false; };
  }, [retry]);
  async function save() {
    if (!state || busy) return;
    setBusy(true); setError(''); setSaved(false);
    try {
      const value = await api.patch<Settings>(path, { communityUrl: url.trim(), version: state.version });
      setState(value); setUrl(value.communityUrl); setSaved(true); onSaved?.(value.communityUrl);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Link komunitas gagal disimpan.'); }
    finally { setBusy(false); }
  }
  return <section className={styles.section} aria-label="Pengaturan komunitas global">
    <label className="field-label">Link Komunitas JITU (global)<input className="field-input" type="url" value={url}
      disabled={!state || busy || disabled} onChange={event => { setUrl(event.target.value); setSaved(false); }} /></label>
    <p className={styles.muted}>Berlaku untuk semua tryout. Perubahan link langsung digunakan di seluruh pendaftaran.</p>
    {error && <p role="alert" className={styles.error}>{error} <button type="button" className="table-action-btn" disabled={busy} onClick={() => setRetry(value => value + 1)}>Muat ulang link global</button></p>}
    {saved && <p role="status">Link komunitas global tersimpan.</p>}
    <button type="button" className="button button-secondary" disabled={!state || busy || disabled || !/^https:\/\/\S+$/.test(url.trim()) || state.communityUrl === url.trim()} onClick={() => void save()}>{busy ? 'Menyimpan...' : 'Simpan link global'}</button>
  </section>;
}
