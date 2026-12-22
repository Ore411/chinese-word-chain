import TeahouseIcon from './icons';
import styles from './teahouseStat.module.css';

export interface TeahouseStatProps {
  label: string;
  /** The number or short word shown big (score, word count, a long word) */
  value?: string | number;
  /** Show lives as hearts instead of a value */
  lives?: { current: number; max: number };
  tone?: 'gold' | 'ivory' | 'cinnabar';
  size?: 'md' | 'lg';
  className?: string;
}

/** A small plaque with one game statistic: score, lives, words played, longest word… */
export default function TeahouseStat({ label, value, lives, tone = 'gold', size = 'md', className }: TeahouseStatProps) {
  return (
    <div className={[styles.stat, tone !== 'gold' ? styles[tone] : '', size === 'lg' ? styles.large : '', className ?? ''].filter(Boolean).join(' ')}>
      <span className={styles.value}>
        {lives ? (
          <span className={styles.hearts} role="img" aria-label={`${lives.current} of ${lives.max} lives`}>
            {Array.from({ length: lives.max }, (_, i) => <span key={i} className={i < lives.current ? '' : styles.lost}><TeahouseIcon name={i < lives.current ? 'heart' : 'heart-empty'} size={22} /></span>)}
          </span>
        ) : value}
      </span>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
