import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizePinyin, matchesQuery, filterWords, sortWords, countText, parseDisplayPrefs, DEFAULT_DISPLAY,
  hanziLayout, meaningsOf, type ViewWord, type HskLookup,
} from '../src/lib/vocabularyView';

const w = (hanzi: string, pinyin: string, meaning: string, savedAt = '2026-12-01T10:00:00Z'): ViewWord => ({ hanzi, pinyin, meaning, savedAt });
const TENNIS = w('网球', 'wǎng qiú', 'tennis');
const SERVE = w('发球', 'fā qiú', 'to serve; to pitch');
const PRACTICE = w('练习', 'liàn xí', 'to practice');
const MATCH = w('比赛', 'bǐ sài', 'match; competition');
const VICTORY = w('胜利', 'shèng lì', 'victory');
const ALL = [TENNIS, SERVE, PRACTICE, MATCH, VICTORY];
const levels: Record<string, number> = { 练习: 3, 比赛: 4, 胜利: 4, 网球: 5 };
const hskOf: HskLookup = h => levels[h] ?? null;

// ── searching ──────────────────────────────────────────────────────────────
test('pinyin is normalised: tone marks, tone numbers, spaces and ü', () => {
  assert.equal(normalizePinyin('wǎng qiú'), 'wangqiu');
  assert.equal(normalizePinyin('wang3 qiu2'), 'wangqiu');
  assert.equal(normalizePinyin('WANGQIU'), 'wangqiu');
  assert.equal(normalizePinyin('nǚ'), 'nu');
  assert.equal(normalizePinyin('nü'), 'nu');
  assert.equal(normalizePinyin("xī'ān"), 'xian');
});

test('the same word is found by characters, pinyin with tones, pinyin without tones and translation', () => {
  for (const q of ['网球', 'wǎngqiú', 'wangqiu', 'wang qiu', 'tennis', 'TENNIS', 'wang3qiu2']) {
    assert.deepEqual(ALL.filter(x => matchesQuery(x, q)).map(x => x.hanzi), ['网球'], `query ${q}`);
  }
});

test('partial matches work: one character, a syllable, part of a translation', () => {
  assert.deepEqual(ALL.filter(x => matchesQuery(x, '球')).map(x => x.hanzi), ['网球', '发球']);
  assert.deepEqual(ALL.filter(x => matchesQuery(x, 'qiu')).map(x => x.hanzi), ['网球', '发球']);
  assert.deepEqual(ALL.filter(x => matchesQuery(x, 'pract')).map(x => x.hanzi), ['练习']);
  assert.deepEqual(ALL.filter(x => matchesQuery(x, 'pitch')).map(x => x.hanzi), ['发球']);
});

test('an empty or blank query matches everything; Chinese queries only match characters', () => {
  assert.equal(ALL.filter(x => matchesQuery(x, '')).length, 5);
  assert.equal(ALL.filter(x => matchesQuery(x, '   ')).length, 5);
  assert.deepEqual(ALL.filter(x => matchesQuery(x, '汉')), []);
  assert.deepEqual(ALL.filter(x => matchesQuery(x, '网 球')).map(x => x.hanzi), ['网球']);
});

test('a query that is only a tone number or symbols matches nothing instead of everything', () => {
  assert.deepEqual(ALL.filter(x => matchesQuery(x, '3')), []);
  assert.deepEqual(ALL.filter(x => matchesQuery(x, '-')), []);
});

// ── filter and sort ────────────────────────────────────────────────────────
test('HSK filters use the HSK lookup; "other" means no level', () => {
  assert.deepEqual(filterWords(ALL, '', 4, hskOf).map(x => x.hanzi), ['比赛', '胜利']);
  assert.deepEqual(filterWords(ALL, '', 5, hskOf).map(x => x.hanzi), ['网球']);
  assert.deepEqual(filterWords(ALL, '', 'other', hskOf).map(x => x.hanzi), ['发球']);
  assert.equal(filterWords(ALL, '', 'all', hskOf).length, 5);
  assert.deepEqual(filterWords(ALL, 'bi', 4, hskOf).map(x => x.hanzi), ['比赛']);   // search and filter together
});

test('sorting by pinyin ignores tones; HSK sort puts unclassified words last; recent keeps the given order', () => {
  assert.deepEqual(sortWords(ALL, 'pinyin', hskOf).map(x => x.pinyin), ['bǐ sài', 'fā qiú', 'liàn xí', 'shèng lì', 'wǎng qiú']);
  assert.deepEqual(sortWords(ALL, 'hsk', hskOf).map(x => x.hanzi), ['练习', '比赛', '胜利', '网球', '发球']);
  assert.deepEqual(sortWords(ALL, 'recent', hskOf).map(x => x.hanzi), ALL.map(x => x.hanzi));
});

test('sorting never changes the list it is given', () => {
  const copy = [...ALL];
  sortWords(ALL, 'pinyin', hskOf);
  assert.deepEqual(ALL, copy);
});

test('count text', () => {
  assert.equal(countText(128, 128), '128 words');
  assert.equal(countText(1, 1), '1 word');
  assert.equal(countText(128, 12), '12 of 128 words');
  assert.equal(countText(1, 0), '0 of 1 word');
  assert.equal(countText(0, 0), '0 words');
});

// ── display preferences ────────────────────────────────────────────────────
test('display preferences default to showing everything and survive broken data', () => {
  assert.deepEqual(parseDisplayPrefs(null), DEFAULT_DISPLAY);
  assert.deepEqual(parseDisplayPrefs('not json'), DEFAULT_DISPLAY);
  assert.deepEqual(parseDisplayPrefs('{"showPinyin":false}'), { showPinyin: false, showTranslation: true });
  assert.deepEqual(parseDisplayPrefs('{"showPinyin":"no","showTranslation":false}'), { showPinyin: true, showTranslation: false });
});

// ── layout helpers ─────────────────────────────────────────────────────────
test('longer words get a smaller size and a line of their own from four characters', () => {
  assert.deepEqual(hanziLayout('好'), { size: 'xl', stacked: false });
  assert.deepEqual(hanziLayout('网球'), { size: 'xl', stacked: false });
  assert.deepEqual(hanziLayout('自行车'), { size: 'lg', stacked: false });
  assert.deepEqual(hanziLayout('一心一意'), { size: 'md', stacked: true });
  assert.deepEqual(hanziLayout('中华人民共和国'), { size: 'sm', stacked: true });
});

test('multiple meanings are split on semicolons', () => {
  assert.deepEqual(meaningsOf('to serve; to pitch'), ['to serve', 'to pitch']);
  assert.deepEqual(meaningsOf('tennis'), ['tennis']);
  assert.deepEqual(meaningsOf(''), []);
});

// ── the HSK list ───────────────────────────────────────────────────────────
test('public/hsk-levels.json agrees with the dictionary (one HSK classification only)', () => {
  const levelsFile = JSON.parse(readFileSync(new URL('../public/hsk-levels.json', import.meta.url), 'utf8')) as Record<string, number>;
  const dictionary = JSON.parse(readFileSync(new URL('../public/dictionary.json', import.meta.url), 'utf8')) as { simplified: string; hskLevel: number | null }[];
  const byWord = new Map(dictionary.map(e => [e.simplified, e]));
  const expected: Record<string, number> = {};
  for (const [word, entry] of byWord) if (entry.hskLevel) expected[word] = entry.hskLevel;
  assert.deepEqual(levelsFile, expected);
  assert.ok(Object.keys(levelsFile).length > 1000);
});
