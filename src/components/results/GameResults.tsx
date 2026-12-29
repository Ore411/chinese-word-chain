'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  TeahouseResultsScreen, TeahouseResultHeader, TeahouseLeaderboard, TeahouseResultStats, TeahouseWordReview,
  TeahouseButton, TeahouseNotification,
  type LeaderboardEntry, type TeahouseResultTone, type WordReviewNotice,
} from '@/components/teahouse';
import styles from './gameResults.module.css';
import KeepWordsDialog from './KeepWordsDialog';
import { getSavedWords, saveWords } from '@/lib/vocabulary';
import { deriveResultStats, reviewWords, saveNotice, savableWords, type ResultChainEntry } from '@/lib/results';
import type { ChainMode } from '@/lib/gameRules';

const REVIEW_ID = 'vocabulary-review';

export interface GameResultsProps {
  kind: 'competitive' | 'practice';
  reviewPresentation?: 'panel' | 'scroll';
  tone: TeahouseResultTone;
  /** "You win!", "Computer wins", "It's a draw", "Practice complete" */
  title: string;
  /** Why the game ended */
  detail?: string;
  /** Mode details under the title */
  meta?: string;
  /** The final ranking (competitive modes) */
  entries?: LeaderboardEntry[];
  /** The final score of a practice round */
  practiceScore?: number;
  chain: ResultChainEntry[];
  chainMode?: ChainMode;
  /** The next game. Leave out when this player cannot start one (a guest online); then `waitingText` is shown. */
  playAgain?: () => void;
  /** Ask about unsaved words before committing to the next Quick Match. */
  rematchActions?: (guard: (action: () => void) => () => void) => React.ReactNode;
  waitingText?: string;
  onMenu: () => void;
}

/**
 * One results page for every game mode. The modes pass in what they know (outcome, ranking or score, the chain);
 * this component adds the statistics, the vocabulary review with saving, and the actions. It also asks before
 * leaving when words the player picked have not been saved.
 */
export default function GameResults({ kind, reviewPresentation, tone, title, detail, meta, entries, practiceScore, chain, chainMode = 'learner', playAgain, rematchActions, waitingText, onMenu }: GameResultsProps) {
  const words = useMemo(() => reviewWords(chain, chainMode), [chain, chainMode]);
  const savable = useMemo(() => savableWords(words), [words]);
  const stats = useMemo(() => deriveResultStats(chain), [chain]);

  // Everything is ticked at first, as before. Ticking or unticking counts as "the player is working with the list".
  const [selected, setSelected] = useState<Set<string>>(() => new Set(savable.map(w => w.hanzi)));
  const [inVocabulary, setInVocabulary] = useState<Set<string>>(() => new Set(getSavedWords().map(w => w.hanzi)));
  const [touched, setTouched] = useState(false);
  const [notice, setNotice] = useState<WordReviewNotice | null>(null);
  const [pending, setPending] = useState<(() => void) | null>(null);

  const selectedWords = savable.filter(w => selected.has(w.hanzi));
  // Before the player leaves, in every mode: "Keep your words?" for everything that is not in My Vocabulary yet.
  // Once they have saved from the list or answered the question, they are not asked again.
  const unsaved = savable.filter(w => !inVocabulary.has(w.hanzi));
  const [answered, setAnswered] = useState(false);
  const guardActive = unsaved.length > 0 && !answered;

  const toggle = useCallback((hanzi: string) => {
    setTouched(true);
    setNotice(null);
    setSelected(prev => { const next = new Set(prev); if (next.has(hanzi)) next.delete(hanzi); else next.add(hanzi); return next; });
  }, []);
  const toggleAll = useCallback((selectAll: boolean) => {
    setTouched(true);
    setNotice(null);
    setSelected(selectAll ? new Set(savable.map(w => w.hanzi)) : new Set());
  }, [savable]);

  const save = useCallback((): number => {
    const added = saveWords(selectedWords.map(w => ({ hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning })));
    setInVocabulary(new Set(getSavedWords().map(w => w.hanzi)));
    const n = saveNotice(added, selectedWords.length);
    setNotice({ id: Date.now(), ...n });
    setAnswered(true);
    return added;
  }, [selectedWords]);

  const leave = (action: () => void) => () => { if (guardActive) setPending(() => action); else action(); };

  const jumpToReview = () => {
    setTouched(true);
    const target = document.getElementById(REVIEW_ID);
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  const statList = [
    { label: 'Words played', value: stats.wordsPlayed },
    ...(stats.longestWord ? [{ label: 'Longest word', value: stats.longestWord.hanzi }] : []),
    ...(stats.bestWord ? [{ label: 'Best word', value: `${stats.bestWord.hanzi} +${stats.bestWord.score}` }] : []),
    ...(stats.chengyuCount > 0 ? [{ label: 'Chengyu 成语', value: stats.chengyuCount }] : []),
  ];

  const header = (
    <TeahouseResultHeader
      tone={tone}
      title={title}
      detail={detail}
      meta={meta}
      encouragement={tone === 'defeat' ? 'Well played. Another round?' : undefined}
    />
  );

  return (
    <>
      <TeahouseResultsScreen
        kind={kind}
        onBack={leave(onMenu)}
        header={header}
        board={kind === 'competitive'
          ? <TeahouseLeaderboard entries={entries ?? []} />
          : <TeahouseResultStats title="Your practice" hero={{ label: 'Final score', value: practiceScore ?? stats.chainScore }} stats={statList} />}
        stats={kind === 'competitive' ? <TeahouseResultStats title="The chain" stats={statList} /> : undefined}
        review={(
          <TeahouseWordReview
            id={REVIEW_ID}
            presentation={reviewPresentation}
            words={words}
            selected={selected}
            alreadySaved={inVocabulary}
            onToggle={toggle}
            onToggleAll={toggleAll}
            onSave={() => { save(); }}
            notice={notice}
            vocabularyHref="/vocabulary"
          />
        )}
        actions={(
          <>
            {rematchActions ? rematchActions(leave) : playAgain
              ? <TeahouseButton fullWidth onClick={leave(playAgain)}>Play Again</TeahouseButton>
              : waitingText && <TeahouseNotification tone="info" title={waitingText} />}
            <div className={styles.actionRow}>
              <TeahouseButton variant="secondary" size="sm" fullWidth className={styles.jump} onClick={jumpToReview}>Review Vocabulary</TeahouseButton>
              <TeahouseButton variant="secondary" size="sm" fullWidth onClick={leave(onMenu)}>Back to Menu</TeahouseButton>
            </div>
          </>
        )}
      />

      <KeepWordsDialog
        open={pending !== null}
        words={unsaved}
        leaveLabel="No, continue"
        initialSelected={touched ? selected : undefined}
        onSave={words => {
          const added = saveWords(words.map(w => ({ hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning })));
          setInVocabulary(new Set(getSavedWords().map(w => w.hanzi)));
          return added;
        }}
        onLeave={() => { setAnswered(true); const go = pending; setPending(null); go?.(); }}
        onStay={() => setPending(null)}
      />
    </>
  );
}
