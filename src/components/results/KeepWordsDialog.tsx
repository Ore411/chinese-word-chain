'use client';

import { useState } from 'react';
import { TeahouseDialog, TeahouseButton, TeahouseCheckbox } from '@/components/teahouse';
import type { ReviewWord } from '@/lib/results';
import styles from './keepWordsDialog.module.css';

export interface KeepWordsDialogProps {
  open: boolean;
  /** The words that can be added: not the starting word, nothing that is already saved */
  words: ReviewWord[];
  /** The player is leaving a game that is still running: say that the game and its progress end */
  leavingMidGame?: boolean;
  /** The label of "no, do not save and go on". Default "No, leave" */
  leaveLabel?: string;
  /** The words ticked at first. Default: all */
  initialSelected?: ReadonlySet<string>;
  /** Saves the chosen words and returns how many were really added */
  onSave: (words: ReviewWord[]) => number;
  /** The player is done (saved or not): go on and leave */
  onLeave: () => void;
  /** The player changed their mind: stay in the game */
  onStay: () => void;
}

/**
 * Asked before a player leaves a game: "Keep your words?" Yes opens the list of the words that were played, with
 * every word ticked, to choose which ones go into My Vocabulary; No leaves without saving; Stay here goes back.
 * Used for quitting a running game in every mode and for leaving the results page.
 */
export default function KeepWordsDialog(props: KeepWordsDialogProps) {
  // Mounted only while open, so every question starts on the first step with a fresh selection
  if (!props.open) return null;
  return <Inner {...props} />;
}

function Inner({ words, leavingMidGame = false, leaveLabel = 'No, leave', initialSelected, onSave, onLeave, onStay }: KeepWordsDialogProps) {
  const [step, setStep] = useState<'ask' | 'choose'>('ask');
  const [selected, setSelected] = useState<Set<string>>(() => new Set(words.filter(w => !initialSelected || initialSelected.has(w.hanzi)).map(w => w.hanzi)));
  const chosen = words.filter(w => selected.has(w.hanzi));
  const all = chosen.length === words.length;

  const toggle = (hanzi: string) => setSelected(prev => { const next = new Set(prev); if (next.has(hanzi)) next.delete(hanzi); else next.add(hanzi); return next; });
  const saveAndLeave = () => { onSave(chosen); onLeave(); };

  if (step === 'ask') {
    return (
      <TeahouseDialog
        open
        onClose={onStay}
        title="Keep your words?"
        description={`${leavingMidGame ? 'Leaving ends the game and your progress is lost. ' : ''}Add the ${words.length === 1 ? 'word' : 'words'} from this game to My Vocabulary to study ${words.length === 1 ? 'it' : 'them'} later with flashcards.`}
        actions={(
          <>
            <TeahouseButton data-autofocus onClick={() => setStep('choose')}>Yes, choose words</TeahouseButton>
            <TeahouseButton variant="secondary" onClick={onLeave}>{leaveLabel}</TeahouseButton>
            <TeahouseButton variant="secondary" size="sm" onClick={onStay}>Stay here</TeahouseButton>
          </>
        )}
      />
    );
  }

  return (
    <TeahouseDialog
      open
      onClose={onStay}
      title="Choose your words"
      scrollContent
      actions={(
        <>
          <TeahouseButton data-autofocus disabled={chosen.length === 0} onClick={saveAndLeave}>
            {chosen.length === 0 ? 'Add to My Vocabulary' : `Add ${chosen.length === 1 ? '1 word' : `${chosen.length} words`} and ${leavingMidGame ? 'leave' : 'continue'}`}
          </TeahouseButton>
          <TeahouseButton variant="secondary" onClick={onLeave}>{leavingMidGame ? 'Leave without saving' : 'Continue without saving'}</TeahouseButton>
          <TeahouseButton variant="secondary" size="sm" onClick={onStay}>Stay here</TeahouseButton>
        </>
      )}
    >
      <p className={styles.hint}>Tick the words you want to add to My Vocabulary.</p>
      <div className={styles.selection}>
        <div className={styles.toolbar}>
          <span className={styles.count} aria-live="polite">{chosen.length} of {words.length} selected</span>
          <TeahouseButton variant="secondary" size="sm" onClick={() => setSelected(all ? new Set() : new Set(words.map(w => w.hanzi)))}>{all ? 'Deselect all' : 'Select all'}</TeahouseButton>
        </div>
        <ul className={styles.list} aria-label="Words from this game">
          {words.map(w => (
            <li key={w.hanzi} className={styles.item}>
              <TeahouseCheckbox className={styles.row} checked={selected.has(w.hanzi)} onChange={() => toggle(w.hanzi)}>
                <span className={`${styles.card} ${[...w.hanzi].length >= 4 ? styles.long : ''}`}>
                  <span className={styles.hanzi} lang="zh-Hans">{w.hanzi}</span>
                  <span className={styles.details}>
                    <span className={styles.pinyin}>{w.pinyin}</span>
                    <span className={styles.meaning}>{w.meaning}</span>
                  </span>
                </span>
              </TeahouseCheckbox>
            </li>
          ))}
        </ul>
      </div>
    </TeahouseDialog>
  );
}
