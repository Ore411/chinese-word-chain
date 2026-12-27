'use client';

import { useState } from 'react';
import { TeahouseChoices } from '@/components/teahouse';
import { MOVE_ERROR_TEXT } from '@/lib/gameRules';
import { MAX_WORD_LENGTH } from '@/lib/wordLength';
import { academyWord, gloss, judge, WORD_CASES } from '@/lib/academy';
import { Heading, Pager, SpeechNote, Verdict, Word } from './parts';
import styles from './academy.module.css';

/** The cases in an order that mixes accepted and refused words, so the answer cannot be guessed from the place in the list */
const ORDER = [1, 5, 0, 6, 7, 2, 8, 3, 9, 10, 4, 11, 12, 13];
const CASES = ORDER.map(i => WORD_CASES[i]);

/** Guess whether the game takes a word, then read why. Every reason for a refusal has its example. */
export default function ValidWords() {
  const [at, setAt] = useState(0);
  const [guess, setGuess] = useState<'yes' | 'no' | null>(null);
  const item = CASES[at];
  const { move } = judge(academyWord(item.prev), item.typed, { used: item.used });
  const verdict = move.valid ? 'yes' : 'no';
  return (
    <>
      <p>A word counts when it is <b>one entry of the dictionary</b>, has at most {MAX_WORD_LENGTH} characters, was not played before and connects.</p>
      <Heading>Would the game accept it?</Heading>
      <div className={styles.moveWords} key={at}>
        <Word word={item.prev} mark="last" />
        <span className={styles.arrow} aria-hidden="true">→</span>
        {gloss(item.typed) && item.typed.length <= 5 ? <Word word={item.typed} sound={false} /> : <Typed text={item.typed} />}
      </div>
      {item.used && <p>Already on the table: <span lang="zh-CN">{item.used.join(', ')}</span></p>}
      <TeahouseChoices
        label={`Would the game accept ${item.typed}?`} layout="grid" value={guess} onChange={setGuess}
        options={([['yes', 'Accept'], ['no', 'Refuse']] as const).map(([value, label]) => ({ value, label, disabled: guess !== null, mark: guess === null ? undefined : value === verdict ? 'right' : value === guess ? 'wrong' : undefined }))}
      />
      <div role="status">
        {guess && (
          <>
            <Verdict right={move.valid}>{move.valid ? 'The game accepts it' : MOVE_ERROR_TEXT[move.reason ?? 'no-connection']}</Verdict>
            <p className={styles.why}><b>{item.title}.</b> {item.why}</p>
            {!move.valid && <p>A refused word costs nothing. The clock keeps running, and you can try another.</p>}
          </>
        )}
      </div>
      <Pager name="Word" at={at} count={CASES.length} onGo={to => { setAt(to); setGuess(null); }} />
      <SpeechNote />
      <details className={styles.details}>
        <summary>See all examples as a list</summary>
        <ul>
          {WORD_CASES.map(c => (
            <li key={c.prev + c.typed}><span lang="zh-CN">{c.prev} → {c.typed}</span> · {c.expects === 'valid' ? 'accepted' : 'refused'} · {c.title}</li>
          ))}
        </ul>
      </details>
    </>
  );
}

function Typed({ text }: { text: string }) {
  const info = gloss(text);
  return (
    <div className={styles.word}>
      <span className={styles.typed} lang={info ? 'zh-CN' : undefined}>{text}</span>
      {info && <><span className={styles.pinyin} lang="zh-Latn-pinyin">{info.pinyin}</span><span className={styles.meaning}>{info.meaning}</span></>}
    </div>
  );
}
