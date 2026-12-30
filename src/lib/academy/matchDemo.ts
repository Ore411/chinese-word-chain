import type { InvalidReason, MoveResult } from '../gameRules';
import { nextActivePlayer, registerFailure, type FlowPlayer, type NewChainReason } from '../newChain';
import { DEFAULT_TARGET_SCORE, reachedTarget } from '../matchGoal';
import { STARTING_LIVES, TIMEOUT_PENALTY } from '../timeoutRules';
import { academyWord } from './dictionary';
import { judge } from './judge';

// The little match of the chapter “Match Rules”: the player presses “a word”, “a wrong word” or “time runs out” and sees what each does in every mode.
// Points come from evaluateMove, the order of play and the New Chain from lib/newChain, the goal from lib/matchGoal: what the real games use.

export type DemoMode = 'solo' | 'computer' | 'pass' | 'online';

export interface ModeFacts {
  id: DemoMode;
  name: string;
  turns: string;
  timeout: string;
  end: string;
  winner: string;
}

/** The two ways a scored game ends, in one sentence, everywhere */
export const GOAL_TEXT = `Be the first to reach ${DEFAULT_TARGET_SCORE} points or be the last player standing.`;
const END = `At ${DEFAULT_TARGET_SCORE} points, or when only one player is still in.`;

export const MODE_FACTS: readonly ModeFacts[] = [
  { id: 'solo', name: 'Solo', turns: 'You play every turn yourself.', timeout: 'You lose nothing. A New Chain starts.', end: 'You stop when you like and review your words. There is no goal to reach.', winner: 'Nobody has to win. This is free practice.' },
  { id: 'computer', name: 'Computer', turns: 'You and the computer take turns.', timeout: `You lose one of your ${STARTING_LIVES} lives, and the computer answers the word.`, end: END, winner: 'Reach the goal first and you win. The computer has unlimited lives: if yours run out, it wins.' },
  { id: 'pass', name: 'Pass & Play', turns: 'Two players share one device.', timeout: `You lose one of your ${STARTING_LIVES} lives, and the other player gets the same word.`, end: END, winner: 'The first to reach the goal, or the player who still has lives, even with fewer points.' },
  { id: 'online', name: 'Online', turns: 'For a private game (2–10 players), enter your friend’s 4-digit code or open their link. Quick Match pairs two. The first starter is drawn at random. Take turns starting each rematch.', timeout: `You lose ${TIMEOUT_PENALTY} points and a life, and the next player gets the same word.`, end: END, winner: 'The first to reach the goal, or the last player still in. A player who is out cannot win, even with more points.' },
];

/** Three chains; a New Chain moves on to the next one */
export const DEMO_CHAINS: readonly (readonly string[])[] = [
  ['学生', '生日', '日本', '本子', '子女', '女儿', '儿童', '童年', '年轻', '轻松', '松树', '树叶'],
  ['中国', '国家', '家人', '人口', '口语', '语言'],
  ['飞机', '机会', '会议'],
];

export const DEMO_TURN_SECONDS = 30;
/** What the clock shows when a word is played in the demo */
export const DEMO_SECONDS = 15;
/** The computer always answers two seconds into the turn */
export const DEMO_COMPUTER_SECONDS = DEMO_TURN_SECONDS - 2;

export interface DemoPlayer {
  name: string;
  score: number;
  /** null: this player has no lives to lose (practice, the computer) */
  lives: number | null;
  out: boolean;
}

export type DemoEvent =
  | { kind: 'start' }
  | { kind: 'word'; who: number; word: string; move: MoveResult; answer?: { word: string; move: MoveResult } }
  | { kind: 'wrong'; reason: InvalidReason }
  | { kind: 'timeout'; who: number; newChain: NewChainReason | null; answer?: { word: string; move: MoveResult } }
  | { kind: 'over'; who: number }
  /** `who` reached the goal with this word */
  | { kind: 'goal'; who: number; word: string; move: MoveResult };

export interface DemoState {
  mode: DemoMode;
  players: readonly DemoPlayer[];
  active: number;
  /** Which chain, and which word of it is on the table */
  chain: number;
  at: number;
  /** Who failed on this word, one after the other */
  failed: readonly number[];
  event: DemoEvent;
  over: boolean;
  /** The winner once the game is over; null while it runs */
  winner: number | null;
}

/** The demo opens near the end of a scored game, so that both ways to win are a few taps away */
export const DEMO_START_SCORE = DEFAULT_TARGET_SCORE - 15;

export function startDemo(mode: DemoMode): DemoState {
  const player = (name: string, lives: number | null = STARTING_LIVES, score = mode === 'solo' ? 0 : DEMO_START_SCORE): DemoPlayer => ({ name, score, lives, out: false });
  const players = mode === 'solo' ? [player('You', null)]
    : mode === 'computer' ? [player('You'), player('Computer', null, DEMO_START_SCORE - 30)]
    : mode === 'pass' ? [player('Player 1'), player('Player 2')]
    : [player('You'), player('Lin'), player('Mei')];
  return { mode, players, active: 0, chain: 0, at: 0, failed: [], event: { kind: 'start' }, over: false, winner: null };
}

export const demoWord = (s: DemoState) => DEMO_CHAINS[s.chain][s.at];
/** Whether the demo has another word (or, for a computer game, two) to play */
export const demoCanPlay = (s: DemoState) => !s.over && s.at + (s.mode === 'computer' ? 2 : 1) < DEMO_CHAINS[s.chain].length;
export const demoCanFail = (s: DemoState) => !s.over && (s.mode === 'solo' ? s.chain + 1 < DEMO_CHAINS.length : s.mode !== 'computer' || s.at + 1 < DEMO_CHAINS[s.chain].length);

const flow = (players: readonly DemoPlayer[]): FlowPlayer[] => players.map((p, index) => ({ index, eliminated: p.out }));
const change = (players: readonly DemoPlayer[], who: number, by: Partial<DemoPlayer>) => players.map((p, i) => (i === who ? { ...p, ...by } : p));

/** `who` plays the next word of the chain */
function advance(s: DemoState, who: number, seconds: number): { state: DemoState; word: string; move: MoveResult } {
  const words = DEMO_CHAINS[s.chain];
  const word = words[s.at + 1];
  const { move } = judge(academyWord(words[s.at]), word, { seconds, turnSeconds: DEMO_TURN_SECONDS });
  return { state: { ...s, at: s.at + 1, failed: [], players: change(s.players, who, { score: s.players[who].score + move.totalScore }) }, word, move };
}

export function demoPlay(s: DemoState): DemoState {
  if (!demoCanPlay(s)) return s;
  const own = advance(s, s.active, DEMO_SECONDS);
  const won = (state: DemoState, who: number) => s.mode !== 'solo' && reachedTarget(state.players[who].score);
  if (won(own.state, s.active)) return { ...own.state, over: true, winner: s.active, event: { kind: 'goal', who: s.active, word: own.word, move: own.move } };
  if (s.mode === 'computer') {
    const answer = advance(own.state, 1, DEMO_COMPUTER_SECONDS);
    if (won(answer.state, 1)) return { ...answer.state, over: true, winner: 1, event: { kind: 'goal', who: 1, word: answer.word, move: answer.move } };
    return { ...answer.state, event: { kind: 'word', who: 0, word: own.word, move: own.move, answer: { word: answer.word, move: answer.move } } };
  }
  return { ...own.state, active: nextActivePlayer(s.active, flow(s.players)), event: { kind: 'word', who: s.active, word: own.word, move: own.move } };
}

/** A refused word changes nothing but the message */
export function demoWrong(s: DemoState): DemoState {
  return !s.over ? { ...s, event: { kind: 'wrong', reason: 'no-connection' } } : s;
}

export function demoTimeout(s: DemoState): DemoState {
  if (!demoCanFail(s)) return s;
  const who = s.active;
  const before = s.players[who];
  const lives = before.lives === null ? null : before.lives - 1;
  const players = change(s.players, who, { lives, out: lives === 0, score: before.score - (s.mode === 'online' ? TIMEOUT_PENALTY : 0) });
  const left = players.flatMap((p, i) => (p.out ? [] : [i]));

  if (lives === 0 && left.length < 2) {
    return { ...s, players, over: true, winner: left[0] ?? null, event: { kind: 'over', who } };
  }
  const { series, allFailed } = registerFailure(s.failed, who, flow(players));
  const next = { ...s, players, failed: series, active: nextActivePlayer(who, flow(players)) };
  if (allFailed) return { ...next, chain: s.chain + 1, at: 0, failed: [], event: { kind: 'timeout', who, newChain: 'all-failed' } };
  if (s.mode === 'computer') {
    const answer = advance(next, 1, DEMO_COMPUTER_SECONDS);
    if (reachedTarget(answer.state.players[1].score)) return { ...answer.state, over: true, winner: 1, event: { kind: 'goal', who: 1, word: answer.word, move: answer.move } };
    return { ...answer.state, active: 0, event: { kind: 'timeout', who, newChain: null, answer: { word: answer.word, move: answer.move } } };
  }
  return { ...next, event: { kind: 'timeout', who, newChain: null } };
}
