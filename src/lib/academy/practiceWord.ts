import { evaluateMove, type WordEntry } from '../gameRules';
import { coreRank } from '../coreVocabulary';
import { computerSuitable } from '../lexicon';

// The learner asks for one example. Prefer a familiar link with a visible match.
// Check against the real engine, including every word already used in this game.
export function practiceWord(current: WordEntry, words: readonly WordEntry[], used: Set<string>) {
  const easy = words.filter(w => w.hskLevel && w.hskLevel <= 4 && computerSuitable(w.simplified));
  const rank = (w:WordEntry) => (w.hskLevel ?? 9) * 10 + (w.firstChar === current.lastChar ? 0 : 4)
    + (w.wordLength === 2 ? 0 : 2);
  easy.sort((a,b) => rank(a)-rank(b) || (coreRank(a.simplified) ?? Number.MAX_SAFE_INTEGER)-(coreRank(b.simplified) ?? Number.MAX_SAFE_INTEGER));
  const canPlay = (w: WordEntry) => evaluateMove(current,w,used).valid;
  return easy.find(canPlay) ?? words.find(w => computerSuitable(w.simplified) && canPlay(w));
}
