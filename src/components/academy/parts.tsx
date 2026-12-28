'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { MahjongTile, TeahouseButton, TeahouseChoices, TeahouseIcon } from '@/components/teahouse';
import { MOVE_ERROR_TEXT, moveBreakdown } from '@/lib/gameRules';
import type { WordEntry } from '@/lib/gameRules';
import { academyLookup, academyWord, connectingIndex, explain, gloss, judge, linkLabel, pinyinTokens, syllableParts, type JudgeOptions, type Level } from '@/lib/academy';
import { linkTitle } from '@/lib/linkCategory';
import { speak, SPEECH_PROBLEM_TEXT, useSpeech } from '@/lib/academy/speech';
import { toToneMarks } from '@/lib/pinyin';
import styles from './academy.module.css';

// The pieces every chapter is built from: a word with its pinyin and meaning, a move with its verdict, words to choose from, and the listen button.

/** Reveal newly inserted feedback inside the scrollable dialog. Opening a chapter leaves the reader at the top. */
export function useExerciseView(at: number, picked: string | null) {
  const question = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const previous = useRef(at);
  useEffect(() => {
    if (picked !== null) {
      feedback.current?.scrollIntoView({ block: 'nearest' });
    } else if (previous.current !== at) {
      question.current?.focus({ preventScroll: true });
      question.current?.scrollIntoView({ block: 'nearest' });
    }
    previous.current = at;
  }, [at, picked]);
  return { question, feedback };
}

/** One heading inside a chapter */
export function Heading({ children }: { children: ReactNode }) {
  return <h3 className={styles.heading}>{children}</h3>;
}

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

/** A word on Mahjong tiles with pinyin and meaning. The tile at the connection has the golden edge. */
export function Word({ word, mark, sound = true }: { word: string; mark?: 'first' | 'last'; sound?: boolean }) {
  const entry = academyLookup(word);
  const info = gloss(word);
  const chars = [...word];
  const marked = mark === 'first' ? 0 : mark === 'last' ? chars.length - 1 : -1;
  return (
    <div className={styles.word} data-long={chars.length > 3 || undefined}>
      <span className={styles.tiles} role="img" aria-label={word} lang="zh-CN">
        {chars.map((char, i) => <MahjongTile key={i} char={char} index={i} last={i === marked} />)}
      </span>
      {entry ? <Pinyin entry={entry} mark={mark} /> : info && <span className={styles.pinyin} lang="zh-Latn-pinyin">{info.pinyin}</span>}
      {info && <span className={styles.meaning}>{info.meaning}</span>}
      {sound && info && <SpeakButton word={word} />}
    </div>
  );
}

/** What the game says to a move, and why. The verdict, the points and the reason all come from the rules. */
export function MoveCard({ prev, next, options, full = false }: { prev: string; next: string; options?: JudgeOptions; /** Show the whole sum with the speed factor, not only the link */ full?: boolean }) {
  const before = academyWord(prev);
  const judged = judge(before, next, options);
  const { entry, move } = judged;
  return (
    <article className={styles.move} aria-label={`${prev}, then ${next}`}>
      <div className={styles.moveWords}>
        <Word word={prev} mark="last" />
        <span className={styles.arrow} aria-hidden="true">→</span>
        <Word word={next} mark="first" />
      </div>
      <Verdict right={move.valid}>
        {move.valid && entry
          ? full ? `${linkLabel(move)} · ${moveBreakdown(move.baseScore, move.speedMultiplier, move.totalScore, move.bonusScore, move.bonusType)}` : linkTitle(move.connectionType, move.baseScore)
          : MOVE_ERROR_TEXT[move.reason ?? 'no-connection']}
      </Verdict>
      <p className={styles.why}>{explain(before, judged)}</p>
    </article>
  );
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
export function WordChoices({ label, words, picked, isRight, onPick, disabled }: {
  label: string; words: readonly string[]; picked: string | null; /** Whether the picked word is a right answer; leave it out to show no mark */ isRight?: (word: string) => boolean; onPick: (word: string) => void; disabled?: boolean;
}) {
  return (
    <TeahouseChoices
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

/** “3 of 10” with two buttons: used where a chapter goes through a list one by one */
export function Pager({ at, count, onGo, nextLabel = 'Next', name }: { at: number; count: number; onGo: (to: number) => void; nextLabel?: string; name: string }) {
  return (
    <div className={styles.pager}>
      <TeahouseButton size="sm" variant="secondary" disabled={at === 0} onClick={() => onGo(at - 1)}>Previous</TeahouseButton>
      <span aria-live="polite">{name} {at + 1} of {count}</span>
      <TeahouseButton size="sm" disabled={at === count - 1} onClick={() => onGo(at + 1)}>{nextLabel}</TeahouseButton>
    </div>
  );
}
