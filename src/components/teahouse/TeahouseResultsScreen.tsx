import type { ReactNode } from 'react';
import TeahouseScreen from './TeahouseScreen';
import styles from './teahouseResultsScreen.module.css';

export interface TeahouseResultsScreenProps {
  /** practice = "练习完成 / PRACTICE COMPLETE", competitive = "比赛结果 / MATCH RESULTS" */
  kind: 'competitive' | 'practice';
  /** The outcome under the sign: a TeahouseResultHeader */
  header: ReactNode;
  /** The final ranking (a TeahouseLeaderboard) or, for practice, the personal summary (a TeahouseResultStats with a hero) */
  board: ReactNode;
  /** Secondary statistics */
  stats?: ReactNode;
  /** The vocabulary review */
  review?: ReactNode;
  /** Play Again and the other buttons. Shown right after the outcome on phones, so the next game is always in view. */
  actions: ReactNode;
  onBack: () => void;
  backLabel?: string;
}

const SIGNS = {
  competitive: { title: '比赛结果', subtitle: 'MATCH RESULTS' },
  practice: { title: '练习完成', subtitle: 'PRACTICE COMPLETE' },
} as const;

/**
 * The page every game ends on, in every mode: the teahouse scene with the hanging sign, the outcome, the ranking,
 * the actions, the statistics and the vocabulary review. On a phone they follow each other in that order with the
 * actions directly below the outcome; on a wide screen the outcome, ranking and actions sit on the left, the statistics and
 * the vocabulary review on the right.
 */
export default function TeahouseResultsScreen({ kind, header, board, stats, review, actions, onBack, backLabel = 'Back to the menu' }: TeahouseResultsScreenProps) {
  const sign = SIGNS[kind];
  return (
    <TeahouseScreen title={sign.title} subtitle={sign.subtitle} onBack={onBack} backLabel={backLabel} music={false} wide>
      <div className={styles.layout}>
        <div className={styles.header}>{header}</div>
        <div className={styles.actions}>{actions}</div>
        <div className={styles.board}>{board}</div>
        {stats && <div className={styles.stats}>{stats}</div>}
        {review && <div className={styles.review}>{review}</div>}
      </div>
    </TeahouseScreen>
  );
}
