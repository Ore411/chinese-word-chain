'use client';

import { playedBand } from '../vocabulary/band';
import Link from 'next/link';
import TeahousePanel from './TeahousePanel';
import TeahouseScroll from './TeahouseScroll';
import TeahouseButton from './TeahouseButton';
import TeahouseCheckbox from './TeahouseCheckbox';
import TeahouseNotification, { type TeahouseNotificationTone } from './TeahouseNotification';
import styles from './teahouseWordReview.module.css';

export interface ReviewWordItem {
  hanzi: string;
  /** Pinyin with tone marks */
  pinyin: string;
  meaning: string;
  hskLevel?: number | null;
  /** The starting word is shown for context and cannot be selected */
  isStart?: boolean;
  /** A starting word the game chose after the first one (a New Chain) */
  newChain?: boolean;
  /** Why it scored, for example "Same Character +4" */
  connection?: string | null;
}

export interface WordReviewNotice {
  /** Change this for every new message so the entrance animation plays again */
  id: number;
  tone: TeahouseNotificationTone;
  title: string;
  detail?: string;
}

export interface TeahouseWordReviewProps {
  words: ReviewWordItem[];
  presentation?: 'panel' | 'scroll';
  /** The hanzi that are ticked */
  selected: ReadonlySet<string>;
  /** Words that are already in My Vocabulary get a small mark */
  alreadySaved?: ReadonlySet<string>;
  onToggle: (hanzi: string) => void;
  onToggleAll: (selectAll: boolean) => void;
  onSave: () => void;
  notice?: WordReviewNotice | null;
  /** Where "View My Vocabulary" leads, shown after a successful save */
  vocabularyHref?: string;
  /** DOM id, so a button elsewhere can jump here */
  id?: string;
  className?: string;
}

function WordCard({ word, saved }: { word: ReviewWordItem; saved?: boolean }) {
  const band = playedBand(word.hanzi, word.hskLevel);
  return (
    <span className={styles.card}>
      <span className={styles.hanzi} lang="zh-Hans">{word.hanzi}</span>
      <span className={styles.details}>
        <span className={styles.pinyin}>{word.pinyin}</span>
        <span className={styles.meaning}>{word.meaning}</span>
        {word.connection && <span className={styles.connection}>{word.connection}</span>}
      </span>
      <span className={styles.tags}>
        {band && <span className={styles.hsk}>{band}</span>}
        {saved && <span className={styles.savedTag}>Saved</span>}
        {word.isStart && <span className={styles.startTag}>{word.newChain ? 'New chain' : 'Starting word'}</span>}
      </span>
    </span>
  );
}

/**
 * The words of the match on an ivory page, like a vocabulary book: the characters first, then pinyin with tone
 * marks, the meaning and the HSK level. Words can be ticked and saved to My Vocabulary. The parent owns the
 * selection and the saving, so this component only draws and reports clicks.
 */
export default function TeahouseWordReview({ words, presentation = 'panel', selected, alreadySaved, onToggle, onToggleAll, onSave, notice, vocabularyHref, id, className }: TeahouseWordReviewProps) {
  const savable = words.filter(w => !w.isStart);
  const selectedCount = savable.filter(w => selected.has(w.hanzi)).length;
  const allSelected = savable.length > 0 && selectedCount === savable.length;

  const headingId = id ? `${id}-title` : undefined;
  const heading = (
    <header className={styles.header}>
      <h2 className={styles.title} id={headingId}>Vocabulary Review</h2>
      <span className={styles.zh} lang="zh-Hans" aria-hidden="true">词汇回顾</span>
    </header>
  );

  const toolbar = savable.length > 0 && (
    <div className={styles.toolbar}>
      <span className={styles.count} aria-live="polite">{selectedCount} of {savable.length} selected</span>
      <TeahouseButton variant="secondary" size="sm" onClick={() => onToggleAll(!allSelected)}>
        {allSelected ? 'Deselect all' : 'Select all'}
      </TeahouseButton>
    </div>
  );

  const list = (
    <ul className={styles.list}>
      {words.map(word => (
        <li key={word.hanzi} className={[styles.item, word.isStart ? styles.start : ''].filter(Boolean).join(' ')}>
          {word.isStart ? (
            <WordCard word={word} />
          ) : (
            <TeahouseCheckbox className={styles.check} checked={selected.has(word.hanzi)} onChange={() => onToggle(word.hanzi)}>
              <WordCard word={word} saved={alreadySaved?.has(word.hanzi)} />
            </TeahouseCheckbox>
          )}
        </li>
      ))}
    </ul>
  );

  const empty = words.length === 0
    ? 'No words to review yet. The words you play will appear here.'
    : savable.length === 0 ? 'No words were played this round, so there is nothing to save.' : null;

  const save = savable.length > 0 && (
    <div className={styles.save}>
      {notice && (
        <TeahouseNotification key={notice.id} tone={notice.tone} title={notice.title}>
          {notice.detail}
          {notice.tone === 'success' && vocabularyHref && <> <Link className={styles.link} href={vocabularyHref}>View My Vocabulary</Link></>}
        </TeahouseNotification>
      )}
      <TeahouseButton fullWidth disabled={selectedCount === 0} onClick={onSave}>
        Save Selected Words{selectedCount > 0 ? ` (${selectedCount})` : ''}
      </TeahouseButton>
    </div>
  );

  const reviewProps = { id, 'aria-labelledby': headingId, tabIndex: -1 };
  const classes = [styles.review, className].filter(Boolean).join(' ');

  if (presentation === 'scroll') {
    return (
      <section {...reviewProps} className={`${classes} ${styles.scrollReview}`}>
        <TeahouseScroll
          label="Words from this match"
          className={styles.scroll}
          unroll={false}
          header={<>{heading}{toolbar}</>}
        >
          {empty && <p className={styles.empty}>{empty}</p>}
          {words.length > 0 && list}
        </TeahouseScroll>
        {save}
      </section>
    );
  }

  return (
    <TeahousePanel as="section" variant="parchment" padding="md" ornaments {...reviewProps} className={classes}>
      {heading}
      {toolbar}
      {empty && <p className={styles.empty}>{empty}</p>}
      {words.length > 0 && list}
      {save}
    </TeahousePanel>
  );
}
