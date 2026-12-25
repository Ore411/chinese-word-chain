import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { isHttpsSource, verifiedWords, SUPPORTED_LEXICON_VERSIONS } from '../scripts/verified-words';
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

// ── Data versions 1.1.0 (LEX-01) and 1.2.0 (LEX-02) ────────────────────────────────────────────────

const only = (hanzi: string) => words.filter(w => w.simplified === hanzi);
const v11 = (entries: unknown[], version = '1.1.0') => ({ ...lexicon, version, entries });
const EXTERNAL_VERSIONS = ['1.1.0', '1.2.0'];   // 1.2.0 follows exactly the rules of 1.1.0
const web = 'https://dict.idioms.moe.edu.tw/idiomView.jsp?ID=423';

test('versions 1.0.0, 1.1.0 and 1.2.0 are understood; every other version is ignored and falls back safely to no verified words', () => {
  assert.deepEqual([...SUPPORTED_LEXICON_VERSIONS], ['1.0.0', '1.1.0', '1.2.0']);
  const w = only(first.hanzi);
  assert.deepEqual(verifiedWords({ ...lexicon, version: '1.0.0', entries: [first] }, w), [first.hanzi]);
  for (const version of EXTERNAL_VERSIONS) assert.deepEqual(verifiedWords(v11([{ ...first, sources: ['CC-CEDICT', web] }], version), w), [first.hanzi], version);
  for (const version of ['1.1.1', '1.2.1', '1.3.0', '2.0.0', '1.0', '1.1', '1.2', 'v1.2.0', '1.2.0 ', '1.1.0 ', ' 1.2.0', '', 'unknown', 110, 120, 1.2, null, undefined, {}, ['1.1.0'], ['1.2.0']]) {
    assert.deepEqual(verifiedWords({ ...lexicon, version, entries: [{ ...first, sources: ['CC-CEDICT', web] }] }, w), [], String(version));
  }
  assert.deepEqual(verifiedWords({ entries: [first] }, w), []);                         // no version at all
  for (const version of EXTERNAL_VERSIONS) {
    assert.deepEqual(verifiedWords({ version, entries: 'x' }, w), []);
    assert.deepEqual(verifiedWords({ version }, w), []);
  }
});

for (const version of EXTERNAL_VERSIONS) test(`${version} needs an external https:// source next to CC-CEDICT, 1.0.0 keeps its old rule`, () => {
  const w = only(first.hanzi);
  const withSources = (sources: unknown) => verifiedWords(v11([{ ...first, sources }], version), w);
  assert.deepEqual(withSources(['CC-CEDICT', web]), [first.hanzi]);
  assert.deepEqual(withSources([web, 'CC-CEDICT', 'other']), [first.hanzi]);               // order of the sources does not matter
  assert.deepEqual(withSources(['CC-CEDICT']), []);                                       // CC-CEDICT alone is not enough in 1.1.0
  assert.deepEqual(withSources([web]), []);                                               // the external source alone is not enough
  for (const bad of ['http://dict.example.org/a', 'ftp://dict.example.org/a', 'https://', 'https:///a', 'https://a b.example/c', '//dict.example.org/a', 'dict.example.org', 'HTTP://x.org', '', 'https', 'CC-CEDICT-https://x.org']) {
    assert.deepEqual(withSources(['CC-CEDICT', bad]), [], bad);
  }
  assert.deepEqual(withSources(['CC-CEDICT', 5, null, {}]), []);
  assert.deepEqual(withSources('https://dict.example.org/a'), []);                        // a string instead of a list
  assert.deepEqual(withSources(undefined), []);
  // 1.0.0: CC-CEDICT alone is still accepted (all 66 published records)
  assert.deepEqual(verifiedWords({ ...lexicon, version: '1.0.0', entries: [{ ...first, sources: ['CC-CEDICT'] }] }, w), [first.hanzi]);
  assert.equal(isHttpsSource(web), true);
  assert.equal(isHttpsSource('http://x.org'), false);
});

for (const version of EXTERNAL_VERSIONS) test(`one ${version} record that fails does not hide the others, and a record is judged alone`, () => {
  const second = lexicon.entries[1];
  const w = [...only(first.hanzi), ...only(second.hanzi)];
  const good = (e: typeof first) => ({ ...e, sources: ['CC-CEDICT', web] });
  assert.deepEqual(verifiedWords(v11([good(first), { ...second, sources: ['CC-CEDICT'] }], version), w), [first.hanzi]);
  assert.deepEqual(verifiedWords(v11([good(first), good(second)], version), w), [first.hanzi, second.hanzi].sort());
  assert.deepEqual(verifiedWords(v11([good(second), good(first)], version), w), [first.hanzi, second.hanzi].sort());   // the result does not depend on the order of the records
});

for (const version of EXTERNAL_VERSIONS) test(`${version}: duplicates are dropped whatever their order, number or content, so a word is never published by chance`, () => {
  const w = only(first.hanzi);
  const good = { ...first, sources: ['CC-CEDICT', web] };
  const worse = { ...good, verificationStatus: 'candidate' };
  const other = { ...good, pinyin: 'wrong' };
  for (const entries of [[good, good], [good, worse], [worse, good], [good, other], [other, good], [good, good, good], [good, worse, good], [worse, worse, good], [good, null, good]]) {
    assert.deepEqual(verifiedWords(v11(entries, version), w), [], JSON.stringify(entries.map(e => e && e.verificationStatus)));
  }
  // a different record next to it is not affected
  const second = lexicon.entries[1];
  assert.deepEqual(verifiedWords(v11([good, good, { ...second, sources: ['CC-CEDICT', web] }], version), [...w, ...only(second.hanzi)]), [second.hanzi]);
  // the same in 1.0.0
  assert.deepEqual(verifiedWords({ ...lexicon, entries: [first, { ...first, verificationStatus: 'candidate' }] }, w), []);
  assert.deepEqual(verifiedWords({ ...lexicon, entries: [{ ...first, verificationStatus: 'candidate' }, first] }, w), []);
  // the published lexicon itself has no duplicate
  assert.equal(new Set(lexicon.entries.map((e: { hanzi: string }) => e.hanzi)).size, lexicon.entries.length);
});

for (const version of EXTERNAL_VERSIONS) test(`${version}: exact playability: one dictionary entry with exactly the reviewed reading, whole Han words of three or more characters, one syllable per character`, () => {
  const good = { ...first, sources: ['CC-CEDICT', web] };
  const w = only(first.hanzi);
  assert.equal(w.length, 1);
  assert.deepEqual(verifiedWords(v11([good], version), w), [first.hanzi]);
  assert.deepEqual(verifiedWords(v11([good], version), []), []);                                              // not in the dictionary
  assert.deepEqual(verifiedWords(v11([good], version), [{ ...w[0], pinyin: w[0].pinyin.replace(/\d/, m => String((Number(m) % 4) + 1)) }]), []);   // another tone
  assert.deepEqual(verifiedWords(v11([good], version), [{ ...w[0], pinyin: w[0].pinyin.toUpperCase() }]), []);
  assert.deepEqual(verifiedWords(v11([good], version), [{ ...w[0], pinyin: ` ${w[0].pinyin}` }]), []);        // no trimming or other tolerance
  // the dictionary lists the word twice: with the same reading it is still one reading; with two readings it is ambiguous and not published
  assert.deepEqual(verifiedWords(v11([good], version), [w[0], { ...w[0] }]), [first.hanzi]);
  assert.deepEqual(verifiedWords(v11([good], version), [w[0], { ...w[0], pinyin: 'other1 other2 other3 other4' }]), []);
  assert.deepEqual(verifiedWords(v11([good], version), [{ ...w[0], pinyin: 'other1 other2 other3 other4' }, w[0]]), []);
  // the word itself
  const make = (hanzi: string, pinyin: string, traditional = hanzi) => ({ ...good, hanzi, pinyin, traditional });
  const entry = (hanzi: string, pinyin: string) => ({ ...w[0], simplified: hanzi, pinyin, wordLength: [...hanzi].length });
  assert.deepEqual(verifiedWords(v11([make('自相矛盾', 'zi4 xiang1 mao2 dun4')], version), [entry('自相矛盾', 'zi4 xiang1 mao2 dun4')]), ['自相矛盾']);
  assert.deepEqual(verifiedWords(v11([make('自相矛盾', 'zi4 xiang1 mao2 dun4')], version), [entry('自相矛盾', 'zi4 xiang1 mao2')]), []);                  // reading of another length
  assert.deepEqual(verifiedWords(v11([make('自相', 'zi4 xiang1')], version), [entry('自相', 'zi4 xiang1')]), []);                                      // two characters
  assert.deepEqual(verifiedWords(v11([make('自相矛盾 ', 'zi4 xiang1 mao2 dun4 ')], version), [entry('自相矛盾 ', 'zi4 xiang1 mao2 dun4 ')]), []);       // not only Han
  assert.deepEqual(verifiedWords(v11([make('自相矛A', 'zi4 xiang1 mao2 a1')], version), [entry('自相矛A', 'zi4 xiang1 mao2 a1')]), []);
  assert.deepEqual(verifiedWords(v11([make('自相矛盾', 'zi4 xiang1 mao2 dun4', 'zi')], version), [entry('自相矛盾', 'zi4 xiang1 mao2 dun4')]), []);   // the traditional form must be Han too
  assert.deepEqual(verifiedWords(v11([{ ...good, type: 'proverb' }], version), w), []);
  assert.deepEqual(verifiedWords(v11([{ ...good, type: undefined }], version), w), []);
  assert.deepEqual(verifiedWords(v11([{ ...good, hanzi: undefined }], version), w), []);
  assert.deepEqual(verifiedWords(v11([{ ...good, hanzi: 5 }], version), w), []);
});

test('whatever the data version, every published word is exactly one playable word of the game dictionary and gets its bonus', () => {
  assert.equal(new Set(index).size, index.length);
  assert.deepEqual([...index].sort(), [...index]);                                                    // stored sorted: no dependence on the order of the data
  const byWord = new Map(words.map(w => [w.simplified, w]));
  assert.equal(byWord.size, words.length);
  for (const key of index) {
    const entry = byWord.get(key);
    assert.ok(entry, key);
    assert.ok(isPlayableWord(key), key);
    assert.ok([...key].length >= 3 && entry.pinyin.split(' ').length === [...key].length, key);
    assert.equal(isVerifiedChengyu(key), true);
    assert.equal(wordBonus(key).type, [...key].length >= 5 ? 'long' : 'chengyu', key);
  }
  for (const key of ['', '成语', 'chengyu', '一举两得 ', '一举两得啊']) assert.equal(isVerifiedChengyu(key), false, key);
});

test('the build script reads the version through the shared function, so 1.1.0 and 1.2.0 data and unknown versions behave as tested', () => {
  const build = readFileSync('scripts/build-chengyu.ts', 'utf8');
  assert.match(build, /verifiedWords\(data, dictionary\)/);
  const cwd = mkdtempSync(join(tmpdir(), 'chengyu-'));
  try {
    for (const dir of ['public', 'data', 'src/lib']) mkdirSync(join(cwd, dir), { recursive: true });
    writeFileSync(join(cwd, 'public/dictionary.json'), JSON.stringify(only(first.hanzi)));
    const path = join(cwd, 'src/lib/chengyu-index.json');
    const run = (data: unknown) => {
      writeFileSync(path, JSON.stringify(index));
      writeFileSync(join(cwd, 'data/chengyu-lexicon.json'), JSON.stringify(data));
      execFileSync(process.execPath, ['--import', require.resolve('tsx'), resolve('scripts/build-chengyu.ts')], { cwd, stdio: 'pipe' });
      return JSON.parse(readFileSync(path, 'utf8'));
    };
    for (const version of EXTERNAL_VERSIONS) {
      assert.deepEqual(run(v11([{ ...first, sources: ['CC-CEDICT', web] }], version)), [first.hanzi], version);
      assert.deepEqual(run(v11([{ ...first, sources: ['CC-CEDICT'] }], version)), [], version);
    }
    assert.deepEqual(run({ ...lexicon, version: '9.9.9', entries: [first] }), []);                    // an unknown version replaces a stale index with an empty one
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
