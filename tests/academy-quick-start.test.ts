import * as nodeModule from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// The four parts of Quick Start, rendered without a browser (CSS modules become the class names themselves)
type Load = (url: string, context: unknown) => unknown;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { load: (url: string, context: unknown, next: Load) => unknown }) => void };
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', shortCircuit: true, source: 'export default new Proxy({}, { get: (_, k) => typeof k === "string" && k !== "then" ? k : undefined });' };
    return next(url, context);
  },
});

test('build, find, stuck, enter: each part shows its lesson', async () => {
  const { default: QuickStart } = await import('../src/components/academy/QuickStart');
  const markup = renderToStaticMarkup(h(QuickStart));
  const page = markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(page, /last character .*first character .*Which word can follow 中国/);
  assert.match(page, /飞 机 fēi j ī airplane .*Same Character.*Which new word starts with 机\?.*机场 jī chǎng airport/);
  assert.match(page, /Stuck on a word.*Two moves never work.*same word again.*Only the last character/);
  assert.match(page, /Play requires Chinese characters.*Chinese Pinyin keyboard.*guojia .*国家 \(guójiā, country\) on your keyboard.*国家 in the box, tap Play/);
  assert.match(page, /Solo, Computer, Pass &amp; Play .*guojia .*regular keyboard.*Find .*国家 .*Play/);
  assert.match(page, /Online, use a Chinese Pinyin keyboard.*There is no Find button/);
  assert.match(page, /Typing ü|How to type ü/);
  assert.match(page, /lvyou.*lvse.*nver/);
  assert.match(markup, /data-deck="idea"/);
  assert.doesNotMatch(page, /undefined|NaN|\[object/);
});

test('the gold tile leads to a playable word, its reading, meaning and base points', async () => {
  const { default: QuickStart } = await import('../src/components/academy/QuickStart');
  const { academyWord, FINDING_WORD, gloss, judge } = await import('../src/lib/academy');
  const before = academyWord(FINDING_WORD);
  const { move } = judge(before, '机场');
  assert.equal(move.connectionType, 'sameCharacter');
  assert.equal(move.baseScore, 4);
  assert.deepEqual(gloss('机场'), { pinyin: 'jī chǎng', meaning: 'airport' });
  const markup = renderToStaticMarkup(h(QuickStart));
  const clue = markup.match(/<section[^>]*aria-label="Find a word of your own"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(clue);
  const text = clue.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  assert.ok(text.includes(`Start your next word with ${before.lastChar}.`));
  assert.ok(text.includes('Try 机场 (jīchǎng) – airport.'));
  assert.ok(text.includes(`+${move.baseScore} base points`));
  assert.match(text, /j \+ i = ji/);
  assert.doesNotMatch(markup, /any reading|2\+ syllables|Tongue Body/i);
});

test('a normal table keeps its full hint while the Academy can focus on sounds without giving away an answer', async () => {
  const { ContinuationRule } = await import('../src/components/TeahouseTable');
  const { continuationHint } = await import('../src/lib/continuation');
  const hint = continuationHint('fei1 ji1', '机')!;
  const full = renderToStaticMarkup(h(ContinuationRule, { hint }));
  const study = renderToStaticMarkup(h(ContinuationRule, { hint, mode: 'study' }));
  const sounds = renderToStaticMarkup(h(ContinuationRule, { hint, mode: 'sounds' }));
  assert.match(full, /2\+ syllables · any reading/);
  assert.match(study, /Or start a word with .*机/);
  assert.doesNotMatch(study + sounds, /any reading|syllables|Tongue Body/i);
  assert.doesNotMatch(sounds, /机/);
  for (const html of [full, study, sounds]) {
    assert.match(html, /aria-label="j, q, x, y plus i"/);
    assert.doesNotMatch(html, /机场/);
  }
});
