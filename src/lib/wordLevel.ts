// The learning level of a word (LANG-13: Beginner, Intermediate, Advanced), known at once and the same in the browser and in the Worker (GAME-22).
//
// The levels themselves live in public/difficulty/v1 (119,423 spellings, 1.7 MB), which is too much to load before a move can be scored. So
// scripts/build-word-levels.ts packs only the group of every spelling into 2 bits (word-levels.json, about 50 kB): the value of a word is the XOR of
// the three slots its hash points to. That is exact for every spelling of the lexicon. The words themselves are not stored, so a text that is not in
// the lexicon gets an arbitrary level: only ask for dictionary words. tests/word-level.test.ts compares every spelling with the source files.
import table from './word-levels.json';
import { groups, type DifficultyGroup } from './difficulty';

export interface LevelTable { seed: number; size: number; data: string }

/** The three slots of a word, one in each third of the table. The build script and the lookup share it. */
export function levelSlots(word: string, seed: number, size: number): [number, number, number] {
  let a = (0x811c9dc5 ^ seed) >>> 0;
  let b = (0x9e3779b9 + seed) >>> 0;
  for (let i = 0; i < word.length; i++) {
    const c = word.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x85ebca6b);
    b ^= b >>> 13;
  }
  a ^= a >>> 15;
  const mixed = Math.imul(a ^ (b >>> 7), 0xc2b2ae35) ^ b;
  return [(a >>> 0) % size, size + (b >>> 0) % size, 2 * size + ((mixed ^ (mixed >>> 16)) >>> 0) % size];
}

let slots: Uint8Array | null = null;

export function wordLevel(hanzi: string): DifficultyGroup {
  slots ??= Uint8Array.from(atob(table.data), c => c.charCodeAt(0));
  let value = 0;
  for (const slot of levelSlots(hanzi, table.seed, table.size)) value ^= slots[slot >> 2] >> ((slot & 3) * 2);
  return groups[value & 3] ?? 'beginner';
}
