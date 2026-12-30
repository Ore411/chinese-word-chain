import { tooLong } from '../src/lib/wordLength';
import idioms from '../data/chengyu-lexicon.json';
import { collectionLabels } from '../src/lib/collections';
import { modern } from './modern';
import additions from '../lexicon/additions.json';
import approved from '../lexicon/approved.json';
import exclusions from '../lexicon/exclusions.json';
import overrides from '../lexicon/overrides.json';
import learning from '../lexicon/learning-data.json';
import pending from '../lexicon/pending-review.json';
import { SINGLE_WORDS } from '../src/lib/singleWords';
import type { WordEntry } from '../src/lib/gameRules';

const verified = new Set(idioms.entries.filter(e => e.verificationStatus === 'verified').map(e => e.hanzi));
const metadataKeys = new Set(['category', 'alternativePinyin', 'frequency', 'difficulty', 'examples',
  'traditional', 'german', 'collection', 'displayPinyin', 'usage', 'audio', 'learningSuitable', 'computer', 'start', 'hskLevel']);

type RecordBase = { word: string; source: string };
type Example = { hanzi: string; pinyin: string; english: string };
type Metadata = RecordBase & {
  traditional?: string; german?: string; collection?: string; displayPinyin?: string; usage?: string;
  category?: string; alternativePinyin?: string[]; frequency?: number; difficulty?: string;
  examples?: Example[]; audio?: string; learningSuitable?: boolean;
  computer?: boolean; start?: boolean; hskLevel?: number | null;
};
type Sources = {
  additions: (RecordBase & Pick<WordEntry, 'pinyin' | 'english'>)[];
  approved: RecordBase[];
  exclusions: (RecordBase & {reason: string; parts: string[][]})[];
  overrides: (Metadata & {pinyin?: string; english?: string; isChengyu?: boolean})[];
  learning: Metadata[];
  pending: RecordBase[];
};
export const editorial: Sources = { additions: [...additions, ...modern.map(row => row.addition)], approved, exclusions, overrides, learning, pending };

function check(value: unknown, word: string): asserts value {
  if (!value) throw new Error('Invalid or conflicting lexicon record: ' + word);
}
function reading(word: string, pinyin: string) {
  const tokens = pinyin.split(' ');
  check(tokens.length === word.length && tokens.every(t => /^(?:u:|[a-zü])+[1-5]$/i.test(t)), word);
}

export function resolveDictionary(base: WordEntry[], src: Sources = editorial) {
  const words = new Map(base.map(w => [w.simplified, w]));
  check(words.size === base.length, 'duplicate base');
  for (const rows of Object.values(src) as RecordBase[][]) {
    const seen = new Set<string>();
    for (const {word, source} of rows) {
      check(!tooLong(word) && /^[一-鿿]+$/.test(word) && source?.trim() && !seen.has(word), word);
      seen.add(word);
    }
  }
  const excluded = src.exclusions.map(r => r.word);
  const decided = new Set(excluded);
  for (const {word, reason, parts} of src.exclusions) {
    check(reason === 'MULTIPLE_WORDS' && parts.length >= 2 &&
      parts.every(p => p.length === 3 && p.every(s => s.trim())) && parts.map(p => p[0]).join('') === word, word);
    check(!verified.has(word), word);
    words.delete(word);
  }
  for (const {word} of src.approved) {
    check(words.has(word), word);
    decided.add(word);
  }
  for (const {word, pinyin, english} of src.additions) {
    check(!decided.has(word) && !words.has(word) && english.trim() && !/[\t\r\n]/.test(english) && (word.length > 1 || SINGLE_WORDS.has(word)), word);
    reading(word, pinyin);
    decided.add(word);
    words.set(word, { simplified: word, pinyin, english, firstChar: word[0], lastChar: word[word.length - 1],
      wordLength: word.length, hskLevel: null, isChengyu: false });
  }
  // Review and example records never create a game word.
  for (const {word} of src.pending) check(!decided.has(word), word);
  const noComputer: string[] = [], noStart: string[] = [];
  const keys = new Set<string>();
  for (const row of [...src.learning, ...src.overrides]) {
    const {word, hskLevel, computer, start} = row;
    for (const k of Object.keys(row)) {
      if (k === 'word' || k === 'source') continue;
      check(metadataKeys.has(k) || (src.overrides.includes(row) && ['pinyin', 'english', 'isChengyu'].includes(k)), word);
      check(!keys.has(word + ':' + k), word);
      keys.add(word + ':' + k);
    }
    if (row.frequency !== undefined) check(Number.isFinite(row.frequency) && row.frequency >= 0, word);
    if (row.collection !== undefined) {
      check(words.has(word) && Object.hasOwn(collectionLabels, row.collection) && !!row.category, word);
    }
    if (row.usage !== undefined) check(row.usage === 'slang' || row.usage === 'modern', word);
    if (row.traditional !== undefined) check(/^\p{Script=Han}+$/u.test(row.traditional), word);
    for (const field of [row.audio, row.category, row.difficulty, row.german]) check(field === undefined || field.trim(), word);
    if (row.alternativePinyin) check(new Set(row.alternativePinyin).size === row.alternativePinyin.length, word);
    for (const flag of [computer, start, row.learningSuitable]) check(flag === undefined || typeof flag === 'boolean', word);
    for (const p of row.alternativePinyin ?? []) reading(word, p);
    for (const e of row.examples ?? []) check(e.hanzi.trim() && e.pinyin.trim() && e.english.trim(), word);
    if (computer === false) noComputer.push(word);
    if (start === false) noStart.push(word);
    if (hskLevel !== undefined) {
      check(hskLevel === null || (Number.isInteger(hskLevel) && hskLevel >= 1 && hskLevel <= 9), word);
      const original = words.get(word);
      if (original) words.set(word, {...original, hskLevel});
    }
  }
  for (const {word, pinyin, english, isChengyu} of src.overrides) {
    const original = words.get(word);
    check(original, word);
    if (pinyin !== undefined) {
      reading(word, pinyin);
      check(!verified.has(word) || original.pinyin === pinyin, word);
    }
    if (english !== undefined) check(english.trim() && !/[\t\r\n]/.test(english), word);
    if (isChengyu !== undefined) check(typeof isChengyu === 'boolean', word);
    words.set(word, {...original, pinyin: pinyin ?? original.pinyin, english: english ?? original.english,
      isChengyu: isChengyu ?? original.isChengyu});
  }
  return { entries: [...words.values()], policy: { excluded, noComputer, noStart } };
}
