// Writes src/lib/academy/words.json: the entries of public/dictionary.json that the Academy needs (its own examples, and for the guided match every
// everyday word that can follow a lesson's start word). Run it after changing the Academy's content or the dictionary:
//   node --import tsx scripts/build-academy-words.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { formatDefinition } from '../src/lib/definition';
import { findValidMoves, type WordEntry } from '../src/lib/gameRules';
import { LESSONS } from '../src/lib/academy/guidedMatch';
import { academyWordList } from '../src/lib/academy/wordList';

/** Everyday words only: HSK 1 to 3 */
export const EXTRACT_HSK_MAX = 3;

export function academyExtract(dictionary: readonly WordEntry[]): Record<string, [string, string, number | null]> {
  const byWord = new Map(dictionary.map(e => [e.simplified, e]));
  const everyday = dictionary.filter(e => e.hskLevel !== null && e.hskLevel <= EXTRACT_HSK_MAX);
  const words = new Set(academyWordList());
  for (const lesson of LESSONS) {
    const start = byWord.get(lesson.start);
    if (!start) throw new Error(`Not in the dictionary: ${lesson.start}`);
    for (const next of findValidMoves(start, everyday, new Set([lesson.start]))) words.add(next.simplified);
  }
  // Words that are not in the dictionary (很好, 林 …) are examples of refusals: they stay out here too
  const rows = [...words].sort().flatMap(w => {
    const e = byWord.get(w);
    return e ? [[w, [e.pinyin, formatDefinition(e.english, 2), e.hskLevel]] as const] : [];
  });
  return Object.fromEntries(rows) as unknown as Record<string, [string, string, number | null]>;
}

if (process.argv[1]?.endsWith('build-academy-words.ts')) {
  const extract = academyExtract(JSON.parse(readFileSync('public/dictionary.json', 'utf-8')) as WordEntry[]);
  const lines = Object.entries(extract).map(([word, row]) => `${JSON.stringify(word)}:${JSON.stringify(row)}`);
  writeFileSync('src/lib/academy/words.json', `{\n${lines.join(',\n')}\n}\n`);
  console.log(`${lines.length} words`);
}
