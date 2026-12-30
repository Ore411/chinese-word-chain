import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateMove, LENGTH_BONUS_POINTS, LONG_BONUS_POINTS, type WordEntry } from '../src/lib/gameRules';
import { continuationHint } from '../src/lib/continuation';
import { FINDING_STEPS, FINDING_WORD, judge, LESSONS } from '../src/lib/academy';
import { academyLookup, academyWord } from '../src/lib/academy/dictionary';
import { gloss } from '../src/lib/academy/gloss';

// ACA-08: from tapping to finding a word. What the lessons say about the help on the table is compared with the help itself.
const byWord = new Map((JSON.parse(readFileSync('public/dictionary.json', 'utf8')) as WordEntry[]).map(e => [e.simplified, e]));
const spellings = (word: string) => {
  const e = academyWord(word);
  return new Set(continuationHint(e.pinyin, e.lastChar)!.units.flatMap(u => u.finals.flatMap(f => u.initials.map(i => i + f))));
};
const lesson = (id: string) => LESSONS.find(l => l.id === id)!;

test('look, listen, stones: every step has one right answer of its own kind, and all words are explained and in the extract', () => {
  assert.deepEqual(FINDING_STEPS.map(s => s.id), ['look', 'listen', 'stones']);
  const start = byWord.get(FINDING_WORD)!;
  for (const s of FINDING_STEPS) {
    const right = s.choices.filter(w => { const m = evaluateMove(start, byWord.get(w)!, new Set([FINDING_WORD]), 30, 30); return m.valid && (s.links as string[]).includes(m.connectionType); });
    assert.equal(right.length, 1, s.id);
    for (const w of s.choices) { assert.ok(academyLookup(w), w); assert.ok(gloss(w)?.meaning, w); }
  }
});

test('repeating the word and copying only its last character are refused', () => {
  const start = academyWord(FINDING_WORD);
  assert.equal(judge(start, FINDING_WORD).move.reason, 'already-used');
  assert.equal(judge(start, start.lastChar, { lookup: w => byWord.get(w) }).move.valid, false);
  assert.equal(judge(start, '机场').move.valid, true);
});

test('the hints name exactly the syllables the stones allow', () => {
  assert.equal(lesson('group').start, '今天');
  for (const s of spellings('今天')) if (s !== 'tian') assert.match(lesson('group').hints[0], new RegExp(`\\b${s}\\b`), s);
  for (const [id, word] of [['single', '朋友'], ['clock', '飞机']] as const) {
    assert.equal(lesson(id).start, word);
    for (const s of spellings(word)) assert.match(lesson(id).hints[0], new RegExp(`\\b${s}\\b`), `${id}: ${s}`);
  }
  const [bonus] = lesson('bonus').hints;
  assert.ok(bonus.includes(`earn ${LENGTH_BONUS_POINTS} extra point`) && bonus.includes(`five or more earn ${LONG_BONUS_POINTS}`), bonus);
});

test('Quick Start names both ways to enter a word and keeps the Chinese keyboard for online games', () => {
  const quick = readFileSync('src/components/academy/QuickStart.tsx', 'utf8');
  assert.doesNotMatch(quick, /need no Chinese keyboard/i);
  assert.match(quick, /Online, use a Chinese Pinyin keyboard.*There is no Find button/);
  assert.match(quick, /<ContinuationRule hint=\{hint\}/);   // the real help of the table, not a drawing of it
});

test('the bank and luggage example in All rules is valid even when 行 changes sound', () => {
  const bank = byWord.get('银行')!;
  const luggage = byWord.get('行李')!;
  assert.equal(bank.pinyin, 'yin2 hang2');
  assert.equal(luggage.pinyin, 'xing2 li5');
  const move = evaluateMove(bank, luggage, new Set(['银行']));
  assert.equal(move.connectionType, 'sameCharacter');
  assert.equal(move.baseScore, 4);
  assert.equal(evaluateMove(bank, byWord.get('行')!, new Set(['银行'])).valid, false);
});
