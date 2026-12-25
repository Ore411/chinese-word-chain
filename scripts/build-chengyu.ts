import { readFileSync, writeFileSync } from 'node:fs';
import { verifiedWords } from './verified-words';

const dictionary = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
let data: unknown;
try {
  data = JSON.parse(readFileSync('data/chengyu-lexicon.json', 'utf8'));
} catch (error) {
  console.warn('Chengyu lexicon unavailable', error);
}
const verified = verifiedWords(data, dictionary);
if (!verified.length) console.warn('No verified Chengyu. Only word length bonuses are enabled.');
writeFileSync('src/lib/chengyu-index.json', JSON.stringify(verified) + '\n');
console.log('Verified playable Chengyu', verified.length);
