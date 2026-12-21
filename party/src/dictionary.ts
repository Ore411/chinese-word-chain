import type { WordEntry } from '../../src/lib/gameRules';

/** Parses the format written by scripts/build-server-dictionary.mjs. */
export function parseDictionary(tsv: string): Map<string, WordEntry> {
  const words = new Map<string, WordEntry>();
  for (const line of tsv.split('\n')) {
    const [simplified, pinyin, english, fi, ff, ft, li, lf, lt, chengyu, hsk] = line.split('\t');
    words.set(simplified, {
      simplified,
      pinyin,
      english,
      firstChar: simplified[0],
      lastChar: simplified[simplified.length - 1],
      firstSyllable: { initial: fi, final: ff, tone: ft ? Number(ft) : null },
      lastSyllable: { initial: li, final: lf, tone: lt ? Number(lt) : null },
      wordLength: [...simplified].length,
      isChengyu: chengyu === '1',
      hskLevel: hsk ? Number(hsk) : null,
    });
  }
  return words;
}
