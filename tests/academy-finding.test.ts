import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateMove, CHENGYU_BONUS_POINTS, LENGTH_BONUS_POINTS, LONG_BONUS_POINTS, type WordEntry } from '../src/lib/gameRules';
import { continuationHint } from '../src/lib/continuation';
import { FINDING_STEPS, FINDING_WORD, judge, LESSONS, ONBOARDING_MOVE_NAMES, ONBOARDING_MOVES } from '../src/lib/academy';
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
  assert.equal(judge(start, '机会').move.valid, true);
});

test('the hints name exactly the syllables the stones allow', () => {
  assert.deepEqual([...spellings('旅行')].sort(), ['jin', 'jing', 'qin', 'qing', 'xin', 'xing', 'yin', 'ying']);
  for (const s of spellings('旅行')) if (s !== 'xing') assert.match(lesson('group').hints[0], new RegExp(`\\b${s}\\b`));
  for (const [id, word] of [['single', '朋友'], ['clock', '飞机']] as const) {
    assert.equal(lesson(id).start, word);
    for (const s of spellings(word)) assert.match(lesson(id).hints[0], new RegExp(`\\b${s}\\b`), `${id}: ${s}`);
  }
  const [bonus] = lesson('bonus').hints;
  assert.ok(bonus.includes(`earn ${LENGTH_BONUS_POINTS} extra point`) && bonus.includes(`five or more earn ${LONG_BONUS_POINTS}`) && bonus.endsWith(`earns ${CHENGYU_BONUS_POINTS}.`), bonus);
});

test('the three moves of the welcome are in the order of the strategy', () => {
  assert.deepEqual(ONBOARDING_MOVES.map(m => judge(academyWord(m.prev), m.next).move.connectionType), ['sameCharacter', 'differentTone', 'relatedInitial']);
  assert.equal(ONBOARDING_MOVE_NAMES.length, ONBOARDING_MOVES.length);
});

test('Quick Start names both ways to enter a word and keeps the Chinese keyboard for online games', () => {
  const quick = readFileSync('src/components/academy/QuickStart.tsx', 'utf8');
  assert.match(quick, /Solo, Computer, Pass &amp; Play:<\/b> you need no Chinese keyboard/);
  assert.match(quick, /without tones and without a space: <b>guojia<\/b>/);
  assert.match(quick, /Online:<\/b> you need a Chinese keyboard/);
  assert.match(quick, /<ContinuationRule hint=\{hint\}/);   // the real help of the table, not a drawing of it
});
