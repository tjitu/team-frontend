'use client';
import styles from '../registration-growth/growth.module.css';

export interface LifecycleChecklistItem { key: string; label: string; done: boolean; action: string | null }

/** Compact operational checklist derived from existing system state (no manual ticking). */
export function ChecklistView({ items }: { items: LifecycleChecklistItem[] }) {
  const done = items.filter(item => item.done).length;
  return <div>
    <p className={styles.muted}>{done} dari {items.length} langkah selesai.</p>
    <ol className={styles.checklist} style={{ listStyle: 'none', paddingLeft: 0 }}>
      {items.map(item => <li key={item.key} style={{ display: 'flex', gap: '.5rem', alignItems: 'flex-start' }}>
        <span aria-hidden="true">{item.done ? '✓' : '○'}</span>
        <span><span className="sr-only">{item.done ? 'Selesai: ' : 'Belum: '}</span>{item.label}
          {!item.done && item.action && <span className={styles.muted}> · {item.action}</span>}</span>
      </li>)}
    </ol>
  </div>;
}
