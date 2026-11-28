'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './operational-dialog.module.css';

let activeDialogs = 0;
let previousBodyOverflow = '';

export function OperationalDialog({ children, labelledBy, onClose, busy = false, wide = false }: {
  children: ReactNode; labelledBy: string; onClose: () => void; busy?: boolean; wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setHost(document.body); }, []);
  useEffect(() => {
    if (!host) return;
    const element = dialog.current;
    if (activeDialogs === 0) previousBodyOverflow = document.body.style.overflow;
    activeDialogs += 1;
    document.body.style.overflow = 'hidden';
    element?.showModal();
    return () => {
      element?.close(); activeDialogs -= 1;
      if (activeDialogs === 0) document.body.style.overflow = previousBodyOverflow;
    };
  }, [host]);

  return host ? createPortal(<dialog ref={dialog} aria-labelledby={labelledBy}
    className={`${styles.dialog} ${wide ? styles.wide : ''}`}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); if (!busy) onClose(); }}>
    {children}
  </dialog>, host) : null;
}
