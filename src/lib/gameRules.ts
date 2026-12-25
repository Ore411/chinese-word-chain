import { compatible } from './phonetics/groups';
import { firstSyllableOf, lastSyllableOf, initialKey } from './pinyin';
import { SINGLE_WORDS } from './singleWords';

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

/**
 * The link of a valid move, by tier:
 *   sameCharacter 4 · samePronunciation / differentTone 3 (the same syllable, tone ignored) · relatedInitial 2 (same group, same or similar final).
 * 'sameFinal' belongs to the earlier rules: nothing scores it any more, it only lets old saved chains show their label.
 */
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
  /** The points of the highest link (4, 3, 2) or 1 for a one-character word, before the time factor. */
  baseScore: number;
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

/** A whitelisted one-character word whose sound connects is worth 1 point, whichever tier the link would be (the time factor applies as usual). */
export const SINGLE_WORD_POINTS = 1;

/** Link points. Only the highest applicable tier counts, never a sum; there is no length bonus. */
export const CONNECTION_POINTS: Record<ConnectionType, number> = {
  sameCharacter: 4,      // 音乐 → 乐器, 快乐 → 乐器: the last character is the first character of a word with two or more syllables
  samePronunciation: 3,  // 森林 → 临时   (lín → lín)
  differentTone: 3,      // 女儿 → 耳机 (ér → ěr): the same syllable, another tone
  relatedInitial: 2,     // 森林 → 您好 (lín → nín), 周末 → 我们 (mò → wǒ): same group, same or directly similar final
  sameFinal: 0,          // earlier rules only
  invalid: 0,
};

/** The base points of a valid link: its tier, or 1 for a one-character word. */
export function linkPoints(type: ConnectionType, wordLength: number): number {
  return wordLength === 1 && CONNECTION_POINTS[type] > 0 ? SINGLE_WORD_POINTS : CONNECTION_POINTS[type];
}

/** The line under a scored word, the same offline and online: "3 × 2 speed = +6 pts". */
export function moveBreakdown(link: number, speed: number, total: number): string {
  return `${link} × ${speed} speed = +${total} pts`;
}

/** Player-facing names for the connection types, shared by the feedback banner and the word review. */
export const CONNECTION_LABELS: Record<ConnectionType, string> = {
  sameCharacter: 'Same character',
  samePronunciation: 'Same pronunciation',
  differentTone: 'Different tone',
  relatedInitial: 'Same group + final',
  sameFinal: 'Same final',
  invalid: 'Invalid',
};

export interface ConnectionScore {
  type: ConnectionType;
  /** 1–4 for a valid connection, 0 for an invalid one. */
  points: number;
}

const NO_CONNECTION: ConnectionScore = { type: 'invalid', points: 0 };

/**
 * The one place that decides how two words connect: the last character of `prev` against the first character of `next`,
 * the single highest tier that applies, and nothing else.
 *   4  the same character, and the new word has two or more syllables (reading and tone do not matter)
 *   3  the same syllable without the tone (森林 lín → 临时 lín; 女儿 ér → 耳机 ěr)
 *   2  the same group (Labial, Tongue Tip, Retroflex, Tongue Body) with the same final or a directly similar one (an–ang, en–eng, in–ing,
 *      ian–iang, uan–uang, uen–ueng, o–uo, iong–ong), and for the neutral 么 me the labial o/uo syllables (bo po mo fo wo)
 *   1  a one-character word from the whitelist whose sound connects by tier 3 or 2; copying the last character is never valid
 *   0  anything else is invalid
 * Pronunciation comes from each word's own pinyin, so polyphonic characters use their reading in that word; an erhua r is not a syllable of its own.
 */
export function scoreConnection(prev: WordEntry, next: WordEntry): ConnectionScore {
  const single = next.wordLength === 1;
  if (single && !SINGLE_WORDS.has(next.simplified)) return NO_CONNECTION;
  if (prev.lastChar === next.firstChar) {
    return single ? NO_CONNECTION : { type: 'sameCharacter', points: CONNECTION_POINTS.sameCharacter };
  }
  const a = lastSyllableOf(prev.pinyin);
  const b = firstSyllableOf(next.pinyin);
  if (!a || !b || !compatible(a, b, prev.lastChar)) return NO_CONNECTION;
  const type: ConnectionType = initialKey(a) === initialKey(b) && a.final === b.final
    ? (a.tone === b.tone ? 'samePronunciation' : 'differentTone')
    : 'relatedInitial';
  return { type, points: linkPoints(type, next.wordLength) };
}

/**
 * Exactly these three words are not playable: they end in the syllable yo, which no word starts with, so the chain
 * could never continue after them (哎唷 / 哎哟 ai1 yo1, 啊哟 a1 yo5). Not a general rule about dead ends, and the
 * dictionary data stays as it is: the words still exist for lookup, study and review, only the game skips them.
 */
export const BLOCKED_WORDS: ReadonlySet<string> = new Set(['哎唷', '哎哟', '啊哟']);

/** False for the blocked words and for a one-character word that is not on the whitelist. The one check behind the start word, the computer's moves, the valid follow-ups and a typed word (browser and Worker). */
export function isPlayableWord(simplified: string): boolean {
  if (simplified.length === 0) return false;
  if (simplified.length === 1) return SINGLE_WORDS.has(simplified);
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
    ({ valid: false, connectionType: 'invalid', baseScore: 0, speedMultiplier: 1, totalScore: 0, reason });

  if (BLOCKED_WORDS.has(next.simplified)) return invalid('blocked');
  if (!isPlayableWord(next.simplified)) return invalid('not-found');
  if (usedWords.has(next.simplified)) return invalid('already-used');

  const connection = scoreConnection(prev, next);
  if (connection.type === 'invalid') {
    return invalid(prev.lastChar === next.firstChar ? 'copied-character' : 'no-connection');
  }

  const baseScore = connection.points;
  const mult = calcSpeedMultiplier(timeRemaining, turnSeconds);

  return {
    valid: true,
    connectionType: connection.type,
    baseScore,
    speedMultiplier: mult,
    // base × time factor, nothing is rounded: always a whole number (1–4 times 1–3)
    totalScore: baseScore * mult,
  };
}

export function findValidMoves(prev: WordEntry, dictionary: WordEntry[], usedWords: Set<string>): WordEntry[] {
  return dictionary.filter(entry => isPlayableWord(entry.simplified) && !usedWords.has(entry.simplified) && scoreConnection(prev, entry).type !== 'invalid');
}
