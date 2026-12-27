'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseChoices, TeahouseLeaderboard, TeahouseNotification, TeahouseResultHeader, TeahouseSeats } from '@/components/teahouse';
import { MOVE_ERROR_TEXT, moveBreakdown, type MoveResult } from '@/lib/gameRules';
import { NEW_CHAIN_DETAIL, NEW_CHAIN_TITLE } from '@/lib/newChain';
import { rankPlayers } from '@/lib/results';
import { STARTING_LIVES, TIMEOUT_PENALTY } from '@/lib/timeoutRules';
import { demoCanFail, demoCanPlay, demoPlay, demoTimeout, demoWord, demoWrong, MODE_FACTS, startDemo, type DemoMode, type DemoState } from '@/lib/academy';
import { Heading, SpeechNote, Word } from './parts';
import styles from './academy.module.css';

const sum = (m: MoveResult) => moveBreakdown(m.baseScore, m.speedMultiplier, m.totalScore, m.bonusScore, m.bonusType);

/** What just happened, in the message the table uses */
function Message({ state }: { state: DemoState }) {
  const { event, players, mode } = state;
  const name = (i: number) => players[i].name;
  const has = (i: number) => (name(i) === 'You' ? 'You have' : `${name(i)} has`);
  switch (event.kind) {
    case 'start': return <TeahouseNotification title="A new game">Try the three buttons and watch the seats.</TeahouseNotification>;
    case 'word': return (
      <TeahouseNotification tone="success" title={`${name(event.who)} played ${event.word}`} trailing={`+${event.move.totalScore}`}>
        {sum(event.move)}{event.answer && ` The computer answers with ${event.answer.word} (+${event.answer.move.totalScore}).`}
      </TeahouseNotification>
    );
    case 'wrong': return <TeahouseNotification tone="error" title={MOVE_ERROR_TEXT[event.reason]}>Nothing is lost. It is still the same turn, and the clock keeps running.</TeahouseNotification>;
    case 'timeout': {
      const { lives } = players[event.who];
      const lost = lives === null ? '' : `${has(event.who)} ${lives} ${lives === 1 ? 'life' : 'lives'} left${mode === 'online' ? ` and lost ${TIMEOUT_PENALTY} points` : ''}. `;
      if (event.newChain) return <TeahouseNotification tone="reward" title={NEW_CHAIN_TITLE}>{lost}{NEW_CHAIN_DETAIL[event.newChain]}</TeahouseNotification>;
      return <TeahouseNotification tone="error" title="Time is up">{lost}{event.answer ? `The computer answers with ${event.answer.word} (+${event.answer.move.totalScore}).` : `${name(state.active)} gets the same word.`}</TeahouseNotification>;
    }
    case 'over': return <TeahouseNotification tone="error" title="Out of lives">{name(event.who)} {name(event.who) === 'You' ? 'have' : 'has'} no lives left. The game is over.</TeahouseNotification>;
  }
}

/** The end of the demo game, on the plates of the real results page */
function Ending({ state }: { state: DemoState }) {
  const { players, winner, mode } = state;
  const { ranked } = rankPlayers(players.map((p, i) => ({ id: String(i), name: p.name, score: p.score })), winner === null || mode === 'online' ? null : String(winner));
  const won = winner === null ? null : players[winner].name;
  return (
    <>
      <TeahouseResultHeader tone={won === null ? 'draw' : won === 'Computer' ? 'defeat' : 'victory'} title={won === null ? "It's a draw" : won === 'You' ? 'You win!' : `${won} wins`} />
      <TeahouseLeaderboard entries={ranked.map(r => {
        const p = players[Number(r.player.id)];
        return { id: r.player.id, name: p.name, position: r.position, score: p.score, isYou: p.name === 'You', isWinner: r.isWinner, eliminated: p.out, lives: p.lives === null ? undefined : { current: p.lives, max: STARTING_LIVES } };
      })} />
    </>
  );
}

/** A little match in every mode, played with three buttons */
export default function MatchRules() {
  const [state, setState] = useState(() => startDemo('solo'));
  const facts = MODE_FACTS.find(m => m.id === state.mode)!;
  return (
    <>
      <p>Choose a mode, then try what happens with a word, a wrong word and a missed turn.</p>
      <TeahouseChoices label="Game modes" value={state.mode} onChange={(mode: DemoMode) => setState(startDemo(mode))} options={MODE_FACTS.map(m => ({ value: m.id, label: m.name }))} />
      <Heading>{facts.name}</Heading>
      <p>{facts.turns}</p>
      <div className={styles.table}>
        <TeahouseSeats seats={state.players.map((p, i) => ({ key: p.name, name: p.name, score: p.score, isYou: p.name === 'You', active: !state.over && state.active === i, out: p.out, lives: p.lives ?? undefined, note: p.out ? 'out' : p.lives === null ? '∞' : undefined }))} />
        <Message state={state} />
        {state.over && <Ending state={state} />}
      </div>
      {!state.over && <Word key={demoWord(state)} word={demoWord(state)} mark="last" />}
      <div className={styles.buttons}>
        <TeahouseButton size="sm" disabled={!demoCanPlay(state)} onClick={() => setState(demoPlay)}>Play a word</TeahouseButton>
        <TeahouseButton size="sm" variant="secondary" disabled={state.over} onClick={() => setState(demoWrong)}>Play a wrong word</TeahouseButton>
        <TeahouseButton size="sm" variant="secondary" disabled={!demoCanFail(state)} onClick={() => setState(demoTimeout)}>Let time run out</TeahouseButton>
        <TeahouseButton size="sm" variant="secondary" onClick={() => setState(startDemo(state.mode))}>Start again</TeahouseButton>
      </div>
      <SpeechNote />
      <ul className={styles.list}>
        <li><b>Out of time:</b> {facts.timeout}</li>
        <li><b>The end:</b> {facts.end}</li>
        <li><b>The winner:</b> {facts.winner}</li>
      </ul>
      <Heading>New Chain · <span lang="zh-CN">新的接龙</span></Heading>
      <p>When no unused word can follow, or when every player has run out of time on the same word, a fresh word starts a new chain. A dead end costs nobody a life. Points, lives and the words already played stay.</p>
    </>
  );
}
