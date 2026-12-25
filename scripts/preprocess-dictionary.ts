import cedict from 'cedict-json';
import { writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

interface WordEntry {
  simplified: string;
  pinyin: string;
  english: string;
  firstChar: string;
  lastChar: string;
  wordLength: number;
  isChengyu: boolean;
  hskLevel: number | null;
}

const CHINESE_ONLY = /^[一-鿿]+$/;

const hskVocabPath = join(process.cwd(), 'scripts', 'hsk-vocab.json');
const HSK_VOCAB: Record<string, number> = JSON.parse(readFileSync(hskVocabPath, 'utf-8'));

// One standalone reading and a short learner gloss per character. Require
// an exact CC-CEDICT reading, avoiding surnames and unrelated senses.
const singles = new Map<string, [string, string]>(Object.entries(
  JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'single-words.json'), 'utf8'))
));

// Words whose first CC-CEDICT entry is a proper noun (a place name, a surname) while the ordinary word comes later. The wanted reading is chosen
// explicitly and must exist: the entry with another reading is skipped, and the build stops if the wanted one is missing (BUG-06).
const WANTED_READINGS = new Map<string, string>([
  ['成功', 'cheng2 gong1'],   // to succeed; success; successful; fruitful, not the town Cheng2 gong1 in Taitung
]);
const results: WordEntry[] = [];
const seen = new Set<string>();

for (const entry of cedict as { traditional: string; simplified: string; pinyin: string; english: string[] }[]) {
  const { simplified, pinyin, english } = entry;

  if (!CHINESE_ONLY.test(simplified)) continue;

  const wordLength = [...simplified].length;
  if (wordLength > 6) continue;
  const single = singles.get(simplified);
  if (wordLength === 1 && single?.[0] !== pinyin) continue;
  const wanted = WANTED_READINGS.get(simplified);
  if (wanted !== undefined && pinyin !== wanted) continue;

  // Skip duplicates (keep the first usable entry). A word is only marked as seen once it has passed the syllable check:
  // an earlier entry with the wrong number of syllables must not hide a later, correct one (中意, 中欧).
  if (seen.has(simplified)) continue;

  const syllables = pinyin.trim().split(/\s+/);
  if (syllables.length !== wordLength) continue;
  seen.add(simplified);

  const englishFull = single?.[1] ?? (Array.isArray(english) ? english.join('; ') : String(english));
  const englishStr = englishFull.length > 100 ? englishFull.slice(0, 97) + '…' : englishFull;
  const isChengyu = wordLength === 4 &&
    englishFull.toLowerCase().split(/[/;,]/).some(d => /\bidiom\b|\bchengyu\b|\bset phrase\b/i.test(d));

  results.push({
    simplified,
    pinyin,
    english: englishStr,
    firstChar: simplified[0],
    lastChar: simplified[wordLength - 1],
    wordLength,
    isChengyu,
    hskLevel: HSK_VOCAB[simplified] ?? null,
  });
}

for (const [word, reading] of WANTED_READINGS) {
  if (!results.some(r => r.simplified === word && r.pinyin === reading)) throw new Error(`CC-CEDICT has no entry ${word} with the reading ${reading}`);
}
for (const word of singles.keys()) {
  if (word.length !== 1 || !seen.has(word)) throw new Error(`Check single word and reading: ${word}`);
}

const outPath = join(process.cwd(), 'public', 'dictionary.json');
writeFileSync(outPath, JSON.stringify(results));

console.log(`Wrote ${results.length} entries to ${outPath}`);
console.log(`Chengyu: ${results.filter(e => e.isChengyu).length}`);
console.log(`By length: ${[1,2,3,4,5,6].map(n => `${n}-char: ${results.filter(e => e.wordLength === n).length}`).join(', ')}`);
console.log(`HSK coverage: ${[1,2,3,4,5,6].map(l => `L${l}: ${results.filter(e => e.hskLevel === l).length}`).join(', ')}, untagged: ${results.filter(e => e.hskLevel === null).length}`);
