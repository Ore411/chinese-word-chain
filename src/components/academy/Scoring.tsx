'use client';

import { useState } from 'react';
import { TeahouseProgress, TeahouseSlider } from '@/components/teahouse';
import { CONNECTION_POINTS, MAX_SPEED_MULTIPLIER, SINGLE_WORD_POINTS, WORD_BONUS_LABELS } from '@/lib/gameRules';
import { academyWord, judge, linkLabel, SCORING_MOVES } from '@/lib/academy';
import { MOST_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { Heading, SpeechNote, Word, WordChoices } from './parts';
import styles from './academy.module.css';

const TURN = 30;

/** Choose a move, move the clock, and watch the sum change */
export default function Scoring() {
  const [next, setNext] = useState(SCORING_MOVES[0].next);
  const [seconds, setSeconds] = useState(25);
  const { prev } = SCORING_MOVES.find(m => m.next === next)!;
  const { entry, move } = judge(academyWord(prev), next, { seconds, turnSeconds: TURN });
  return (
    <>
      <p>Points = (link + word bonus) × speed. Pick a move and change the time that is left.</p>
      <WordChoices label="Moves to score" words={SCORING_MOVES.map(m => m.next)} picked={next} onPick={setNext} />
      <div className={styles.moveWords} key={next}>
        <Word word={prev} mark="last" />
        <span className={styles.arrow} aria-hidden="true">→</span>
        <Word word={next} mark="first" />
      </div>
      <TeahouseSlider label="Time left" min={1} max={TURN} value={seconds} onChange={setSeconds} valueText={`${seconds} ${seconds === 1 ? 'second' : 'seconds'}`} />
      <TeahouseProgress tone="timer" value={seconds / TURN} label="Time left on the clock" />
      <dl className={styles.sum} aria-live="polite">
        <div><dt>{entry && linkLabel(entry, move)}</dt><dd>{move.baseScore}</dd></div>
        <div><dt>{move.bonusType === 'none' ? 'No word bonus' : WORD_BONUS_LABELS[move.bonusType]}</dt><dd>+ {move.bonusScore}</dd></div>
        <div><dt>Speed</dt><dd>× {move.speedMultiplier}</dd></div>
        <div className={styles.total}><dt>Total</dt><dd>{move.totalScore}</dd></div>
      </dl>
      <SpeechNote />
      <Heading>In short</Heading>
      <ul className={styles.list}>
        <li><b>Link:</b> same character {CONNECTION_POINTS.sameCharacter}, same sound in any tone {CONNECTION_POINTS.samePronunciation}, same group + final {CONNECTION_POINTS.relatedInitial}. A one-character word is worth {SINGLE_WORD_POINTS}.</li>
        <li><b>Word bonus:</b> {WORD_BONUS_TEXT.length}, {WORD_BONUS_TEXT.chengyu}, {WORD_BONUS_TEXT.long}. Only the highest counts.</li>
        <li><b>Speed:</b> ×{MAX_SPEED_MULTIPLIER} in the first third of your turn (green), ×2 in the middle (gold), ×1 at the end (red).</li>
        <li>The most one move can earn is {MOST_POINTS} points.</li>
      </ul>
    </>
  );
}
