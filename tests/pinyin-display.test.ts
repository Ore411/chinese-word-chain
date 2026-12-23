import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toToneMarks, parseSyllable } from '../src/lib/pinyin';
import { getSavedWords } from '../src/lib/vocabulary';

// Display of ü: CC-CEDICT spells it "u:" (nu:3), some sources "v" (nv3). Only the display changes, never matching or scoring.

test('all four tones and the neutral tone of ü are shown with the right mark', () => {
  assert.equal(toToneMarks('nu:1'), 'nǖ');
  assert.equal(toToneMarks('nu:2'), 'nǘ');
  assert.equal(toToneMarks('nu:3'), 'nǚ');
  assert.equal(toToneMarks('nu:4'), 'nǜ');
  assert.equal(toToneMarks('nu:5'), 'nü');
  assert.equal(toToneMarks('nu:'), 'nü', 'unmarked ü');
});

test('the same holds for the v spelling and for capital letters', () => {
  assert.equal(toToneMarks('nv1'), 'nǖ');
  assert.equal(toToneMarks('nv2'), 'nǘ');
  assert.equal(toToneMarks('nv3'), 'nǚ');
  assert.equal(toToneMarks('nv4'), 'nǜ');
  assert.equal(toToneMarks('nv5'), 'nü');
  assert.equal(toToneMarks('nü3'), 'nǚ');
  assert.equal(toToneMarks('Nu:3'), 'Nǚ');
  assert.equal(toToneMarks('Lu:4'), 'Lǜ');
});

test('üe puts the mark on the e, like ue after j q x', () => {
  assert.equal(toToneMarks('lu:e4'), 'lüè');
  assert.equal(toToneMarks('nu:e4'), 'nüè');
  assert.equal(toToneMarks('Lu:e4'), 'Lüè');
});

test('words from the game: 子女, 女儿, 旅游, 绿色', () => {
  assert.equal(toToneMarks('zi3 nu:3'), 'zǐ nǚ');
  assert.equal(toToneMarks('nu:3 er2'), 'nǚ ér');
  assert.equal(toToneMarks('lu:3 you2'), 'lǚ yóu');
  assert.equal(toToneMarks('lu:4 se4'), 'lǜ sè');
});

test('ordinary pinyin is formatted as before', () => {
  assert.equal(toToneMarks('gong1 zuo4'), 'gōng zuò');
  assert.equal(toToneMarks('zhong1 guo2'), 'zhōng guó');
  assert.equal(toToneMarks('you3 hao3'), 'yǒu hǎo');
  assert.equal(toToneMarks('liu2 xue2'), 'liú xué');
  assert.equal(toToneMarks('fu2 qi5'), 'fú qi');
  assert.equal(toToneMarks('Sun1 zi3'), 'Sūn zǐ');
  assert.equal(toToneMarks('xi3 huan5'), 'xǐ huan');
});

test('text that is already tone-marked is not changed again', () => {
  for (const p of ['zǐ nǚ', 'nǚ ér', 'lǜ sè', 'gōng zuò', 'fú qi']) assert.equal(toToneMarks(p), p);
});

test('no word of the dictionary keeps a colon or a tone number after formatting', () => {
  const dict: { pinyin: string }[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
  let withUmlaut = 0;
  for (const e of dict) {
    const shown = toToneMarks(e.pinyin);
    if (/u:/i.test(e.pinyin)) withUmlaut++;
    assert.doesNotMatch(shown, /:/, `${e.pinyin} → ${shown}`);
  }
  assert.ok(withUmlaut > 1000, 'the dictionary does contain the u: spelling');
});

test('formatting changes only the display: matching still reads the same sound', () => {
  assert.equal(parseSyllable('nu:3')?.final, 'ü');
  assert.equal(parseSyllable('nv3')?.final, 'ü');
  assert.equal(parseSyllable('nü3')?.final, 'ü');
  assert.equal(parseSyllable('lu:e4')?.final, 'üe');
});

// ── Words saved earlier in My Vocabulary ──────────────────────────────────────

type Store = Record<string, string>;
function fakeStorage(store: Store) {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } } },
  });
}
afterEach(() => { delete (globalThis as { window?: unknown }).window; });

test('saved words with the old spelling are shown with ü, other saved words stay as they are', () => {
  const saved = [
    { hanzi: '子女', pinyin: 'zi3 nu:3', meaning: 'children', savedAt: '2026-12-23T10:00:00.000Z' },
    { hanzi: '旅游', pinyin: 'lǚ yóu', meaning: 'travel', savedAt: '2026-12-23T10:01:00.000Z' },
    { hanzi: '中国', pinyin: 'zhōng guó', meaning: 'China', savedAt: '2026-12-23T10:02:00.000Z' },
  ];
  fakeStorage({ myVocabulary: JSON.stringify(saved) });
  assert.deepEqual(getSavedWords().map(w => w.pinyin), ['zǐ nǚ', 'lǚ yóu', 'zhōng guó']);
});
