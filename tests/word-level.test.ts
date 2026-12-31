import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { difficulty, shardCount } from '../src/lib/difficulty';
import { wordLevel } from '../src/lib/wordLevel';

test('the packed table gives every spelling of the lexicon exactly its LANG-13 group', () => {
  let checked = 0;
  const wrong: string[] = [];
  const known = new Set<string>();
  for (let i = 0; i < shardCount; i++) {
    for (const [word, code] of Object.entries(JSON.parse(readFileSync(`public/difficulty/v1/${i}.json`, 'utf8')) as Record<string, number>)) {
      if (wordLevel(word) !== difficulty(code)!.group) wrong.push(word);
      known.add(word);
      checked++;
    }
  }
  assert.deepEqual(wrong.slice(0, 10), [], 'stale? node --import tsx scripts/build-word-levels.ts');
  assert.equal(checked, 119437);
  // every word that can be played has a level, so none is ever scored with an arbitrary one
  const dictionary = JSON.parse(readFileSync('public/dictionary.json', 'utf8')) as { simplified: string }[];
  assert.deepEqual(dictionary.filter(w => !known.has(w.simplified)), []);
});

test('familiar words of the three groups', () => {
  for (const w of ['我', '朋友', '学校']) assert.equal(wordLevel(w), 'beginner', w);
  for (const w of ['坚持', '矛盾', '竞争']) assert.equal(wordLevel(w), 'intermediate', w);
  for (const w of ['辩证法', '潜移默化']) assert.equal(wordLevel(w), 'advanced', w);
});
