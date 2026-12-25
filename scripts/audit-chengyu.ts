// Rebuild the editorial queue from the installed snapshot, never from a live service.
import { readFileSync, writeFileSync } from 'node:fs';
import cedict from 'cedict-json';
import { isPlayableWord, type WordEntry } from '../src/lib/gameRules';
import { verifiedWords } from './verified-words';

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
const lexicon = JSON.parse(readFileSync('data/chengyu-lexicon.json', 'utf8'));
const verified = new Set(verifiedWords(lexicon, words));
const rejected = new Set(['固定词组', '外来成语', '成语接龙', '习惯用法', '习惯用语']);
const candidates = new Set(words.filter(w => w.isChengyu).map(w => w.simplified));
const pending = [...candidates].filter(k => !verified.has(k) && !rejected.has(k)).sort();
const readings = new Set(cedict.map(e => [e.simplified, e.traditional, e.pinyin].join('|')));
for (const row of lexicon.entries) {
  if (!verified.has(row.hanzi) || !isPlayableWord(row.hanzi) || rejected.has(row.hanzi) ||
      !readings.has([row.hanzi, row.traditional, row.pinyin].join('|'))) {
    throw new Error('Incompatible entry ' + row.hanzi);
  }
}
const long = cedict.filter(e => /^[一-鿿]{7,}$/.test(e.simplified));
const aligned = long.filter(e => e.pinyin.trim().split(/\s+/).length === e.simplified.length);
const stats = {
  dictionary: words.length, candidates: candidates.size, rejected: rejected.size,
  verified: verified.size, verifiedCandidates: [...verified].filter(k => candidates.has(k)).length,
  pending: pending.length, overSixCodePoints: cedict.filter(e => [...e.simplified].length > 6).length,
  overSixHan: cedict.filter(e => [...e.simplified].filter(ch => /\p{Unified_Ideograph}/u.test(ch)).length > 6).length,
  overSixGameAlphabet: long.length, uniqueLong: new Set(long.map(e => e.simplified)).size,
  uniqueAlignedLong: new Set(aligned.map(e => e.simplified)).size,
};
console.log(stats);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({
  attribution: lexicon.attribution, license: lexicon.license, version: lexicon.version,
  stats, rejected: [...rejected], unreviewed: pending,
}, null, 2) + '\n', { flag: 'wx' });
