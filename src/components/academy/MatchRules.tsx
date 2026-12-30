'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseNotification, TeahouseResultHeader, TeahouseSeats } from '@/components/teahouse';
import { MOVE_ERROR_TEXT, moveBreakdown, type MoveResult } from '@/lib/gameRules';
import { NEW_CHAIN_DETAIL, NEW_CHAIN_TITLE } from '@/lib/newChain';
import { DEFAULT_TARGET_SCORE } from '@/lib/matchGoal';
import { STARTING_LIVES, TIMEOUT_PENALTY } from '@/lib/timeoutRules';
import { demoCanFail, demoCanPlay, demoPlay, demoTimeout, demoWord, demoWrong, GOAL_TEXT, MODE_FACTS, startDemo, type DemoMode, type DemoState, type ModeFacts } from '@/lib/academy';
import { SpeechNote, Word } from './parts';
import Chapter from './Room';
import { Split, type Slide } from './SlideDeck';
import styles from './academy.module.css';

const sum = (m: MoveResult) => moveBreakdown(m.baseScore, m.timeBonus, m.totalScore, m.bonusScore, m.bonusType, m.levelBonus);

/** What just happened, in the message the table uses */
function Message({ state }: { state: DemoState }) {
  const { event, players, mode } = state;
  const name = (i: number) => players[i].name;
  const has = (i: number) => (name(i) === 'You' ? 'You have' : `${name(i)} has`);
  switch (event.kind) {
    case 'start': return <TeahouseNotification title="A new game">{mode === 'solo' ? 'Tap a button and see what happens.' : `The first to reach ${DEFAULT_TARGET_SCORE} points wins. Tap a button and see what happens.`}</TeahouseNotification>;
    case 'word': return (
      <TeahouseNotification tone="success" title={`${name(event.who)} played ${event.word}`} trailing={`+${event.move.totalScore}`}>
        {sum(event.move)}{event.answer && ` The computer answers with ${event.answer.word} (+${event.answer.move.totalScore}).`}
      </TeahouseNotification>
    );
    case 'wrong': return <TeahouseNotification tone="error" title={MOVE_ERROR_TEXT[event.reason]}>You lose nothing. Try another word before time runs out.</TeahouseNotification>;
    case 'timeout': {
      const { lives } = players[event.who];
      const lost = lives === null ? '' : `${has(event.who)} ${lives} ${lives === 1 ? 'life' : 'lives'} left${mode === 'online' ? ` and lost ${TIMEOUT_PENALTY} points` : ''}. `;
      if (event.newChain) return <TeahouseNotification tone="reward" title={NEW_CHAIN_TITLE}>{lost}{NEW_CHAIN_DETAIL[event.newChain]}</TeahouseNotification>;
      return <TeahouseNotification tone="error" title="Time is up">{lost}{event.answer ? `The computer answers with ${event.answer.word} (+${event.answer.move.totalScore}).` : `${name(state.active)} gets the same word.`}</TeahouseNotification>;
    }
    case 'over': return <TeahouseNotification tone="error" title="Out of lives">{name(event.who)} {name(event.who) === 'You' ? 'have' : 'has'} no lives left. {state.winner !== null && has(state.winner).replace(/ (have|has)$/, '')} {state.winner !== null && (name(state.winner) === 'You' ? 'win' : 'wins')} as the last player standing.</TeahouseNotification>;
    case 'goal': return <TeahouseNotification tone="reward" title={`${name(event.who)} reached ${DEFAULT_TARGET_SCORE} points`} trailing={`+${event.move.totalScore}`}>{event.word}: {sum(event.move)}. The game ends at once.</TeahouseNotification>;
  }
}

/** Who won, on the banner of the real results page; the seats below it keep showing the points and lives */
function Ending({ state }: { state: DemoState }) {
  const won = state.players[state.winner!].name;
  return <TeahouseResultHeader tone={won === 'Computer' ? 'defeat' : 'victory'} title={won === 'You' ? 'You win!' : `${won} wins`} />;
}

/** How a game is won, a little match in every mode, and the New Chain */
export default function MatchRules() {
  return (
    <Chapter slides={[
      { id: 'goal', title: 'How to win', parts: [
        <div key="goal"><p className={styles.formula}><b>{GOAL_TEXT}</b></p><p>This is the goal against the computer, in Pass &amp; Play and online. You can go over {DEFAULT_TARGET_SCORE}: {DEFAULT_TARGET_SCORE - 2} + 4 wins too.</p></div>,
        <p key="lives">You start with {STARTING_LIVES} lives. Lose them all and you are out, even with the highest score. The computer never runs out of lives.</p>,
        <p key="solo">Solo and the Academy have no goal. Practise as long as you like.</p>,
      ] },
      ...MODE_FACTS.flatMap((facts): Slide[] => [
        { id: facts.id, title: facts.name, layout: 'top', parts: [<Demo key="demo" mode={facts.id} />] },
        { id: `${facts.id}-facts`, title: `${facts.name}: the rules`, parts: [<Facts key="facts" facts={facts} />] },
      ]),
      { id: 'new-chain', title: 'New Chain', parts: [
        <div key="new"><p className={styles.formula}><b lang="zh-CN">新的接龙</b></p><p>Sometimes no unused word fits, or every player runs out of time on the same word. Then you get a new starting word.</p><p>If no word fits, nobody loses a life. Everyone keeps their points and lives. You still cannot repeat words already played.</p></div>,
      ] },
    ]} />
  );
}

function Facts({ facts }: { facts: ModeFacts }) {
  return (
    <ul className={styles.list}>
      <li>{facts.turns}</li>
      <li><b>Out of time:</b> {facts.timeout}</li>
      <li><b>The end:</b> {facts.end}</li>
      <li><b>The winner:</b> {facts.winner}</li>
    </ul>
  );
}

/** Three buttons, and what each of them does in this mode */
function Demo({ mode }: { mode: DemoMode }) {
  const [state, setState] = useState(() => startDemo(mode));
  return (
    <Split>
      <div className={styles.table}>
        {state.over && <Ending state={state} />}
        <TeahouseSeats seats={state.players.map((p, i) => ({ key: p.name, name: p.name, score: p.score, targetScore: state.players.length > 2 ? DEFAULT_TARGET_SCORE : undefined, isYou: p.name === 'You', active: !state.over && state.active === i, out: p.out, lives: p.lives ?? undefined, note: p.out ? 'out' : p.lives === null ? '∞' : undefined }))} />
        {!state.over && <Message state={state} />}
      </div>
      <>
        {state.over ? <div className={styles.table}><Message state={state} /></div> : <div className={styles.demoWord}><Word key={demoWord(state)} word={demoWord(state)} mark="last" small /></div>}
        <div className={styles.demoButtons}>
          {!state.over && <>
            <TeahouseButton size="sm" disabled={!demoCanPlay(state)} onClick={() => setState(demoPlay)}>Play a word</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => setState(demoWrong)}>Wrong word</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" disabled={!demoCanFail(state)} onClick={() => setState(demoTimeout)}>Time runs out</TeahouseButton>
          </>}
          <TeahouseButton size="sm" variant="secondary" onClick={() => setState(startDemo(mode))}>Start again</TeahouseButton>
        </div>
        <SpeechNote />
      </>
    </Split>
  );
}
