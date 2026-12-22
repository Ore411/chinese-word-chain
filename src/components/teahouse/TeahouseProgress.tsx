import styles from './teahouseProgress.module.css';

export interface TeahouseProgressProps {
  /** 0 to 1. Leave it out for an endless loading bar. */
  value?: number;
  /** gold = default and timers, jade = quieter progress */
  tone?: 'gold' | 'jade';
  /** Turns the bar cinnabar, for the last seconds of a timer */
  low?: boolean;
  /** Spoken description, for example "Time left" or "Loading dictionary" */
  label: string;
  className?: string;
}

/** A gold (or jade) inlay progress bar for loading and for game timers. */
export default function TeahouseProgress({ value, tone = 'gold', low = false, label, className }: TeahouseProgressProps) {
  const indeterminate = value === undefined;
  const clamped = indeterminate ? 0 : Math.min(1, Math.max(0, value));
  return (
    <div
      className={[styles.track, tone === 'jade' ? styles.jade : '', low ? styles.low : '', indeterminate ? styles.indeterminate : '', className ?? ''].filter(Boolean).join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : Math.round(clamped * 100)}
    >
      <div className={styles.fill} style={indeterminate ? undefined : { width: `${clamped * 100}%` }} />
    </div>
  );
}
