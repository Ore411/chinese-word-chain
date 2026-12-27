import type { WordEntry } from '../gameRules';
import extract from './words.json';

// The small part of the dictionary the Academy needs, so that it opens without the full file (108,000 entries).
// Generated: node --import tsx scripts/build-academy-words.ts. The tests compare every entry with public/dictionary.json.

/** word → [numbered pinyin, English, HSK level or null] */
type Row = [pinyin: string, english: string, hsk: number | null];

const entries = new Map<string, WordEntry>(
  Object.entries(extract as unknown as Record<string, Row>).map(([simplified, [pinyin, english, hskLevel]]) => {
    const chars = [...simplified];
    return [simplified, { simplified, pinyin, english, firstChar: chars[0], lastChar: chars[chars.length - 1], wordLength: chars.length, isChengyu: false, hskLevel }];
  }),
);

export function academyLookup(word: string): WordEntry | undefined {
  return entries.get(word);
}

/** A word of the Academy's own content. It is always there (the tests make sure), so a missing one is a mistake in the content. */
export function academyWord(word: string): WordEntry {
  const entry = entries.get(word);
  if (!entry) throw new Error(`Not in the Academy extract: ${word}. Run scripts/build-academy-words.ts.`);
  return entry;
}

export function academyEntries(): WordEntry[] {
  return [...entries.values()];
}
