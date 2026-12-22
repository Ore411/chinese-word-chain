// Writes public/hsk-levels.json: the HSK level of every dictionary word that has one ({"网球": 5, …}).
// It is derived from public/dictionary.json with the same "last entry wins" rule as lookupWord(), so there is
// only one HSK classification in the project. tests/vocabulary-view.test.ts checks that the two files agree.
// Run it again whenever the dictionary changes:  node scripts/build-hsk-levels.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dictionary = JSON.parse(readFileSync(new URL('../public/dictionary.json', import.meta.url), 'utf8'));
const byWord = new Map(dictionary.map(entry => [entry.simplified, entry]));
const levels = {};
for (const [word, entry] of byWord) if (entry.hskLevel) levels[word] = entry.hskLevel;
writeFileSync(new URL('../public/hsk-levels.json', import.meta.url), JSON.stringify(levels));
console.log(`${Object.keys(levels).length} words with an HSK level`);
