import type { CSSProperties } from 'react';
import TeahouseIcon from './icons';
import styles from './teahouseSeats.module.css';

export interface TeahouseSeat {
  key: string;
  name: string;
  score: number;
  targetScore?: number | null;
  /** The player looking at the screen: jade */
  isYou?: boolean;
  /** The player whose turn it is: gold edge and a gold pennant */
  active?: boolean;
  /** Eliminated: dimmed */
  out?: boolean;
  /** Lives left, drawn as hearts */
  lives?: number;
  /** Missed turns, drawn as crosses */
  strikes?: number;
  /** A short word instead of hearts: "out", "offline" */
  note?: string;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The seats of a game table: name, score, lives. One to four seats sit in one row; five to ten (the online maximum)
 * wrap into two rows of five so every seat, including your own, is always in view. The whose-turn mark is a
 * gold edge plus a pennant shape (readable without colour); "you" is a jade plate with a dot.
 */
export default function TeahouseSeats({ seats, label = 'Players', className }: { seats: TeahouseSeat[]; label?: string; className?: string }) {
  const size = seats.length <= 2 ? 'wide' : seats.length <= 4 ? 'stack' : 'compact';
  const icon = size === 'compact' ? 11 : 13;
  return (
    <ul className={[styles.seats, className ?? ''].filter(Boolean).join(' ')} data-size={size} style={{ '--cols': Math.min(Math.max(seats.length, 1), 5) } as CSSProperties} aria-label={label}>
      {seats.map(seat => (
        <li key={seat.key} className={[styles.seat, seat.isYou ? styles.mine : '', seat.active ? styles.active : '', seat.out ? styles.out : ''].filter(Boolean).join(' ')} aria-current={seat.active ? 'true' : undefined}>
          {seat.active && <span className={styles.pennant} aria-hidden="true" />}
          <span className={styles.line}>
            <span className={styles.who}>
              {seat.isYou && <span className={styles.you} role="img" aria-label="you" />}
              <span className={styles.name} title={seat.name}>{seat.name}</span>
            </span>
            <span className={styles.score}>{seat.score}{seat.targetScore && <small className={styles.goal}> / {seat.targetScore}</small>}</span>
          </span>
          <span className={styles.state}>
            {!!seat.lives && seat.lives > 0 && (
              <span className={styles.hearts} role="img" aria-label={count(seat.lives, 'life', 'lives')}>
                {Array.from({ length: seat.lives }, (_, i) => <TeahouseIcon key={i} name="heart" size={icon} />)}
              </span>
            )}
            {!!seat.strikes && seat.strikes > 0 && (
              <span className={styles.strikes} role="img" aria-label={count(seat.strikes, 'missed turn', 'missed turns')}>
                {Array.from({ length: seat.strikes }, (_, i) => <TeahouseIcon key={i} name="cross" size={icon} />)}
              </span>
            )}
            {seat.note && <span className={styles.note}>{seat.note}</span>}
          </span>
          {seat.active && <span className={styles.sr}>{seat.isYou ? 'your turn' : 'their turn'}</span>}
        </li>
      ))}
    </ul>
  );
}
