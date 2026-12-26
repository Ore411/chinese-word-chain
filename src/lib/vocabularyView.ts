// Pure helpers behind the My Vocabulary screen: searching, filtering, sorting, the count text and the display
// preferences. No React and no storage access except the tiny display-preference key, so it is all unit-tested.
// The saved words themselves (src/lib/vocabulary.ts) are never changed by anything in here.

import { definitionSenses } from './definition';
import { normalizeUmlaut } from './phonetics/spelling';

export interface ViewWord {
  hanzi: string;
  /** Pinyin with tone marks, as saved */
  pinyin: string;
  meaning: string;
  savedAt?: string;
}

/** Removes tone marks, tone numbers, spaces and apostrophes: "wǎng qiú", "wang3 qiu2" and "wangqiu" become the same text. */
export function normalizePinyin(text: string): string {
  return normalizeUmlaut(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ü/g, 'u')
    .replace(/v/g, 'u')
    .replace(/[0-5\s'’-]/g, '');
}

const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;

/**
 * Does a saved word match what the player typed? Characters match the characters, letters match the pinyin
 * (with or without tone marks, with or without spaces) and the translation. An empty query matches everything.
 */
export function matchesQuery(word: ViewWord, query: string): boolean {
  const q = query.trim();
  if (q === '') return true;
  if (CJK.test(q)) return word.hanzi.includes(q.replace(/\s+/g, ''));
  const lower = q.toLowerCase();
  if (word.meaning.toLowerCase().includes(lower)) return true;
  const pinyin = normalizePinyin(q);
  return pinyin !== '' && normalizePinyin(word.pinyin).includes(pinyin);
}

export type HskFilter = 'all' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 'other';
export type SortKey = 'recent' | 'pinyin' | 'hsk';

export const HSK_FILTERS: { value: HskFilter; label: string }[] = [
  { value: 'all', label: 'All words' },
  { value: 1, label: 'HSK 1' }, { value: 2, label: 'HSK 2' }, { value: 3, label: 'HSK 3' },
  { value: 4, label: 'HSK 4' }, { value: 5, label: 'HSK 5' }, { value: 6, label: 'HSK 6' },
  { value: 7, label: 'HSK 7–9' },
  { value: 'other', label: 'Other' },
];

export const SORT_KEYS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'pinyin', label: 'Pinyin A to Z' },
  { value: 'hsk', label: 'HSK level' },
];

/** The HSK level of a word, or null when the word has none (looked up in the project's one HSK list). */
export type HskLookup = (hanzi: string) => number | null;

export function filterWords<T extends ViewWord>(words: T[], query: string, hsk: HskFilter, hskOf: HskLookup): T[] {
  return words.filter(w => {
    if (!matchesQuery(w, query)) return false;
    if (hsk === 'all') return true;
    const level = hskOf(w.hanzi);
    return hsk === 'other' ? level === null : level === hsk;
  });
}

/** Sorts a copy. "recent" keeps the order of the list (the store keeps the newest first); ties are broken by the characters. */
export function sortWords<T extends ViewWord>(words: T[], key: SortKey, hskOf: HskLookup): T[] {
  const copy = [...words];
  const byPinyin = (a: T, b: T) => normalizePinyin(a.pinyin).localeCompare(normalizePinyin(b.pinyin), 'en') || a.hanzi.localeCompare(b.hanzi, 'zh');
  if (key === 'pinyin') return copy.sort(byPinyin);
  if (key === 'hsk') {
    const rank = (w: T) => hskOf(w.hanzi) ?? 99;
    return copy.sort((a, b) => rank(a) - rank(b) || byPinyin(a, b));
  }
  return copy;
}

/** "128 words", or "12 of 128 words" while a search or filter is active */
export function countText(total: number, shown: number): string {
  const words = (n: number) => `${n} ${n === 1 ? 'word' : 'words'}`;
  return shown === total ? words(total) : `${shown} of ${words(total)}`;
}

// ── display preferences ──────────────────────────────────────────────────────

export interface DisplayPrefs { showPinyin: boolean; showTranslation: boolean }
export const DEFAULT_DISPLAY: DisplayPrefs = { showPinyin: true, showTranslation: true };
export const DISPLAY_KEY = 'vocabularyDisplay';

/** Reads stored preferences; anything unreadable falls back to "show everything". */
export function parseDisplayPrefs(raw: string | null): DisplayPrefs {
  if (!raw) return DEFAULT_DISPLAY;
  try {
    const data = JSON.parse(raw) as Partial<DisplayPrefs>;
    return {
      showPinyin: typeof data.showPinyin === 'boolean' ? data.showPinyin : true,
      showTranslation: typeof data.showTranslation === 'boolean' ? data.showTranslation : true,
    };
  } catch {
    return DEFAULT_DISPLAY;
  }
}

/** How the characters are set in a row: longer words get a smaller size and, from four characters, their own line */
export function hanziLayout(hanzi: string): { size: 'xl' | 'lg' | 'md' | 'sm'; stacked: boolean } {
  const n = [...hanzi].length;
  if (n <= 2) return { size: 'xl', stacked: false };
  if (n === 3) return { size: 'lg', stacked: false };
  if (n === 4) return { size: 'md', stacked: true };
  return { size: 'sm', stacked: true };
}

/** The separate meanings of a dictionary translation ("to serve; to pitch" gives two) */
export function meaningsOf(meaning: string): string[] {
  return definitionSenses(meaning);
}
