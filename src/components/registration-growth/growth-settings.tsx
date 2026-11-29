'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { GrowthConfig, GrowthConfiguration } from './types';
import { GrowthGlobalSettings } from './growth-global-settings';
import styles from './growth.module.css';

/** Free Registration requirements (Instagram checklist) for one tryout. Prize and community are in the lifecycle section. */
export function GrowthSettings({ tryoutId, disabled, onChange }: {
  tryoutId: string | null; disabled: boolean; onChange: (config: GrowthConfig, version: number) => void;
}) {
  const [state, setState] = useState<GrowthConfiguration | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const change = useRef(onChange); change.current = onChange;
  useEffect(() => {
    let cancelled = false;
    const path = tryoutId ? `/team/control-center/tryouts/${encodeURIComponent(tryoutId)}/growth` : '/team/control-center/tryout-growth/defaults';
    setState(null); setError('');
    api.get<GrowthConfiguration>(path, { force: true }).then(value => {
      if (!cancelled) { setState(value); change.current(value.config, value.version); }
    }).catch(cause => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Pengaturan gagal dimuat.'); });
    return () => { cancelled = true; };
  }, [tryoutId, retry]);
  function update(config: GrowthConfig) {
    if (!state) return;
    setState({ ...state, config }); onChange(config, state.version);
  }
  if (!state) return <section className={styles.settings}><h3>Pendaftaran Gratis</h3>{error ? <p role="alert">{error} <button type="button" className="table-action-btn" onClick={() => setRetry(value => value + 1)}>Muat ulang</button></p> : <p>Memuat pengaturan...</p>}</section>;
  const config = state.config;
  const itemLabel = { likeTag: 'Like & tag 3 teman', story: 'Share Instagram Story' };
  const noCampaign = !config.campaignUrl.trim();
  return <fieldset className={styles.settings} disabled={disabled}>
    <legend>Pendaftaran Gratis</legend>
    <p className={styles.muted}>Peserta mengisi checklist Instagram dan username. Admin memverifikasi secara manual.</p>
    <label className="control-check"><input type="checkbox" checked={config.manualVerification} onChange={e => update({ ...config, manualVerification: e.target.checked })} /> Verifikasi manual sebelum akses tryout</label>
    <label className="field-label">URL profil Instagram<input type="url" required className="field-input" value={config.profileUrl} onChange={e => update({ ...config, profileUrl: e.target.value })} /></label>
    <label className="field-label">URL postingan kampanye Instagram<input type="url" className="field-input" value={config.campaignUrl} placeholder="https://www.instagram.com/p/..." onChange={e => update({ ...config, campaignUrl: e.target.value })} /></label>
    <p className={styles.muted}>{noCampaign ? 'Tanpa URL kampanye hanya follow @jituptn yang diminta, dan pendaftaran tidak dapat dibuka.' : 'Checklist di bawah ditampilkan ke peserta dan diperiksa admin.'}</p>
    <label className="control-check"><input type="checkbox" checked disabled /> Follow Instagram @jituptn (wajib)</label>
    {!noCampaign && <>
      <div className={styles.requirements}>
        {(Object.keys(itemLabel) as Array<keyof typeof itemLabel>).map(key => <div key={key} className={styles.requirement}>
          <label className="control-check"><input type="checkbox" checked={config.items[key].enabled} onChange={e => update({ ...config,
            items: { ...config.items, [key]: { ...config.items[key], enabled: e.target.checked } },
            mentionRequired: key === 'story' && !e.target.checked ? false : config.mentionRequired })} /> {itemLabel[key]}</label>
          <label className="control-check"><input type="checkbox" disabled={!config.items[key].enabled} checked={config.items[key].required} onChange={e => update({ ...config, items: { ...config.items, [key]: { ...config.items[key], required: e.target.checked } } })} /> Wajib</label>
        </div>)}
      </div>
      {config.items.story.enabled && <label className="control-check"><input type="checkbox" checked={config.mentionRequired} onChange={e => update({ ...config, mentionRequired: e.target.checked })} /> Wajib mention @jituptn di Story</label>}
    </>}
    <GrowthGlobalSettings disabled={disabled} />
  </fieldset>;
}
