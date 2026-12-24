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
  assert.equal(move.totalScore, 12);   // 4 × 3: no bonus for the idiom or for its length
});
