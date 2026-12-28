'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseProgress, TeahouseSlider } from '@/components/teahouse';
import { MAX_SPEED_MULTIPLIER, WORD_BONUS_LABELS } from '@/lib/gameRules';
import { academyWord, BONUS_MOVES, judge, linkLabel, SCORING_MOVES } from '@/lib/academy';
import { MOST_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { linkSlides } from './LinkCards';
import { LevelTabs, SpeechNote, WordChoices } from './parts';
import Chapter, { useLevel } from './Room';
import { Split, type Slide } from './SlideDeck';
import styles from './academy.module.css';

const TURN = 30;
/** The three thirds of a turn, as the clock shows them */
const SPEEDS = [
  { times: MAX_SPEED_MULTIPLIER, when: 'First third', colour: 'green', left: 1 },
  { times: 2, when: 'Middle third', colour: 'gold', left: 0.6 },
  { times: 1, when: 'Last third', colour: 'red', left: 0.25 },
];

/** How a word is scored: the four kinds of link, the speed, then a sum to play with. Word bonuses are in the Detailed Explanation. */
export default function Scoring() {
  const { level, setLevel, start } = useLevel();
  const tabs = <LevelTabs value={level} onChange={setLevel} />;
  const beginner: Slide[] = [
    { id: 'intro', title: 'How to score', parts: [
      <div key="intro">
        {tabs}
        <p className={styles.formula}><b>Points = link × speed</b></p>
        <p>A closer link earns more. A fast answer multiplies it.</p>
        <SpeechNote />
      </div>,
    ] },
    ...linkSlides(),
    { id: 'speed', title: 'Be quick', parts: [
      <ul key="speed" className={styles.speeds}>
        {SPEEDS.map(s => <li key={s.times}><b className={styles.linkPoints}>×{s.times}</b><span>{s.when} of your turn ({s.colour})</span><TeahouseProgress tone="timer" value={s.left} label={`${s.when} of the turn`} /></li>)}
      </ul>,
    ] },
    { id: 'try', title: 'Try it yourself', layout: 'top', parts: [<Sum key="sum" detailed={false} />] },
  ];
  const detailed: Slide[] = [
    { id: 'intro', title: 'Word bonus', parts: [
      <div key="intro">{tabs}<p className={styles.formula}><b>Points = (link + word bonus) × speed</b></p><p>Long words earn a bonus. Only the highest bonus counts.</p></div>,
      <ul key="bonus" className={styles.list}><li>{WORD_BONUS_TEXT.length}</li><li>{WORD_BONUS_TEXT.chengyu}. A Chengyu is a fixed saying, usually of four characters.</li><li>{WORD_BONUS_TEXT.long}</li></ul>,
      <p key="most">The most one move can earn is {MOST_POINTS} points.</p>,
    ] },
    { id: 'try', title: 'Try it yourself', layout: 'top', parts: [<Sum key="sum" detailed />] },
  ];
  return (
    <Chapter part={level} slides={level === 'beginner' ? beginner : detailed} start={start}
      more={level === 'beginner' && <TeahouseButton size="sm" variant="secondary" onClick={() => setLevel('detailed')}>Detailed Explanation</TeahouseButton>} />
  );
}

/** Choose a word, move the clock, and watch the sum change */
function Sum({ detailed }: { detailed: boolean }) {
  const moves = detailed ? BONUS_MOVES : SCORING_MOVES;
  const [next, setNext] = useState(moves[0].next);
  const [seconds, setSeconds] = useState(25);
  const { prev } = moves.find(m => m.next === next)!;
  const { move } = judge(academyWord(prev), next, { seconds, turnSeconds: TURN });
  return (
    <Split>
      <>
        <p className={styles.ask}><span lang="zh-CN">{prev}</span> → ? Pick a word.</p>
        <WordChoices label="Words to score" words={moves.map(m => m.next)} picked={next} onPick={setNext} columns={2} />
      </>
      <>
        <TeahouseSlider label="Time left" min={1} max={TURN} value={seconds} onChange={setSeconds} valueText={`${seconds} ${seconds === 1 ? 'second' : 'seconds'}`} />
        <TeahouseProgress tone="timer" value={seconds / TURN} label="Time left on the clock" />
        <dl className={styles.sum} aria-live="polite">
          <div><dt>{linkLabel(move)}</dt><dd>{move.baseScore}</dd></div>
          {move.bonusType !== 'none' && <div><dt>{WORD_BONUS_LABELS[move.bonusType]}</dt><dd>+ {move.bonusScore}</dd></div>}
          <div><dt>Speed</dt><dd>× {move.speedMultiplier}</dd></div>
          <div className={styles.total}><dt>Total</dt><dd>{move.totalScore}</dd></div>
        </dl>
      </>
    </Split>
  );
}
