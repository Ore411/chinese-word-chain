'use client';

import TeahousePlayerRow from './TeahousePlayerRow';
import TeahouseIcon from './icons';
import { useCountUp } from './useCountUp';
import styles from './teahouseLeaderboard.module.css';

export interface LeaderboardEntry {
  id: string;
  name: string;
  /** The place in the final ranking; players on the same score share it */
  position: number;
  score: number;
  isYou?: boolean;
  isWinner?: boolean;
  /** Lives left, for modes with lives */
  lives?: { current: number; max: number };
  /** Missed turns, for modes without lives */
  strikes?: number;
  eliminated?: boolean;
}

export interface TeahouseLeaderboardProps {
  entries: LeaderboardEntry[];
  /** Heading above the list (for screen readers and the page) */
  title?: string;
  className?: string;
}

/** The score counts up once when the screen opens; screen readers get the final number straight away. */
function Score({ value }: { value: number }) {
  const shown = useCountUp(value);
  return (
    <span className={styles.score}>
      <span aria-hidden="true">{shown}</span>
      <span className={styles.srOnly}>{value} points</span>
    </span>
  );
}

function Trailing({ entry }: { entry: LeaderboardEntry }) {
  return (
    <span className={styles.trailing}>
      {entry.eliminated && <span className={styles.out}>out</span>}
      {entry.lives && (
        <span className={styles.hearts} role="img" aria-label={`${entry.lives.current} of ${entry.lives.max} lives left`}>
          {Array.from({ length: entry.lives.max }, (_, i) => (
            <span key={i} className={i < entry.lives!.current ? '' : styles.lost}><TeahouseIcon name={i < entry.lives!.current ? 'heart' : 'heart-empty'} size={14} /></span>
          ))}
        </span>
      )}
      {!entry.lives && entry.strikes !== undefined && entry.strikes > 0 && (
        <span className={styles.strikes} role="img" aria-label={`${entry.strikes} missed turns`}>
          {Array.from({ length: entry.strikes }, (_, i) => <TeahouseIcon key={i} name="cross" size={12} />)}
        </span>
      )}
      <Score value={entry.score} />
    </span>
  );
}

/**
 * The final ranking on wooden nameplates: gold for the winner, jade for you, a gold, pewter and bronze disc for
 * the first three places. Up to ten players; on wide screens the list scrolls inside its frame so the actions stay in view.
 */
export default function TeahouseLeaderboard({ entries, title = 'Final ranking', className }: TeahouseLeaderboardProps) {
  return (
    <section className={[styles.board, className ?? ''].filter(Boolean).join(' ')} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <ol className={styles.list}>
        {entries.map(entry => (
          <li key={entry.id} className={[styles.item, entry.isWinner ? styles.winnerItem : '', entry.eliminated ? styles.outItem : ''].filter(Boolean).join(' ')}>
            <TeahousePlayerRow
              index={entry.position}
              name={entry.name}
              isYou={entry.isYou}
              winner={entry.isWinner}
              place={entry.position <= 3 ? (entry.position as 1 | 2 | 3) : undefined}
              trailing={<Trailing entry={entry} />}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
