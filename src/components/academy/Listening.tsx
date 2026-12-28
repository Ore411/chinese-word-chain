'use client';

import { TeahouseButton } from '@/components/teahouse';
import { listening } from '@/lib/academy/listening';
import { gloss } from '@/lib/academy/gloss';
import { speak, useSpeech } from '@/lib/academy/speech';
import { Feedback, WordChoices } from './parts';
import { Split } from './SlideDeck';
import styles from './academy.module.css';

export interface Heard { played: boolean; picked: string | null }

/** Hear a word, then tap it. The answers appear once it was played. */
export default function ListeningStep({ index, state, onChange }: { index: number; state: Heard; onChange: (next: Heard) => void }) {
  const { problem, speaking } = useSpeech();
  const { target, options, clue, why } = listening[index];
  const { played, picked } = state;
  const correct = picked === target;
  return (
    <Split>
      <>
        <div className={styles.buttons}>
          <TeahouseButton size="sm" onClick={() => { onChange({ ...state, played: true }); speak(target); }}>{played ? 'Listen again' : 'Listen'} · {index + 1} / {listening.length}</TeahouseButton>
          {picked && !correct && <TeahouseButton variant="secondary" size="sm" aria-pressed={speaking === picked} onClick={() => speak(picked)}>Compare {picked}</TeahouseButton>}
        </div>
        {!played && <p className={styles.ask}>Tap Listen, then choose the word you heard.</p>}
        {played && problem && <p className={styles.ask}>Read the clue instead. {clue}</p>}
      </>
      <>
        {played && <WordChoices label="Choose what you heard" words={options} picked={picked} isRight={word => word === target} onPick={word => onChange({ ...state, picked: word })} disabled={correct} />}
        <div role="status">
          {picked && (correct
            ? <Feedback right title={`${target} · ${gloss(target)?.pinyin}`}>{why}</Feedback>
            : <Feedback right={false} title={`You chose ${gloss(picked)?.pinyin}`}>{clue}</Feedback>)}
        </div>
      </>
    </Split>
  );
}
