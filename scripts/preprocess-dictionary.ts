import { MAX_WORD_LENGTH } from '../src/lib/wordLength';
import { resolveDictionary } from './editorial';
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

// Words whose first entry is a proper noun (现代 Hyundai) although CC-CEDICT also has the ordinary word with the very same reading (modern times).
// Each one was reviewed by hand (BUG-06). Only the meaning and the capitals of the pinyin come from the ordinary entry; the place in the file,
// the isChengyu guess and everything else stay as the first entry gives them.
type CedictEntry = { traditional: string; simplified: string; pinyin: string; english: string[] };
const learnerWords = new Set<string>(JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'learner-senses.json'), 'utf8')));
const ordinaryEntries = new Map<string, CedictEntry[]>();
for (const entry of cedict as CedictEntry[]) {
  if (!learnerWords.has(entry.simplified) || entry.pinyin !== entry.pinyin.toLowerCase()) continue;
  ordinaryEntries.set(entry.simplified, [...(ordinaryEntries.get(entry.simplified) ?? []), entry]);
}

/** The ordinary entry of a reviewed word: exactly one, with the same reading as its proper noun. The build stops if the data no longer fits. */
function learnerEntry(simplified: string, pinyin: string): CedictEntry | undefined {
  if (!learnerWords.has(simplified)) return undefined;
  const matches = (ordinaryEntries.get(simplified) ?? []).filter(e => e.pinyin === pinyin.toLowerCase());
  if (pinyin === pinyin.toLowerCase() || matches.length !== 1) throw new Error(`Check the learner sense of ${simplified} (${pinyin})`);
  return matches[0];
}

export function generateBase(skipped: Record<string, number> = {}) {
  const skip = (reason: string) => { skipped[reason] = (skipped[reason] ?? 0) + 1; };
  const base: WordEntry[] = [];
  const seen = new Set<string>();

  for (const entry of cedict as CedictEntry[]) {
    const { simplified, pinyin, english } = entry;

    if (!CHINESE_ONLY.test(simplified)) { skip('characters'); continue; }

    const wordLength = [...simplified].length;
    if (wordLength > MAX_WORD_LENGTH) { skip('length'); continue; }
    const single = singles.get(simplified);
    if (wordLength === 1 && single?.[0] !== pinyin) { skip('single'); continue; }
    const wanted = WANTED_READINGS.get(simplified);
    if (wanted !== undefined && pinyin !== wanted) { skip('reading'); continue; }

    // Skip duplicates (keep the first usable entry). A word is only marked as seen once it has passed the syllable check:
    // an earlier entry with the wrong number of syllables must not hide a later, correct one (中意, 中欧).
    if (seen.has(simplified)) { skip('duplicates'); continue; }

    const syllables = pinyin.trim().split(/\s+/);
    if (syllables.length !== wordLength) { skip('alignment'); continue; }
    seen.add(simplified);

    const englishFull = single?.[1] ?? (Array.isArray(english) ? english.join('; ') : String(english));
    const learner = learnerEntry(simplified, pinyin);
    const shown = learner ? learner.english.join('; ') : englishFull;
    const englishStr = shown.length > 100 ? shown.slice(0, 97) + '…' : shown;
    const isChengyu = wordLength === 4 &&
      englishFull.toLowerCase().split(/[/;,]/).some(d => /\bidiom\b|\bchengyu\b|\bset phrase\b/i.test(d));

    base.push({
      simplified,
      pinyin: learner?.pinyin ?? pinyin,
      english: englishStr,
      firstChar: simplified[0],
      lastChar: simplified[wordLength - 1],
      wordLength,
      isChengyu,
      hskLevel: HSK_VOCAB[simplified] ?? null,
    });
  }

  for (const [word, reading] of WANTED_READINGS) {
    if (!base.some(r => r.simplified === word && r.pinyin === reading)) throw new Error(`CC-CEDICT has no entry ${word} with the reading ${reading}`);
  }
  for (const word of learnerWords) {
    if (!seen.has(word)) throw new Error(`CC-CEDICT has no usable entry for ${word}`);
  }
  for (const word of singles.keys()) {
    if (word.length !== 1 || !seen.has(word)) throw new Error(`Check single word and reading: ${word}`);
  }
  return base;
}

if (process.argv[1]?.endsWith('preprocess-dictionary.ts')) {
  const {entries, policy} = resolveDictionary(generateBase());
  const out = join(process.cwd(), 'public');
  writeFileSync(join(out, 'dictionary.json'), JSON.stringify(entries));
  writeFileSync(join(out, 'lexicon-policy.json'), JSON.stringify(policy) + '\n');
  console.log(`Wrote ${entries.length} entries to public/dictionary.json`);
}
