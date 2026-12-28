'use client';

import { type ReactNode } from 'react';
import { MahjongTile, TeahouseButton, TeahouseChoices, TeahouseIcon } from '@/components/teahouse';
import { MOVE_ERROR_TEXT } from '@/lib/gameRules';
import type { WordEntry } from '@/lib/gameRules';
import { academyLookup, academyWord, connectingIndex, explain, gloss, judge, pinyinTokens, syllableParts, type JudgeOptions, type Level } from '@/lib/academy';
import { linkTitle } from '@/lib/linkCategory';
import { speak, SPEECH_PROBLEM_TEXT, useSpeech } from '@/lib/academy/speech';
import { toToneMarks } from '@/lib/pinyin';
import { Split } from './SlideDeck';
import styles from './academy.module.css';

// The pieces every chapter is built from: a word with its pinyin and meaning, a move with its verdict, words to choose from, and the listen button.

/** The two depths of a chapter. It always opens on Beginner; the rest is one tap away. */
export function LevelTabs({ value, onChange }: { value: Level; onChange: (level: Level) => void }) {
  return <TeahouseChoices label="How much detail" value={value} onChange={onChange} options={[{ value: 'beginner', label: 'Beginner' }, { value: 'detailed', label: 'Detailed Explanation' }]} />;
}

/** Says a word aloud, on a tap only. The label names the word, so a list of these stays clear for screen readers. */
export function SpeakButton({ word, label }: { word: string; label?: string }) {
  const { speaking } = useSpeech();
  return (
    <TeahouseButton size="sm" variant="secondary" className={styles.speak} onClick={() => speak(word)} aria-label={label ?? `Hear ${word}`} data-speaking={speaking === word || undefined}>
      <TeahouseIcon name="sound" size={20} />
    </TeahouseButton>
  );
}

/** Says why nothing was heard. One of these stands in every chapter with sound. */
export function SpeechNote() {
  const { problem } = useSpeech();
  return <p className={styles.speechNote} role="status">{problem && SPEECH_PROBLEM_TEXT[problem]}</p>;
}

/** A syllable in its parts. The colours are the same in the whole Academy; the parts are underlined differently too, so they can be told apart without colour. */
export function ColouredSyllable({ token }: { token: string }) {
  const parts = syllableParts(token);
  if (!parts) return <>{toToneMarks(token)}</>;
  return (
    <span className={styles.syllable}>
      {parts.initial && <span className={styles.initial}>{parts.initial}</span>}
      <span className={styles.final}>{parts.rest}</span>
    </span>
  );
}

/** The pinyin of a word; `mark` colours the syllable that makes the link */
export function Pinyin({ entry, mark }: { entry: WordEntry; mark?: 'first' | 'last' }) {
  const tokens = pinyinTokens(entry);
  const at = mark === 'first' ? 0 : mark === 'last' ? connectingIndex(entry) : -1;
  return (
    <span className={styles.pinyin} lang="zh-Latn-pinyin">
      {tokens.map((token, i) => {
        const erhua = i > 0 && /^r5?$/i.test(token);
        return <span key={i}>{i > 0 && !erhua && ' '}{i === at ? <ColouredSyllable token={token} /> : erhua ? 'r' : toToneMarks(token)}</span>;
      })}
    </span>
  );
}

/** A word on Mahjong tiles with pinyin and meaning. The tile at the connection has the golden edge. The whole word is the button that says it. */
export function Word({ word, mark, sound = true, small = false }: { word: string; mark?: 'first' | 'last'; sound?: boolean; /** Small tiles, where several words stand together */ small?: boolean }) {
  const { speaking } = useSpeech();
  const entry = academyLookup(word);
  const info = gloss(word);
  const chars = [...word];
  const marked = mark === 'first' ? 0 : mark === 'last' ? chars.length - 1 : -1;
  const spoken = sound && info !== null;
  const look = { 'data-long': chars.length > 3 || undefined, 'data-small': small || undefined };
  const content = (
    <>
      <span className={styles.tiles} role={spoken ? undefined : 'img'} aria-label={spoken ? undefined : word} lang="zh-CN">
        {chars.map((char, i) => <span key={i} className={i === marked ? styles.linkTile : undefined} data-side={mark}><MahjongTile char={char} index={i} last={i === marked} small={small} /></span>)}
      </span>
      <span className={styles.reading}>
        {entry ? <Pinyin entry={entry} mark={mark} /> : info && <span className={styles.pinyin} lang="zh-Latn-pinyin">{info.pinyin}</span>}
        {spoken && <TeahouseIcon name="sound" size={16} />}
      </span>
      {info && <span className={styles.meaning}>{info.meaning}</span>}
    </>
  );
  if (!spoken) return <div className={styles.word} {...look}>{content}</div>;
  return <button type="button" className={styles.word} {...look} data-speaking={speaking === word || undefined} aria-label={`Hear ${word}, ${info.pinyin}, ${info.meaning}`} onClick={() => speak(word)}>{content}</button>;
}

/** Two words of a chain with the arrow between them */
export function WordPair({ prev, next, children }: { prev: string; next?: string; /** Instead of the second word */ children?: ReactNode }) {
  return (
    <div className={styles.moveWords}>
      <Word word={prev} mark="last" />
      <span className={styles.arrow} aria-hidden="true">→</span>
      {next ? <Word word={next} mark="first" /> : children}
    </div>
  );
}

/** What the game says to a move, and why. The verdict, the points and the reason all come from the rules. */
export function MoveCard({ prev, next, options }: { prev: string; next: string; options?: JudgeOptions }) {
  const before = academyWord(prev);
  const judged = judge(before, next, options);
  const { entry, move } = judged;
  return (
    <article className={styles.move} aria-label={`${prev}, then ${next}`}>
      <Split>
        <WordPair prev={prev} next={next} />
        <Feedback right={move.valid} title={move.valid && entry ? linkTitle(move.connectionType, move.baseScore) : MOVE_ERROR_TEXT[move.reason ?? 'no-connection']}>{explain(before, judged)}</Feedback>
      </Split>
    </article>
  );
}

/** What is said after an answer */
export function Feedback({ right, title, children }: { right: boolean; title: ReactNode; children?: ReactNode }) {
  return <><Verdict right={right}>{title}</Verdict>{children && <p className={styles.why}>{children}</p>}</>;
}

/** Jade with a tick, or cinnabar with a cross */
export function Verdict({ right, children }: { right: boolean; children: ReactNode }) {
  return (
    <p className={styles.verdict} data-right={right}>
      <TeahouseIcon name={right ? 'check' : 'cross'} size={18} />
      <span>{children}</span>
    </p>
  );
}

/** Words to choose from, each with its pinyin and a plain meaning from the start */
export function WordChoices({ label, words, picked, isRight, onPick, disabled, columns = 3 }: {
  label: string; words: readonly string[]; picked: string | null; /** Whether the picked word is a right answer; leave it out to show no mark */ isRight?: (word: string) => boolean; onPick: (word: string) => void; disabled?: boolean; columns?: 2 | 3;
}) {
  return (
    <TeahouseChoices
      className={columns === 2 ? styles.two : styles.three}
      label={label}
      layout="grid"
      lang="zh-CN"
      value={picked}
      onChange={onPick}
      options={words.map(word => {
        const info = gloss(word);
        return { value: word, label: word, disabled, detail: info && <><span lang="zh-Latn-pinyin">{info.pinyin}</span><br />{info.meaning}</>, mark: isRight && word === picked ? (isRight(word) ? 'right' as const : 'wrong' as const) : undefined };
      })}
    />
  );
}
