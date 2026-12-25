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

// ── UI-19: the study screens beside the new compact sign ──────────────────────────────────────────

test('both study screens use the compact sign of UI-18, and only the shell\'s opt-in rule sets its width', () => {
  const screen = read('src/components/study/StudyScreen.tsx');
  assert.equal(screen.match(/<TeahouseScreen /g)?.length, 2);                       // the session and its end
  assert.equal(screen.match(/<TeahouseScreen [^>]*compactSign>/g)?.length, 2);
  assert.match(screen, /subtitle="Study Flashcards" backHref="\/vocabulary" backLabel="Back to My Vocabulary" fill compactSign>/);
  assert.match(screen, /subtitle="Study Flashcards" backHref="\/vocabulary" backLabel="Back to My Vocabulary" fill wide compactSign>/);
  const css = read('src/components/study/studyScreen.module.css');
  assert.doesNotMatch(css, /\.sign\b|hangingSign|--sign-min/);                        // the sign is not styled here: the shared opt-in rule is more specific than HangingSign's and has the minimum width
  const shell = read('src/components/teahouse/teahouseScreen.module.css');
  assert.match(shell, /^\.chrome \.sign \{ width: var\(--sign-w\); max-width: 100%; \}/m);             // since UI-20 the width is one variable for every screen
  assert.match(shell, /\.compactSign \{ --sign-w: max\(var\(--sign-min\), /);
});

test('a new card starts at the top of the scroll, whatever the last card\'s offset was', () => {
  const screen = read('src/components/study/StudyScreen.tsx');
  assert.match(screen, /viewportRef=\{viewportRef\} stretch>/);                       // the scroll's reading area is reachable
  assert.match(screen, /useEffect\(\(\) => \{ viewportRef\.current\?\.scrollTo\(\{ top: 0 \}\); \}, \[cardSeq\]\);/);
  assert.equal(screen.match(/setCardSeq\(n => n \+ 1\);/g)?.length, 2);               // after every grade (Again included) and when a new session starts
  const grade = screen.slice(screen.indexOf('function handleGrade'), screen.indexOf('const current = queue[0];\n  const studying'));
  assert.match(grade, /setCardSeq\(n => n \+ 1\);[\s\S]*afterGrade\(queue, grade, updated\)/);
  // the learning logic around it is as before
  assert.match(grade, /const updated = store\.gradeWord\(current\.hanzi, grade\) \?\? current;/);
  assert.match(grade, /if \(next\.counted\) setReviewedCount\(c => c \+ 1\);/);
});

test('a long meaning scrolls to its last line, and the focus and the card survive a rotation (the layouts differ in CSS only)', () => {
  const css = read('src/components/study/studyScreen.module.css');
  assert.match(css, /^\.answer \{ flex: 1 1 0; min-height: 8\.5rem; padding: 0 0 var\(--tea-space-6\);/m);   // the last line clears the fade at the foot of the paper
  const screen = read('src/components/study/StudyScreen.tsx');
  assert.match(screen, /<TeahouseScroll[^>]* stretch>/);
  // one tree for every layout: nothing is rendered twice or decided in JavaScript by orientation
  assert.doesNotMatch(screen, /matchMedia|orientation|innerWidth|innerHeight/);
  assert.match(screen, /\[studying, revealed, current\?\.hanzi\]\);/);                  // the focus effect does not depend on the layout
});

test('an iPad sideways: progress and buttons left, the paper right at full height; desktop and upright keep the stacked layout; phones are as before', () => {
  const css = read('src/components/study/studyScreen.module.css');
  assert.match(css, /@media \(orientation: landscape\) and \(max-height: 520px\), \(orientation: landscape\) and \(pointer: coarse\) and \(min-height: 521px\) and \(max-height: 900px\) \{\s+\.layout \{ display: grid; flex: 1; min-height: 0; grid-template-columns: minmax\(0, 1fr\) var\(--study-column, 21rem\);/);
  assert.match(css, /\.layout \.scrollSlot \{ grid-column: 2; grid-row: 1 \/ span 2; width: 100%; max-width: var\(--study-max, 21rem\); min-height: 0;/);
  assert.match(css, /\(max-height: 900px\) \{ \.layout \{ --study-column: min\(26rem, 46%\); --study-max: 26rem; \} \}/);
  assert.match(css, /^\.layout \{ display: contents; \}/m);                             // outside the media queries: the stacked column
  // the answer buttons sit in the column of the screen and are never on the paper
  assert.match(css, /\.actions \{ grid-column: 1; grid-row: 2; align-self: start; width: 100%; margin: 0; \}/);
});

test('the end of a session scrolls on a low screen, and the way back stays reachable; empty and caught-up keep their buttons', () => {
  const css = read('src/components/study/studyScreen.module.css');
  assert.match(css, /^\.done \{[^}]*justify-content: flex-start;[^}]*overflow-y: auto; overscroll-behavior: contain;/m);
  assert.doesNotMatch(css.match(/^\.done \{[^}]*\}/m)![0], /justify-content: center/);
  assert.match(css, /^\.done > :first-child \{ margin-top: auto; \}/m);
  assert.match(css, /^\.done > :last-child \{ margin-bottom: auto; \}/m);
  const screen = read('src/components/study/StudyScreen.tsx');
  assert.match(screen, /<TeahouseButton href="\/vocabulary" fullWidth>Back to My Vocabulary<\/TeahouseButton>/);
  assert.match(screen, /Start Solo Practice/);
  assert.match(screen, /Study all words anyway/);
  assert.match(screen, /All caught up!/);
  assert.match(screen, /No saved words yet/);
  assert.match(screen, /\{reviewedCount\} done · \{queue\.length\} left/);
});
