import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onlineSeatState } from '../src/lib/tableSeats';

const read = (p: string) => readFileSync(p, 'utf-8');
const table = read('src/components/TeahouseTable.tsx');
const tableCss = read('src/components/teahouse.module.css');
const board = read('src/components/GameBoard.tsx');
const online = read('src/components/MultiplayerBoard.tsx');
const feedback = read('src/components/MoveFeedback.tsx');

const player = (over: Partial<{ eliminated: boolean; connected: boolean; lives: number; timeouts: number }> = {}) =>
  ({ eliminated: false, connected: true, lives: 2, timeouts: 1, ...over });

test('an online seat shows what it showed before: out, offline, lives (hearts) or missed turns', () => {
  assert.deepEqual(onlineSeatState(player({ eliminated: true, connected: false }), 3), { note: 'out' });   // out wins over offline
  assert.deepEqual(onlineSeatState(player({ connected: false }), 3), { note: 'offline' });
  assert.deepEqual(onlineSeatState(player({ lives: 2 }), 3), { lives: 2 });
  assert.deepEqual(onlineSeatState(player({ lives: -1 }), 3), { lives: 0 });
  assert.deepEqual(onlineSeatState(player({ timeouts: 2 }), null), { strikes: 2 });
});

test('all four modes use the one table and the shared Teahouse pieces', () => {
  assert.match(board, /<TeahouseTable/);
  assert.match(online, /<TeahouseTable/);
  assert.match(table, /<TeahouseSeats/);
  assert.match(table, /<TeahouseProgress/);
  assert.match(table, /<TeahouseInput/);
  assert.match(table, /<TeahouseButton variant="icon"/);
  assert.match(table, /<TeahouseButton className=\{styles\.play\}/);
  assert.match(board, /<TeahouseButton variant="secondary" size="sm" fullWidth onClick=\{onFinish\}>Stop & Review Vocabulary</);
  assert.match(board, /<MoveFeedback/);
  assert.match(online, /<MoveFeedback/);
  assert.match(feedback, /<TeahouseNotification compact tone=\{score === undefined \? 'error' : 'success'\}/);
  assert.doesNotMatch(board + online, /#[0-9a-fA-F]{6}\b/);                           // no inline colours left in the boards
});

test('the table styles use design tokens only and the last tile remains highlighted', () => {
  assert.doesNotMatch(tableCss, /#[0-9a-fA-F]{3,8}\b/);
  assert.match(tableCss, /var\(--tea-/);
  assert.match(tableCss, /\.continueTile \{ flex: none; text-shadow: none; \}/);
  assert.match(table, /last=\{i === characters.length - 1\}/);
  assert.doesNotMatch(tableCss, /continueChar/);
  assert.match(table, /<MahjongTile char=\{lastChar\} small last \/>/);                    // in ContinueBlock, fed with current.lastChar
  assert.match(table, /lastChar=\{current\.lastChar\}/);
  assert.match(read('src/components/mahjongTile.module.css'), /\.small \{ --w: var\(--small-tile-width, 30px\);/);
});

test('the keyboard layout is kept: the countdown above the input, header (and, upright, seats and history) hidden, one countdown', () => {
  assert.match(tableCss, /:global\(\[data-typing\]\) \.header \{ display: none; \}/);
  assert.match(tableCss, /:global\(\[data-typing\]\) \.info,\s*:global\(\[data-typing\]\) \.history \{ display: none; \}/);
  assert.doesNotMatch(tableCss, /typingTimer/);                                        // no second countdown for the keyboard any more
  assert.equal((table.match(/<Countdown /g) ?? []).length, 1);                         // one component, one place: above the input
  assert.ok(table.indexOf('<Countdown') > table.indexOf('{notice}') && table.indexOf('<Countdown') < table.indexOf('<TeahouseInput'));
  assert.equal((table.match(/role="timer"/g) ?? []).length, 1);
  assert.match(table, /aria-label=\{`\$\{timeRemaining\} seconds left, time bonus \$\{timeBonus\}`\}/);   // same announcement
  assert.match(feedback, /className=\{score === undefined \? 'mb-2' : 'typing:hidden mb-2'\}/);                                // the points banner is hidden while typing
  assert.match(board, /typing:hidden/);
});

test('the input keeps its handlers, label and unset autofill attributes (Pinyin composition is not touched)', () => {
  assert.match(table, /onChange=\{e => \{ setRemind\(false\); onInput\(e\.target\.value\); \}\}/);
  assert.match(table, /onKeyDown=\{handleKeyDown\}/);                                // the table keeps the IME Enter out, then the board's own handler runs
  assert.match(table, /onCompositionStart=\{\(\) => \{ composing\.current = true; \}\}/);
  assert.match(table, /onCompositionEnd=/);
  assert.match(table, /aria-label="Your word in Chinese"/);
  for (const attr of ['autoComplete', 'autoCorrect', 'autoCapitalize', 'spellCheck']) assert.match(table, new RegExp(`${attr}=\\{undefined\\}`));
  assert.doesNotMatch(table, /onEnter=/);                                              // Enter is still handled by the board
  for (const file of ['src/components/ViewportHeight.tsx', 'src/lib/viewport.ts']) assert.ok(read(file).length > 0);
});

test('local and online moves share wording and show the authoritative points', () => {
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf8'), /'not-found': 'Word not found in our dictionary.'/);
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf8'), /'already-used': 'This word has already been played.'/);
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf8'), /'no-connection': 'This word doesn’t match the previous tile.'/);
  assert.match(online, /onlineMoveErrorText\(error\)/);
  assert.match(online, /score=\{scored\.score\}/);
  assert.match(board, /moveBreakdown\(result\.baseScore, result\.timeBonus, result\.totalScore, result\.bonusScore, result\.bonusType, result\.levelBonus\)/);
  assert.match(online, /moveBreakdown\(points, scored\.timeBonus, scored\.score, bonus, bonusType, scored\.levelBonus\)/);
  assert.match(board, /score=\{result.totalScore\}/);
});

test('the seats show every player (up to ten) without scrolling, mark whose turn it is without colour, and name the state to screen readers', () => {
  const seats = read('src/components/teahouse/TeahouseSeats.tsx');
  const css = read('src/components/teahouse/teahouseSeats.module.css');
  assert.match(seats, /Math\.min\(Math\.max\(seats\.length, 1\), 5\)/);                // at most five columns: ten seats make two rows
  assert.match(seats, /seats\.length <= 2 \? 'wide' : seats\.length <= 4 \? 'stack' : 'compact'/);
  assert.match(seats, /aria-current=\{seat\.active \? 'true' : undefined\}/);
  assert.match(seats, /styles\.pennant/);                                              // a shape, not only a colour
  assert.match(seats, /role="img" aria-label=\{count\(seat\.lives, 'life', 'lives'\)\}/);
  assert.doesNotMatch(css, /overflow-x/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
});

test('the countdown reserves a fixed readout including two seconds digits and the time bonus', () => {
  assert.match(tableCss, /\.seconds \{ flex: 0 0 [\d.]+em;/);
  assert.match(tableCss, /\.seconds > span:first-child \{ width: 2ch;/);
  assert.match(table, /<span>\{timeRemaining\}<\/span>s · \+<span>\{timeBonus\}<\/span>/);
});

test('both clocks restart on a new word, interpolate between ticks and stop for the computer', () => {
  const progress = read('src/components/teahouse/TeahouseProgress.tsx');
  assert.equal(table.match(/<Countdown key=\{current\.simplified\} paused=\{timerPaused\}/g)?.length, 1);   // one countdown, always above the input
  assert.match(board, /timerPaused=\{isComputerThinking\}/);
  assert.match(table, /durationSeconds=\{paused \? undefined : turnSeconds\}/);
  assert.match(progress, /easing: 'linear'/);
  assert.match(progress, /animation\.cancel\(\)/);
  assert.match(progress, /animation\.currentTime = elapsed/);
});
