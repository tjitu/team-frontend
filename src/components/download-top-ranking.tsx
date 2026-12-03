'use client';

import { useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadApiFile } from '@/lib/api-download';
import styles from './download-top-ranking.module.css';

export function DownloadTopRanking({ tryoutId, tryoutTitle, disabled }: { tryoutId: string; tryoutTitle: string; disabled?: boolean }) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function download() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true); setError('');
    try {
      await downloadApiFile(`/team/control-center/tryouts/${encodeURIComponent(tryoutId)}/top-ranking/export`,
        `top-ranking-${tryoutTitle.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 80) || 'tryout'}.zip`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Data top ranking gagal diunduh. Coba lagi.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <div>
    <button type="button" className={`table-action-btn ${styles.button}`} disabled={disabled || busy} aria-busy={busy}
      title="Unduh nama, skor, sekolah, target PTN/jurusan, dan foto profil sesuai jumlah highlight leaderboard yang tersimpan. Tersedia setelah hasil dirilis."
      onClick={() => void download()}>
      <Download className="action-icon" /> {busy ? 'Menyiapkan ZIP…' : 'Unduh top ranking (ZIP)'}
    </button>
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </div>;
}
