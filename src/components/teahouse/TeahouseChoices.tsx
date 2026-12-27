import type { ReactNode } from 'react';
import TeahouseIcon from './icons';
import styles from './teahouseChoices.module.css';

export interface TeahouseChoice<T extends string> {
  value: T;
  label: ReactNode;
  /** A quiet second line, for example pinyin and meaning */
  detail?: ReactNode;
  /** After an answer: jade with a tick, or cinnabar with a cross. Shape and hidden text say it too, not only the colour. */
  mark?: 'right' | 'wrong';
  disabled?: boolean;
}

export interface TeahouseChoicesProps<T extends string> {
  /** Accessible name of the group */
  label: string;
  options: readonly TeahouseChoice<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** row = side by side, wrapping (sections, modes); grid = equal ivory plates (answers) */
  layout?: 'row' | 'grid';
  /** Language of the labels when they are Chinese */
  lang?: string;
  className?: string;
}

/**
 * A small set of ivory plates to choose from: the sections of a page, a mode, the answer to a question. The chosen one is jade.
 * Real buttons with aria-pressed, each at least 44 px high; works on wood and on parchment.
 */
export default function TeahouseChoices<T extends string>({ label, options, value, onChange, layout = 'row', lang, className }: TeahouseChoicesProps<T>) {
  return (
    <div className={[styles.choices, styles[layout], className ?? ''].filter(Boolean).join(' ')} role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" className={styles.choice} data-mark={o.mark} aria-pressed={o.value === value} disabled={o.disabled} onClick={() => onChange(o.value)}>
          <span className={styles.text}>
            <span className={styles.label} lang={lang}>{o.label}</span>
            {o.detail && <span className={styles.detail}>{o.detail}</span>}
          </span>
          {o.mark && <TeahouseIcon name={o.mark === 'right' ? 'check' : 'cross'} size={18} />}
          {o.mark && <span className={styles.sr}>{o.mark === 'right' ? 'correct' : 'not correct'}</span>}
        </button>
      ))}
    </div>
  );
}
