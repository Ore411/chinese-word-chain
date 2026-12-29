import { evaluateMove, LINK_FACTOR, type InvalidReason, type MoveResult, type WordEntry } from '../gameRules';
import { lookupSubmission } from '../lexicon';
import { LINK_CATEGORIES, linkCategory } from '../linkCategory';
import { GROUP_NAMES, firstSyllableOf, initialGroup, initialKey, isNeutralMe, lastSyllableOf, lastSyllableToken, normalizeUmlaut, parseSyllable, similarFinal, syllableGroup, toToneMarks, type Syllable } from '../pinyin';
import { academyLookup, academyWord } from './dictionary';
import type { QuizQuestion } from './quiz';

// The Academy's one door to the rules: the same two functions a real game uses (lookupSubmission, then evaluateMove), and the sentences that explain
// their answer. No rule is repeated here. The sentences are built from what the engine read, so they cannot contradict the points beside them.

export interface JudgeOptions {
  used?: readonly string[];
  seconds?: number;
  turnSeconds?: number;
  /** The dictionary to ask; the Academy's extract by default */
  lookup?: (word: string) => WordEntry | undefined;
}

export interface Judgement {
  /** The dictionary entry, when the game knows the word */
  entry: WordEntry | null;
  move: MoveResult;
}

const refused = (reason: InvalidReason): MoveResult =>
  ({ valid: false, connectionType: 'invalid', baseScore: 0, bonusScore: 0, bonusType: 'none', timeBonus: 0, totalScore: 0, reason });

/** What the game answers when `typed` is played on `prev` */
export function judge(prev: WordEntry, typed: string, { used = [], seconds = 30, turnSeconds = 30, lookup = academyLookup }: JudgeOptions = {}): Judgement {
  const { entry, reason } = lookupSubmission(typed, lookup);
  if (!entry) return { entry: null, move: refused(reason) };
  return { entry, move: evaluateMove(prev, entry, new Set([prev.simplified, ...used]), seconds, turnSeconds) };
}

// ── Syllables, as a learner sees them ─────────────────────────────────────────

/** A written syllable in its three parts: guó → g + uo, tone 2 */
export interface SyllableParts {
  /** With its tone mark: “guó” */
  marked: string;
  /** The initial as written ("g", "zh", also "y" and "w"); '' when there is none */
  initial: string;
  /** The rest as written, with the tone mark: “uó” */
  rest: string;
  /** The final as the engine reads it (iou, uei …) */
  final: string;
  tone: number;
}

export function syllableParts(token: string): SyllableParts | null {
  const s = parseSyllable(token);
  if (!s) return null;
  const marked = toToneMarks(normalizeUmlaut(token.toLowerCase()));
  const initial = initialKey(s);
  return { marked, initial, rest: marked.slice(initial.length), final: s.final, tone: s.tone };
}

/** The pinyin of a word, syllable by syllable, with tone marks */
export function pinyinTokens(entry: WordEntry): string[] {
  return entry.pinyin.split(' ');
}

/** The parts of the first syllable of a word */
export const firstParts = (entry: WordEntry) => syllableParts(pinyinTokens(entry)[0]);
/** The parts of the syllable the next word connects with */
export const lastParts = (entry: WordEntry) => syllableParts(lastSyllableToken(entry.pinyin));

/** Where the syllable the next word connects with stands in pinyinTokens: the last one, or the one before a trailing erhua r */
export function connectingIndex(entry: WordEntry): number {
  const tokens = pinyinTokens(entry);
  return tokens.length > 1 && /^r[05]?$/i.test(tokens[tokens.length - 1]) ? tokens.length - 2 : tokens.length - 1;
}

/** The final as a learner says it; the buzzing i is written like any other i */
const say = (final: string) => (final === '-i' ? 'i' : final);
const groupName = (s: Syllable) => GROUP_NAMES[syllableGroup(s) - 1]?.split(' / ')[0] ?? null;
const letters = (s: Syllable) => initialKey(s);

// ── Why ───────────────────────────────────────────────────────────────────────

function whyLinked(prev: WordEntry, next: WordEntry, move: MoveResult): string {
  const a = lastSyllableOf(prev.pinyin);
  const b = firstSyllableOf(next.pinyin);
  const left = lastParts(prev)?.marked;
  const right = firstParts(next)?.marked;
  const erhua = connectingIndex(prev) < pinyinTokens(prev).length - 1;
  if (move.connectionType === 'sameCharacter') {
    // 学生 → 生日: a syllable that only loses its tone (sheng, shēng) is not another reading
    const base = `${prev.simplified} ends with ${prev.lastChar}, and ${next.simplified} starts with it.`;
    return !erhua && left && right && plain(lastSyllableToken(prev.pinyin)) !== plain(pinyinTokens(next)[0]) ? `${base} The reading changes from ${left} to ${right}, which does not matter here.` : base;
  }
  if (!a || !b) return '';
  if (erhua && a.final === b.final && letters(a) === letters(b)) return `The last full syllable of ${prev.simplified} is ${left}, and ${next.simplified} starts with ${right}.`;
  if (move.connectionType === 'samePronunciation') return `${prev.lastChar} and ${next.firstChar} are different characters, but both are read ${left}.`;
  if (move.connectionType === 'differentTone') return `${left} and ${right} are the same syllable. Only the tone differs, and the link ignores tones.`;
  if (isNeutralMe(a, prev.lastChar) && a.final !== b.final) return `A special rule of the game: after the neutral 么 (me), a word may start with ${right}.`;
  const finals = a.final === b.final ? `the final ${say(a.final)} is the same` : `${say(a.final)} and ${say(b.final)} are close finals`;
  if (!letters(a)) return `Neither syllable has an initial, and ${finals}.`;
  const start = letters(a) === letters(b) ? `Both start with ${letters(a)}` : `${letters(a)} and ${letters(b)} are both in the game group ${groupName(a)}`;
  return `${start}, and ${finals}.`;
}

function whyNotLinked(prev: WordEntry, next: WordEntry): string {
  const a = lastSyllableOf(prev.pinyin);
  const b = firstSyllableOf(next.pinyin);
  if (!a || !b) return 'One of the two syllables is not used for connections.';
  const left = lastParts(prev)?.marked ?? '';
  const right = firstParts(next)?.marked ?? '';
  if (syllableGroup(a) !== syllableGroup(b)) {
    const place = (s: Syllable, marked: string) => (letters(s) ? `${letters(s)} (${marked}) is ${groupName(s)}` : `${marked} has no initial`);
    return `${place(a, left)}, but ${place(b, right)}. Different game groups never connect by sound.`;
  }
  return `The first sounds fit, but the finals do not: ${say(a.final)} (${left}) and ${say(b.final)} (${right}) are neither the same nor a close pair.`;
}

/** One or two sentences: why the game accepts or refuses this move */
export function explain(prev: WordEntry, { entry, move }: Judgement): string {
  if (entry && move.valid) {
    const why = whyLinked(prev, entry, move);
    return entry.wordLength === 1 ? `${why} It is a one-character word, so the link earns ${LINK_FACTOR * move.baseScore} points.` : why;
  }
  switch (move.reason) {
    case 'no-connection': return entry ? whyNotLinked(prev, entry) : '';
    case 'copied-character': return `${prev.lastChar} is the last character itself. A one-character word has to be another character.`;
    case 'single-not-allowed': return 'This character is not on the list of everyday one-character words.';
    case 'already-used': return 'Every word can be played once per game.';
    case 'multiple-words': return 'These are separate words, not one dictionary entry.';
    case 'invalid-characters': return 'Only Chinese characters can be played.';
    case 'too-long': return 'This is longer than a word may be.';
    case 'blocked': return 'No word could follow it, so it is kept out of the game.';
    default: return 'It is not an entry of the dictionary.';
  }
}

/** A syllable as a beginner reads it: no tone, ü with its dots */
const plain = (token: string) => normalizeUmlaut(token.toLowerCase()).replace(/\d/g, '');

/** What connects the two words, side by side: 生 = 生, shi = shi, ji ≈ qi. null when they do not connect. */
export function linkPair(prev: WordEntry, { entry, move }: Judgement): { left: string; right: string; same: boolean } | null {
  if (!entry || !move.valid) return null;
  if (move.connectionType === 'sameCharacter') return { left: prev.lastChar, right: entry.firstChar, same: true };
  return { left: plain(lastSyllableToken(prev.pinyin)), right: plain(pinyinTokens(entry)[0]), same: move.connectionType !== 'relatedInitial' };
}

/** The same as `explain`, in the words of a beginner: no initials, finals or groups. The special cases keep their full explanation. */
export function explainSimply(prev: WordEntry, judged: Judgement): string {
  const { entry, move } = judged;
  const pair = linkPair(prev, judged);
  if (entry && pair) {
    if (move.connectionType === 'sameCharacter') return `${prev.simplified} ends with ${pair.left}, and ${entry.simplified} starts with it.`;
    const erhua = connectingIndex(prev) < pinyinTokens(prev).length - 1;
    if (erhua || prev.lastChar === '么') return explain(prev, judged);
    const why = pair.same ? `${prev.lastChar} and ${entry.firstChar} are both ${pair.left}. Tones don't matter.` : `${pair.left} and ${pair.right} sound similar.`;
    return entry.wordLength === 1 ? `${why} One character earns ${LINK_FACTOR * move.baseScore} points.` : why;
  }
  if (entry && move.reason === 'no-connection') return `${plain(lastSyllableToken(prev.pinyin))} and ${plain(pinyinTokens(entry)[0])} do not connect.`;
  return explain(prev, judged);
}

/** “Same Pinyin”, one of the four names every screen uses; '' for a refused move */
export function linkLabel(move: MoveResult): string {
  return linkCategory(move.connectionType, move.baseScore)?.name ?? '';
}

// ── The practice questions ────────────────────────────────────────────────────

export interface QuizOption {
  /** What is on the button */
  label: string;
  right: boolean;
  /** Shown after it was tapped */
  feedback: string;
}

export function quizOptions(q: QuizQuestion): QuizOption[] {
  switch (q.kind) {
    case 'character': {
      const entry = academyWord(q.prev);
      return [...entry.simplified].map((char, i, all) => {
        const right = i === all.length - 1;
        return { label: char, right, feedback: right ? `The next word connects with ${char}, the last character.` : `${char} is not the last character. The chain always continues from the end: ${entry.lastChar}.` };
      });
    }
    case 'next':
    case 'invalid': {
      const prev = academyWord(q.prev);
      return q.options.map(label => {
        const judged = judge(prev, label);
        return { label, right: judged.move.valid === (q.kind === 'next'), feedback: (q.level === 'beginner' ? explainSimply : explain)(prev, judged) };
      });
    }
    case 'final': {
      const base = parseSyllable(q.syllable)!;
      const partner = similarFinal(base.final);
      return q.options.map(label => {
        const final = parseSyllable(label)!.final;
        const right = final === base.final || final === partner;
        const close = partner ? ` ${say(base.final)} has one close partner: ${say(partner)}.` : '';
        return { label, right, feedback: right ? `${say(base.final)} and ${say(final)} are a close pair, so they connect within a group.` : `${say(final)} is a different ending.${close}` };
      });
    }
    case 'initial': {
      const group = initialGroup(q.initial);
      const name = (initial: string) => GROUP_NAMES[initialGroup(initial) - 1].split(' / ')[0];
      return q.options.map(label => {
        const right = initialGroup(label) === group;
        return { label, right, feedback: right ? `${q.initial} and ${label} are both in the game group ${name(label)}.` : `${label} is in the group ${name(label)}, but ${q.initial} is in ${name(q.initial)}.` };
      });
    }
    case 'rule': {
      const prev = academyWord(q.prev);
      const judged = judge(prev, q.next);
      const answer = linkLabel(judged.move);
      return LINK_CATEGORIES.map(({ name }) => {
        const right = name === answer;
        return { label: name, right, feedback: right ? `${explainSimply(prev, judged)} That link earns ${LINK_FACTOR * judged.move.baseScore} points.` : `Compare the end of ${q.prev} with the start of ${q.next}: first the characters, then the sounds.` };
      });
    }
    case 'score': {
      const { move } = judge(academyWord(q.prev), q.next, { seconds: q.seconds });
      const link = LINK_FACTOR * move.baseScore;
      const word = move.bonusScore > 0;
      const steps = `${linkLabel(move)} ${link}${word ? `, word bonus ${move.bonusScore}` : ''}, and time bonus ${move.timeBonus} with ${q.seconds} of 30 seconds left: ${link}${word ? ` + ${move.bonusScore}` : ''} + ${move.timeBonus} = ${move.totalScore}.`;
      return q.options.map(points => ({ label: String(points), right: points === move.totalScore, feedback: steps }));
    }
  }
}
