'use client';

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import styles from './teahouseDialog.module.css';

export interface TeahouseDialogProps {
  open: boolean;
  /** Called for Escape, a tap on the dimmed background, and by cancel actions you render yourself */
  onClose: () => void;
  title: string;
  /** Short explanation under the title; or pass children for richer content */
  description?: string;
  children?: ReactNode;
  /** Buttons, stacked and full width. Put the main action first, the cancel action last. */
  actions?: ReactNode;
  /** danger gives the frame a cinnabar border (destructive confirmations) */
  tone?: 'default' | 'danger';
  /** center = centred dialog; bottom = sheet that sits on the bottom edge of a phone */
  placement?: 'center' | 'bottom';
  /** Allow closing by tapping outside (default true; false for must-answer dialogs) */
  dismissible?: boolean;
  /** Fine gold brackets in the four corners of the frame: for a dialog that is one task of its own (the room code) */
  corners?: boolean;
  /** Lets a dense list scroll independently of the title and actions. */
  scrollContent?: boolean;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Shared modal: dimmed scene, wooden frame, title, content and a column of actions.
 * Focus moves into the dialog (to the element marked `data-autofocus`, else the first control),
 * Tab stays inside, Escape closes, and focus returns to what opened it.
 */
export default function TeahouseDialog({ open, onClose, title, description, children, actions, tone = 'default', placement = 'center', dismissible = true, corners = false, scrollContent = false }: TeahouseDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    return () => opener?.focus?.();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = dialogRef.current;
    const target = node?.querySelector<HTMLElement>('[data-autofocus]') ?? node?.querySelector<HTMLElement>(FOCUSABLE) ?? node;
    target?.focus();
  }, [open, title]);

  if (!open) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && dismissible) { e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab') return;
    const items = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (items.length === 0) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  return (
    <div className={`${styles.overlay} ${placement === 'bottom' ? styles.sheet : ''}`} onClick={dismissible ? onClose : undefined}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`${styles.dialog} ${tone === 'danger' ? styles.danger : ''} ${corners ? styles.corners : ''} ${scrollContent ? styles.scrollContent : ''}`}
        onClick={e => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <h2 id={titleId} className={styles.title}>{title}</h2>
        {description && <p className={styles.body}>{description}</p>}
        {children}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}
