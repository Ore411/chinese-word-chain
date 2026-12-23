// Which words are offered when a player leaves a game: every word of the chain except the starting word, and
// only those that are not already in My Vocabulary. Pure functions; the dialog and the pages do the rest.

import { reviewWords, savableWords, type ResultChainEntry, type ReviewWord } from '@/lib/results';
import type { ChainMode } from '@/lib/gameRules';

export function wordsToOffer(chain: ResultChainEntry[], chainMode: ChainMode, alreadySaved: ReadonlySet<string>): ReviewWord[] {
  return savableWords(reviewWords(chain, chainMode)).filter(w => !alreadySaved.has(w.hanzi));
}

/** The text that says what was done, for example after the player chose words and left */
export function keptText(added: number): string {
  return added === 1 ? '1 word added to My Vocabulary' : `${added} words added to My Vocabulary`;
}
