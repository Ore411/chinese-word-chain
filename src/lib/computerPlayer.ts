import { suggestPractice, type Practice } from './practiceVocabulary';
import { weightedChoice } from './coreVocabulary';
import { computerSuitable } from './lexicon';
import type { WordEntry } from './gameRules';
import { findValidMoves } from './gameRules';

export function pickComputerMove(
  prev: WordEntry,
  dictionary: WordEntry[],
  usedWords: Set<string>,
  maxHskLevel?: number | null,
  practice?: Practice,
): WordEntry | null {
  let pool = findValidMoves(prev, dictionary, usedWords).filter(w => computerSuitable(w.simplified));
  if (pool.length === 0) return null;

  if (practice) {
    const suggestion = suggestPractice(dictionary,pool,usedWords,practice,false);
    if (suggestion) return suggestion;
  }
  if (maxHskLevel != null) {
    const filtered = pool.filter(w => w.hskLevel !== null && w.hskLevel <= maxHskLevel);
    // Fall back to full pool if no HSK-tagged moves are available
    if (filtered.length > 0) pool = filtered;
  }

  return weightedChoice(pool, Math.random);
}
