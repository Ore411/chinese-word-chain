'use client';

import { useState } from 'react';
import { MahjongTile, TeahouseButton, TeahouseIcon } from '@/components/teahouse';
import { clues, mood, answers, tryLink } from '@/lib/academy/characterClues';
import { linkTitle } from '@/lib/linkCategory';
import { explainSimply } from '@/lib/academy/judge';
import { speak } from '@/lib/academy/speech';
import { toToneMarks } from '@/lib/pinyin';
import { Feedback, SpeechNote, Word } from './parts';
import Chapter from './Room';
import { Split } from './SlideDeck';
import styles from './characterLab.module.css';

type Clue = (typeof clues)[number];

/** Small puzzles about the shapes of characters, one to a page, and a last question that leads from reading to playing */
export default function CharacterLab() {
  const [picks, setPicks] = useState<Readonly<Record<string, string>>>({});
  const pick = (id: string) => (value: string) => setPicks({ ...picks, [id]: value });
  return (
    <Chapter slides={[
      ...clues.map(item => ({ id: item.target, title: item.title, layout: 'top' as const, parts: [<Puzzle key="puzzle" item={item} pick={picks[item.target] ?? ''} onPick={pick(item.target)} />] })),
      { id: 'follow', title: 'Which words can follow?', layout: 'top' as const, parts: [<Follow key="follow" pick={picks.follow ?? ''} onPick={pick('follow')} />] },
    ]} />
  );
}

function Puzzle({ item, pick, onPick }: { item: Clue; pick: string; onPick: (value: string) => void }) {
  const correct = pick === item.answer;
  return (
    <div className={styles.lab}>
      <Split>
        <>
          <p>{correct ? <><b>{item.target} · {item.meaning}.</b> {item.word} ({toToneMarks(item.pinyin)}): {item.gloss}.</> : item.ask}</p>
          <div className={styles.row}>
            {('left' in item ? [null, item.part] : [item.part, null]).map(part =>
              <span className={styles.piece} key={part ?? 'slot'}><strong lang="zh-CN">{part ?? (correct ? pick : '?')}</strong>{part ? item.hint : 'piece'}</span>)}
            <span aria-hidden="true">→</span>
            <span className={styles.result}><MahjongTile char={item.target} last />{item.reading}</span>
          </div>
        </>
        <>
          <div className={styles.grid} role="group" aria-label={item.ask}>{item.choices.map(([han, help]) =>
            <button key={han} type="button" onClick={() => onPick(han)} aria-pressed={pick === han} data-wrong={pick === han && !correct}><strong lang="zh-CN">{han}</strong>{help}</button>)}</div>
          <div role="status">{pick && (correct
            ? <p>{item.why}</p>
            : <p>Look at the {'left' in item ? 'left' : 'right'} side of {item.target}. Compare its strokes with {pick} and try again.</p>)}</div>
          {correct && <div className={styles.row}><TeahouseButton size="sm" variant="secondary" onClick={() => speak(item.word)}><TeahouseIcon name="sound" size={18} />Hear {item.word}</TeahouseButton></div>}
          <SpeechNote />
        </>
      </Split>
    </div>
  );
}

function Follow({ pick, onPick }: { pick: string; onPick: (value: string) => void }) {
  const result = pick ? tryLink(pick) : null;
  return (
    <div className={styles.lab}>
      <Split>
        <>
          <p>心情 ends in qíng. Tap each word. Listen for qing in any tone. Sharing part of a character is not enough.</p>
          <Word word={mood.simplified} mark="last" />
        </>
        <>
          <div className={`${styles.grid} ${styles.words}`} role="group" aria-label="Which words can follow?">
            {answers.map(w => <button key={w.simplified} type="button" aria-pressed={pick === w.simplified} data-wrong={pick === w.simplified && !result?.move.valid} onClick={() => { onPick(w.simplified); speak(w.simplified); }}>
              <strong lang="zh-CN">{w.simplified}</strong><span>{toToneMarks(w.pinyin)}</span><span>{w.english}</span>
            </button>)}
          </div>
          <div role="status">{result && <Feedback right={result.move.valid} title={result.move.valid ? linkTitle(result.move.connectionType, result.move.baseScore) : 'Try again'}>{explainSimply(mood, result)}</Feedback>}</div>
          <SpeechNote />
        </>
      </Split>
    </div>
  );
}
