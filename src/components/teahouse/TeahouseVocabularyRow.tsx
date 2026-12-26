import TeahouseIcon from './icons';
import { hanziLayout } from '@/lib/vocabularyView';
import styles from './teahouseVocabularyRow.module.css';

export interface TeahouseVocabularyRowProps {
  hanzi: string;
  /** Pinyin with tone marks */
  pinyin: string;
  /** The translation; several meanings can be separated by semicolons */
  meaning: string;
  /** Show the pinyin and the translation (both default to true) */
  showPinyin?: boolean;
  showTranslation?: boolean;
  /** While something is hidden, the reader can reveal this one entry */
  revealed?: boolean;
  onToggleReveal?: () => void;
  /** The three-dot menu */
  onMenu: () => void;
  children?: React.ReactNode;
  className?: string;
}

/**
 * One word on the vocabulary scroll: the characters large in dark ink on the left, pinyin and translation beside
 * them, a quiet three-dot menu on the right, and a fine ink line underneath. No card, no box. Words of four or
 * more characters give the characters a line of their own, so nothing is squeezed or cut off. Use inside a `<ul>`.
 */
export default function TeahouseVocabularyRow({ hanzi, pinyin, meaning, showPinyin = true, showTranslation = true, revealed = false, onToggleReveal, onMenu, children, className }: TeahouseVocabularyRowProps) {
  const { size, stacked } = hanziLayout(hanzi);
  const hidden = !showPinyin || !showTranslation;
  const pinyinShown = showPinyin || revealed;
  const meaningShown = showTranslation || revealed;

  const body = (
    <>
      <span className={`${styles.hanzi} ${styles[size]}`} lang="zh-Hans">{hanzi}</span>
      <span className={styles.info}>
        {pinyinShown && <span className={styles.pinyin}>{pinyin}</span>}
        {meaningShown && <span className={styles.meaning}>{meaning}</span>}
        {hidden && !revealed && <span className={styles.hint}>Tap to reveal</span>}
      </span>
    </>
  );

  return (
    <li className={[styles.row, stacked ? styles.stacked : '', className ?? ''].filter(Boolean).join(' ')}>
      {hidden ? (
        <button type="button" className={`${styles.body} ${styles.reveal}`} aria-expanded={revealed} aria-label={`${hanzi}: ${revealed ? 'hide' : 'show'} pronunciation and meaning`} onClick={onToggleReveal}>{body}</button>
      ) : (
        <div className={styles.body}>{body}</div>
      )}
      <button type="button" className={styles.menu} aria-label={`Options for ${hanzi}`} aria-haspopup="dialog" onClick={onMenu}>
        <TeahouseIcon name="dots" size={22} />
      </button>
      {children}
    </li>
  );
}
