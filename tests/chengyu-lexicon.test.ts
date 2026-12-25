import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { verifiedWords } from '../scripts/verified-words';
import { isVerifiedChengyu } from '../src/lib/chengyu';
import { isPlayableWord, wordBonus, type WordEntry } from '../src/lib/gameRules';
import index from '../src/lib/chengyu-index.json';

const lexicon = JSON.parse(readFileSync('data/chengyu-lexicon.json', 'utf8'));

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
const first = lexicon.entries[0];

test('every published Chengyu has a single reviewed, playable reading in the active dictionary', () => {
  assert.equal(index.length, lexicon.entries.length);
  assert.deepEqual(verifiedWords(lexicon, words), index);
  for (const key of index) {
    assert.ok(isVerifiedChengyu(key) && isPlayableWord(key));
    assert.equal(wordBonus(key).points, [...key].length >= 5 ? 3 : 2);
  }
  assert.equal(wordBonus('百闻不如一见').points, 3);
  assert.equal(wordBonus('自相矛盾').points, 2);
  assert.equal(wordBonus('成语接龙').points, 1);
});

test('unreviewed, conflicting, unsupported, malformed and absent records fail closed', () => {
  const w = words.filter(x => x.simplified === first.hanzi);
  for (const data of [null, undefined, {}, [], { ...lexicon, version: 'unknown' }]) {
    assert.deepEqual(verifiedWords(data, w), []);
  }
  for (const entries of [[first, first], [null], [{ ...first, verificationStatus: 'candidate' }],
    [{ ...first, sources: [] }], [{ ...first, pinyin: 'wrong' }], [{ ...first, traditional: '' }]]) {
    assert.deepEqual(verifiedWords({ ...lexicon, entries }, w), []);
  }
  assert.deepEqual(verifiedWords(lexicon, []), []);
});

test('missing or malformed source replaces a stale index instead of breaking the game build', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'chengyu-'));
  try {
    for (const dir of ['public', 'data', 'src/lib']) mkdirSync(join(cwd, dir), { recursive: true });
    writeFileSync(join(cwd, 'public/dictionary.json'), JSON.stringify(words.filter(w => w.simplified === first.hanzi)));
    const path = join(cwd, 'src/lib/chengyu-index.json');
    for (const invalid of [undefined, '{', '{}']) {
      writeFileSync(path, JSON.stringify(index));
      if (invalid) writeFileSync(join(cwd, 'data/chengyu-lexicon.json'), invalid);
      execFileSync(process.execPath, ['--import', require.resolve('tsx'), resolve('scripts/build-chengyu.ts')], { cwd, stdio: 'pipe' });
      assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), []);
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
