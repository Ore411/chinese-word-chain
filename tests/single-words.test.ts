import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateMove, findValidMoves, type WordEntry } from '../src/lib/gameRules';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { deriveResultStats, rankPlayers, reviewWords } from '../src/lib/results';
import { parseDictionary } from '../party/src/dictionary';

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
const lookup = new Map(words.map(w => [w.simplified, w]));
const get = (key: string) => lookup.get(key)!;

test('single words have one selected reading and the same online representation', () => {
  const selected = JSON.parse(readFileSync('scripts/single-words.json', 'utf8'));
  const singles = words.filter(w => w.wordLength === 1);
  assert.equal(singles.length, Object.keys(selected).length);
  for (const w of singles) {
    assert.equal(w.firstChar, w.lastChar);
    assert.match(w.pinyin, /^[a-z:]+[1-5]$/);
    assert.deepEqual([w.pinyin, w.english], selected[w.simplified]);
    const row = [w.simplified, w.pinyin, w.english, '', w.hskLevel ?? ''].join('\t');
    assert.deepEqual(parseDictionary(row).get(w.simplified), w);
  }
  for (const key of '很大不我是他有好小吃喝去来买看') assert.ok(get(key));
  assert.equal(get('好').pinyin, 'hao3');
  assert.equal(get('水').english, 'water');
  assert.ok(!lookup.has('们'));
});

test('all phonetic links give a fixed half point at any speed in both rulesets', () => {
  for (const [a, b, kind] of [
    ['文化', '话', 'samePronunciation'], ['中国', '过', 'differentTone'],
    ['中国', '火', 'relatedInitial'], ['中国', '多', 'sameFinal'],
  ]) {
    for (const mode of ['learner', 'advanced'] as const) for (const time of [1, 15, 30]) {
      assert.deepEqual(evaluateMove(get(a), get(b), new Set(), time, 30, mode), {
        valid: true, connectionType: kind, baseScore: 0.5, totalScore: 0.5,
        speedMultiplier: 1, chengyuBonus: 0, lengthBonus: 0,
      });
    }
  }
});

test('human and computer moves exclude copies, repeats and unrelated sounds', () => {
  const prev = get('文化'), used = new Set(['画']);
  assert.equal(evaluateMove(prev, get('化'), used).reason, 'copied-character');
  assert.equal(evaluateMove(get('中国'), get('国'), used).reason, 'copied-character');
  assert.equal(evaluateMove(prev, get('画'), used).reason, 'already-used');
  assert.equal(evaluateMove(prev, get('水'), used).reason, 'no-connection');
  const pool = [...'化画水话'].map(get);
  assert.deepEqual(findValidMoves(prev, pool, used), [get('话')]);
  assert.equal(pickComputerMove(prev, pool, used), get('话'));
  assert.equal(evaluateMove(get('话'), get('话题'), used).totalScore, 15);
  assert.equal(evaluateMove(get('话'), get('花'), used).totalScore, 0.5);
});

test('half points survive results, review and ranking', () => {
  const chain = [{ word: get('话'), playedBy: 0, score: 0.5, connectionType: 'samePronunciation' }];
  assert.equal(deriveResultStats(chain).chainScore, 0.5);
  assert.equal(reviewWords(chain)[0].connection, 'Same pronunciation +0.5');
  assert.equal(rankPlayers([{ id: 'a', name: 'A', score: 10 }, { id: 'b', name: 'B', score: 10.5 }]).winnerId, 'b');
});
