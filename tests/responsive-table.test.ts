import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildHistory, type HistoryChainEntry } from '../src/lib/wordHistory';
import { COMPOSITION_GRACE_MS, isSubmitEnter } from '../src/lib/ime';
import { computeViewportLayout, stableOrientation } from '../src/lib/viewport';

// UI-14: one table for every mode, laid out by its real size and by how the device is held. Rules, points, timer logic, engine, dictionary and the
// multiplayer protocol are not touched (the last test checks the files).

const read = (p: string) => readFileSync(p, 'utf-8');
const css = read('src/components/teahouse.module.css');
const historyCss = read('src/components/wordHistory.module.css');
const table = read('src/components/TeahouseTable.tsx');

// ── The word history ───────────────────────────────────────────────────────────

const word = (simplified: string, pinyin = 'x1', english = 'x') => ({ simplified, pinyin, english });
const chain: (HistoryChainEntry & { by?: string })[] = [
  { word: word('采取', 'cai3 qu3', 'to adopt'), playedBy: 'start', score: 0 },
  { word: word('取消', 'qu3 xiao1', 'to cancel'), playedBy: 0, score: 12 },
  { word: word('消息', 'xiao1 xi5', 'news'), playedBy: 1, score: 8 },
  { word: word('息怒', 'xi1 nu4', 'to calm down'), playedBy: 'start', score: 0, newChain: 'dead-end' },
  { word: word('怒气', 'nu4 qi4', 'anger'), playedBy: 0, score: 4 },
];

test('the history lists every earlier word, newest first, without the word on the table, with the player and the points', () => {
  const items = buildHistory(chain, e => (e.playedBy === 0 ? 'You' : 'Computer'));
  assert.deepEqual(items.map(i => i.hanzi), ['息怒', '消息', '取消', '采取']);               // 怒气 is on the table: not in the list
  assert.deepEqual(items.map(i => [i.by, i.score]), [[null, null], ['Computer', 8], ['You', 12], [null, null]]);
  assert.deepEqual(items.map(i => i.start), ['new-chain', null, null, 'start']);            // chain starts are marked, the first word as well as a New Chain
  assert.equal(new Set(items.map(i => i.key)).size, items.length);
  assert.equal(items[1].pinyin, 'xiao1 xi5');
  assert.equal(items[1].english, 'news');
});

test('the history is empty at the start of a game, and its length follows the chain (a long game keeps every word)', () => {
  assert.deepEqual(buildHistory([chain[0]], () => 'x'), []);
  assert.deepEqual(buildHistory([], () => 'x'), []);
  const long = Array.from({ length: 200 }, (_, i) => ({ word: word(`词${i}`), playedBy: i === 0 ? 'start' : 0, score: i } as HistoryChainEntry));
  const items = buildHistory(long, () => 'You');
  assert.equal(items.length, 199);
  assert.equal(items[0].hanzi, '词198');
  assert.equal(items.at(-1)!.hanzi, '词0');
});

test('the player name is asked only for words somebody played, so offline and online can name them their own way', () => {
  const asked: string[] = [];
  buildHistory(chain, e => { asked.push(e.word.simplified); return 'n'; });
  assert.deepEqual(asked.sort(), ['取消', '消息'].sort());   // 怒气 is the word on the table and not in the list
});

test('both boards feed the same history to the one table, and the table no longer has a "previous word" line', () => {
  assert.match(read('src/components/GameBoard.tsx'), /buildHistory\(chain, entry => playerName\(entry\.playedBy as 0 \| 1\)\)/);
  assert.match(read('src/components/MultiplayerBoard.tsx'), /buildHistory\(chain, entry => nameOf\(entry\.playerIndex\)\)/);
  assert.match(table, /<WordHistory items=\{history\} className=\{styles\.history\} finish=\{finish\} \/>/);
  assert.doesNotMatch(table, /previous/);
  assert.doesNotMatch(css, /\.previous|\.previousText|\.smallTiles/);
});

test('the history component: a section with a bar (aria-expanded), a jade mat, a scrolling list of rows, tags for chain starts, an empty message', () => {
  const src = read('src/components/WordHistory.tsx');
  assert.match(src, /<section ref=\{root\} className=\{`\$\{styles\.root\} \$\{className \?\? ''\}`\} data-open=\{open\} aria-label="Word history">/);
  assert.match(src, /aria-expanded=\{open\} aria-controls=\{bodyId\}/);
  assert.match(src, /<MahjongMat className=\{styles\.mat\}>/);
  assert.match(src, /<ol className=\{styles\.list\} aria-label="Earlier words, newest first" tabIndex=\{0\}>/);
  assert.match(src, /START_LABEL = \{ start: 'Chain start', 'new-chain': 'New chain' \}/);
  assert.match(src, /No earlier words yet/);
  assert.match(src, /scrollIntoView\(\{ block: 'nearest'/);                                // opened on a phone: brought into view
  assert.match(src, /formatDefinition\(item\.english, 2\)/);                                // the same translation as on the word mat
  assert.match(src, /toToneMarks\(item\.pinyin\)/);
  assert.doesNotMatch(src, /line-clamp|slice\(|truncate/);                                  // nothing cut off by code
  assert.doesNotMatch(historyCss, /line-clamp|text-overflow: ellipsis|white-space: nowrap;[^}]*\.meaning/);
  assert.match(historyCss, /\.list \{[^}]*overflow-y: auto;[^}]*overflow-wrap: anywhere/);
  assert.match(historyCss, /\.meaning \{[^}]*\}/);
});

// ── The layout is chosen by the real size and the way the device is held ─────────

test('one column under 560 px wide whatever the height; two columns sideways from 560 to 899 px; three columns sideways from 900 px', () => {
  // the landscape layouts exist only for data-orientation=landscape, and only inside their width windows
  assert.match(css, /@container game \(min-width: 560px\) and \(max-width: 899px\) \{\s+:global\(\[data-orientation='landscape'\]\) \.table \{\s+display: grid;/);
  assert.match(css, /@container game \(min-width: 900px\) \{\s+:global\(\[data-orientation='landscape'\]\) \.table \{\s+display: grid;/);
  assert.match(css, /grid-template-areas: "head head head" "word center history";/);
  assert.match(css, /grid-template-areas: "head head" "word info" "word entry" "word history";/);
  // nothing in the layout reads the aspect ratio of the window (the keyboard changes it), only the stable orientation
  assert.doesNotMatch(css, /aspect-ratio/);
  assert.doesNotMatch(historyCss, /aspect-ratio/);
  assert.doesNotMatch(css, /@media \(orientation/);
  // the upright tablet: one column, the history a mat of its own
  assert.match(css, /@container game \(min-width: 700px\) \{\s+:global\(\[data-orientation='portrait'\]\) \.table \{ max-width: 46rem; \}/);
  assert.match(historyCss, /@container game \(min-width: 700px\) \{\s+:global\(\[data-orientation='portrait'\]\) \.toggle \{ display: none; \}/);
  assert.match(historyCss, /@container game \(min-width: 900px\) \{\s+:global\(\[data-orientation='landscape'\]\) \.toggle \{ display: none; \}/);
});

test('the layouts follow the device, never a device name: no user agent, no device list', () => {
  for (const file of ['src/components/TeahouseTable.tsx', 'src/components/ViewportHeight.tsx', 'src/lib/viewport.ts', 'src/components/WordHistory.tsx']) {
    assert.doesNotMatch(read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), /userAgent|iPhone|iPad|Android|navigator\.platform/, file);   // code, not comments
  }
  assert.match(css, /container: game \/ size/);
  assert.match(read('src/components/ViewportHeight.tsx'), /window\.visualViewport/);
  assert.match(read('src/app/game/page.tsx'), /h-\[var\(--app-height,100dvh\)\]/);
});

test('every layout is the same elements: one input, one countdown, one word mat, so rotating keeps the game, the text and the focus', () => {
  assert.equal(table.match(/<TeahouseInput/g)?.length, 1);
  assert.equal(table.match(/<Countdown /g)?.length, 1);
  assert.equal(table.match(/<MahjongMat /g)?.length, 1);
  assert.equal(table.match(/<WordHistory /g)?.length, 1);
  assert.doesNotMatch(table, /innerWidth|matchMedia|useMediaQuery|window\.screen/);            // no layout decision in React, so nothing remounts on rotation
  // the word comes first in the document (reading order), the controls after it
  assert.ok(table.indexOf('styles.mat') < table.indexOf('styles.center') && table.indexOf('styles.center') < table.indexOf('<WordHistory'));
});

test('the one-column layout scrolls instead of squeezing: a safe mat height, a scrolling table, the history reachable', () => {
  assert.match(css, /\.table \{ overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; \}/);
  assert.match(css, /\.mat \{ min-height: min\(210px, 36cqh\); \}/);                                   // the word mat never falls to 0 px
  assert.match(css, /@container game \(max-width: 699px\) \{\s+\.history\[data-open='true'\] \{ flex: 0 0 min\(34cqh, 15rem\); min-height: 9rem; \}/);
  assert.match(css, /:global\(\[data-typing\]\) \.mat \{ min-height: 60px; \}/);                      // the strip above the keyboard
  assert.doesNotMatch(css, /\.mat \{[^}]*min-height: 0[^}]*\}\s*\n\s*:global\(\[data-orientation='portrait'\]/);
});

test('sideways with two columns: the right column scrolls if it must, and an opened history is a panel over it, above the seats and the messages', () => {
  assert.match(css, /overflow-y: auto;\s+\/\* if the right column is ever taller than the screen/);
  assert.match(css, /\.history\[data-open='true'\] \{ grid-row: 2 \/ span 3; grid-column: 2; align-self: stretch; max-height: none; \}/);
  assert.match(css, /:global\(\[data-orientation='landscape'\]\[data-typing\]\) \.history\[data-open='true'\] \{ grid-row: 1 \/ span 3; \}/);
  assert.match(historyCss, /:global\(\[data-orientation='landscape'\]\) \.root\[data-open='true'\] \{ position: relative; z-index: 5;/);   // the bar can always close it
  assert.match(historyCss, /\.mat \{ flex: 1; min-height: 0; \}/);
});

test('the opened mat uses the full width (display: block, not flex), with a centred title', () => {
  assert.doesNotMatch(historyCss, /\.mat[^{}]*\{[^}]*display: flex/);
  assert.match(historyCss, /\.root \.mat,\s*:global\(\[data-orientation='landscape'\]\) \.root:not\(\[data-open='true'\]\) \.mat \{ display: block; \}/);
  assert.match(historyCss, /\.title \{[^}]*text-align: center/);
});

test('the three columns: the same height for both mats, the middle column wider, padding so no focus ring is cut, short input texts, a compact button', () => {
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) minmax\(350px, 1\.05fr\) minmax\(0, 0\.95fr\);/);
  assert.match(css, /\.mat,\s*:global\(\[data-orientation='landscape'\]\) \.history \{ align-self: center; height: min\(100%, 40rem\); \}/);
  assert.match(css, /align-self: center; padding: 10px 14px 18px; overflow-y: auto;/);                  // room for the focus ring and the glow of a refused word
  assert.match(css, /\.play \{ width: 80px; \}/);
  assert.match(css, /\.inputWrap \.input::placeholder \{ font-size: var\(--tea-text-md\); \}/);
});

test('the keyboard: the header goes everywhere, seats and history upright, the seats first when the height is short; the layout keeps its columns sideways', () => {
  assert.match(css, /@container game \(min-width: 560px\) \{\s+:global\(\[data-orientation='landscape'\]\[data-typing\]\) \.info \{ display: flex; \}/);
  assert.match(css, /@container game \(min-width: 560px\) and \(max-height: 330px\) \{\s+:global\(\[data-orientation='landscape'\]\[data-typing\]\) \.info \{ display: none; \}/);
  assert.match(css, /grid-template-areas: "word center history"; padding-block: 6px;/);
  // under 560 px wide: always the one column, the hint above the input, the entry sticky, whatever the height is
  assert.match(css, /@container game \(max-width: 559px\) \{\s+:global\(\[data-typing\]\) \.mat \{ min-height: 60px; \}\s+:global\(\[data-typing\]\) \.entry \{ position: sticky; bottom: 0; \}/);
});

test('every colour comes from a token', () => {
  assert.equal(historyCss.match(/#[0-9a-fA-F]{3,8}\b/g), null);
  assert.equal(css.match(/#[0-9a-fA-F]{3,8}\b/g), null);
});

// ── The keyboard and the orientation ───────────────────────────────────────────

test('an upright phone stays upright with the keyboard open: 375 × 667 with 340 px left is not sideways', () => {
  const idle = { width: 375, orientation: 'portrait' as const };
  assert.equal(stableOrientation({ focused: true, innerWidth: 375, innerHeight: 340, idle }), 'portrait');
  assert.equal(stableOrientation({ focused: true, innerWidth: 768, innerHeight: 540, idle: { width: 768, orientation: 'portrait' } }), 'portrait');   // a tablet with 540 px left
  assert.equal(stableOrientation({ focused: true, innerWidth: 1024, innerHeight: 260, idle: { width: 1024, orientation: 'landscape' } }), 'landscape');
  assert.equal(stableOrientation({ focused: true, innerWidth: 844, innerHeight: 185, idle: { width: 844, orientation: 'landscape' } }), 'landscape');
  // without a keyboard the size decides; a new width (a rotation, a resized window) is read again, even with the focus in the field
  assert.equal(stableOrientation({ focused: false, innerWidth: 375, innerHeight: 667, idle: null }), 'portrait');
  assert.equal(stableOrientation({ focused: false, innerWidth: 844, innerHeight: 390, idle: { width: 390, orientation: 'portrait' } }), 'landscape');
  assert.equal(stableOrientation({ focused: true, innerWidth: 844, innerHeight: 390, idle: { width: 390, orientation: 'portrait' } }), 'landscape');
  assert.equal(stableOrientation({ focused: true, innerWidth: 390, innerHeight: 300, idle: null }), 'landscape');   // nothing known: the numbers decide
});

test('the viewport hook publishes the orientation on <html> next to data-typing, measured at once and removed again', () => {
  const src = read('src/components/ViewportHeight.tsx');
  assert.match(src, /stableOrientation\(\{ focused, innerWidth: window\.innerWidth, innerHeight: window\.innerHeight, idle: idleShape \}\)/);
  assert.match(src, /root\.setAttribute\('data-orientation', orientation\)/);
  assert.match(src, /root\.removeAttribute\('data-orientation'\)/);
  assert.match(src, /measure\(\);   \/\/ the orientation is known before the first paint of the game/);
  assert.match(src, /fullHeight\[orientation\] = window\.innerHeight/);
  // the keyboard arithmetic is as before
  assert.deepEqual(computeViewportLayout({ focused: true, innerHeight: 667, fullHeight: 667, view: { height: 340, offsetTop: 0 } }), { typing: true, top: 0, height: 340 });
  assert.deepEqual(computeViewportLayout({ focused: false, innerHeight: 667, fullHeight: 667, view: { height: 667, offsetTop: 0 } }), { typing: false, top: 0, height: 667 });
});

// ── IME ──────────────────────────────────────────────────────────────────────────

test('Enter while an IME composes never submits: Chrome (isComposing), Safari (keyCode 229 after compositionend), and a moment after compositionend', () => {
  const enter = { key: 'Enter', isComposing: false, keyCode: 13 };
  assert.equal(isSubmitEnter(enter, false, -1), true);                                      // a plain Enter submits
  assert.equal(isSubmitEnter(enter, true, -1), false);                                      // between compositionstart and compositionend
  assert.equal(isSubmitEnter({ ...enter, isComposing: true }, false, -1), false);           // Chrome, Firefox: the event says so
  assert.equal(isSubmitEnter({ ...enter, keyCode: 229 }, false, -1), false);                // Safari: the confirming Enter has keyCode 229
  assert.equal(isSubmitEnter(enter, false, 5), false);                                      // Safari: compositionend came first, 5 ms ago
  assert.equal(isSubmitEnter(enter, false, COMPOSITION_GRACE_MS - 1), false);
  assert.equal(isSubmitEnter(enter, false, COMPOSITION_GRACE_MS), true);                    // the next, real Enter
  assert.equal(isSubmitEnter(enter, false, 5000), true);
  assert.equal(isSubmitEnter({ key: 'a' }, false, -1), false);                              // other keys are not submits
});

test('the table filters Enter with the composition state before any board sees it, and both boards keep their own 229 guard', () => {
  assert.match(table, /import \{ hasUmlaut, isSubmitEnter, needsCharacters \} from '@\/lib\/ime';/);
  assert.match(table, /if \(e\.key === 'Enter' && !isSubmitEnter\(e, composing\.current, compositionEnded\.current < 0 \? -1 : performance\.now\(\) - compositionEnded\.current\)\) return;/);
  assert.match(table, /if \(rejectUnconverted\(\)\) \{ e\.preventDefault\(\); return; \}/);
  assert.match(table, /onClick=\{find\}/);
  assert.match(table, /onClick=\{play\}/);
  assert.match(table, /onCompositionStart=\{\(\) => \{ composing\.current = true; \}\}/);
  assert.match(table, /onCompositionEnd=\{\(\) => \{ composing\.current = false; compositionEnded\.current = performance\.now\(\); \}\}/);
  for (const board of ['src/components/GameBoard.tsx', 'src/components/MultiplayerBoard.tsx']) {
    assert.match(read(board), /e\.key === 'Enter' && !e\.nativeEvent\.isComposing && e\.nativeEvent\.keyCode !== 229/, board);
  }
  // the play button is a click, never a key: it is not affected, and it still needs text
  assert.match(table, /disabled=\{inputDisabled \|\| !input\.trim\(\)\}/);
});

// ── Not touched ──────────────────────────────────────────────────────────────────

test('modes keep their own features around the one table: seats and lives, the stop button, the notices and the New Chain message', () => {
  const board = read('src/components/GameBoard.tsx');
  assert.match(board, /lives: mode === 'pass-and-play' \? lives\[p\]/);
  assert.match(board, /Stop & Review Vocabulary/);
  assert.match(board, /<NewChainNotice/);
  assert.match(board, /<FeedbackBanner/);
  assert.match(read('src/components/MultiplayerBoard.tsx'), /onlineSeatState\(p, livesMode\)/);
  assert.match(table, /<TeahouseSeats/);
  assert.match(table, /data-score-anchor="panel"/);
  assert.match(table, /data-score-anchor="entry"/);
  assert.match(table, /\{footer\}/);
});

test('a portrait tablet with room above the keyboard keeps its word history below the input', () => {
  assert.match(css, /@container game \(min-width: 700px\) and \(min-height: 500px\) \{\s+:global\(\[data-orientation='portrait'\]\[data-typing\]\) \.history \{ display: flex/);
});

test('the countdown uses the existing progress bar and speed multiplier', () => {
  assert.match(read('src/components/teahouse/TeahouseProgress.tsx'), /durationSeconds/);                // the countdown bar is the one of UI-07
  assert.match(table, /calcSpeedMultiplier\(timeRemaining, turnSeconds\)/);
});
