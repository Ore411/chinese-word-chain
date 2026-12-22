'use client';

import TeahouseStat, { type TeahouseStatProps } from './TeahouseStat';
import { useCountUp } from './useCountUp';
import styles from './teahouseResultStats.module.css';

export interface ResultStat {
  label: string;
  value: string | number;
  tone?: TeahouseStatProps['tone'];
}

export interface TeahouseResultStatsProps {
  stats: ResultStat[];
  /** A big number on top: the final score of a practice round. It counts up once. */
  hero?: { label: string; value: number };
  title?: string;
  className?: string;
}

function HeroScore({ label, value }: { label: string; value: number }) {
  const shown = useCountUp(value);
  return (
    <div className={styles.hero} role="group" aria-label={`${label}: ${value}`}>
      <span className={styles.heroValue} aria-hidden="true">{shown}</span>
      <span className={styles.heroLabel} aria-hidden="true">{label}</span>
    </div>
  );
}

/** Game statistics as small gold-numbered plaques. Only statistics that really exist are passed in. */
export default function TeahouseResultStats({ stats, hero, title, className }: TeahouseResultStatsProps) {
  if (stats.length === 0 && !hero) return null;
  return (
    <section className={[styles.stats, className ?? ''].filter(Boolean).join(' ')} aria-label={title ?? (hero ? 'Your result' : 'Game statistics')}>
      {title && <h2 className={styles.title}>{title}</h2>}
      {hero && <HeroScore label={hero.label} value={hero.value} />}
      {stats.length > 0 && (
        <div className={styles.grid}>
          {stats.map(s => <TeahouseStat key={s.label} label={s.label} value={s.value} tone={s.tone} />)}
        </div>
      )}
    </section>
  );
}
