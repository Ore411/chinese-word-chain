import { type WordEntry, isPlayableWord } from './gameRules';
import { coreRank } from './coreVocabulary';

// Exact whole-word input, independent of the current tile, turn, and score.
// No prefix completion or answer filtering. Preserve all readings with the same spelling.
export function spelling(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/u\u0308|u:/g, 'v')
    .replace(/[\u0300-\u036f1-5'’\s-]/g, '');
}

let indexed: readonly WordEntry[] | undefined;
let buckets = new Map<string, WordEntry[]>();
export function conversions(text: string, words: readonly WordEntry[]): WordEntry[] {
  if (words !== indexed) {
    buckets = new Map();
    for (const word of words) {
      const key = spelling(word.pinyin);
      const entries = buckets.get(key);
      if (entries) entries.push(word);
      else buckets.set(key, [word]);
    }
    indexed = words;
  }
  return (buckets.get(spelling(text)) ?? [])
    .filter(word => isPlayableWord(word.simplified))
    .sort((a,b) => (a.hskLevel ?? 99) - (b.hskLevel ?? 99) ||
      (coreRank(a.simplified) ?? Number.MAX_SAFE_INTEGER) - (coreRank(b.simplified) ?? Number.MAX_SAFE_INTEGER));
}
