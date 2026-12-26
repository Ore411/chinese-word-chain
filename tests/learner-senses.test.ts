import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import cedict from 'cedict-json';
import { formatDefinition } from '../src/lib/definition';
import type { WordEntry } from '../src/lib/gameRules';

// BUG-06, second part: 302 reviewed words show their ordinary meaning (现代 modern times) instead of a proper noun written alike (Hyundai).
// Only the meaning and the capitals of the pinyin may differ from the plain "first usable entry" of CC-CEDICT.

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
const byWord = new Map(words.map(w => [w.simplified, w]));
const reviewed: string[] = JSON.parse(readFileSync('scripts/learner-senses.json', 'utf8'));
const entries = new Map<string, { pinyin: string; english: string[] }[]>();
for (const e of cedict as { simplified: string; pinyin: string; english: string[] }[]) {
  entries.set(e.simplified, [...(entries.get(e.simplified) ?? []), e]);
}

/** Runs the real generator in a temporary folder, so the files of the project are not touched. */
function generate(list: string[]): WordEntry[] {
  const cwd = mkdtempSync(join(tmpdir(), 'mandomino-senses-'));
  try {
    mkdirSync(join(cwd, 'public'));
    mkdirSync(join(cwd, 'scripts'));
    for (const file of ['hsk-vocab.json', 'single-words.json']) copyFileSync(join('scripts', file), join(cwd, 'scripts', file));
    writeFileSync(join(cwd, 'scripts/learner-senses.json'), JSON.stringify(list));
    execFileSync(process.execPath, ['--import', pathToFileURL(resolve('node_modules/tsx/dist/loader.mjs')).href, resolve('scripts/preprocess-dictionary.ts')], { cwd, stdio: 'pipe' });
    return JSON.parse(readFileSync(join(cwd, 'public/dictionary.json'), 'utf8'));
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test('the HSK words and the everyday words show their ordinary meaning', () => {
  for (const [word, pinyin, meaning, hsk] of [
    ['现代', 'xian4 dai4', 'modern times; modern age', 4],
    ['网络', 'wang3 luo4', 'network (computing, telecommunications, transport etc)', 4],
    ['统一', 'tong3 yi1', 'to unify; to integrate', 5],
    ['资源', 'zi1 yuan2', 'natural resource (such as water or minerals); resource (such as manpower or tourism)', 5],
    ['大学', 'da4 xue2', 'university; college', null],
    ['和平', 'he2 ping2', 'peace; peaceful', null],
    ['全家', 'quan2 jia1', 'whole family', null],
  ] as const) {
    const entry = byWord.get(word)!;
    assert.deepEqual([entry.pinyin, formatDefinition(entry.english, 2), entry.hskLevel], [pinyin, meaning, hsk], word);
  }
});

test('every reviewed word is written once and has exactly the ordinary CC-CEDICT entry with the same reading', () => {
  assert.equal(reviewed.length, 302);
  assert.equal(new Set(reviewed).size, reviewed.length);
  for (const word of reviewed) {
    const entry = byWord.get(word)!;
    assert.equal(entry.pinyin, entry.pinyin.toLowerCase(), word);
    const source = entries.get(word)!.filter(e => e.pinyin === entry.pinyin);
    assert.equal(source.length, 1, word);
    const full = source[0].english.join('; ');
    assert.equal(entry.english, full.length > 100 ? full.slice(0, 97) + '…' : full, word);
    assert.doesNotMatch(formatDefinition(entry.english), /^(Related word|Translation unavailable)/, word);
  }
});

test('names, unclear cases and words with another reading keep their entry', () => {
  for (const [word, pinyin] of [
    ['火星', 'Huo3 xing1'], ['故宫', 'Gu4 gong1'], ['清明', 'Qing1 ming2'], ['地中海', 'Di4 zhong1 Hai3'],   // the name is the usual meaning
    ['长征', 'Chang2 zheng1'], ['开封', 'Kai1 feng1'], ['牛顿', 'Niu2 dun4'],                                  // unclear
    ['狮子', 'Shi1 zi3'], ['孙子', 'Sun1 zi3'], ['明朝', 'Ming2 chao2'],                                       // the other entry is read differently
  ]) {
    assert.equal(byWord.get(word)!.pinyin, pinyin, word);
    assert.ok(!reviewed.includes(word), word);
  }
});

test('the generator reproduces the dictionary, and the list changes nothing but meaning and capitals', () => {
  assert.deepEqual(generate(reviewed), words);
  const plain = generate([]);
  assert.equal(plain.length, words.length);
  const changed: string[] = [];
  plain.forEach((before, i) => {
    const after = words[i];
    assert.deepEqual({ ...after, pinyin: after.pinyin.toLowerCase(), english: '' }, { ...before, pinyin: before.pinyin.toLowerCase(), english: '' });
    if (before.pinyin !== after.pinyin || before.english !== after.english) changed.push(after.simplified);
  });
  assert.deepEqual(changed.sort(), [...reviewed].sort());
});

test('the generator stops for a word without an ordinary entry of the same reading', () => {
  assert.throws(() => generate(['狮子']), /Check the learner sense of 狮子/);   // only shi1 zi5
  assert.throws(() => generate(['朋友']), /Check the learner sense of 朋友/);   // not a proper noun at all
});
