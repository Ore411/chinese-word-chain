'use client';

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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
  /** wide = a room of its own on tablets and desktops (the Academy); a phone looks the same either way */
  size?: 'default' | 'wide';
  /**
   * Opt-in (default false, so every other dialog is exactly as before): render the dialog directly in <body>, outside the screen it was opened from.
   * A screen is its own stacking context (its hanging sign has a higher z-index than the screen's content), so a dialog inside it can be covered by the sign;
   * in <body> the dimming backdrop covers everything. The background does not scroll through it, and Escape and Tab still work if the focus was lost.
   */
  portal?: boolean;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** The controls of a dialog that can really be focused, in document order (hidden ones are left out) */
function focusableIn(node: HTMLElement | null): HTMLElement[] {
  return [...(node?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter(el => el.getClientRects().length > 0);
}

/**
 * Portal dialogs steer Tab and Shift+Tab themselves: to the next or previous control, wrapping round, whatever the browser would do.
 * (WebKit skips buttons when Tab is pressed, and Shift+Tab from the first control used to leave the dialog for the page behind it.)
 */
function moveFocus(node: HTMLElement | null, backwards: boolean) {
  const items = focusableIn(node);
  if (!node || items.length === 0) { node?.focus(); return; }
  const at = items.indexOf(document.activeElement as HTMLElement);
  const next = at === -1 ? (backwards ? items.length - 1 : 0) : (at + (backwards ? -1 : 1) + items.length) % items.length;
  items[next].focus();
}

/**
 * Shared modal: dimmed scene, wooden frame, title, content and a column of actions.
 * Focus moves into the dialog (to the element marked `data-autofocus`, else the first control),
 * Tab stays inside, Escape closes, and focus returns to what opened it.
 */
export default function TeahouseDialog({ open, onClose, title, description, children, actions, tone = 'default', placement = 'center', dismissible = true, corners = false, scrollContent = false, size = 'default', portal = false }: TeahouseDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  // Safari does not focus a button that was tapped or clicked, so then nothing says what opened a portal dialog: the last control pressed before it opened does.
  const pressed = useRef<HTMLElement | null>(null);
  const isOpen = useRef(false);
  useEffect(() => { isOpen.current = open; }, [open]);

  useEffect(() => {
    if (!portal) return;
    const remember = (e: Event) => {
      if (isOpen.current) return;
      const target = e.target instanceof Element ? e.target.closest<HTMLElement>(FOCUSABLE) : null;
      if (target) pressed.current = target;
    };
    document.addEventListener('pointerdown', remember, true);
    return () => document.removeEventListener('pointerdown', remember, true);
  }, [portal]);

  useEffect(() => {
    if (!open) return;
    const active = document.activeElement as HTMLElement | null;
    const opener = portal && (!active || active === document.body) && pressed.current?.isConnected ? pressed.current : active;
    return () => { if (opener?.isConnected) opener.focus?.(); };
  }, [open, portal]);

  useEffect(() => {
    if (!open) return;
    const node = dialogRef.current;
    const target = node?.querySelector<HTMLElement>('[data-autofocus]') ?? node?.querySelector<HTMLElement>(FOCUSABLE) ?? node;
    target?.focus();
  }, [open, title]);

  // A portal dialog also listens on the document, for the moment the focus is outside it (a tap on the backdrop's edge, a rotation): Escape closes it, Tab brings the focus back in
  useEffect(() => {
    if (!open || !portal) return;
    const onDocumentKey = (e: globalThis.KeyboardEvent) => {
      const node = dialogRef.current;
      if (!node || node.contains(e.target as Node)) return;
      if (e.key === 'Escape' && dismissible) { e.preventDefault(); onClose(); return; }
      if (e.key === 'Tab') {
        e.preventDefault();
        moveFocus(node, e.shiftKey);   // from outside: the first control forwards, the last one backwards
      }
    };
    document.addEventListener('keydown', onDocumentKey);
    return () => document.removeEventListener('keydown', onDocumentKey);
  }, [open, portal, dismissible, onClose]);

  if (!open) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && dismissible) { e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab') return;
    if (portal) { e.preventDefault(); e.stopPropagation(); moveFocus(dialogRef.current, e.shiftKey); return; }
    const items = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (items.length === 0) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const dialog = (
    <div className={`${styles.overlay} ${placement === 'bottom' ? styles.sheet : ''} ${portal ? styles.portaled : ''}`} onClick={dismissible ? onClose : undefined}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`${styles.dialog} ${tone === 'danger' ? styles.danger : ''} ${corners ? styles.corners : ''} ${scrollContent ? styles.scrollContent : ''} ${size === 'wide' ? styles.wide : ''}`}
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
  return portal && typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog;
}
