// What is copied from the old address to the new one, and how it is put together there. Only the entries the game itself keeps in localStorage, each one
// checked before it is sent and again after it has arrived. Nothing here ever changes the storage it reads from.
import type { SavedWord } from '@/lib/vocabulary';
import type { Srs } from '@/lib/srs';

export const VOCABULARY_KEY = 'myVocabulary';
export const DISPLAY_KEY = 'vocabularyDisplay';
/** Switches kept as '1' or '0' */
export const FLAG_KEYS = ['soundMuted', 'musicMuted', 'pinyinNoticeHidden', 'onboardingDone'] as const;
export const NAME_KEY = 'playerName';
export const CLIENT_ID_KEY = 'mpClientId';

const MAX_WORDS = 50_000;

export interface TransferData {
  words: SavedWord[];
  /** The other entries, exactly as the game stores them */
  settings: Record<string, string>;
}

type Reader = Pick<Storage, 'getItem'>;
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max;
const isDate = (value: unknown): value is string => isText(value, 40) && Number.isFinite(Date.parse(value));
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** A learning state that can be used, with only its known fields; anything else is undefined (the word then counts as due) */
export function cleanSrs(value: unknown): Srs | undefined {
  if (!isObject(value)) return undefined;
  const { due, intervalDays, ease, reps, lapses, lastReviewed } = value;
  if (!isDate(due) || !isCount(intervalDays) || !isCount(ease) || ease === 0 || !isCount(reps) || !isCount(lapses)) return undefined;
  if (lastReviewed !== null && !isDate(lastReviewed)) return undefined;
  return { due, intervalDays, ease, reps, lapses, lastReviewed };
}

function cleanWord(value: unknown): SavedWord | null {
  if (!isObject(value)) return null;
  const { hanzi, pinyin, meaning, savedAt } = value;
  if (!isText(hanzi, 100) || !hanzi.trim() || !isText(pinyin, 500) || !isText(meaning, 10_000) || !isText(savedAt, 40)) return null;
  const srs = cleanSrs(value.srs);
  return { hanzi, pinyin, meaning, savedAt: isDate(savedAt) ? savedAt : new Date(0).toISOString(), ...(srs && { srs }) };
}

/** One of the other entries as the game would write it, or null when it is not something the game writes */
function cleanSetting(key: string, value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if ((FLAG_KEYS as readonly string[]).includes(key)) return value === '1' || value === '0' ? value : null;
  if (key === NAME_KEY) return value.trim().slice(0, 20) || null;
  if (key === CLIENT_ID_KEY) return /^[A-Za-z0-9-]{8,64}$/.test(value) ? value : null;
  if (key === DISPLAY_KEY) {
    try {
      const display: unknown = JSON.parse(value);
      if (isObject(display) && typeof display.showPinyin === 'boolean' && typeof display.showTranslation === 'boolean') {
        return JSON.stringify({ showPinyin: display.showPinyin, showTranslation: display.showTranslation });
      }
    } catch { /* not readable */ }
  }
  return null;
}

const SETTING_KEYS = [DISPLAY_KEY, ...FLAG_KEYS, NAME_KEY, CLIENT_ID_KEY];

function cleanSettings(read: (key: string) => unknown): Record<string, string> {
  const settings: Record<string, string> = {};
  for (const key of SETTING_KEYS) {
    const value = cleanSetting(key, read(key));
    if (value !== null) settings[key] = value;
  }
  return settings;
}

function parseList(raw: string | null): unknown[] | null {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}

/** The game data of this address. `skipped`: words that cannot be read; `unreadable`: the whole vocabulary cannot be read. Null: the storage is blocked. */
export function readTransfer(storage: Reader): { data: TransferData; skipped: number; unreadable: boolean } | null {
  try {
    const list = parseList(storage.getItem(VOCABULARY_KEY));
    const words = (list ?? []).map(cleanWord).filter(word => word !== null).slice(0, MAX_WORDS);
    return { data: { words, settings: cleanSettings(key => storage.getItem(key)) }, skipped: (list?.length ?? 0) - words.length, unreadable: list === null };
  } catch {
    return null;
  }
}

/** Data that came from another window: rebuilt from the known fields only, or null when it is not a transfer at all */
export function checkTransfer(value: unknown): TransferData | null {
  if (!isObject(value) || !Array.isArray(value.words) || value.words.length > MAX_WORDS || !isObject(value.settings)) return null;
  const { settings } = value;
  return { words: value.words.map(cleanWord).filter(word => word !== null), settings: cleanSettings(key => (Object.hasOwn(settings, key) ? settings[key] : null)) };
}

export function isEmptyTransfer(data: TransferData): boolean {
  return data.words.length === 0 && Object.keys(data.settings).length === 0;
}

const reviewedAt = (srs: Srs | undefined) => (srs?.lastReviewed ? Date.parse(srs.lastReviewed) : -Infinity);

/**
 * Two vocabularies in one, by characters. A word both have keeps its text here and takes the learning state that was reviewed last (the one here when both are the same).
 * Entries here that cannot be read are left as they are, at the end.
 */
export function mergeWords(here: readonly unknown[], incoming: readonly SavedWord[]): { words: unknown[]; added: number; updated: number } {
  const readable: { word: SavedWord; entry: unknown }[] = [];
  const unreadable: unknown[] = [];
  for (const entry of here) {
    const word = cleanWord(entry);
    if (word) readable.push({ word, entry }); else unreadable.push(entry);
  }
  const at = new Map<string, number>();
  readable.forEach(({ word }, i) => { if (!at.has(word.hanzi)) at.set(word.hanzi, i); });
  const kept = readable.length;
  const updated = new Set<number>();
  for (const word of incoming) {
    const i = at.get(word.hanzi);
    if (i === undefined) {
      at.set(word.hanzi, readable.length);
      readable.push({ word, entry: word });
      continue;
    }
    const mine = readable[i];
    if (!word.srs || (mine.word.srs && reviewedAt(word.srs) <= reviewedAt(mine.word.srs))) continue;
    if (!mine.word.srs && reviewedAt(word.srs) === -Infinity) continue;   // neither was ever reviewed
    readable[i] = { word: { ...mine.word, srs: word.srs }, entry: { ...(mine.entry as SavedWord), srs: word.srs } };
    if (i < kept) updated.add(i);
  }
  const added = readable.length - kept;
  if (added > 0) readable.sort((a, b) => Date.parse(b.word.savedAt) - Date.parse(a.word.savedAt));   // newest first, as the game keeps them
  return { words: [...readable.map(({ entry }) => entry), ...unreadable], added, updated: updated.size };
}

export interface TransferResult { added: number; updated: number; settings: number }
/** corrupt = the vocabulary here cannot be read, so it is not touched; storage = the browser did not save (full or blocked) */
export type TransferFailure = 'corrupt' | 'storage';

/** Writes the data here: everything or nothing. Settings, name and player ID that exist here stay. */
export function applyTransfer(storage: Store, data: TransferData): { ok: true; result: TransferResult } | { ok: false; reason: TransferFailure } {
  const before: [string, string | null][] = [];
  const write = (key: string, value: string) => {
    before.push([key, storage.getItem(key)]);
    storage.setItem(key, value);
    if (storage.getItem(key) !== value) throw new Error('not saved');
  };
  try {
    const result: TransferResult = { added: 0, updated: 0, settings: 0 };
    if (data.words.length > 0) {
      const here = parseList(storage.getItem(VOCABULARY_KEY));
      if (!here) return { ok: false, reason: 'corrupt' };
      const merged = mergeWords(here, data.words);
      result.added = merged.added;
      result.updated = merged.updated;
      if (merged.added + merged.updated > 0) write(VOCABULARY_KEY, JSON.stringify(merged.words));
    }
    for (const [key, value] of Object.entries(data.settings)) {
      if (storage.getItem(key)) continue;   // it exists here: it stays
      write(key, value);
      result.settings++;
    }
    return { ok: true, result };
  } catch {
    // Back to how it was, the last change first
    for (const [key, value] of before.reverse()) {
      try { if (value === null) storage.removeItem(key); else storage.setItem(key, value); } catch { /* the browser refuses this as well */ }
    }
    return { ok: false, reason: 'storage' };
  }
}
