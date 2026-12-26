import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lexicalId, linkSaved } from '../scripts/lexicon/identity';
import { isDue, schedule, type Srs } from '../src/lib/srs';
import type { SavedWord } from '../src/lib/vocabulary';

// LANG-03: the lexical identity of a word is its exact simplified key, nothing else. The tests use small fixtures only,
// never the real dictionary, so a data update cannot change what they say.

const NOW = new Date('2026-12-26T12:00:00.000Z');
const idsOf = (...keys: string[]): ReadonlySet<string> => new Set(keys.map(k => `mm:${k}`));

const srs = (): Srs => ({
  due: '2027-01-15T08:30:00.000Z', intervalDays: 20, ease: 2.65, reps: 4, lapses: 2, lastReviewed: '2026-12-26T08:30:00.000Z',
});
const saved = (hanzi: string, extra: Partial<SavedWord> = {}): SavedWord => ({
  hanzi, pinyin: 'dōng xi', meaning: 'thing; stuff', savedAt: '2026-11-02T09:00:00.000Z', srs: srs(), ...extra,
});

/** Freezes nested objects too: a write then throws, because modules run in strict mode. */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

test('an ID is "mm:" plus the exact key, and the same on every call', () => {
  // Literal values on purpose: IDs may end up in stored learning data, so the format must never drift.
  assert.equal(lexicalId('学校'), 'mm:学校');
  assert.equal(lexicalId('行'), 'mm:行');
  assert.equal(lexicalId('一举两得'), 'mm:一举两得');
  assert.equal(lexicalId('学校'), lexicalId('学校'));
});

test('an empty key is an error', () => {
  assert.throws(() => lexicalId(''));
});

test('keys are never normalised: mixed script, digits, punctuation, rare characters and white space stay as they are', () => {
  const keys = ['AA制', 'aa制', 'ＡＡ制', '996', '88', '卡拉OK', '一·二八', '𬭚', '〸', '十', '学校', ' 学校', '学校 '];
  for (const key of keys) assert.equal(lexicalId(key), `mm:${key}`);
  assert.equal(new Set(keys.map(lexicalId)).size, keys.length);

  // Canonically equivalent, but different strings: U+F900 is a compatibility form of 豈 (U+8C48).
  assert.equal('\uF900'.normalize('NFC'), '\u8C48');
  assert.notEqual(lexicalId('\uF900'), lexicalId('\u8C48'));
});

test('variants keep separate IDs, and a saved variant is not redirected to a known form', () => {
  for (const [a, b] of [['学校', '學校'], ['哪儿', '哪里'], ['一会儿', '一会'], ['后', '後']]) {
    assert.notEqual(lexicalId(a), lexicalId(b));
    assert.equal(linkSaved(saved(a), idsOf(a)).lexiconId, `mm:${a}`);
    assert.equal(linkSaved(saved(b), idsOf(a)).lexiconId, null);
  }
});

test('an ambiguous word has one ID for all readings, and the saved reading and meaning survive', () => {
  // 东西 is dong1 xi1 (east and west) and dong1 xi5 (thing). The ID names the headword, not the reading.
  const ids = idsOf('东西');
  const thing = saved('东西');
  const directions = saved('东西', { pinyin: 'dōng xī', meaning: 'east and west' });
  const [a, b] = [linkSaved(thing, ids), linkSaved(directions, ids)];
  assert.equal(a.lexiconId, 'mm:东西');
  assert.equal(b.lexiconId, 'mm:东西');
  assert.deepEqual([a.pinyin, a.meaning], ['dōng xi', 'thing; stuff']);
  assert.deepEqual([b.pinyin, b.meaning], ['dōng xī', 'east and west']);
});

test('linking adds the ID and leaves the SRS state and every other field unchanged', () => {
  const word = { ...saved('东西'), note: 'from a later version' };
  const linked = linkSaved(word, idsOf('东西', '学校'));
  assert.deepEqual(linked, { ...word, lexiconId: 'mm:东西' });
  assert.deepEqual(linked.srs, srs());

  // The next review comes out the same with or without the link.
  assert.ok(linked.srs);
  assert.equal(isDue(linked.srs, NOW), isDue(srs(), NOW));
  for (const grade of ['again', 'good', 'easy'] as const) {
    assert.deepEqual(schedule(linked.srs, grade, NOW), schedule(srs(), grade, NOW));
  }
});

test('a word saved before SRS existed does not get an invented learning state', () => {
  const legacy = { hanzi: '学校', pinyin: 'xué xiào', meaning: 'school', savedAt: '2026-01-01T00:00:00.000Z' };
  const linked = linkSaved(legacy, idsOf('学校'));
  assert.deepEqual(linked, { ...legacy, lexiconId: 'mm:学校' });
  assert.equal('srs' in linked, false);
});

test('an unknown key gives null and keeps the whole word and its learning state', () => {
  const word = saved('墙上', { pinyin: 'qiáng shang', meaning: 'on the wall' });
  for (const ids of [idsOf(), idsOf('墙', '上', '墙上去')]) {
    const linked = linkSaved(word, ids);
    assert.equal(linked.lexiconId, null);
    assert.deepEqual(linked, { ...word, lexiconId: null });
  }
});

test('the set holds IDs, not bare keys', () => {
  assert.equal(linkSaved(saved('学校'), new Set(['学校'])).lexiconId, null);
});

test('neither the saved word nor the ID set is changed, for a known and an unknown key', () => {
  for (const hanzi of ['东西', '墙上']) {
    const word = deepFreeze(saved(hanzi));
    const before = JSON.stringify(word);
    const ids = new Set(['mm:东西', 'mm:学校']);
    const linked = linkSaved(word, ids);
    assert.notEqual(linked, word);
    assert.equal(JSON.stringify(word), before);
    assert.equal('lexiconId' in word, false);
    assert.deepEqual([...ids], ['mm:东西', 'mm:学校']);
  }
});

test('linking again gives the same result, and follows the set when the lexicon changes', () => {
  const first = linkSaved(saved('东西'), idsOf('东西'));
  assert.deepEqual(linkSaved(first, idsOf('东西')), first);
  assert.deepEqual(linkSaved(first, idsOf()), { ...first, lexiconId: null });
  assert.deepEqual(linkSaved(linkSaved(first, idsOf()), idsOf('东西')), first);
});

test('a saved list keeps its order and length when some words are unknown', () => {
  const list = deepFreeze([saved('学校'), saved('墙上'), saved('东西')]);
  const linked = list.map(w => linkSaved(w, idsOf('东西', '学校')));
  assert.deepEqual(linked.map(w => [w.hanzi, w.lexiconId]), [['学校', 'mm:学校'], ['墙上', null], ['东西', 'mm:东西']]);
  assert.deepEqual(linked.map(w => w.srs), list.map(w => w.srs));
});
