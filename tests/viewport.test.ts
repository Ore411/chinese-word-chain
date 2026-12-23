import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeViewportLayout } from '../src/lib/viewport';

const FULL = 664; // iPhone portrait in Chrome with the toolbar showing

const layout = (focused: boolean, view: { height: number; offsetTop: number; scale?: number } | null, inner = FULL) =>
  computeViewportLayout({ focused, innerHeight: inner, fullHeight: FULL, view });

test('without a keyboard the screen fills the window', () => {
  assert.deepEqual(layout(false, { height: FULL, offsetTop: 0 }), { typing: false, top: 0, height: FULL });
  assert.deepEqual(layout(true, { height: FULL, offsetTop: 0 }), { typing: false, top: 0, height: FULL });
});

test('keyboard open: the screen takes the visible area above the keyboard', () => {
  assert.deepEqual(layout(true, { height: 330, offsetTop: 0 }), { typing: true, top: 0, height: 330 });
  assert.deepEqual(layout(true, { height: 330, offsetTop: 280 }), { typing: true, top: 280, height: 330 });
});

test('BUG-02: the pan arrives before the visible height has shrunk (first frames of the keyboard animation)', () => {
  // Before the fix this returned top 0, which left the whole table above the visible area
  const early = layout(true, { height: FULL, offsetTop: 280 });
  assert.equal(early.top, 280);
  assert.equal(early.typing, true); // compact layout at once: the green table first, not the header and score panel
  const later = layout(true, { height: 330, offsetTop: 280 });
  assert.equal(later.top, 280);
  assert.equal(later.typing, true);
});

test('BUG-02: the screen follows the visible area on every new reading (stale values cannot survive)', () => {
  const readings = [{ height: 500, offsetTop: 120 }, { height: 420, offsetTop: 200 }, { height: 330, offsetTop: 280 }, { height: 330, offsetTop: 40 }];
  for (const v of readings) {
    const l = layout(true, v);
    assert.equal(l.top, v.offsetTop);
    assert.equal(l.height, v.height);
    // the screen always ends exactly at the bottom of the visible area
    assert.equal(l.top + l.height, v.offsetTop + v.height);
  }
});

test('keyboard closed: back to the full window even while the view is still panned', () => {
  assert.deepEqual(layout(false, { height: 330, offsetTop: 280 }), { typing: false, top: 0, height: FULL });
});

test('BUG-02b: first thing seen with the keyboard is the table, never the full-height header layout', () => {
  // Phone screenshot: header, score panel and feedback filled the space above the keyboard
  for (const v of [{ height: FULL, offsetTop: 2 }, { height: FULL - 40, offsetTop: 150 }, { height: 420, offsetTop: 0 }]) {
    assert.equal(layout(true, v).typing, true);
  }
});

test('browser bars alone are not a keyboard', () => {
  assert.deepEqual(layout(true, { height: FULL - 60, offsetTop: 0 }), { typing: false, top: 0, height: FULL });
});

test('pinch zoom is not the keyboard', () => {
  assert.deepEqual(layout(true, { height: 300, offsetTop: 200, scale: 2.2 }).typing, true); // height rule is unchanged
  assert.deepEqual(layout(true, { height: FULL, offsetTop: 200, scale: 2 }), { typing: false, top: 0, height: FULL });
  assert.equal(layout(false, { height: FULL, offsetTop: 200 }).typing, false); // no focus, no keyboard
});

test('a negative offset (overscroll bounce) never moves the screen above the page', () => {
  assert.equal(layout(true, { height: 330, offsetTop: -12 }).top, 0);
});

test('browsers without visualViewport keep the full window', () => {
  assert.deepEqual(layout(true, null), { typing: false, top: 0, height: FULL });
});

test('landscape: remembered full height decides what counts as a keyboard', () => {
  const l = computeViewportLayout({ focused: true, innerHeight: 390, fullHeight: 390, view: { height: 160, offsetTop: 0 } });
  assert.deepEqual(l, { typing: true, top: 0, height: 160 });
});

// ── With the keyboard open the countdown bar replaces the points banner ──
import { readFileSync } from 'node:fs';

test('keyboard layout: a countdown bar above the input, the points banner hidden, errors still shown', () => {
  const css = readFileSync('src/components/teahouse.module.css', 'utf-8');
  assert.match(css, /\.typingTimer\s*\{\s*display:\s*none/);                       // hidden on the normal layout
  assert.match(css, /:global\(\[data-typing\]\)\s+\.typingTimer\s*\{\s*display:\s*flex/); // shown while typing
  const table = readFileSync('src/components/TeahouseTable.tsx', 'utf-8');
  assert.ok(table.indexOf('styles.typingTimer') > table.indexOf('{notice}'), 'bar sits under the notice, above the input');
  const board = readFileSync('src/components/GameBoard.tsx', 'utf-8');
  const valid = board.slice(board.indexOf('if (result.valid)'), board.indexOf('const reason: InvalidReason'));
  assert.match(valid, /typing:hidden/);                                              // points banner
  assert.doesNotMatch(board.slice(board.indexOf('const reason: InvalidReason'), board.indexOf('const SUBMODE_LABELS')), /typing:hidden/); // error banner stays
});
