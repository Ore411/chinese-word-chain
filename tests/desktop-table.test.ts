import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPACIOUS_MIN_HEIGHT, isSpacious } from '../src/lib/viewport';

// UI-15 and UI-16: on every roomy screen (desktop windows and tablets, whatever the pointer, with or without the on-screen keyboard) the whole “Continue from” block
// stands directly under the input, centred, and Stop & Review (Solo) sits at the bottom of history. Phones keep the compact layouts of UI-14.
// (UI-15 had this for a desktop with a mouse only, without the keyboard: that assumption is replaced.)

const read = (p: string) => readFileSync(p, 'utf-8');
const css = read('src/components/teahouse.module.css');
const table = read('src/components/TeahouseTable.tsx');
const board = read('src/components/GameBoard.tsx');
const viewportHook = read('src/components/ViewportHeight.tsx');
const swapCss = css.slice(css.indexOf('/* ══ Help under the input'), css.indexOf('/* Academy tables'));
const code = swapCss.replace(/\/\*[\s\S]*?\*\//g, '');

// ── Which screens ──────────────────────────────────────────────────────────────

test('roomy means a window of at least 500 px without the keyboard, or a desktop pointer; a phone is never roomy', () => {
  assert.equal(SPACIOUS_MIN_HEIGHT, 500);
  assert.equal(isSpacious({ idleHeight: 768, desktopPointer: false }), true);     // an iPad sideways, with a trackpad or without
  assert.equal(isSpacious({ idleHeight: 1024, desktopPointer: false }), true);    // an iPad upright
  assert.equal(isSpacious({ idleHeight: 820, desktopPointer: false }), true);
  assert.equal(isSpacious({ idleHeight: 390, desktopPointer: false }), false);    // a phone sideways (844 × 390)
  assert.equal(isSpacious({ idleHeight: 430, desktopPointer: false }), false);    // the largest phone sideways (932 × 430)
  assert.equal(isSpacious({ idleHeight: 844, desktopPointer: false }), true);     // upright phones are not roomy by width: the width rules below keep them out
  assert.equal(isSpacious({ idleHeight: 450, desktopPointer: true }), true);      // a low desktop window with a mouse
  assert.equal(isSpacious({ idleHeight: SPACIOUS_MIN_HEIGHT, desktopPointer: false }), true);
  assert.equal(isSpacious({ idleHeight: SPACIOUS_MIN_HEIGHT - 1, desktopPointer: false }), false);
});

test('the viewport hook publishes data-spacious from the height without the keyboard and the pointer, and removes it again', () => {
  assert.match(viewportHook, /window\.matchMedia\('\(hover: hover\) and \(pointer: fine\) and \(not \(any-pointer: coarse\)\)'\)/);
  assert.match(viewportHook, /root\.toggleAttribute\('data-spacious', isSpacious\(\{ idleHeight: full, desktopPointer: desktopPointer\.matches \}\)\)/);
  assert.match(viewportHook, /root\.removeAttribute\('data-spacious'\)/);
  // `full` is the height while no field had the focus: opening the keyboard cannot turn a tablet into a phone
  assert.match(viewportHook, /const full = fullHeight\[orientation\] \?\? window\.innerHeight;/);
});

test('the swap is for the three columns (sideways, 900 px and wider) and the upright tablet (700 px and wider), for roomy screens only, with and without the keyboard', () => {
  assert.match(code, /@container game \(min-width: 900px\) \{\s+:global\(\[data-orientation='landscape'\]\[data-spacious\]\) \.mat \.continue \{ display: none; \}/);
  assert.match(code, /@container game \(min-width: 700px\) \{\s+:global\(\[data-orientation='portrait'\]\[data-spacious\]\) \.mat \.continue \{ display: none; \}/);
  // every selector of the block names the orientation and data-spacious: a phone (not spacious) is never touched
  const selectors = code.match(/:global\([^)]*\)/g) ?? [];
  assert.ok(selectors.length > 30);
  assert.ok(selectors.every(s => /^:global\(\[data-orientation='(landscape|portrait)'\]\[data-spacious\](\[data-typing\])?\)$/.test(s)), selectors.filter(s => !/data-spacious/.test(s)).join(' | '));
  // the pointer decides nothing in the CSS any more, and the keyboard does not switch the swap off
  assert.doesNotMatch(code, /@media|hover|pointer|:not\(\[data-typing\]\)/);
  // outside the block the copies are hidden, so a phone looks exactly like UI-14
  assert.match(code, /\.deskContinue \{ display: none; \}/);
});

// ── What moves ─────────────────────────────────────────────────────────────────

test('the whole “Continue from” block stands directly under the input, centred, with every part, in the one component', () => {
  assert.match(code, /\.deskContinue \{\s+display: flex; flex-direction: column; align-items: center;/);
  assert.match(table, /function ContinueBlock\(\{ className, hint, lastChar, mode \}/);
  assert.match(table, /<ContinueBlock className=\{styles\.continue\} hint=\{hint\} lastChar=\{current\.lastChar\} mode=\{mode\} \/>/);
  assert.match(table, /<ContinueBlock className=\{styles\.deskContinue\} hint=\{hint\} lastChar=\{current\.lastChar\} mode=\{mode\} \/>/);
  const block = table.slice(table.indexOf('function ContinueBlock'), table.indexOf('export default function TeahouseTable'));
  assert.match(block, /Continue from/);
  assert.match(block, /hint\.syllable/);
  assert.match(block, /<MahjongTile char=\{lastChar\} small last \/>/);
  assert.match(block, /<ContinuationRule hint=\{hint\} mode=\{mode\} \/>/);        // the group name, all stones, the alternatives, the notes and the same-character option
  const entry = table.slice(table.indexOf('className={styles.entry}'));
  assert.ok(entry.indexOf('styles.entryRow') < entry.indexOf('styles.deskContinue') && entry.indexOf('styles.deskContinue') < entry.indexOf('{footer}'));
});

test('with the keyboard open the block has no “Continue from” heading and no group name; the stones, the alternatives, the notes and the same character stay', () => {
  assert.match(code, /:global\(\[data-orientation='landscape'\]\[data-spacious\]\[data-typing\]\) \.deskContinue \.continueFrom,\s*:global\(\[data-orientation='landscape'\]\[data-spacious\]\[data-typing\]\) \.deskContinue \.ruleLabel \{ display: none; \}/);
  assert.match(code, /:global\(\[data-orientation='portrait'\]\[data-spacious\]\[data-typing\]\) \.deskContinue \.continueFrom,\s*:global\(\[data-orientation='portrait'\]\[data-spacious\]\[data-typing\]\) \.deskContinue \.ruleLabel \{ display: none; \}/);
  // nothing else of the block is ever hidden by the layout rules: no stone row, no option, no note
  assert.doesNotMatch(code, /\.(ruleTiles|ruleSame|ruleNote|ruleUnit|ruleInitials|ruleFinals|ruleSlash|rulePlus)\b[^{]*\{[^}]*display: none/);
  assert.match(code, /\.deskContinue \.ruleNote \{ display: block; \}/);
});

test('Stop & Review: the same button in history on a roomy screen (also with the keyboard open), and under the input everywhere else, only in Solo with onFinish', () => {
  assert.match(board, /finish=\{mode === 'solo' && onFinish \? <TeahouseButton variant="secondary" size="sm" fullWidth onClick=\{onFinish\}>Stop & Review Vocabulary<\/TeahouseButton> : undefined\}/);
  assert.equal(board.match(/Stop & Review Vocabulary/g)?.length, 1);
  const history = read('src/components/WordHistory.tsx');
  assert.match(history, /<\/ol>\s*\)\}\s*\{finish && <div className=\{styles\.finish\}>\{finish\}<\/div>\}/);
  assert.match(table, /\{finish && <div className=\{`\$\{styles\.finishInline\} typing:hidden mt-2 short:mt-1 short:\[--tea-button-h-sm:44px\]`\}>\{finish\}<\/div>\}/);
  assert.match(code, /\.finishInline \{ display: none; \}/);
  assert.equal(code.match(/\.history \{ --history-review: block; \}/g)?.length, 2);
  assert.match(read('src/components/wordHistory.module.css'), /\.finish \{\s*display: var\(--history-review, none\);\s*flex: none;/);
  assert.doesNotMatch(table, /styles\.finishDesk/);
  assert.doesNotMatch(read('src/components/MultiplayerBoard.tsx'), /finish=/);
});

test('no control or hint is there twice for a screen reader: the copy that is not shown is display: none in the layout where the other is shown', () => {
  assert.match(code, /\.mat \.continue \{ display: none; \}/);
  assert.match(code, /\.deskContinue \{ display: none; \}/);
  assert.match(css, /\.typingHint \{ display: none !important; \}/);   // the strip above the input of a narrow phone is off in the three columns
});

// ── Room for everything ────────────────────────────────────────────────────────

test('the middle column is centred with auto margins and scrolls from its start; stones and paddings get smaller on low screens, nothing is hidden', () => {
  assert.match(css, /\.center > :first-child \{ margin-top: auto; \}/);
  assert.match(css, /\.center > :last-child \{ margin-bottom: auto; \}/);
  assert.match(css, /justify-content: flex-start; gap: 12px; min-width: 0; min-height: 0; max-height: 100%;/);
  assert.doesNotMatch(css.slice(css.indexOf('/* three columns: the word on a jade mat'), css.indexOf('/* ── On-screen keyboard open')), /\.center \{[^}]*justify-content: center/);
  assert.match(code, /@container game \(min-width: 900px\) and \(max-height: 700px\) \{[\s\S]*?\.deskContinue \.ruleTiles \{ --small-tile-width: 26px;/);
  assert.match(code, /@container game \(min-width: 900px\) and \(max-height: 600px\) \{[\s\S]*?\.deskContinue \.ruleTiles \{ --small-tile-width: 22px;/);
  assert.match(code, /@container game \(min-width: 900px\) and \(max-width: 1100px\) and \(min-height: 601px\) \{[\s\S]*?\.deskContinue \.ruleTiles \{ --small-tile-width: 24px;/);
  assert.match(code, /@container game \(min-width: 700px\) and \(max-height: 700px\) \{[\s\S]*?portrait'\]\[data-spacious\]\) \.deskContinue \.ruleTiles \{ --small-tile-width: 26px;/);
});

test('a tablet sideways with the keyboard (1510 × 342, 1180 × 267, 1024 × 260, 1024 × 230): the seats give way, the message, countdown, input and the stones all stay', () => {
  assert.match(code, /@container game \(min-width: 900px\) and \(max-height: 360px\) \{\s+:global\(\[data-orientation='landscape'\]\[data-spacious\]\[data-typing\]\) \.info \{ display: none; \}/);   // 342 px is covered
  // UI-14's own typing rules for the three columns are the base: the same grid, the countdown and the input in the middle, the word mat and the history at the sides
  assert.match(css, /:global\(\[data-orientation='landscape'\]\[data-typing\]\) \.table \{ grid-template-rows: minmax\(0, 1fr\); grid-template-areas: "word center history"; padding-block: 6px; \}/);
  assert.match(css, /:global\(\[data-typing\]\) \.header \{ display: none; \}/);
  assert.match(css, /:global\(\[data-typing\]\) \.inputWrap \{ --tea-input-h: 46px; \}/);
  assert.equal(table.match(/<Countdown /g)?.length, 1);
  assert.equal(table.match(/<TeahouseInput/g)?.length, 1);
  assert.match(table, /<WordHistory items=\{history\} className=\{styles\.history\} finish=\{finish\} \/>/);                         // history receives the Solo action
});

test('an upright tablet with the keyboard: header, seats and history give way as in UI-14, the block under the input keeps the room, the table scrolls', () => {
  assert.match(css, /:global\(\[data-typing\]\) \.info,\s*:global\(\[data-typing\]\) \.history \{ display: none; \}/);
  assert.match(css, /\.table \{ overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; \}/);
  assert.match(css, /\.mat \{ min-height: min\(210px, 36cqh\); \}/);
});

test('the IME hint stays under the input; seats, points, timer, input, word stones, translation and history are the same elements', () => {
  assert.match(board, /\{imeHint && <div className="mt-2 text-center[^"]*short:hidden typing:hidden">\{imeHint\}<\/div>\}/);
  assert.match(table, /<TeahouseSeats/);
  assert.equal(table.match(/<MahjongMat /g)?.length, 1);
  assert.match(table, /formatDefinition\(current\.english, 2\)/);
});

test('nothing in the layout reads a device name or a pointer in code: the layouts follow the size, the orientation and the roomy flag', () => {
  assert.doesNotMatch(table.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), /userAgent|iPad|iPhone|Android|matchMedia|navigator\./);
  assert.doesNotMatch(read('src/lib/viewport.ts').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), /userAgent|iPad|iPhone|Android/);
  assert.equal(css.match(/\(hover: hover\)/g), null);
});

test('fine tuning after the first tablet check: larger stones with the keyboard on a wide tablet, compact paddings up to 250 px, a flexible history upright, 22 px stones on a 900 × 550 desktop', () => {
  // wide tablet sideways with the keyboard and at least 280 px left: about 29 px stones, 8 px under the input, the short same-character line
  assert.match(code, /@container game \(min-width: 1100px\) and \(min-height: 280px\) \{\s+:global\(\[data-orientation='landscape'\]\[data-spacious\]\[data-typing\]\) \.deskContinue \{ margin-top: 8px; \}\s+:global\([^)]*\) \.deskContinue \.ruleTiles \{ --small-tile-width: 29px;/);
  assert.match(code, /\.deskContinue \.ruleSameMore \{ display: none; \}/);          // “Same character”, the full sentence stays in the aria-label
  // up to 250 px (1024 × 230): smaller paddings, gaps and controls, nothing hidden
  const low = code.slice(code.indexOf('@container game (min-width: 900px) and (max-height: 250px)'), code.indexOf('@container game (min-width: 700px) and (max-height: 640px)'));
  assert.match(low, /\.center \{ gap: 4px; padding-block: 2px 4px; \}/);
  assert.match(low, /--tea-input-h: 44px;/);
  assert.match(low, /--tea-button-h: 44px;/);
  assert.doesNotMatch(low, /display: none/);
  // upright: the history may shrink (flex-shrink 1) so the table is not taller than the screen; a low upright tablet gets a smaller mat and smaller stones
  assert.match(css, /:global\(\[data-orientation='portrait'\]\) \.history \{ flex: 0 1 clamp\(150px, 26cqh, 280px\); min-height: 110px; \}/);
  assert.match(code, /@container game \(min-width: 700px\) and \(max-height: 640px\) \{[\s\S]*?\.history \{ min-height: 96px; \}/);
  // the 24 px rule of the narrow middle only applies from 601 px of height, so 900 × 550 keeps the 22 px of the height rule
  assert.doesNotMatch(code, /\(max-width: 1100px\) \{/);
});

test('short portrait tablets reserve space for the translation and compact phones keep the character option within the mat', () => {
  assert.match(code, /\[data-orientation='portrait'\]\[data-spacious\]\[data-typing\]\) \.mat \{ min-height: 178px;/);
  assert.match(code, /\.deskContinue \.rule \{ flex-flow: row wrap;/);
  const phone = css.slice(css.indexOf('/* On a low phone'), css.indexOf('/* ══ Help under the input'));
  assert.match(phone, /\[data-typing\]:not\(\[data-spacious\]\)\) \.matMain \{\s*flex-direction: row;/);
  assert.match(phone, /\.continue \.ruleNote \{\s*display: block;/);
});
