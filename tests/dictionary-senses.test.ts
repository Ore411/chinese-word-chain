import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { toToneMarks } from '../src/lib/pinyin';
import { formatDefinition } from '../src/lib/definition';
import { parseDictionary } from '../party/src/dictionary';
import type { WordEntry } from '../src/lib/gameRules';

// BUG-06: 成功 is the ordinary word (cheng2 gong1: to succeed; success), not the town Cheng2 gong1 in Taitung County.

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
const entry = words.find(w => w.simplified === '成功')!;

test('成功 has the ordinary reading and meaning in the browser dictionary', () => {
  assert.equal(words.filter(w => w.simplified === '成功').length, 1);
  assert.equal(entry.pinyin, 'cheng2 gong1');
  assert.equal(entry.english, 'to succeed; success; successful; fruitful');
  assert.deepEqual([entry.firstChar, entry.lastChar, entry.wordLength, entry.isChengyu, entry.hskLevel], ['成', '功', 2, false, 4]);
});

test('the online server reads the same entry from its tab-separated file', () => {
  // The Worker asset is generated, so a clean checkout has no TSV yet.
  const cwd = mkdtempSync(join(tmpdir(), 'mandomino-cedict-'));
  try {
    mkdirSync(join(cwd, 'public'));
    writeFileSync(join(cwd, 'public/dictionary.json'), JSON.stringify([entry]));
    execFileSync(process.execPath, [resolve('scripts/build-server-dictionary.mjs')], { cwd });
    const tsv = readFileSync(join(cwd, 'party/public/dictionary.tsv'), 'utf8');
    assert.deepEqual(parseDictionary(tsv).get('成功'), entry);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('the display shows tone marks and the learner definition, not the place name', () => {
  assert.equal(entry.pinyin.split(' ').map(toToneMarks).join(' '), 'chéng gōng');
  assert.equal(formatDefinition(entry.english, 2), 'to succeed; success');
  assert.doesNotMatch(entry.english, /Chenggong|Taitung|Taiwan/);
});

test('the build chooses the wanted reading explicitly and stops if it is missing', () => {
  const src = readFileSync('scripts/preprocess-dictionary.ts', 'utf-8');
  assert.match(src, /const WANTED_READINGS = new Map<string, string>\(\[\s*\['成功', 'cheng2 gong1'\],/);
  assert.match(src, /if \(wanted !== undefined && pinyin !== wanted\) \{ skip\('reading'\); continue;/);
  assert.match(src, /throw new Error\(`CC-CEDICT has no entry \$\{word\} with the reading \$\{reading\}`\)/);
});

test('the dictionary retains its word, single-character, idiom and HSK counts', () => {
  assert.equal(words.length, 108194);
  assert.equal(words.filter(w => w.wordLength === 1).length, 1121);
  assert.equal(words.filter(w => w.isChengyu).length, 4692);
  assert.equal(words.filter(w => w.hskLevel !== null).length, 1303);
});

test('东西 is the everyday word (dong1 xi5: thing), not the directions east and west', () => {
  const thing = words.filter(w => w.simplified === '东西');
  assert.equal(thing.length, 1);
  assert.deepEqual([thing[0].pinyin, formatDefinition(thing[0].english, 2), thing[0].hskLevel], ['dong1 xi5', 'thing; stuff', 1]);
  assert.equal(thing[0].pinyin.split(' ').map(toToneMarks).join(' '), 'dōng xi');
  const { example, reading } = JSON.parse(readFileSync('public/learning-v1.json', 'utf8'))['mm:东西'];
  assert.equal(reading, 'dōng xi');
  assert.match(example.sense, /thing/);
  assert.match(example.pinyin, /dōngxi/);
});

test('重点, 告诉 and 生意 show the everyday reading, while the entries Horst kept stay as they were', () => {
  const learning = JSON.parse(readFileSync('public/learning-v1.json', 'utf8'));
  for (const [word, pinyin, english, marks] of [
    ['重点', 'zhong4 dian3', 'main point; focus', 'zhòng diǎn'],
    ['告诉', 'gao4 su5', 'to tell; to inform', 'gào su'],
    ['生意', 'sheng1 yi5', 'business', 'shēng yi'],
  ]) {
    const found = words.filter(w => w.simplified === word);
    assert.deepEqual(found.map(w => [w.pinyin, w.english]), [[pinyin, english]], word);
    assert.equal(pinyin.split(' ').map(toToneMarks).join(' '), marks);
    assert.equal(learning['mm:' + word].reading, marks);
    assert.ok(learning['mm:' + word].example.pinyin.includes(marks.replace(' ', '')), word);
  }
  for (const [word, pinyin] of [['孙子', 'Sun1 zi3'], ['大夫', 'da4 fu1'], ['地道', 'di4 dao4'], ['人家', 'ren2 jia1'], ['柚木', 'you4 mu4']]) {
    assert.equal(words.find(w => w.simplified === word)!.pinyin, pinyin, word);
  }
});

test('孙子 and 大夫 teach the sense of their game entry, and the other readings stay on file', () => {
  const learning = JSON.parse(readFileSync('public/learning-v1.json', 'utf8'));
  const { alternateSenses } = JSON.parse(readFileSync('lexicon/core/review.json', 'utf8'));
  for (const [word, sense, marks, sentence, level, topic, other] of [
    ['孙子', /^Sun Tzu/, 'Sūnzǐ', '孙子写了一本关于战争的书。', 6, 'culture', /grandson/],
    ['大夫', /^senior official/, 'dàfū', '屈原曾是楚国的大夫。', 7, 'policy', /doctor/],
  ] as const) {
    const entry = words.find(w => w.simplified === word)!;
    const item = learning['mm:' + word];
    assert.match(entry.english, sense);
    assert.match(item.example.sense, sense);
    assert.equal(entry.pinyin.split(' ').map(toToneMarks).join(''), marks);
    assert.equal(item.example.sentence, sentence);
    assert.ok(item.example.pinyin.includes(marks), word);
    assert.deepEqual([item.reading, item.collection, item.example.topic, item.estimate], [undefined, undefined, topic, { level, confidence: 'low' }], word);
    assert.match(alternateSenses[word].record, other);
  }
});
