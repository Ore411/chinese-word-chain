import type { WordEntry } from '../src/lib/gameRules';

/**
 * The data versions this build understands. Any other version (or none) is not guessed at: it yields no verified words, so the game only keeps the length bonuses.
 *   1.0.0  every record names CC-CEDICT as a source.
 *   1.1.0  the same, and every record also names at least one external https:// source next to CC-CEDICT.
 *   1.2.0  exactly the rules of 1.1.0.
 */
export const SUPPORTED_LEXICON_VERSIONS: readonly string[] = ['1.0.0', '1.1.0', '1.2.0'];
const EXTERNAL_SOURCE_VERSIONS: readonly string[] = ['1.1.0', '1.2.0'];

/** An absolute https URL with a host; anything else (http, relative, other schemes, plain text) is not an external source. */
export function isHttpsSource(source: unknown): boolean {
  if (typeof source !== 'string' || /\s/.test(source) || !/^https:\/\/[^/?#@]+/.test(source)) return false;   // a host right after the two slashes (no https:///a)
  try {
    const url = new URL(source);
    return url.protocol === 'https:' && url.hostname.length > 0;
  } catch {
    return false;
  }
}

// No network at build time. Only exact, editorially verified game readings enter the shared bundle.
// Nothing here depends on the order of the records or of the dictionary: a hanzi that is written more than once is dropped completely,
// and a word counts only when the dictionary has it exactly once with exactly the reading of the record.
// (A word of three or more characters can never be one of the blocked words, so the playability check of the game, `isPlayableWord`, is not repeated here;
// tests/chengyu-lexicon.test.ts checks it for every published word.)
export function verifiedWords(data: unknown, words: readonly WordEntry[]): string[] {
  if (!data || typeof data !== 'object' || !('version' in data) || typeof data.version !== 'string' ||
      !SUPPORTED_LEXICON_VERSIONS.includes(data.version) ||
      !('entries' in data) || !Array.isArray(data.entries)) return [];
  const needsExternal = EXTERNAL_SOURCE_VERSIONS.includes(data.version);

  // How often each hanzi is written in the data: a duplicate (identical or conflicting) needs review and is never published
  const written = new Map<string, number>();
  for (const row of data.entries) {
    const key = row?.hanzi;
    if (typeof key === 'string') written.set(key, (written.get(key) ?? 0) + 1);
  }

  // The readings the dictionary has for each word; playable only if there is exactly one
  const readings = new Map<string, Set<string>>();
  for (const w of words) {
    const set = readings.get(w.simplified) ?? new Set<string>();
    set.add(w.pinyin);
    readings.set(w.simplified, set);
  }

  const result = new Set<string>();
  for (const row of data.entries) {
    const key = row?.hanzi;
    if (typeof key !== 'string' || written.get(key) !== 1) continue;
    const reading = readings.get(key);
    const sources: unknown = row.sources;
    if (row.type === 'chengyu' && row.verificationStatus === 'verified' &&
        Array.isArray(sources) && sources.includes('CC-CEDICT') &&
        (!needsExternal || sources.some(isHttpsSource)) &&
        typeof row.traditional === 'string' && /^\p{Unified_Ideograph}+$/u.test(row.traditional) &&
        typeof row.pinyin === 'string' && reading?.size === 1 && reading.has(row.pinyin) &&
        /^\p{Unified_Ideograph}+$/u.test(key) && [...key].length >= 3 &&
        row.pinyin.trim().split(/\s+/).length === [...key].length) result.add(key);
  }
  return [...result].sort();
}
