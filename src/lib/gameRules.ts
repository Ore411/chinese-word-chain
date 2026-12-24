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

/**
 * The two rulesets. Both use the same 1–5 point connection scoring.
 * 'learner' is the Standard ruleset (no word bonuses); 'advanced' adds word-length and chengyu bonuses.
 */
export type ChainMode = 'learner' | 'advanced';

export type ConnectionType =
  | 'sameCharacter'
  | 'samePronunciation'
  | 'differentTone'
  | 'relatedInitial'
  | 'sameFinal'
  | 'invalid';

export type InvalidReason = 'not-found' | 'already-used' | 'no-connection' | 'copied-character';

export interface MoveResult {
  valid: boolean;
  connectionType: ConnectionType;
  /** Base points (0.5 for single words, otherwise 1–5), before bonuses and the speed multiplier. */
  baseScore: number;
  lengthBonus: number;
  chengyuBonus: number;
  speedMultiplier: number;
  totalScore: number;
  reason?: InvalidReason;
}

// The multiplier always matches the clock: with a 30 s turn, 30 s left = 3.0×,
// 29 s = 2.9×, 28 s = 2.8× … Every turn timer holds on the full time for one extra
// second before it starts counting down, so the first two seconds are worth 3.0×.
export const MAX_SPEED_MULTIPLIER = 3;
export function calcSpeedMultiplier(timeRemaining: number, turnSeconds: number): number {
  const left = Math.min(Math.max(timeRemaining, 0), turnSeconds);
  return Math.max(0.1, Math.round((left / turnSeconds) * MAX_SPEED_MULTIPLIER * 10) / 10);
}

export const SINGLE_WORD_POINTS = 0.5;

/** Points for each connection type. Only the highest applicable one is awarded. */
export const CONNECTION_POINTS: Record<ConnectionType, number> = {
  sameCharacter: 5,      // 中国 → 国家
  samePronunciation: 4,  // 时间 → 坚强   (jiān → jiān)
  differentTone: 3,      // 中国 → 过年   (guó → guò)
  relatedInitial: 2,     // 中国 → 火车   (guó → huǒ, g/h share a group, same final); 音乐 → 月亮 is y/y, 音乐 → 学习 is y/x
  sameFinal: 1,          // 中国 → 多谢   (guó → duō, g/d are in different groups, same final)
  invalid: 0,
};

/** Bonuses of the Advanced ruleset. Edit the values here; the Standard ruleset never uses them. */
export const ADVANCED_BONUSES = {
  /** Extra points by word length; 5 applies to five characters and longer. */
  wordLength: { 2: 0, 3: 2, 4: 4, 5: 6 } as Record<number, number>,
  /** Chengyu (idiom) bonus. It replaces the word-length bonus. */
  chengyu: 5,
};

export function wordLengthBonus(wordLength: number): number {
  const table = ADVANCED_BONUSES.wordLength;
  return wordLength >= 5 ? table[5] : table[wordLength] ?? 0;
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
  /** 1–5 for a valid connection, 0 for an invalid one. */
  points: number;
}

const NO_CONNECTION: ConnectionScore = { type: 'invalid', points: 0 };
const score = (type: ConnectionType): ConnectionScore => ({ type, points: CONNECTION_POINTS[type] });

/**
 * The one place that decides how two words connect. Compares the last character of `prev`
 * with the first character of `next` and returns the single highest applicable connection:
 *   5 same character · 4 same pronunciation · 3 different tone · 2 related initial · 1 same final.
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

export function evaluateMove(
  prev: WordEntry,
  next: WordEntry,
  usedWords: Set<string>,
  timeRemaining = 30,
  turnSeconds = 30,
  chainMode: ChainMode = 'learner',
): MoveResult {
  const invalid = (reason: InvalidReason): MoveResult =>
    ({ valid: false, connectionType: 'invalid', baseScore: 0, lengthBonus: 0, chengyuBonus: 0, speedMultiplier: 1, totalScore: 0, reason });

  if (usedWords.has(next.simplified)) return invalid('already-used');

  const connection = scoreConnection(prev, next);
  if (connection.type === 'invalid') {
    return invalid(prev.lastChar === next.firstChar ? 'copied-character' : 'no-connection');
  }

  // Preserve the phonetic category for feedback, but award a fixed half point.
  if (next.wordLength === 1) {
    return {
      valid: true, connectionType: connection.type, baseScore: SINGLE_WORD_POINTS,
      lengthBonus: 0, chengyuBonus: 0, speedMultiplier: 1, totalScore: SINGLE_WORD_POINTS,
    };
  }

  // Advanced ruleset only: chengyu bonus replaces the word-length bonus
  const advanced = chainMode === 'advanced';
  const chengyuBonus = advanced && next.isChengyu ? ADVANCED_BONUSES.chengyu : 0;
  const lengthBonus = advanced && !next.isChengyu ? wordLengthBonus(next.wordLength) : 0;
  const mult = calcSpeedMultiplier(timeRemaining, turnSeconds);

  return {
    valid: true,
    connectionType: connection.type,
    baseScore: connection.points,
    lengthBonus,
    chengyuBonus,
    speedMultiplier: mult,
    totalScore: Math.round((connection.points + lengthBonus + chengyuBonus) * mult),
  };
}

export function findValidMoves(prev: WordEntry, dictionary: WordEntry[], usedWords: Set<string>): WordEntry[] {
  return dictionary.filter(entry => !usedWords.has(entry.simplified) && scoreConnection(prev, entry).type !== 'invalid');
}
