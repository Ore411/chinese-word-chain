// Writes the compact dictionary the online server loads (tab-separated, one word per line).
import { readFileSync, writeFileSync, mkdirSync } from 'fs';

const words = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
const clean = s => String(s).replace(/[\t\r\n]+/g, ' ');
const lines = words.map(w => [
  w.simplified, clean(w.pinyin), clean(w.english),
  w.firstSyllable.initial, w.firstSyllable.final, w.firstSyllable.tone ?? '',
  w.lastSyllable.initial, w.lastSyllable.final, w.lastSyllable.tone ?? '',
  w.isChengyu ? 1 : '', w.hskLevel ?? '',
].join('\t'));

mkdirSync('party/public', { recursive: true });
writeFileSync('party/public/dictionary.tsv', lines.join('\n'));
console.log(`Wrote ${lines.length} words to party/public/dictionary.tsv`);
