import { MAX_WORD_LENGTH, tooLong } from './wordLength';
import { isExcluded, type LookupReason } from './lexicon';
import { isVerifiedChengyu } from './chengyu';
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
  /** Legacy CC-CEDICT candidate flag only. Use isVerifiedChengyu for classification. */
  isChengyu: boolean;
  hskLevel: number | null;
}

/** Legacy room and link identifiers (Learner / Advanced). Both use the one scoring below; nothing in the rules reads it. */
export type ChainMode = 'learner' | 'advanced';

/**
 * The link of a valid move, by tier:
 *   sameCharacter 6 · samePronunciation / differentTone 5 (the same syllable, tone ignored) · relatedInitial 4 (same group, same or similar final).
 * 'sameFinal' belongs to the earlier rules: nothing scores it any more, it only lets old saved chains show their label.
 */
export type ConnectionType =
  | 'sameCharacter'
  | 'samePronunciation'
  | 'differentTone'
  | 'relatedInitial'
  | 'sameFinal'
  | 'invalid';

export type InvalidReason = LookupReason | 'blocked' | 'already-used' | 'no-connection' | 'copied-character';

export interface MoveResult {
  valid: boolean;
  connectionType: ConnectionType;
  /** The points of the highest link (6, 5, 4) or 1 for a one-character word, exactly as they count in `totalScore`. */
  baseScore: number;
  /** The word bonus (0–2) added once; 0 for most words. */
  bonusScore: number;
  /** Which word bonus it is, so the feedback can name it. */
  bonusType: WordBonusType;
  /** 2, 1 or 0 fixed points for the time (a one-character word gets them too); 0 without a clock. */
  timeBonus: number;
  totalScore: number;
  reason?: InvalidReason;
}

/**
 * The time bonus (GAME-18): fixed points, never a factor. +2 in the first half of the turn, +1 in the next third, +0 in the last sixth.
 * `timeRemaining` is the whole second shown on the clock. On a 30 s turn: 30–16 → +2, 15–6 → +1, 5–0 → +0; other lengths in proportion.
 * A game without a clock (`turnSeconds` 0) has none.
 * The same function runs in the browser (offline games, the clock) and in the Cloudflare Worker (online games).
 */
export const MAX_TIME_BONUS = 2;
export function calcTimeBonus(timeRemaining: number, turnSeconds: number): number {
  if (!(turnSeconds > 0) || !Number.isFinite(turnSeconds) || !Number.isFinite(timeRemaining)) return 0;
  const left = Math.ceil(Math.min(Math.max(timeRemaining, 0), turnSeconds));   // a fraction belongs to the second still being shown
  if (left * 2 > turnSeconds) return MAX_TIME_BONUS;
  return left * 6 > turnSeconds ? 1 : 0;
}

/** A whitelisted one-character word whose sound connects has a link of 1, whichever tier the link would be (it gets the time bonus, as every link). */
export const SINGLE_WORD_POINTS = 1;

/** Link points (GAME-21), added as they are, never multiplied. Only the highest applicable tier counts, never a sum. The word bonus (wordBonus) is separate and comes on top. */
export const CONNECTION_POINTS: Record<ConnectionType, number> = {
  sameCharacter: 6,      // 音乐 → 乐器, 快乐 → 乐器: the last character is the first character of a word with two or more syllables
  samePronunciation: 5,  // 森林 → 临时   (lín → lín)
  differentTone: 5,      // 女儿 → 耳机 (ér → ěr): the same syllable, another tone
  relatedInitial: 4,     // 森林 → 您好 (lín → nín), 周末 → 我们 (mò → wǒ): same group, same or directly similar final
  sameFinal: 0,          // earlier rules only
  invalid: 0,
};

/** The base points of a valid link: its tier, or 1 for a one-character word. */
export function linkPoints(type: ConnectionType, wordLength: number): number {
  return wordLength === 1 && CONNECTION_POINTS[type] > 0 ? SINGLE_WORD_POINTS : CONNECTION_POINTS[type];
}

// ── The word bonus (GAME-11) ──────────────────────────────────────────────────────────────────────────────

/** Which bonus a word earned: its length (3–4 Han characters), a verified Chengyu, or a long word (5 or more). */
export type WordBonusType = 'none' | 'length' | 'chengyu' | 'long';

export interface WordBonus {
  type: WordBonusType;
  points: number;
}

export const LENGTH_BONUS_POINTS = 1;    // 3–4 Han characters
export const CHENGYU_BONUS_POINTS = 2;   // a verified Chengyu (3–4 Han characters)
export const LONG_BONUS_POINTS = 2;      // 5 or more Han characters, whatever the word is
export const LONG_WORD_MIN = 5;
export const LENGTH_BONUS_MIN = 3;

/** Player-facing names of the bonuses, shared by the feedback, the review and the help. */
export const WORD_BONUS_LABELS: Record<Exclude<WordBonusType, 'none'>, string> = {
  length: 'Word length',
  chengyu: 'Chengyu',
  long: 'Word length',
};

/** The number of Han characters of a text, counted by Unicode (not by UTF-16 units, not by the syllables of the pinyin). */
export function hanCount(text: string): number {
  let n = 0;
  for (const ch of text) if (/\p{Unified_Ideograph}/u.test(ch)) n++;
  return n;
}

/**
 * The word bonus, added once to the points of the move. Only the highest bonus counts, never a sum:
 *   1–2 Han characters  +0
 *   3–4                 +1 (length)
 *   a verified Chengyu  +2 (3–4 characters; it replaces the +1)
 *   5 or more           +2 (long word, always, a Chengyu or not)
 * “Verified” is the list of `isVerifiedChengyu` (src/lib/chengyu.ts); the dictionary flag `isChengyu` is only a guess and plays no part here.
 */
export function wordBonus(hanzi: string): WordBonus {
  const n = hanCount(hanzi);
  if (n >= LONG_WORD_MIN) return { type: 'long', points: LONG_BONUS_POINTS };
  if (n < LENGTH_BONUS_MIN) return { type: 'none', points: 0 };
  if (isVerifiedChengyu(hanzi)) return { type: 'chengyu', points: CHENGYU_BONUS_POINTS };
  return { type: 'length', points: LENGTH_BONUS_POINTS };
}

/** “1 point”, “6 points”: a one-character word earns a single point */
export const pointsText = (points: number): string => `${points} ${points === 1 ? 'point' : 'points'}`;

/**
 * The line under a scored word, the same offline and online: "5 link + 1 time = +6 pts", and with a word bonus
 * "5 link + 2 Chengyu + 1 time = +8 pts". `link` is the base score (6, 5, 4, 1); `bonus` is 0 or left out for a word without one.
 */
export function moveBreakdown(link: number, timeBonus: number, total: number, bonus = 0, bonusType: WordBonusType = 'none'): string {
  const word = bonus > 0 && bonusType !== 'none' ? ` + ${bonus} ${bonusType === 'chengyu' ? WORD_BONUS_LABELS.chengyu : 'word length'}` : '';
  return `${link} link${word} + ${timeBonus} time = +${total} ${total === 1 ? 'pt' : 'pts'}`;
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
  /** 6, 5, 4 or 1 for a valid connection, 0 for an invalid one. */
  points: number;
}

const NO_CONNECTION: ConnectionScore = { type: 'invalid', points: 0 };

/**
 * The one place that decides how two words connect: the last character of `prev` against the first character of `next`,
 * the single highest tier that applies, and nothing else.
 *   6  the same character, and the new word has two or more syllables (reading and tone do not matter)
 *   5  the same syllable without the tone (森林 lín → 临时 lín; 女儿 ér → 耳机 ěr)
 *   4  the same group (Labial, Tongue Tip, Retroflex, Tongue Body) with the same final or a directly similar one (an–ang, en–eng, in–ing,
 *      ian–iang, uan–uang, uen–ueng, o–uo, iong–ong), and for the neutral 么 me the labial o/uo syllables (bo po mo fo wo)
 *   1  a one-character word from the whitelist whose sound connects by one of the two sound links; copying the last character is never valid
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
  if (simplified.length === 0 || tooLong(simplified) || isExcluded(simplified)) return false;
  if (simplified.length === 1) return SINGLE_WORDS.has(simplified);
  return !BLOCKED_WORDS.has(simplified);
}

/** What a player is told when they type a blocked word: it exists, but the game does not accept it. The same text offline and online. */
export const BLOCKED_WORD_MESSAGE = 'Word not allowed: no possible follow-up';

export const MOVE_ERROR_TEXT: Record<InvalidReason, string> = {
  'multiple-words': 'Please enter a single word.',
  'not-found': 'Word not found in our dictionary.',
  'too-long': 'Maximum word length is ' + MAX_WORD_LENGTH + ' characters.',
  'invalid-characters': 'Please enter Chinese characters only.',
  'single-not-allowed': 'This character cannot be played alone.',
  'copied-character': 'Don’t repeat the last character alone.',
  'already-used': 'This word has already been played.',
  'no-connection': 'This word doesn’t match the previous tile.',
  'blocked': BLOCKED_WORD_MESSAGE,
};

export function evaluateMove(
  prev: WordEntry,
  next: WordEntry,
  usedWords: Set<string>,
  timeRemaining = 30,
  turnSeconds = 30,
): MoveResult {
  const invalid = (reason: InvalidReason): MoveResult =>
    ({ valid: false, connectionType: 'invalid', baseScore: 0, bonusScore: 0, bonusType: 'none', timeBonus: 0, totalScore: 0, reason });

  if (tooLong(next.simplified)) return invalid('too-long');
  if (isExcluded(next.simplified)) return invalid('multiple-words');
  if (BLOCKED_WORDS.has(next.simplified)) return invalid('blocked');
  if (!isPlayableWord(next.simplified)) return invalid(next.simplified.length === 1 ? 'single-not-allowed' : 'not-found');
  if (usedWords.has(next.simplified)) return invalid('already-used');

  const connection = scoreConnection(prev, next);
  if (connection.type === 'invalid') {
    return invalid(prev.lastChar === next.firstChar ? 'copied-character' : 'no-connection');
  }

  const baseScore = connection.points;
  // the word bonus is looked up once, for a valid move only
  const bonus = wordBonus(next.simplified);
  const timeBonus = calcTimeBonus(timeRemaining, turnSeconds);

  return {
    valid: true,
    connectionType: connection.type,
    baseScore,
    bonusScore: bonus.points,
    bonusType: bonus.type,
    timeBonus,
    // link + word bonus + time bonus, nothing is multiplied, rounded or capped: always a whole number from 1 to 10
    totalScore: baseScore + bonus.points + timeBonus,
  };
}

export function findValidMoves(prev: WordEntry, dictionary: WordEntry[], usedWords: Set<string>): WordEntry[] {
  return dictionary.filter(entry => isPlayableWord(entry.simplified) && !usedWords.has(entry.simplified) && scoreConnection(prev, entry).type !== 'invalid');
}
