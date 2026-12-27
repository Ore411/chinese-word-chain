import type { InvalidReason, MoveResult } from '../gameRules';
import { nextActivePlayer, registerFailure, type FlowPlayer, type NewChainReason } from '../newChain';
import { offlineWinner, rankPlayers } from '../results';
import { STARTING_LIVES, TIMEOUT_PENALTY } from '../timeoutRules';
import { academyWord } from './dictionary';
import { judge } from './judge';

// The little match of the chapter “Match Rules”: the player presses “a word”, “a wrong word” or “time runs out” and sees what each does in every mode.
// Points come from evaluateMove, the order of play and the New Chain from lib/newChain, the winner from lib/results: the functions the real games use.

export type DemoMode = 'solo' | 'computer' | 'pass' | 'online';

export interface ModeFacts {
  id: DemoMode;
  name: string;
  turns: string;
  timeout: string;
  end: string;
  winner: string;
}

export const MODE_FACTS: readonly ModeFacts[] = [
  { id: 'solo', name: 'Solo', turns: 'You play every turn yourself.', timeout: 'You lose nothing. A New Chain starts.', end: 'You stop when you like and review your words.', winner: 'Nobody has to win. Your score is your own.' },
  { id: 'computer', name: 'Computer', turns: 'You and the computer take turns.', timeout: `You lose one of your ${STARTING_LIVES} lives, and the computer answers the word.`, end: 'The game ends when you have no lives left. In the variants First to 50 and 10 Rounds it also ends at 50 points, after ten rounds, or when your time runs out.', winner: 'With lives, the computer wins when you are out. At 50 points or after ten rounds, the higher score wins.' },
  { id: 'pass', name: 'Pass & Play', turns: 'Two players share one device.', timeout: `You lose one of your ${STARTING_LIVES} lives, and the other player gets the same word.`, end: 'The game ends when one player has no lives left.', winner: 'The player who still has lives wins, even with fewer points.' },
  { id: 'online', name: 'Online', turns: 'Two to ten players take turns. A random player begins.', timeout: `You lose ${TIMEOUT_PENALTY} points and a life, and the next player gets the same word.`, end: 'Players without lives are out. The game ends when only one is still playing.', winner: 'The final ranking goes by points, so the highest score wins, even if that player is already out.' },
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
  | { kind: 'over'; who: number };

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
  /** The winner once the game is over; null while it runs and after a draw */
  winner: number | null;
}

export function startDemo(mode: DemoMode): DemoState {
  const player = (name: string, lives: number | null = STARTING_LIVES): DemoPlayer => ({ name, score: 0, lives, out: false });
  const players = mode === 'solo' ? [player('You', null)]
    : mode === 'computer' ? [player('You'), player('Computer', null)]
    : mode === 'pass' ? [player('Player 1'), player('Player 2')]
    : [player('You'), player('Lin'), player('Mei')];
  return { mode, players, active: 0, chain: 0, at: 0, failed: [], event: { kind: 'start' }, over: false, winner: null };
}

export const demoWord = (s: DemoState) => DEMO_CHAINS[s.chain][s.at];
/** Whether the demo has another word (or, for a computer game, two) to play */
export const demoCanPlay = (s: DemoState) => !s.over && s.at + (s.mode === 'computer' ? 2 : 1) < DEMO_CHAINS[s.chain].length;
export const demoCanFail = (s: DemoState) => !s.over && (s.mode === 'solo' ? s.chain + 1 < DEMO_CHAINS.length : s.mode !== 'computer' || s.at + 1 < DEMO_CHAINS[s.chain].length);

/** Online the final ranking goes by points (MultiplayerBoard); offline whoever ran out of lives has lost */
function demoWinner(mode: DemoMode, loser: number, players: readonly DemoPlayer[]): number | null {
  if (mode === 'online') {
    const { winnerId } = rankPlayers(players.map((p, i) => ({ id: String(i), name: p.name, score: p.score })));
    return winnerId === null ? null : Number(winnerId);
  }
  return offlineWinner(mode === 'pass' ? 'pass-and-play' : 'vs-computer', loser as 0 | 1, 'timeout', [players[0].score, players[1].score]);
}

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
  if (s.mode === 'computer') {
    const answer = advance(own.state, 1, DEMO_COMPUTER_SECONDS);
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
    return { ...s, players, over: true, winner: demoWinner(s.mode, who, players), event: { kind: 'over', who } };
  }
  const { series, allFailed } = registerFailure(s.failed, who, flow(players));
  const next = { ...s, players, failed: series, active: nextActivePlayer(who, flow(players)) };
  if (allFailed) return { ...next, chain: s.chain + 1, at: 0, failed: [], event: { kind: 'timeout', who, newChain: 'all-failed' } };
  if (s.mode === 'computer') {
    const answer = advance(next, 1, DEMO_COMPUTER_SECONDS);
    return { ...answer.state, active: 0, event: { kind: 'timeout', who, newChain: null, answer: { word: answer.word, move: answer.move } } };
  }
  return { ...next, event: { kind: 'timeout', who, newChain: null } };
}
