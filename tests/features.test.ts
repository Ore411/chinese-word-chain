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

test('a game that asks for Advanced scores exactly like Standard when it goes through effectiveChainMode', () => {
  const prev = word('中国', 'zhong1 guo2');
  const idiom = word('国泰民安', 'guo2 tai4 min2 an1', { isChengyu: true });
  const asked = evaluateMove(prev, idiom, new Set(), 30, 30, effectiveChainMode('advanced'));
  const standard = evaluateMove(prev, idiom, new Set(), 30, 30, 'learner');
  assert.deepEqual(asked, standard);
  assert.equal(asked.lengthBonus, 0);
  assert.equal(asked.chengyuBonus, 0);
  assert.equal(asked.totalScore, 15);   // 5 points × 3.0 speed
});

test('the Advanced bonuses are still implemented for a future release', () => {
  const prev = word('中国', 'zhong1 guo2');
  const idiom = word('国泰民安', 'guo2 tai4 min2 an1', { isChengyu: true });
  assert.equal(evaluateMove(prev, idiom, new Set(), 30, 30, 'advanced').totalScore, 30);   // (5 + 5) × 3.0
});
