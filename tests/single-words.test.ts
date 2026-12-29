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
    // CC-CEDICT capitalizes the Buddha reading of 佛.
    if (w.simplified === '佛') assert.equal(w.pinyin, 'Fo2');
    else assert.match(w.pinyin, /^[a-z:]+[1-5]$/);
    assert.deepEqual([w.pinyin, w.english], selected[w.simplified]);
    const row = [w.simplified, w.pinyin, w.english, '', w.hskLevel ?? ''].join('\t');
    assert.deepEqual(parseDictionary(row).get(w.simplified), w);
  }
  for (const key of '很大不我是他有好小吃喝去来买看') assert.ok(get(key));
  assert.equal(get('好').pinyin, 'hao3');
  assert.equal(get('水').english, 'water');
  assert.ok(!lookup.has('们'));
});

test('every phonetic link of a whitelisted one-character word gives 1 point plus the time bonus: 3 / 2 / 1', () => {
  for (const [a, b, kind] of [
    ['文化', '话', 'samePronunciation'], ['中国', '过', 'differentTone'],
    ['中国', '火', 'relatedInitial'], ['森林', '您', 'relatedInitial'],
  ]) {
    for (const [time, timeBonus] of [[1, 0], [5, 0], [6, 1], [15, 1], [16, 2], [30, 2]]) {
      assert.deepEqual(evaluateMove(get(a), get(b), new Set(), time, 30), {
        valid: true, connectionType: kind, baseScore: 1, bonusScore: 0, bonusType: 'none', levelBonus: 0, level: 'beginner', timeBonus, totalScore: 1 + timeBonus,
      });
    }
  }
  // the sound alone is not enough across groups: 中国 → 多 (d is Tongue Tip) and 中国 → 他 are refused
  assert.equal(evaluateMove(get('中国'), get('多'), new Set()).reason, 'no-connection');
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
  assert.equal(evaluateMove(get('话'), get('话题'), used).totalScore, 6);    // the same character, 4 + 2
  assert.equal(evaluateMove(get('话'), get('花'), used).totalScore, 3);      // huà → huā, a one-character word: 1 + 2
});

test('one-character points survive results, review and ranking', () => {
  const chain = [{ word: get('话'), playedBy: 0, score: 1, connectionType: 'samePronunciation' }];
  assert.equal(deriveResultStats(chain).chainScore, 1);
  assert.equal(reviewWords(chain)[0].connection, 'One-character Word +1');
  assert.equal(rankPlayers([{ id: 'a', name: 'A', score: 10 }, { id: 'b', name: 'B', score: 10.5 }]).winnerId, 'b');
});

test('expanded single-word list uses the selected everyday readings', () => {
  for (const [hanzi, reading] of Object.entries({
    见: 'jian4', 聊: 'liao2', 锅: 'guo1', 虾: 'xia1', 姜: 'jiang1', 甜: 'tian2',
    数: 'shu3', 盛: 'cheng2', 率: 'lu:4', 系: 'ji4', 扇: 'shan4', 血: 'xue4', 呀: 'ya5',
  })) assert.equal(get(hanzi).pinyin, reading);
  for (const key of '们第嗯') assert.ok(!lookup.has(key));
});

test('new singles connect by sound and can lead into longer words', () => {
  const used = new Set(['中国']);
  const move = evaluateMove(get('中国'), get('锅'), used);
  assert.equal(move.totalScore, 4);                                          // guó → guō, one-character word: 1 + 2, and 锅 is Intermediate: + 1
  assert.equal(evaluateMove(get('锅'), get('锅盖'), used).totalScore, 7);    // the same character: 4 + 2, Intermediate + 1
  assert.equal(evaluateMove(get('火锅'), get('锅'), used).reason, 'copied-character');
  used.add('锅');
  assert.equal(evaluateMove(get('中国'), get('锅'), used).reason, 'already-used');
});

test('the whitelist exists once: the game reads the key set of scripts/single-words.json, in the browser and in the Worker', async () => {
  const { SINGLE_WORDS } = await import('../src/lib/singleWords');
  const keys = Object.keys(JSON.parse(readFileSync('scripts/single-words.json', 'utf8')));
  assert.deepEqual([...SINGLE_WORDS].sort(), [...keys].sort());
  assert.equal(SINGLE_WORDS.size, 1120);
  assert.deepEqual([...SINGLE_WORDS].sort(), words.filter(w => w.wordLength === 1).map(w => w.simplified).sort());
  assert.match(readFileSync('src/lib/singleWords.ts', 'utf8'), /from '\.\.\/\.\.\/scripts\/single-words\.json'/);
  assert.match(readFileSync('party/tsconfig.json', 'utf8'), /"resolveJsonModule": true/);
});
