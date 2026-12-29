import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULESET_CHOICE, effectiveChainMode } from '../src/lib/features';
import { evaluateMove, type WordEntry } from '../src/lib/gameRules';

const word = (simplified: string, pinyin: string, extra: Partial<WordEntry> = {}): WordEntry => {
  const chars = [...simplified];
  return { simplified, pinyin, english: '', firstChar: chars[0], lastChar: chars.at(-1)!, wordLength: chars.length, isChengyu: false, hskLevel: null, ...extra };
};

test('Standard is always used while the ruleset choice is off', () => {
  assert.equal(RULESET_CHOICE, false);
  assert.equal(effectiveChainMode('learner'), 'learner');
  assert.equal(effectiveChainMode('advanced'), 'learner');   // old links, old clients, rooms saved earlier
  assert.equal(effectiveChainMode(undefined), 'learner');
  assert.equal(effectiveChainMode(null), 'learner');
});

test('Standard and Advanced score exactly the same: the mode is not an input of the scoring any more', () => {
  const prev = word('中国', 'zhong1 guo2');
  const idiom = word('国泰民安', 'guo2 tai4 min2 an1', { isChengyu: true });
  const move = evaluateMove(prev, idiom, new Set(), 30, 30);
  assert.equal('lengthBonus' in move, false);
  assert.equal('chengyuBonus' in move, false);
  // GAME-11: the word bonus is the same for both modes and never read from the dictionary's isChengyu guess: with or without the flag the score is the same
  const plain = evaluateMove(prev, { ...idiom, isChengyu: false }, new Set(), 30, 30);
  assert.equal(move.totalScore, plain.totalScore);
  assert.equal(move.totalScore, 4 + move.bonusScore + move.levelBonus + 2);
  // a verified Chengyu earns +2: 统一 → 一举两得 with the full time bonus = 4 + 2 + 1 (Intermediate) + 2
  const verified = evaluateMove(word('统一', 'tong3 yi1'), word('一举两得', 'yi1 ju3 liang3 de2', { isChengyu: false }), new Set(), 30, 30);
  assert.deepEqual([verified.bonusType, verified.bonusScore, verified.totalScore], ['chengyu', 2, 9]);
});
