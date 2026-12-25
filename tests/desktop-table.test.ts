import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// UI-15: only the desktop three-column table changes. The whole "Continue from" block stands directly under the input, centred; Stop & Review (Solo) is at the
// bottom left of the word mat. Everything else (seats, points, timer, input, word stones, translation, history, logic) and every touch device stay as in UI-14.

const read = (p: string) => readFileSync(p, 'utf-8');
const css = read('src/components/teahouse.module.css');
const table = read('src/components/TeahouseTable.tsx');
const board = read('src/components/GameBoard.tsx');
const desktopCss = css.slice(css.indexOf('/* ══ Desktop (UI-15)'));

test('the desktop rules apply only to a real desktop: sideways, 900 px and wider, hover + fine pointer, and no touch anywhere', () => {
  assert.ok(css.includes('/* ══ Desktop (UI-15)'));
  assert.match(desktopCss, /@media \(hover: hover\) and \(pointer: fine\) and \(not \(any-pointer: coarse\)\) \{\s+@container game \(min-width: 900px\) \{/);
  // every desktop rule needs the landscape orientation as well
  const rules = desktopCss.slice(desktopCss.indexOf('@media'));
  const globals = rules.match(/:global\([^)]*\)[^{,]*/g) ?? [];
  assert.ok(globals.length >= 8);
  assert.ok(globals.every(g => g.startsWith(":global([data-orientation='landscape']:not([data-typing]))")), globals.join(' | '));
  // the three conditions appear once, together; a tablet with a trackpad (any-pointer: coarse) and a phone keep UI-14
  assert.equal(desktopCss.replace(/\/\*[\s\S]*?\*\//g, '').match(/any-pointer: coarse/g)?.length, 1);
  // with the keyboard open (data-typing on <html>) the swap is off, even with a fine pointer: only :not([data-typing]) mentions it, UI-14 shows then
  assert.equal(desktopCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:not\(\[data-typing\]\)/g, '').match(/data-typing/g), null);
  assert.doesNotMatch(desktopCss, /max-width: 8|max-width: 7|min-width: 7|min-width: 5/);   // no other layout is touched
  // outside the media query the copies are hidden, so the touch layouts are exactly as before
  assert.match(desktopCss, /\.deskContinue, \.finishDesk \{ display: none; \}/);
});

test('on the desktop the “Continue from” block leaves the mat and stands under the input, centred, with every part', () => {
  assert.match(desktopCss, /\.mat \.continue \{ display: none; \}/);
  assert.match(desktopCss, /\.deskContinue \{\s+display: flex; flex-direction: column; align-items: center;/);
  // it reads well at any desktop height: the compact rules of the mat that hide the label, the note and the “Continue from” row do not apply to it
  assert.match(desktopCss, /\.deskContinue \.continueFrom \{ display: flex; \}/);
  assert.match(desktopCss, /\.deskContinue \.ruleLabel,\s*:global\(\[data-orientation='landscape'\]:not\(\[data-typing\]\)\) \.deskContinue \.ruleNote \{ display: block; \}/);
  // in the DOM: the one component, with the last character, the pinyin, the group, all stones, the alternatives and the same-character option inside
  assert.match(table, /function ContinueBlock\(\{ className, hint, lastChar \}/);
  assert.match(table, /<ContinueBlock className=\{styles\.continue\} hint=\{hint\} lastChar=\{current\.lastChar\} \/>/);
  assert.match(table, /<ContinueBlock className=\{styles\.deskContinue\} hint=\{hint\} lastChar=\{current\.lastChar\} \/>/);
  const block = table.slice(table.indexOf('function ContinueBlock'), table.indexOf('export default function TeahouseTable'));
  assert.match(block, /Continue from/);
  assert.match(block, /hint\.syllable/);
  assert.match(block, /<MahjongTile char=\{lastChar\} small last \/>/);
  assert.match(block, /<ContinuationRule hint=\{hint\} \/>/);                              // group name, stones, alternatives, same character: all inside the rule
  // placed directly under the input row, before the IME hint
  const entry = table.slice(table.indexOf('className={styles.entry}'));
  assert.ok(entry.indexOf('styles.entryRow') < entry.indexOf('styles.deskContinue') && entry.indexOf('styles.deskContinue') < entry.indexOf('{footer}'));
});

test('Stop & Review: the same button, at the bottom left of the mat on a desktop and under the input elsewhere, only in Solo with onFinish', () => {
  assert.match(board, /finish=\{mode === 'solo' && onFinish \? <TeahouseButton variant="secondary" size="sm" fullWidth onClick=\{onFinish\}>Stop & Review Vocabulary<\/TeahouseButton> : undefined\}/);
  assert.equal(board.match(/Stop & Review Vocabulary/g)?.length, 1);                          // the board writes it once
  assert.match(table, /\{finish && <div className=\{styles\.finishDesk\}>\{finish\}<\/div>\}/);   // inside the word mat, after the scrolling region: bottom left
  assert.match(table, /\{finish && <div className=\{`\$\{styles\.finishInline\} typing:hidden mt-2 short:mt-1 short:\[--tea-button-h-sm:44px\]`\}>\{finish\}<\/div>\}/);   // as before under the input
  assert.match(desktopCss, /\.finishInline \{ display: none; \}/);
  assert.match(desktopCss, /\.finishDesk \{ display: block; flex: none; align-self: center;/);                // horizontally centred at the bottom of the mat
  // the other modes pass no `finish`
  assert.doesNotMatch(read('src/components/MultiplayerBoard.tsx'), /finish=/);
});

test('no control is there twice for a screen reader: the copy that is not shown is display: none in the layout where the other is shown', () => {
  // the mat copy of the block and the inline Stop button are hidden on the desktop; the desktop copies are hidden everywhere else
  assert.match(desktopCss, /\.mat \.continue \{ display: none; \}/);
  assert.match(desktopCss, /\.finishInline \{ display: none; \}/);
  assert.doesNotMatch(css.slice(0, css.indexOf('/* ══ Desktop (UI-15)')), /\.deskContinue|\.finishDesk \{ display: (block|flex)/);   // nothing of the desktop outside its media query
  assert.match(desktopCss, /\.deskContinue, \.finishDesk \{ display: none; \}/);
  // and the older strip above the input (UI-13) is already hidden in the three-column layout
  assert.match(css, /\.typingHint \{ display: none !important; \}/);
});

test('the IME hint stays under the input; seats, points, timer, input, the word stones, the translation and the history are the same elements', () => {
  assert.match(board, /\{imeHint && <div className="mt-2 text-center[^"]*short:hidden typing:hidden">\{imeHint\}<\/div>\}/);
  assert.match(table, /<TeahouseSeats/);
  assert.equal(table.match(/<TeahouseInput/g)?.length, 1);
  assert.equal(table.match(/<Countdown /g)?.length, 1);
  assert.equal(table.match(/<MahjongMat /g)?.length, 1);
  assert.match(table, /<WordHistory items=\{history\} className=\{styles\.history\} \/>/);
  assert.match(table, /formatDefinition\(current\.english, 2\)/);
  assert.equal(table.match(/<div className=\{styles\.tiles\}/g)?.length, 1);
});

test('nothing in the layout reads a device: the desktop is told by the pointer media features only', () => {
  assert.doesNotMatch(table.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), /userAgent|iPad|iPhone|Android|matchMedia|navigator\./);
  assert.doesNotMatch(desktopCss, /userAgent|ipad|iphone|android/i);
  assert.equal(css.match(/\(hover: hover\)/g)?.length, 1);
});

test('the middle column is safely scrollable at low heights: centred with auto margins (not justify-content: center), compact stones and padding', () => {
  // justify-content: center would push the seats out of the top of a scrolling column; auto margins centre only when there is room
  const three = css.slice(css.indexOf('/* three columns: the word on a jade mat'), css.indexOf('/* ── On-screen keyboard open'));
  assert.match(three, /justify-content: center;/);
  assert.doesNotMatch(three, /\.center > :(first|last)-child/);
  assert.match(desktopCss, /\.center \{ justify-content: flex-start; \}/);
  assert.match(desktopCss, /\.center > :first-child \{ margin-top: auto; \}/);
  assert.match(desktopCss, /\.center > :last-child \{ margin-bottom: auto; \}/);
  assert.match(three, /align-self: center; padding: 10px 14px 18px; overflow-y: auto;/);
  // compact desktop rules for low windows and narrow middles
  assert.match(desktopCss, /@container game \(min-width: 900px\) and \(max-height: 700px\) \{[\s\S]*?\.deskContinue \.ruleTiles \{ --small-tile-width: 26px;/);
  assert.match(desktopCss, /@container game \(min-width: 900px\) and \(max-height: 600px\) \{[\s\S]*?\.deskContinue \.ruleTiles \{ --small-tile-width: 22px;/);
  assert.match(desktopCss, /@container game \(min-width: 900px\) and \(max-width: 1100px\) and \(min-height: 601px\) \{[\s\S]*?\.deskContinue \.ruleTiles \{ --small-tile-width: 24px;/);
  // nothing is hidden by the compact rules: stones, label, note and the option stay
  const compact = desktopCss.slice(desktopCss.indexOf('/* low windows and narrow middle columns'));
  assert.doesNotMatch(compact, /display: none/);
});

test('a tablet with the simulated keyboard (1024 × 260) stays UI-14: the desktop swap needs no data-typing, no coarse pointer', () => {
  // UI-14 rules for the typing landscape layout are untouched and are not overridden by a desktop rule
  assert.match(css, /:global\(\[data-orientation='landscape'\]\[data-typing\]\) \.table \{ grid-template-rows: minmax\(0, 1fr\); grid-template-areas: "word center history"; padding-block: 6px; \}/);
  assert.match(css, /@container game \(min-width: 560px\) and \(max-height: 330px\) \{\s+:global\(\[data-orientation='landscape'\]\[data-typing\]\) \.info \{ display: none; \}/);
  assert.match(desktopCss, /\(not \(any-pointer: coarse\)\)/);
});
