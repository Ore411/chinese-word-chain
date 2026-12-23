import type { ReactNode } from 'react';
import TeahouseIcon, { type TeahouseIconName } from './icons';
import styles from './teahouseNotification.module.css';

export type TeahouseNotificationTone = 'success' | 'error' | 'reward' | 'info';

const ICON: Record<TeahouseNotificationTone, TeahouseIconName> = { success: 'check', error: 'cross', reward: 'star', info: 'info' };

export interface TeahouseNotificationProps {
  /** success = jade and gold, error = cinnabar, reward = gold, info = neutral wood */
  tone?: TeahouseNotificationTone;
  title: string;
  /** Optional second line */
  children?: ReactNode;
  /** Adds a small close button */
  onClose?: () => void;
  /** A short value on the right, for example the points of a move ("+14") */
  trailing?: ReactNode;
  /** One tight row for the game table: smaller seal and padding */
  compact?: boolean;
  className?: string;
}

/**
 * An inline notice with a round seal icon. Place it directly above the control it concerns
 * (for example above the word input). Errors are announced to screen readers immediately.
 * Change the component's `key` to replay the entrance animation for a new message.
 */
export default function TeahouseNotification({ tone = 'info', title, children, onClose, trailing, compact = false, className }: TeahouseNotificationProps) {
  return (
    <div className={[styles.notice, styles[tone], compact ? styles.compact : '', className ?? ''].filter(Boolean).join(' ')} role={tone === 'error' ? 'alert' : 'status'}>
      <span className={styles.seal}><TeahouseIcon name={ICON[tone]} size={16} /></span>
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {children && <p className={styles.detail}>{children}</p>}
      </div>
      {trailing !== undefined && <span className={styles.trailing}>{trailing}</span>}
      {onClose && <button type="button" className={styles.close} onClick={onClose} aria-label="Dismiss"><TeahouseIcon name="close" size={16} /></button>}
    </div>
  );
}
