import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyTransfer, checkTransfer, CLIENT_ID_KEY, DISPLAY_KEY, FLAG_KEYS, isEmptyTransfer, mergeWords, NAME_KEY, readTransfer, VOCABULARY_KEY, type TransferData } from '../src/lib/transfer/data';
import { PLAYED_BEFORE_KEYS } from '../src/lib/academy/newcomer';
import type { SavedWord } from '../src/lib/vocabulary';

// The data that moves from the old address to the new one: what is read, what is accepted, how two vocabularies become one, and what happens when saving fails.

const ID = '3f0c9a52-7d0e-4c0b-9a55-0123456789ab';
const word = (hanzi: string, savedAt = '2026-12-01T10:00:00.000Z', lastReviewed?: string | null, reps = 1): SavedWord => ({
  hanzi, pinyin: 'x', meaning: `meaning of ${hanzi}`, savedAt,
  ...(lastReviewed !== undefined && { srs: { due: '2026-12-20T10:00:00.000Z', intervalDays: 3, ease: 2.5, reps, lapses: 0, lastReviewed } }),
});

/** A localStorage with a size limit; it counts every change */
function store(entries: Record<string, string> = {}, limit = Infinity) {
  const map = new Map(Object.entries(entries));
  let writes = 0;
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem(key: string, value: string) {
      const size = [...map].reduce((n, [k, v]) => n + (k === key ? 0 : v.length), value.length);
      if (size > limit) throw new DOMException('full', 'QuotaExceededError');
      writes++; map.set(key, value);
    },
    removeItem(key: string) { writes++; map.delete(key); },
    all: () => Object.fromEntries(map), writes: () => writes,
  };
}
const FULL = {
  [VOCABULARY_KEY]: JSON.stringify([word('朋友', undefined, '2026-12-10T10:00:00.000Z'), word('国家')]),
  [DISPLAY_KEY]: '{"showPinyin":false,"showTranslation":true}', soundMuted: '1', musicMuted: '0', pinyinNoticeHidden: '1', onboardingDone: '1', [NAME_KEY]: '小林', [CLIENT_ID_KEY]: ID,
};

test('every entry the game keeps is known here, nothing else is read, and reading changes nothing', () => {
  const known = new Set([VOCABULARY_KEY, DISPLAY_KEY, ...FLAG_KEYS, NAME_KEY, CLIENT_ID_KEY]);
  for (const key of PLAYED_BEFORE_KEYS) assert.ok(known.has(key), key);
  const old = store({ ...FULL, someoneElse: 'secret' });
  const read = readTransfer(old)!;
  assert.equal(read.data.words.length, 2);
  assert.deepEqual(Object.keys(read.data.settings).sort(), [...known].filter(k => k !== VOCABULARY_KEY).sort());
  assert.doesNotMatch(JSON.stringify(read), /secret/);
  assert.equal(old.writes(), 0);
});

test('a complete move into an empty browser gives exactly the same data, twice in a row changes nothing more', () => {
  const data = checkTransfer(structuredClone(readTransfer(store(FULL))!.data))!;
  const fresh = store();
  assert.deepEqual(applyTransfer(fresh, data), { ok: true, result: { added: 2, updated: 0, settings: 7 } });
  assert.deepEqual(readTransfer(fresh)!.data, data);
  const writes = fresh.writes();
  assert.deepEqual(applyTransfer(fresh, data), { ok: true, result: { added: 0, updated: 0, settings: 0 } });
  assert.equal(fresh.writes(), writes);
});

test('conflicts: the player ID, the name and every setting that exist at the new address stay', () => {
  const here = store({ [CLIENT_ID_KEY]: 'the-id-that-is-here', [NAME_KEY]: 'Horst', soundMuted: '0', [DISPLAY_KEY]: 'damaged' });
  const outcome = applyTransfer(here, readTransfer(store(FULL))!.data);
  assert.ok(outcome.ok);
  const all = here.all();
  assert.deepEqual([all[CLIENT_ID_KEY], all[NAME_KEY], all.soundMuted, all[DISPLAY_KEY]], ['the-id-that-is-here', 'Horst', '0', 'damaged']);
  assert.deepEqual([all.musicMuted, all.pinyinNoticeHidden], ['0', '1'], 'what was missing is filled in');
});

test('one word at both addresses: the learning state reviewed last wins, in both directions; the text here stays', () => {
  const early = '2026-12-05T10:00:00.000Z', late = '2026-12-25T10:00:00.000Z';
  const merge = (mine: SavedWord, theirs: SavedWord) => mergeWords([mine], [theirs]);
  const newer = merge({ ...word('朋友', undefined, early, 1), meaning: 'mine' }, word('朋友', undefined, late, 6));
  assert.deepEqual([newer.added, newer.updated], [0, 1]);
  const got = newer.words[0] as SavedWord;
  assert.deepEqual([got.srs?.reps, got.meaning], [6, 'mine']);
  for (const [mine, theirs] of [[late, early], [late, late], [early, null], [null, null], [early, undefined], [undefined, null]] as const) {
    const kept = merge(word('朋友', undefined, mine, 1), word('朋友', undefined, theirs, 6));
    assert.deepEqual([kept.updated, kept.words], [0, [word('朋友', undefined, mine, 1)]], `${mine} / ${theirs}`);
  }
  for (const mine of [null, undefined]) assert.equal(merge(word('朋友', undefined, mine), word('朋友', undefined, early, 6)).updated, 1);
});

test('added words are sorted in by date, newest first; entries here that cannot be read are not thrown away', () => {
  const odd = { hanzi: 5 };
  const merged = mergeWords([word('三', '2026-12-03T00:00:00.000Z'), odd, word('一', '2026-12-01T00:00:00.000Z')], [word('二', '2026-12-02T00:00:00.000Z')]);
  assert.deepEqual(merged.words.map(w => (w as SavedWord).hanzi), ['三', '二', '一', 5]);
  // the same word twice in what arrives is added once, with the newer state
  const twice = mergeWords([], [word('二', undefined, null), word('二', undefined, '2026-12-05T10:00:00.000Z', 4)]);
  assert.deepEqual([twice.added, twice.updated, (twice.words[0] as SavedWord).srs?.reps], [1, 0, 4]);
});

test('damaged data at the old address: what can be read is moved, the rest is reported, never an error', () => {
  const mixed = readTransfer(store({ [VOCABULARY_KEY]: JSON.stringify([word('好'), null, { hanzi: '坏' }, { ...word('天'), srs: { due: 'never' } }]), soundMuted: 'yes', [CLIENT_ID_KEY]: '<script>', [DISPLAY_KEY]: '[1' }))!;
  assert.deepEqual(mixed.data.words.map(w => w.hanzi), ['好', '天']);
  assert.equal(mixed.data.words[1].srs, undefined);
  assert.deepEqual([mixed.skipped, mixed.unreadable, mixed.data.settings], [2, false, {}]);
  for (const raw of ['{', '{"a":1}', 'null']) {
    const broken = readTransfer(store({ [VOCABULARY_KEY]: raw, soundMuted: '1' }))!;
    assert.deepEqual([broken.unreadable, broken.data], [true, { words: [], settings: { soundMuted: '1' } }], raw);
  }
  assert.equal(readTransfer({ getItem() { throw new Error('blocked'); } }), null);
  assert.equal(isEmptyTransfer(readTransfer(store())!.data), true);
});

test('what arrives is rebuilt from known fields only; anything that is not a transfer is refused', () => {
  for (const bad of [null, 'x', [], {}, { words: 'x', settings: {} }, { words: [], settings: [] }, { words: Array(50_001).fill(null), settings: {} }]) assert.equal(checkTransfer(bad), null);
  const data = checkTransfer({ words: [{ ...word('好'), extra: 1, srs: { ...word('x', undefined, null).srs, ease: Infinity } }, { ...word('大'), hanzi: '大'.repeat(200) }], settings: { evil: '1', soundMuted: 1, musicMuted: '1', [NAME_KEY]: ` ${'a'.repeat(40)}` }, more: 1 })!;
  assert.deepEqual(data, { words: [word('好')], settings: { musicMuted: '1', [NAME_KEY]: 'a'.repeat(20) } });
  assert.deepEqual(checkTransfer({ words: [], settings: Object.create({ musicMuted: '1' }) })?.settings, {}, 'nothing inherited');
});

test('a vocabulary here that cannot be read is not overwritten, and nothing else is changed either', () => {
  const here = store({ [VOCABULARY_KEY]: '[{"hanzi":' });
  assert.deepEqual(applyTransfer(here, readTransfer(store(FULL))!.data), { ok: false, reason: 'corrupt' });
  assert.deepEqual([here.writes(), here.all()], [0, { [VOCABULARY_KEY]: '[{"hanzi":' }]);
});

test('storage full at any point, or saving silently ignored: everything here is as it was before', () => {
  const data: TransferData = readTransfer(store(FULL))!.data;
  const before = { [VOCABULARY_KEY]: JSON.stringify([word('旧')]), [NAME_KEY]: 'Horst' };
  const needed = (() => { const s = store(before); applyTransfer(s, data); return Object.values(s.all()).join('').length; })();
  let failed = 0;
  for (let limit = Object.values(before).join('').length; limit < needed; limit += 7) {
    const here = store(before, limit);
    assert.deepEqual(applyTransfer(here, data), { ok: false, reason: 'storage' }, `limit ${limit}`);
    assert.deepEqual(here.all(), before);
    failed++;
  }
  assert.ok(failed > 10);
  assert.equal(applyTransfer(store(before, needed), data).ok, true);
  assert.deepEqual(applyTransfer({ getItem: () => null, setItem() {}, removeItem() {} }, data), { ok: false, reason: 'storage' });
  assert.deepEqual(applyTransfer({ getItem() { throw new Error('blocked'); }, setItem() {}, removeItem() {} }, data), { ok: false, reason: 'storage' });
});
