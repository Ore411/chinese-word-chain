import ranks from '../../public/core-ranks.json';
import type { WordEntry } from './gameRules';

export function coreRank(word: string): number | null {
  return Object.hasOwn(ranks, word) ? (ranks as Record<string,number>)[word] : null;
}

export function withinFrequency(word: string, limit: number): boolean {
  return !limit || (coreRank(word) ?? Infinity) <= limit;
}

// Weight core words twice, after all existing eligibility and difficulty constraints.
// The remaining vocabulary always retains a chance. No materialized duplicate list.
export function weightedChoice(pool: WordEntry[], random: () => number) {
  const core = pool.filter(w => coreRank(w.simplified) !== null);
  const size = pool.length + core.length;
  const index = Math.min(size - 1, Math.floor(random() * size));
  return pool[index] ?? core[index - pool.length];
}
