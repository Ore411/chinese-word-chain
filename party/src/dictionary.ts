import type { WordEntry } from '../../src/lib/gameRules';

/** Parses the format written by scripts/build-server-dictionary.mjs (the syllable columns are legacy and ignored). */
export function parseDictionary(tsv: string): Map<string, WordEntry> {
  const words = new Map<string, WordEntry>();
  for (const line of tsv.split('\n')) {
    const [simplified, pinyin, english, , , , , , , chengyu, hsk] = line.split('\t');
    words.set(simplified, {
      simplified,
      pinyin,
      english,
      firstChar: simplified[0],
      lastChar: simplified[simplified.length - 1],
      wordLength: [...simplified].length,
      isChengyu: chengyu === '1',
      hskLevel: hsk ? Number(hsk) : null,
    });
  }
  return words;
}
