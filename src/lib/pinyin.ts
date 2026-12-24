// The phonetic engine of the game. One implementation, used by the browser, the computer opponent, the hint and the
// Cloudflare Worker (which bundles src/lib). The parts live in src/lib/phonetics/:
//   spelling  how a dictionary writes ü and tones          display  tone marks for learners
//   syllable  initial · final · tone of one syllable        groups   which initials are related
// Scoring (points) is in gameRules.ts, the learner hint in continuation.ts. This file keeps the import path stable.
export { normalizeUmlaut } from './phonetics/spelling';
export { toToneMarks } from './phonetics/display';
export { parseSyllable, firstSyllableOf, lastSyllableOf, type Syllable } from './phonetics/syllable';
export { INITIAL_GROUPS, initialGroup, initialKey, syllableGroup, relatedInitials } from './phonetics/groups';
