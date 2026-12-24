// The phonetic engine of the game. One implementation, used by the browser, the computer opponent, the hint and the
// Cloudflare Worker (which bundles src/lib). The parts live in src/lib/phonetics/:
//   spelling  how a dictionary writes ü and tones          display  tone marks for learners
//   syllable  initial · final · tone of one syllable        groups   the three initial groups and the similar finals
// Scoring (points) is in gameRules.ts, the learner hint in continuation.ts. This file keeps the import path stable.
export { normalizeUmlaut } from './phonetics/spelling';
export { toToneMarks } from './phonetics/display';
export { parseSyllable, firstSyllableOf, lastSyllableOf, lastSyllableToken, type Syllable } from './phonetics/syllable';
export { GROUP_NAMES, INITIAL_GROUPS, FINAL_PAIRS, compatible, similarFinal, isNeutralMe, initialGroup, initialKey, syllableGroup, relatedInitials } from './phonetics/groups';
