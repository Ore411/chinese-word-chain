import type { WordEntry } from '../src/lib/gameRules';

// No network at build time. Only exact, editorially verified game readings enter the shared bundle.
export function verifiedWords(data: unknown, words: readonly WordEntry[]): string[] {
  if (!data || typeof data !== 'object' || !('version' in data) || data.version !== '1.0.0' ||
      !('entries' in data) || !Array.isArray(data.entries)) return [];
  const playable = new Map(words.map(w => [w.simplified, w.pinyin]));
  const seen = new Set<string>();
  const result = new Set<string>();
  for (const row of data.entries) {
    const key = row?.hanzi;
    if (typeof key !== 'string') continue;
    if (seen.has(key)) {
      result.delete(key); // conflicting or duplicate editorial records need review
      continue;
    }
    seen.add(key);
    if (row.type === 'chengyu' && row.verificationStatus === 'verified' &&
        Array.isArray(row.sources) && row.sources.includes('CC-CEDICT') &&
        typeof row.traditional === 'string' && /^\p{Unified_Ideograph}+$/u.test(row.traditional) &&
        typeof row.pinyin === 'string' && playable.get(key) === row.pinyin &&
        [...key].length >= 3) result.add(key);
  }
  return [...result].sort();
}
