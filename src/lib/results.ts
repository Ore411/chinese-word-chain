// Pure helpers behind the post-game screens: who won, how the players are ranked, which statistics can be
// derived from the chain, and which words can be saved. No React and no storage in here, so it is all unit-tested.
// The server supplies the winner for online games. Active players rank ahead of eliminated ones.

import { formatDefinition } from './definition';
import { toToneMarks } from './pinyin';
import { isVerifiedChengyu } from './chengyu';
import { levelBonusLabel, WORD_BONUS_LABELS, type ChainMode, type WordBonusType } from './gameRules';
import { playedLinkPoints, playedLinkTitle } from './linkCategory';

export type ResultTone = 'victory' | 'defeat' | 'draw' | 'practice';

/** The part of a chain entry the results screens need. Both the offline and the online chain fit. */
export interface ResultChainEntry {
  word: { simplified: string; pinyin: string; english: string; wordLength: number; isChengyu: boolean; hskLevel: number | null };
  /** 'start' for the starting word, otherwise the player */
  playedBy: string | number;
  score: number;
  connectionType: string;
  /** The time bonus inside `score` (0, 1 or 2; GAME-18). Optional: older chains do not have it, which counts as 0. */
  timeBonus?: number;
  /** The word bonus inside `score` (GAME-11). Optional: older chains do not have it, which counts as 0. */
  bonusScore?: number;
  bonusType?: WordBonusType | string;
  /** The link points and the level bonus inside `score` (GAME-22). Optional: older chains do not have them. */
  baseScore?: number;
  levelBonus?: number;
  /** Set on a starting word the game chose after the first one (a New Chain): 'dead-end' or 'all-failed' */
  newChain?: string;
}

export interface RankInput {
  eliminated?: boolean;
  id: string;
  name: string;
  score: number;
}

export interface RankedPlayer<T extends RankInput> {
  player: T;
  /** 1-based place. Players on the same score share a place unless a winner was decided by the rules (last one standing). */
  position: number;
  /** The one player who won; nobody when the game is a draw */
  isWinner: boolean;
}

/**
 * Ranks players for the final list: highest score first, ties keep their seat order (the order the old list used).
 * `winnerId` is for modes where the rules decide the winner (the last player with lives left), even with a lower score:
 * that player goes first and nobody shares a place.
 */
export function rankPlayers<T extends RankInput>(players: T[], winnerId?: string | null): { ranked: RankedPlayer<T>[]; winnerId: string | null } {
  // Explicit null is a draw declared by the server. Undefined keeps score-based ranking.
  const sorted = [...players].sort((a, b) => {
    if (winnerId) {
      if (a.id === winnerId) return -1;
      if (b.id === winnerId) return 1;
    }
    if (!!a.eliminated !== !!b.eliminated) return a.eliminated ? 1 : -1;
    return b.score - a.score;
  });

  let decided: string | null = null;
  if (winnerId) decided = winnerId;
  else if (winnerId === undefined && sorted.length > 0 && sorted[0].score > (sorted[1]?.score ?? 0)) decided = sorted[0].id;   // same test as the old online list

  const ranked = sorted.map((player, i) => {
    let position = i + 1;
    if (!winnerId && i > 0 && !!player.eliminated === !!sorted[i - 1].eliminated && player.score === sorted[i - 1].score) position = 0;   // filled in below: shares the place above
    return { player, position, isWinner: decided !== null && player.id === decided };
  });
  for (let i = 0; i < ranked.length; i++) if (ranked[i].position === 0) ranked[i].position = ranked[i - 1].position;
  return { ranked, winnerId: decided };
}

/** How an online game looks to the player on this screen */
export function onlineTone(winnerId: string | null, myId: string | null): ResultTone {
  if (winnerId === null) return 'draw';
  return winnerId === myId ? 'victory' : 'defeat';
}

export type OfflineMode = 'vs-computer' | 'pass-and-play' | 'solo';
export type OfflineReason = 'timeout' | 'no-valid-moves' | 'target-reached' | 'rounds-complete' | 'exhausted' | null;

/**
 * The winner of an offline game: 0 or 1, or null for a draw (and for practice, which has none).
 * Target and rounds games are decided on score; every other ending is decided by who ran out of time or lives.
 */
export function offlineWinner(mode: OfflineMode, currentPlayer: 0 | 1, reason: OfflineReason, scores: [number, number]): 0 | 1 | null {
  if (mode === 'solo') return null;
  // A game that ends because no fresh chain is left is decided on points, like a target or the rounds
  if (reason === 'target-reached' || reason === 'rounds-complete' || reason === 'exhausted') {
    return scores[0] > scores[1] ? 0 : scores[1] > scores[0] ? 1 : null;
  }
  return currentPlayer === 0 ? 1 : 0;   // the player whose turn it was lost
}

export function offlineTone(mode: OfflineMode, winner: 0 | 1 | null): ResultTone {
  if (mode === 'solo') return 'practice';
  if (winner === null) return 'draw';
  if (mode === 'vs-computer') return winner === 0 ? 'victory' : 'defeat';
  return 'victory';   // pass & play: somebody won, nobody lost to a machine
}

/** Why an offline game ended, in the words the old screen used (without the emoji) */
export function offlineReasonText(mode: OfflineMode, submode: string | null | undefined, reason: OfflineReason): string {
  if (reason === 'target-reached') return 'Target reached';
  if (reason === 'rounds-complete') return 'Rounds complete';
  if (reason === 'no-valid-moves') return 'No valid moves';
  if (reason === 'exhausted') return 'Every chain is used up';
  if (mode === 'solo' && reason === null) return 'Practice session complete';
  if (submode === 'lives' || mode === 'pass-and-play') return 'Out of lives';
  return 'Time ran out';
}

/** The reason line of an online game: the server sends a sentence, or the word 'timeout' */
export function onlineReasonText(reason: string | null): string {
  if (reason === 'timeout') return 'Time ran out';
  return reason ?? 'Game ended';
}

export interface ResultStats {
  /** Words the players added; the starting word is not counted */
  wordsPlayed: number;
  /** The longest word that was played (the first one on a tie) */
  longestWord: { hanzi: string; length: number } | null;
  /** The word with the highest score (the first one on a tie) */
  bestWord: { hanzi: string; score: number } | null;
  chengyuCount: number;
  /** Sum of the scores in the chain. For one player (practice) this is the final score. */
  chainScore: number;
}

/** Statistics that can be derived reliably from the chain. Nothing is estimated. */
export function deriveResultStats(chain: ResultChainEntry[]): ResultStats {
  const played = chain.filter(e => e.playedBy !== 'start' && e.word.simplified);
  const longest = played.reduce<ResultChainEntry | null>((best, e) => (best === null || e.word.wordLength > best.word.wordLength ? e : best), null);
  const best = played.reduce<ResultChainEntry | null>((top, e) => (top === null || e.score > top.score ? e : top), null);
  return {
    wordsPlayed: played.length,
    longestWord: longest ? { hanzi: longest.word.simplified, length: longest.word.wordLength } : null,
    bestWord: best && best.score > 0 ? { hanzi: best.word.simplified, score: best.score } : null,
    chengyuCount: played.filter(e => isVerifiedChengyu(e.word.simplified)).length,   // the verified list, not the dictionary's isChengyu guess
    chainScore: played.reduce((sum, e) => sum + e.score, 0),
  };
}

export interface ReviewWord {
  hanzi: string;
  /** Pinyin with tone marks */
  pinyin: string;
  /** The first meanings of the dictionary entry */
  meaning: string;
  hskLevel: number | null;
  /** The starting word is shown for context but is not offered for saving (as before) */
  isStart: boolean;
  /** A starting word the game chose after the first one: the history marks it as a New Chain */
  newChain?: boolean;
  /** Why this word scored, for example "Same Character +4" */
  connection: string | null;
}

export function shortMeaning(english: string, n = 2): string {
  return formatDefinition(english, n);
}

/** How a word scored, in the order of the rule: the link, then each bonus that added points: the word, its level, the time ("Same Character +4 · Chengyu +2 · Advanced +2 · Time +1"). */
export function connectionCaption(entry: ResultChainEntry, _chainMode?: ChainMode): string | null {
  void _chainMode;
  let text = playedLinkTitle(entry.connectionType, entry.word.wordLength, playedLinkPoints(entry));
  if (!text) return null;
  const bonusType = entry.bonusType as Exclude<WordBonusType, 'none'>;
  if (entry.bonusScore && entry.bonusScore > 0 && WORD_BONUS_LABELS[bonusType]) text += ` · ${WORD_BONUS_LABELS[bonusType]} +${entry.bonusScore}`;
  const level = levelBonusLabel(entry.levelBonus);
  if (level) text += ` · ${level} +${entry.levelBonus}`;
  if (entry.timeBonus) text += ` · Time +${entry.timeBonus}`;
  return text;
}

/** Every word of the chain in order, ready for the vocabulary review */
export function reviewWords(chain: ResultChainEntry[], chainMode: ChainMode = 'learner'): ReviewWord[] {
  return chain.filter(e => e.word.simplified).map(e => ({
    hanzi: e.word.simplified,
    pinyin: toToneMarks(e.word.pinyin),
    meaning: shortMeaning(e.word.english),
    hskLevel: e.word.hskLevel,
    isStart: e.playedBy === 'start',
    ...(e.newChain ? { newChain: true } : {}),
    connection: e.playedBy === 'start' ? null : connectionCaption(e, chainMode),
  }));
}

/** The words that can be kept in My Vocabulary: everything except the starting word */
export function savableWords(words: ReviewWord[]): ReviewWord[] {
  return words.filter(w => !w.isStart);
}

/** The text of the notice after saving. `added` is what saveWords() reported, `requested` how many were selected. */
export function saveNotice(added: number, requested: number): { tone: 'success' | 'info'; title: string; detail?: string } {
  if (added === 0) return { tone: 'info', title: 'Already in My Vocabulary', detail: requested === 1 ? 'That word is already saved.' : 'Those words are already saved.' };
  const skipped = requested - added;
  return {
    tone: 'success',
    title: `Saved ${added} word${added === 1 ? '' : 's'}`,
    detail: skipped > 0 ? `${skipped} ${skipped === 1 ? 'was' : 'were'} already in My Vocabulary.` : 'Added to My Vocabulary.',
  };
}
