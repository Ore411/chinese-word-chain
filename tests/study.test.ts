import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterGrade, hanziSizeClass } from '../src/lib/study';
import { defaultSrs, previewInterval, schedule } from '../src/lib/srs';

const read = (path: string) => readFileSync(path, 'utf-8');

test('"Again" puts the card at the end and does not count it; "Good" and "Easy" take it out and count it', () => {
  const q = ['a', 'b', 'c'];
  assert.deepEqual(afterGrade(q, 'again', 'a*'), { queue: ['b', 'c', 'a*'], counted: false, finished: false });
  assert.deepEqual(afterGrade(q, 'good', 'a*'), { queue: ['b', 'c'], counted: true, finished: false });
  assert.deepEqual(afterGrade(q, 'easy', 'a*'), { queue: ['b', 'c'], counted: true, finished: false });
});

test('the session is finished when the last card is graded Good or Easy, never by Again', () => {
  assert.equal(afterGrade(['a'], 'good', 'a').finished, true);
  assert.equal(afterGrade(['a'], 'easy', 'a').finished, true);
  assert.deepEqual(afterGrade(['a'], 'again', 'a*'), { queue: ['a*'], counted: false, finished: false });
  assert.deepEqual(afterGrade([], 'good', 'x'), { queue: [], counted: false, finished: false });
});

test('a whole session: every card is counted exactly once and the repeated card comes back', () => {
  let queue = ['a', 'b', 'c'];
  let counted = 0;
  const steps: ['again' | 'good' | 'easy', string][] = [['again', 'a'], ['good', 'b'], ['easy', 'c'], ['good', 'a']];
  for (const [grade, card] of steps) {
    assert.equal(queue[0], card);
    const next = afterGrade(queue, grade, card);
    queue = next.queue;
    if (next.counted) counted++;
  }
  assert.equal(counted, 3);
  assert.deepEqual(queue, []);
});

test('the intervals on the buttons are the ones the scheduler calculates (nothing is made up on the screen)', () => {
  const srs = schedule(schedule(defaultSrs(new Date('2026-01-01')), 'good'), 'good');   // two reviews in a row
  assert.equal(previewInterval(srs, 'again'), '<10 min');
  assert.equal(previewInterval(srs, 'good'), `${schedule(srs, 'good').intervalDays} days`);
  assert.equal(previewInterval(srs, 'easy'), `${schedule(srs, 'easy').intervalDays} days`);
});

test('short words are big, an idiom or a long expression smaller', () => {
  assert.equal(hanziSizeClass('好'), 'xl');
  assert.equal(hanziSizeClass('网球'), 'xl');
  assert.equal(hanziSizeClass('自行车'), 'lg');
  assert.equal(hanziSizeClass('画蛇添足'), 'md');
  assert.equal(hanziSizeClass('一个头两个大'), 'sm');
  assert.equal(hanziSizeClass('中华人民共和国'), 'xs');
  assert.equal(hanziSizeClass('𠮷野家'), 'lg');   // a character outside the basic block still counts as one
});

test('the screen: pinyin and meaning are only in the page after "Show answer"; buttons wood, jade and gold; no emoji, no bright colours', () => {
  const screen = read('src/components/study/StudyScreen.tsx');
  assert.match(screen, /\{revealed && \(\s*<>\s*<p className=\{styles\.pinyin\}>\{current\.pinyin\}<\/p>\s*<p className=\{styles\.meaning\}>\{formatDefinition\(current\.meaning\)\}<\/p>/);
  assert.equal([...screen.matchAll(/current\.pinyin|current\.meaning/g)].length, 2, 'the answer is written in one place only');
  assert.match(screen, /grade: 'again', label: 'Again', variant: 'secondary'/);   // wood
  assert.match(screen, /grade: 'good', label: 'Good', variant: 'primary'/);       // jade
  assert.match(screen, /grade: 'easy', label: 'Easy', variant: 'reward'/);        // gold
  assert.doesNotMatch(screen, /\p{Extended_Pictographic}/u);
  const css = read('src/components/study/studyScreen.module.css');
  assert.ok(/var\(--tea-/.test(css));
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, 'colours come from the --tea-* tokens');
  assert.match(css, /var\(--tea-font-hanzi\)/);
});

test('the learning logic was not touched: the screen still saves with gradeWord and shows previewInterval', () => {
  const page = read('src/components/study/StudyScreen.tsx');
  assert.match(page, /gradeWord: \(hanzi, grade\) => gradeWord\(hanzi, grade\)/);
  assert.match(page, /previewInterval\(ensureSrs\(current\), grade\)/);
  assert.match(read('src/app/vocabulary/study/page.tsx'), /<StudyScreen \/>/);
});
