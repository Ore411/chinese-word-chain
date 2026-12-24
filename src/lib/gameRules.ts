import { firstSyllableOf, lastSyllableOf, initialKey, syllableGroup } from './pinyin';

export interface WordEntry {
  simplified: string;
  /** Numbered pinyin, one syllable per character, in the reading used by this word (“yin2 hang2”). */
  pinyin: string;
  english: string;
  firstChar: string;
  lastChar: string;
  wordLength: number;
  isChengyu: boolean;
  hskLevel: number | null;
}

/** Legacy room and link identifiers (Learner / Advanced). Both use the one scoring below; nothing in the rules reads it. */
export type ChainMode = 'learner' | 'advanced';

export type ConnectionType =
  | 'sameCharacter'
  | 'samePronunciation'
  | 'differentTone'
  | 'relatedInitial'
  | 'sameFinal'
  | 'invalid';

export type InvalidReason = 'not-found' | 'blocked' | 'already-used' | 'no-connection' | 'copied-character';

export interface MoveResult {
  valid: boolean;
  connectionType: ConnectionType;
  /** Link points (0.5 for a one-character word, otherwise 1–3), before the length bonus and the speed factor. */
  baseScore: number;
  /** +0 to +4 for 2 to 6 syllables; always 0 for a one-character word. */
  lengthBonus: number;
  /** 1, 2 or 3 by third of the turn (a one-character word gets it too). */
  speedMultiplier: number;
  totalScore: number;
  reason?: InvalidReason;
}

/**
 * The time factor: the turn is split into three equal thirds, ×3 in the first, ×2 in the middle, ×1 in the last.
 * `timeRemaining` is the whole second shown on the clock. On a 30 s turn: 30–21 → ×3, 20–11 → ×2, 10–1 → ×1.
 * The same function runs in the browser (offline games, the clock) and in the Cloudflare Worker (online games).
 */
export const MAX_SPEED_MULTIPLIER = 3;
export function calcSpeedMultiplier(timeRemaining: number, turnSeconds: number): number {
  if (!(turnSeconds > 0) || !Number.isFinite(timeRemaining)) return 1;
  const left = Math.min(Math.max(timeRemaining, 0), turnSeconds);
  return Math.max(1, Math.ceil(left * MAX_SPEED_MULTIPLIER / turnSeconds));
}

/** A one-character word is worth 0.5 instead of a link value; the time factor applies as usual: 1.5 / 1 / 0.5 on a 30 s turn. */
export const SINGLE_WORD_POINTS = 0.5;

/** The base points of a valid link: its connection value, or 0.5 for a one-character word. */
export function linkPoints(type: ConnectionType, wordLength: number): number {
  return wordLength === 1 ? SINGLE_WORD_POINTS : CONNECTION_POINTS[type];
}

/** Link points. Only the best matching link counts, never a sum of several. */
export const CONNECTION_POINTS: Record<ConnectionType, number> = {
  sameCharacter: 3,      // 中国 → 国家
  samePronunciation: 2,  // 时间 → 坚强   (jiān → jiān)
  differentTone: 2,      // 中国 → 过年   (guó → guò)
  relatedInitial: 1,     // 中国 → 火车   (guó → huǒ, g/h share a group, same final); 音乐 → 月亮 is y/y, 音乐 → 学习 is y/x
  sameFinal: 1,          // 中国 → 多谢   (guó → duō, g/d are in different groups, same final)
  invalid: 0,
};

/** Length bonus: 2, 3, 4, 5, 6 syllables → +0, +1, +2, +3, +4 (dictionary entries have one syllable per character, six at most). */
export function wordLengthBonus(wordLength: number): number {
  return Math.min(4, Math.max(0, wordLength - 2));
}

/** The line under a scored word, the same offline and online: "(3 + 1 length) × 2 speed = +8 pts". */
export function moveBreakdown(link: number, lengthBonus: number, speed: number, total: number): string {
  const sum = lengthBonus ? `${link} + ${lengthBonus} length` : `${link}`;
  return `(${sum}) × ${speed} speed = +${total} pts`;
}

/** Player-facing names for the connection types, shared by the feedback banner and the word review. */
export const CONNECTION_LABELS: Record<ConnectionType, string> = {
  sameCharacter: 'Same character',
  samePronunciation: 'Same pronunciation',
  differentTone: 'Different tone',
  relatedInitial: 'Related initial',
  sameFinal: 'Same final',
  invalid: 'Invalid',
};

export interface ConnectionScore {
  type: ConnectionType;
  /** 1–3 for a valid connection, 0 for an invalid one. */
  points: number;
}

const NO_CONNECTION: ConnectionScore = { type: 'invalid', points: 0 };
const score = (type: ConnectionType): ConnectionScore => ({ type, points: CONNECTION_POINTS[type] });

/**
 * The one place that decides how two words connect. Compares the last character of `prev`
 * with the first character of `next` and returns the single highest applicable connection:
 *   3 same character · 2 same sound with any tone · 1 matching final.
 * Pronunciation comes from each word's own pinyin, so polyphonic characters use their reading in that word.
 */
export function scoreConnection(prev: WordEntry, next: WordEntry): ConnectionScore {
  if (prev.lastChar === next.firstChar) return next.wordLength === 1 ? NO_CONNECTION : score('sameCharacter');

  const a = lastSyllableOf(prev.pinyin);
  const b = firstSyllableOf(next.pinyin);
  if (!a || !b || a.final !== b.final) return NO_CONNECTION;

  // The same initial as the game reads it: a consonant, y, w, or no initial at all (an ↔ an, wo ↔ wo, but not o ↔ wo).
  if (initialKey(a) === initialKey(b)) return score(a.tone === b.tone ? 'samePronunciation' : 'differentTone');

  // Zero-initial syllables (a, e, er …) are their own group (0): they link to every syllable with the same final (1 point).
  // y-syllables (yue, yin …) sit in the j q x group and w-syllables (wai, wei …) in the g k h group,
  // so yue ↔ jue ↔ que ↔ xue and wai ↔ guai ↔ kuai ↔ huai count as related initials.
  return score(syllableGroup(a) === syllableGroup(b) ? 'relatedInitial' : 'sameFinal');
}

/**
 * Exactly these three words are not playable: they end in the syllable yo, which no word starts with, so the chain
 * could never continue after them (哎唷 / 哎哟 ai1 yo1, 啊哟 a1 yo5). Not a general rule about dead ends, and the
 * dictionary data stays as it is: the words still exist for lookup, study and review, only the game skips them.
 */
export const BLOCKED_WORDS: ReadonlySet<string> = new Set(['哎唷', '哎哟', '啊哟']);

/** False for the blocked words. The one check behind the start word, the computer's moves, the valid follow-ups and a typed word (browser and Worker). */
export function isPlayableWord(simplified: string): boolean {
  return !BLOCKED_WORDS.has(simplified);
}

/** What a player is told when they type a blocked word: it exists, but the game does not accept it. The same text offline and online. */
export const BLOCKED_WORD_MESSAGE = 'Word not allowed: no possible follow-up';

export function evaluateMove(
  prev: WordEntry,
  next: WordEntry,
  usedWords: Set<string>,
  timeRemaining = 30,
  turnSeconds = 30,
): MoveResult {
  const invalid = (reason: InvalidReason): MoveResult =>
    ({ valid: false, connectionType: 'invalid', baseScore: 0, lengthBonus: 0, speedMultiplier: 1, totalScore: 0, reason });

  if (!isPlayableWord(next.simplified)) return invalid('blocked');
  if (usedWords.has(next.simplified)) return invalid('already-used');

  const connection = scoreConnection(prev, next);
  if (connection.type === 'invalid') {
    return invalid(prev.lastChar === next.firstChar ? 'copied-character' : 'no-connection');
  }

  // A one-character word counts 0.5 whatever the link (the link type stays for the feedback) and has no length bonus; the time factor applies to it as to every word
  const baseScore = linkPoints(connection.type, next.wordLength);
  const lengthBonus = wordLengthBonus(next.wordLength);
  const mult = calcSpeedMultiplier(timeRemaining, turnSeconds);

  return {
    valid: true,
    connectionType: connection.type,
    baseScore,
    lengthBonus,
    speedMultiplier: mult,
    // (base + length bonus) × time factor, nothing is rounded: a whole number, or a multiple of 0.5 for a one-character word (1.5 / 1 / 0.5)
    totalScore: (baseScore + lengthBonus) * mult,
  };
}

export function findValidMoves(prev: WordEntry, dictionary: WordEntry[], usedWords: Set<string>): WordEntry[] {
  return dictionary.filter(entry => isPlayableWord(entry.simplified) && !usedWords.has(entry.simplified) && scoreConnection(prev, entry).type !== 'invalid');
}
