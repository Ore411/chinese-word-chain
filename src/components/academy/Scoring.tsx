'use client';

import { useState } from 'react';
import { TeahouseProgress, TeahouseSlider } from '@/components/teahouse';
import { MAX_SPEED_MULTIPLIER, WORD_BONUS_LABELS } from '@/lib/gameRules';
import { academyWord, BONUS_MOVES, judge, linkLabel, SCORING_MOVES, type Level } from '@/lib/academy';
import { LINK_CATEGORIES } from '@/lib/linkCategory';
import { MOST_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { Heading, LevelTabs, SpeechNote, Word, WordChoices } from './parts';
import styles from './academy.module.css';

const TURN = 30;

/** Choose a move, move the clock, and watch the sum change */
export default function Scoring() {
  const [level, setLevel] = useState<Level>('beginner');
  const [next, setNext] = useState(SCORING_MOVES[0].next);
  const [seconds, setSeconds] = useState(25);
  const detailed = level === 'detailed';
  const moves = detailed ? BONUS_MOVES : SCORING_MOVES;
  const { prev } = moves.find(m => m.next === next)!;
  const { move } = judge(academyWord(prev), next, { seconds, turnSeconds: TURN });
  return (
    <>
      <LevelTabs value={level} onChange={to => { setLevel(to); setNext((to === 'detailed' ? BONUS_MOVES : SCORING_MOVES)[0].next); }} />
      <p>{detailed ? 'Long words earn a bonus: points = (link + word bonus) × speed.' : 'Points = link × speed. Pick a word and move the clock.'}</p>
      <WordChoices label="Moves to score" words={moves.map(m => m.next)} picked={next} onPick={setNext} />
      <div className={styles.moveWords} key={next}>
        <Word word={prev} mark="last" />
        <span className={styles.arrow} aria-hidden="true">→</span>
        <Word word={next} mark="first" />
      </div>
      <TeahouseSlider label="Time left" min={1} max={TURN} value={seconds} onChange={setSeconds} valueText={`${seconds} ${seconds === 1 ? 'second' : 'seconds'}`} />
      <TeahouseProgress tone="timer" value={seconds / TURN} label="Time left on the clock" />
      <dl className={styles.sum} aria-live="polite">
        <div><dt>{linkLabel(move)}</dt><dd>{move.baseScore}</dd></div>
        {move.bonusType !== 'none' && <div><dt>{WORD_BONUS_LABELS[move.bonusType]}</dt><dd>+ {move.bonusScore}</dd></div>}
        <div><dt>Speed</dt><dd>× {move.speedMultiplier}</dd></div>
        <div className={styles.total}><dt>Total</dt><dd>{move.totalScore}</dd></div>
      </dl>
      <SpeechNote />
      <Heading>In short</Heading>
      <ul className={styles.list}>
        {!detailed && <li><b>Link:</b> {LINK_CATEGORIES.map(c => `${c.name} +${c.points}`).join(', ')}.</li>}
        {detailed && <li><b>Word bonus:</b> {WORD_BONUS_TEXT.length}, {WORD_BONUS_TEXT.chengyu}, {WORD_BONUS_TEXT.long}. A Chengyu is a fixed saying, usually of four characters. Only the highest bonus counts.</li>}
        <li><b>Speed:</b> ×{MAX_SPEED_MULTIPLIER} in the first third of your turn (green), ×2 in the middle (gold), ×1 at the end (red).</li>
        {detailed && <li>The most one move can earn is {MOST_POINTS} points.</li>}
      </ul>
    </>
  );
}
