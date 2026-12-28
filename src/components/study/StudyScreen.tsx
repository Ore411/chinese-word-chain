'use client';

import WordLevel from '../vocabulary/WordLevel';

import { useEffect, useRef, useState } from 'react';
import { formatDefinition } from '@/lib/definition';
import Image from 'next/image';
import {
  TeahouseScreen, TeahouseScroll, TeahouseButton, TeahouseResultHeader, TeahouseStat, TeahouseIcon,
} from '@/components/teahouse';
import { getDueWords, getSavedWords, ensureSrs, gradeWord, type SavedWord } from '@/lib/vocabulary';
import { previewInterval, type Grade } from '@/lib/srs';
import { afterGrade, hanziSizeClass } from '@/lib/study';
import styles from './studyScreen.module.css';

/** Where the cards come from and where a grade is saved. The page uses the real storage; the development preview passes test data instead. */
export interface StudyStore {
  getWords: () => SavedWord[];
  getDueWords: () => SavedWord[];
  gradeWord: (hanzi: string, grade: Grade) => SavedWord | null;
}

export const realStudyStore: StudyStore = {
  getWords: getSavedWords,
  getDueWords: () => getDueWords(),
  gradeWord: (hanzi, grade) => gradeWord(hanzi, grade),
};

export type SessionState = 'loading' | 'empty' | 'caught-up' | 'studying' | 'done';

/** Development preview only: start a state that would otherwise need a few taps */
export interface StudyInitial { state?: SessionState; revealed?: boolean; reviewedCount?: number }

const GRADES: { grade: Grade; label: string; variant: 'secondary' | 'primary' | 'reward' }[] = [
  { grade: 'again', label: 'Again', variant: 'secondary' },   // wood
  { grade: 'good', label: 'Good', variant: 'primary' },       // jade
  { grade: 'easy', label: 'Easy', variant: 'reward' },        // gold
];

/**
 * The flashcards (Study Flashcards): the same hanging scroll as My Vocabulary, one word on the paper. The way a session
 * runs is exactly the one that was here before: the due words (or all words) form a queue; "Again" puts the card at the
 * end, "Good" and "Easy" take it out; the grade is saved with gradeWord() and the intervals are the ones previewInterval()
 * calculates. Only the look changed.
 */
export default function StudyScreen({ store = realStudyStore, initial }: { store?: StudyStore; initial?: StudyInitial }) {
  const [state, setState] = useState<SessionState>(initial?.state ?? 'loading');
  const [queue, setQueue] = useState<SavedWord[]>([]);
  const [revealed, setRevealed] = useState(initial?.revealed ?? false);
  const [reviewedCount, setReviewedCount] = useState(initial?.reviewedCount ?? 0);
  const actionsRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  // Counts the cards that were put on the paper; a new card starts at the top of the scroll, whatever the last one's scroll position was
  const [cardSeq, setCardSeq] = useState(0);

  // Build the initial session from the due cards. The saved words only exist in the browser, so this has to run after the first render.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (initial?.state) return;   // the preview keeps the state it was asked for on show
    const total = store.getWords().length;
    const due = store.getDueWords();
    if (total === 0) {
      setState('empty');
    } else if (due.length === 0) {
      setState('caught-up');
    } else {
      setQueue(due);
      setState('studying');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function startStudyAll() {
    const all = store.getWords();
    if (all.length === 0) {
      setState('empty');
      return;
    }
    setQueue(all);
    setReviewedCount(0);
    setRevealed(false);
    setCardSeq(n => n + 1);
    setState('studying');
  }

  function handleGrade(grade: Grade) {
    const current = queue[0];
    if (!current) return;
    const updated = store.gradeWord(current.hanzi, grade) ?? current;
    setRevealed(false);
    setCardSeq(n => n + 1);
    // "Again" re-queues the card at the end (it must be recalled before the session ends); "Good" and "Easy" take it out
    const next = afterGrade(queue, grade, updated);
    setQueue(next.queue);
    if (next.counted) setReviewedCount(c => c + 1);
    if (next.finished) setState('done');
  }

  const current = queue[0];
  const studying = state === 'studying' && !!current;

  // The paper of the new card is read from its top (the old card's scroll offset is not kept)
  useEffect(() => { viewportRef.current?.scrollTo({ top: 0 }); }, [cardSeq]);

  // The button that was pressed disappears with the card turning, so the focus goes to the next one (keyboard and screen reader users keep their place)
  useEffect(() => {
    if (!studying) return;
    actionsRef.current?.querySelector<HTMLElement>('[data-primary]')?.focus({ preventScroll: true });
  }, [studying, revealed, current?.hanzi]);

  const backToVocabulary = <TeahouseButton href="/vocabulary" variant="secondary" fullWidth>Back to My Vocabulary</TeahouseButton>;

  if (state === 'done') {
    return (
      <TeahouseScreen title="生词本" subtitle="Study Flashcards" backHref="/vocabulary" backLabel="Back to My Vocabulary" fill compactSign>
        <div className={styles.done}>
          <TeahouseResultHeader tone="practice" title="Session complete!" detail={`Reviewed ${reviewedCount} card${reviewedCount === 1 ? '' : 's'}.`} />
          <TeahouseStat label="Cards reviewed" value={reviewedCount} size="lg" />
          <div className={styles.doneActions}>
            <TeahouseButton href="/vocabulary" fullWidth>Back to My Vocabulary</TeahouseButton>
          </div>
        </div>
      </TeahouseScreen>
    );
  }

  return (
    <TeahouseScreen title="生词本" subtitle="Study Flashcards" backHref="/vocabulary" backLabel="Back to My Vocabulary" fill wide compactSign>
      <div className={styles.layout}>
        {studying && <p className={styles.progress} aria-label={`${reviewedCount} done, ${queue.length} left`}>{reviewedCount} done · {queue.length} left</p>}

        <TeahouseScroll className={styles.scrollSlot} label={studying ? 'Flashcard' : 'Flashcards'} viewportRef={viewportRef} stretch>
          {state === 'loading' && <p className={styles.quiet}>Opening your cards…</p>}

          {state === 'empty' && (
            <div className={styles.empty}>
              <Image src="/art/teahouse/turtle-scroll.webp" alt="" width={700} height={1007} unoptimized className={styles.turtle} />
              <h2 className={styles.emptyTitle}>No saved words yet</h2>
              <p className={styles.emptyText}>Play a game and save new words to study them here.</p>
            </div>
          )}

          {state === 'caught-up' && (
            <div className={styles.empty}>
              <span className={styles.seal} aria-hidden="true"><TeahouseIcon name="check" size={34} /></span>
              <h2 className={styles.emptyTitle}>All caught up!</h2>
              <p className={styles.emptyText}>No cards are due right now.</p>
            </div>
          )}

          {studying && (
            <div className={styles.card}>
              <div className={styles.front}>
                <p className={`${styles.hanzi} ${styles[hanziSizeClass(current.hanzi)]}`} lang="zh-Hans">{current.hanzi}</p>
              </div>
              {/* Pinyin and meaning are not in the page at all until "Show answer", for everyone, screen readers included */}
              <div className={styles.answer} aria-live="polite">
                {revealed && (
                  <>
                    <p className={styles.pinyin}>{current.pinyin}</p>
                    <p className={styles.meaning}>{formatDefinition(current.meaning)}</p>
                    <WordLevel word={current.hanzi} className={styles.difficulty} />
                  </>
                )}
              </div>
            </div>
          )}
        </TeahouseScroll>

        <div ref={actionsRef} className={styles.actions}>
          {state === 'empty' && (
            <>
              <TeahouseButton href="/game?mode=solo" fullWidth>Start Solo Practice</TeahouseButton>
              {backToVocabulary}
            </>
          )}
          {state === 'caught-up' && (
            <>
              <TeahouseButton fullWidth onClick={startStudyAll}>Study all words anyway</TeahouseButton>
              {backToVocabulary}
            </>
          )}
          {studying && !revealed && (
            <TeahouseButton data-primary fullWidth onClick={() => setRevealed(true)}>Show answer</TeahouseButton>
          )}
          {studying && revealed && (
            <div className={styles.grades} role="group" aria-label="How well did you know it?">
              {GRADES.map(({ grade, label, variant }) => {
                const interval = previewInterval(ensureSrs(current), grade);
                return (
                  <TeahouseButton
                    key={grade}
                    data-primary={grade === 'good' ? '' : undefined}
                    variant={variant}
                    className={styles.grade}
                    aria-label={`${label}, next review in ${interval}`}
                    onClick={() => handleGrade(grade)}
                  >
                    <span className={styles.gradeLabel}>{label}</span>
                    <span className={styles.interval}>{interval}</span>
                  </TeahouseButton>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </TeahouseScreen>
  );
}
