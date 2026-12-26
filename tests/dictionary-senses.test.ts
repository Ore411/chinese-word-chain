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
  assert.equal(words.length, 106918);
  assert.equal(words.filter(w => w.wordLength === 1).length, 1120);
  assert.equal(words.filter(w => w.isChengyu).length, 4692);
  assert.equal(words.filter(w => w.hskLevel !== null).length, 1303);
});
