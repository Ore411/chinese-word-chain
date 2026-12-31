// Only the small generated policy enters the browser and Worker bundles.
import { tooLong } from './wordLength';
import policy from '../../public/lexicon-policy.json';
import { SINGLE_WORDS } from './singleWords';
import type { WordEntry } from './gameRules';

export const LEXICON_VERSION = '1.5.0';
const excluded = new Set<string>(policy.excluded);
const noStart = new Set<string>(policy.noStart);
const noComputer = new Set<string>(policy.noComputer);
export const isExcluded = (word: string) => excluded.has(word);
export const canStart = (word: string) => !noStart.has(word);
export const computerSuitable = (word: string) => !noComputer.has(word);

export type LookupReason = 'multiple-words' | 'not-found' | 'too-long' | 'invalid-characters' | 'single-not-allowed';
export function lookupSubmission(word: string, lookup: (word: string) => WordEntry | undefined):
  { entry: WordEntry; reason?: never } | { entry?: never; reason: LookupReason } {
  if (typeof word !== 'string' || !/^\p{Script=Han}+$/u.test(word)) return { reason: 'invalid-characters' };
  if (tooLong(word)) return { reason: 'too-long' };
  if (isExcluded(word)) return { reason: 'multiple-words' };
  if (word.length === 1 && !SINGLE_WORDS.has(word)) return { reason: 'single-not-allowed' };
  const entry = lookup(word);
  return entry ? { entry } : { reason: 'not-found' };
}
