'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseProgress, TeahouseSlider } from '@/components/teahouse';
import { groups, groupNames } from '@/lib/difficulty';
import { calcTimeBonus, LEVEL_BONUS_POINTS, WORD_BONUS_LABELS } from '@/lib/gameRules';
import { academyWord, BONUS_MOVES, judge, linkLabel, SCORING_MOVES } from '@/lib/academy';
import { MOST_POINTS, WORD_BONUS_TEXT } from '@/lib/howToPlay';
import { linkSlides } from './LinkCards';
import { LevelTabs, SpeechNote, WordChoices } from './parts';
import Chapter, { useLevel } from './Room';
import { Split, type Slide } from './SlideDeck';
import styles from './academy.module.css';

const TURN = 30;
/** The three stages of the time bonus on a 30-second turn, as the clock shows them: `left` is the second each stage starts at */
const STAGES = [
  { when: 'First 15 seconds', colour: 'green', left: 30 },
  { when: 'Next 10 seconds', colour: 'gold', left: 15 },
  { when: 'Last 5 seconds', colour: 'red', left: 5 },
];

function LevelGuide() {
  return (
    <div>
      <p>The bonus follows the word you play. Your training settings don’t affect it.</p>
      <dl className={styles.sum}>
        {groups.map(level => (
          <div key={level}><dt>{groupNames[level]}</dt><dd>+{LEVEL_BONUS_POINTS[level]}</dd></div>
        ))}
      </dl>
      <p>Compare 天气 (weather) with 天才 (genius). Both start with 天 and have two characters. 天才 earns one more point for being Intermediate.</p>
    </div>
  );
}

/** Both lessons use the same judge as a real turn. */
export default function Scoring() {
  const { level, setLevel, start } = useLevel();
  const tabs = <LevelTabs value={level} onChange={setLevel} />;
  const beginner: Slide[] = [
    { id: 'intro', title: 'How to score', parts: [
      <div key="intro">
        {tabs}
        <p className={styles.formula}><b>Points = link + word bonus + level bonus + time bonus</b></p>
        <p>Each move earns 1 to {MOST_POINTS} points. First, look at how the two words connect. Then add the bonuses.</p>
        <SpeechNote />
      </div>,
    ] },
    ...linkSlides(),
    { id: 'word', title: 'Word bonus', parts: [
      <p key="short">A word with one or two characters earns no length bonus.</p>,
      <ul key="long" className={styles.list}><li>{WORD_BONUS_TEXT.length}</li><li>{WORD_BONUS_TEXT.long}</li><li>{WORD_BONUS_TEXT.chengyu}</li></ul>,
      <p key="once">A Chengyu is a Chinese idiom. Count just one word bonus, whichever is higher.</p>,
    ] },
    { id: 'level', title: 'Word level', parts: [<LevelGuide key="level" />] },
    { id: 'speed', title: 'Be quick', parts: [
      <ul key="speed" className={styles.speeds}>
        {STAGES.map(s => <li key={s.left}><b className={styles.linkPoints}>+{calcTimeBonus(s.left, TURN)}</b><span>{s.when} ({s.colour})</span><TeahouseProgress tone="timer" value={s.left / TURN} label={`${s.left} of ${TURN} seconds left`} /></li>)}
      </ul>,
      <p key="other">This is a {TURN}-second turn. Other turns are split the same way.</p>,
    ] },
    { id: 'try', title: 'Try it yourself', layout: 'top', parts: [<Sum key="sum" detailed={false} />] },
  ];
  const detailed: Slide[] = [
    { id: 'intro', title: 'Word bonus', parts: [
      <div key="intro">{tabs}<p className={styles.formula}><b>Points = link + word bonus + level bonus + time bonus</b></p><p>The word bonus and the level bonus add up. Count the word bonus only once.</p></div>,
      <ul key="bonus" className={styles.list}><li>{WORD_BONUS_TEXT.length}</li><li>{WORD_BONUS_TEXT.chengyu}. A Chengyu is a fixed saying, usually of four characters.</li><li>{WORD_BONUS_TEXT.long}</li></ul>,
      <p key="most">The most one move can earn is {MOST_POINTS} points.</p>,
    ] },
    { id: 'level', title: 'Word level', parts: [<LevelGuide key="level" />] },
    { id: 'try', title: 'Try for ten', layout: 'top', parts: [<Sum key="sum" detailed />] },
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
          <div><dt>{move.bonusType === 'none' ? 'Word bonus' : WORD_BONUS_LABELS[move.bonusType]}</dt><dd>+ {move.bonusScore}</dd></div>
          <div><dt>{move.level ? groupNames[move.level] : 'Word level'}</dt><dd>+ {move.levelBonus}</dd></div>
          <div><dt>Time bonus</dt><dd>+ {move.timeBonus}</dd></div>
          <div className={styles.total}><dt>Total</dt><dd>{move.totalScore}</dd></div>
        </dl>
      </>
    </Split>
  );
}
