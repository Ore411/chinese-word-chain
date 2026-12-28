import type { ReactNode } from 'react';
import { TeahouseButton } from '@/components/teahouse';
import styles from './slides.module.css';

/** The room inside a TeahouseDialog (scrollContent): a deck, with Chapters and Close in the two upper corners. `quiet` = no corners. */
export default function Frame({ label, left, right, children }: { label: string; left?: { text: string; onClick: () => void }; right?: { text: string; onClick: () => void }; children: ReactNode }) {
  return (
    <div className={`${styles.frame} ${left || right ? '' : styles.quiet}`} role="region" aria-label={label} tabIndex={-1} data-autofocus>
      {left && <span className={`${styles.corner} ${styles.left}`}><TeahouseButton size="sm" variant="secondary" onClick={left.onClick}>{left.text}</TeahouseButton></span>}
      {right && <span className={`${styles.corner} ${styles.right}`}><TeahouseButton size="sm" variant="secondary" onClick={right.onClick}>{right.text}</TeahouseButton></span>}
      {children}
    </div>
  );
}
