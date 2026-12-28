import type { ReactNode } from 'react';
import styles from './teahouseResultHeader.module.css';

export type TeahouseResultTone = 'victory' | 'defeat' | 'draw' | 'practice';

export interface TeahouseResultHeaderProps {
  /** victory = restrained antique gold, defeat = calm wood, draw = neutral, practice = quiet jade */
  tone: TeahouseResultTone;
  /** The outcome: "You win!", "Computer wins", "Lin wins", "It's a draw", "Practice complete" */
  title: string;
  /** Why the game ended: "Out of lives", "Target reached"… */
  detail?: string;
  /** Mode details such as "First to 100 · Computer HSK ≤2" */
  meta?: string;
  /** A kind line for a defeat */
  encouragement?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * The outcome of a match under the hanging sign. The tone changes the frame, not the size: a win gets a gold
 * edge and a gold rule, a defeat stays calm and warm, a draw and a practice round stay neutral.
 */
export default function TeahouseResultHeader({ tone, title, detail, meta, encouragement, children, className }: TeahouseResultHeaderProps) {
  return (
    <section className={[styles.header, styles[tone], className ?? ''].filter(Boolean).join(' ')} aria-live="polite" data-result-tone={tone}>
      <h2 className={styles.title}>{title}</h2>
      {(detail || encouragement || meta || children) && <span className={styles.rule} aria-hidden="true" />}
      {detail && <p className={styles.detail}>{detail}</p>}
      {encouragement && <p className={styles.encouragement}>{encouragement}</p>}
      {meta && <p className={styles.meta}>{meta}</p>}
      {children}
    </section>
  );
}
