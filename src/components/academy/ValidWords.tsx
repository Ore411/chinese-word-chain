'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseChoices } from '@/components/teahouse';
import { MOVE_ERROR_TEXT } from '@/lib/gameRules';
import { MAX_WORD_LENGTH } from '@/lib/wordLength';
import { academyWord, gloss, judge, WORD_CASES, type WordCase } from '@/lib/academy';
import { Feedback, LevelTabs, SpeechNote, Word, WordPair } from './parts';
import Chapter, { useLevel } from './Room';
import { Split, type Slide } from './SlideDeck';
import styles from './academy.module.css';

type Guess = 'yes' | 'no';

/** Guess whether the game takes a word, then read why. The everyday cases first; every other reason for a refusal has its example in the Detailed Explanation. */
export default function ValidWords() {
  const { level, setLevel, start } = useLevel();
  const [guesses, setGuesses] = useState<Readonly<Record<string, Guess>>>({});
  const slides: Slide[] = [
    { id: 'intro', title: 'Which words count?', parts: [
      <div key="intro">
        <LevelTabs value={level} onChange={setLevel} />
        <p>A word counts when it is <b>one entry of the dictionary</b>, has at most {MAX_WORD_LENGTH} characters, was not played before and connects.</p>
        <p>A refused word costs nothing. The clock keeps running, and you can try another.</p>
        <SpeechNote />
      </div>,
    ] },
    ...WORD_CASES.filter(c => c.level === level).map(c => ({
      id: c.typed, title: 'Would the game accept it?', layout: 'top' as const,
      parts: [<Case key="case" item={c} guess={guesses[c.typed] ?? null} onGuess={guess => setGuesses({ ...guesses, [c.typed]: guess })} />],
    })),
    ...(level === 'detailed' ? [{
      id: 'list', title: 'All examples', layout: 'grid' as const,
      parts: WORD_CASES.map(c => <p key={c.prev + c.typed} className={styles.row}><span lang="zh-CN">{c.prev} → {c.typed}</span><span className={styles.meaning}>{c.expects === 'valid' ? 'accepted' : 'refused'} · {c.title}</span></p>),
    }] : []),
  ];
  return (
    <Chapter part={level} slides={slides} start={start}
      more={level === 'beginner' && <TeahouseButton size="sm" variant="secondary" onClick={() => setLevel('detailed')}>Detailed Explanation</TeahouseButton>} />
  );
}

function Case({ item, guess, onGuess }: { item: WordCase; guess: Guess | null; onGuess: (guess: Guess) => void }) {
  const { move } = judge(academyWord(item.prev), item.typed, { used: item.used });
  const verdict: Guess = move.valid ? 'yes' : 'no';
  return (
    <Split>
      <>
        <WordPair prev={item.prev}>{gloss(item.typed) && [...item.typed].length <= 5 ? <Word word={item.typed} sound={false} /> : <Typed text={item.typed} />}</WordPair>
        {item.used && <p className={styles.ask}>Already on the table: <span lang="zh-CN">{item.used.join(', ')}</span></p>}
      </>
      <>
        <TeahouseChoices
          className={styles.two} label={`Would the game accept ${item.typed}?`} layout="grid" value={guess} onChange={onGuess}
          options={([['yes', 'Accept'], ['no', 'Refuse']] as const).map(([value, label]) => ({ value, label, disabled: guess !== null, mark: guess === null ? undefined : value === verdict ? 'right' : value === guess ? 'wrong' : undefined }))}
        />
        <div role="status">{guess && <Feedback right={move.valid} title={move.valid ? 'The game accepts it' : MOVE_ERROR_TEXT[move.reason ?? 'no-connection']}><b>{item.title}.</b> {item.why}</Feedback>}</div>
      </>
    </Split>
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
