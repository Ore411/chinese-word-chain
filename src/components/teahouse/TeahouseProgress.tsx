import styles from './teahouseProgress.module.css';

export interface TeahouseProgressProps {
  /** 0 to 1. Leave it out for an endless loading bar. */
  value?: number;
  /** Timer displays three equal scoring tiers. */
  tone?: 'gold' | 'jade' | 'timer';
  /** Turns the bar cinnabar, for the last seconds of a timer */
  low?: boolean;
  /** Spoken description, for example "Time left" or "Loading dictionary" */
  label: string;
  className?: string;
}

/** A themed inlay progress bar for loading and for game timers. */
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
      {tone === 'timer' && !indeterminate ? (
        <div className={styles.thirds} style={{ clipPath: `inset(0 0 0 ${(1 - clamped) * 100}%)` }}>
          <span /><span /><span />
        </div>
      ) : (
        <div className={styles.fill} style={indeterminate ? undefined : { width: `${clamped * 100}%` }} />
      )}
    </div>
  );
}
