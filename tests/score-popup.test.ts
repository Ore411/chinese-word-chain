import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  popupPoints, popupLabel, sparkCount, sparkLayout, POPUP_POP_MS, POPUP_SPARKS_MS, POPUP_TOTAL_MS, BIG_HIT_POINTS, SPARKS_NORMAL, SPARKS_BIG,
} from '../src/lib/scorePopup';

const read = (p: string) => readFileSync(p, 'utf-8');
const start = { playedBy: 'start', score: 0 };
const nine = { playedBy: 0, score: 9 };
const half = { playedBy: 1, score: 0.5 };

// ── When a popup is shown ─────────────────────────────────────────────────────

test('display the awarded score once per accepted word, including consecutive equal scores', () => {
  assert.equal(popupPoints(1, [start, nine], 'solo'), 9);
  assert.equal(popupPoints(2, [start, nine, nine], 'solo'), 9);
  assert.equal(popupPoints(2, [start, nine, half], 'pass-and-play'), 0.5);
  assert.equal(popupPoints(2, [start, nine, half], 'vs-computer'), null);
  assert.equal(popupPoints(1, [start, nine], 'vs-computer'), 9);
});

test('the sizes the game really produces all show: +0.5, +9, +15, +21', () => {
  for (const points of [0.5, 9, 15, 21]) assert.equal(popupPoints(1, [start, { playedBy: 0, score: points }], 'solo'), points);
  assert.deepEqual([0.5, 9, 15, 21].map(popupLabel), ['+0.5', '+9', '+15', '+21']);
});

test('no popup on initial snapshot, rejection, clock tick or chain reset', () => {
  assert.equal(popupPoints(0, [start], 'solo'), null);
  assert.equal(popupPoints(2, [start, nine], 'solo'), null);
  assert.equal(popupPoints(2, [start], 'pass-and-play'), null);
  assert.equal(popupPoints(1, [start, { playedBy: 0, score: 0 }], 'solo'), null);   // nothing earned, nothing shown
});

test('Pass & Play rewards both players, Play vs Computer only you, Solo you', () => {
  assert.equal(popupPoints(1, [start, { playedBy: 0, score: 6 }], 'pass-and-play'), 6);
  assert.equal(popupPoints(1, [start, { playedBy: 1, score: 6 }], 'pass-and-play'), 6);
  assert.equal(popupPoints(1, [start, { playedBy: 0, score: 6 }], 'vs-computer'), 6);
  assert.equal(popupPoints(1, [start, { playedBy: 1, score: 6 }], 'vs-computer'), null);
  assert.equal(popupPoints(1, [start, { playedBy: 0, score: 6 }], 'solo'), 6);
});

test('online only the player credited by the server sees the popup', () => {
  const chain = [start, { playedBy: 'player', playerIndex: 2, score: 18 }];
  assert.equal(popupPoints(1, chain, 'online', 2), 18);
  assert.equal(popupPoints(1, chain, 'online', 0), null);
  assert.equal(popupPoints(1, chain, 'online', null), null);
  assert.equal(popupPoints(2, chain, 'online', 2), null);
});

test('a reconnect or update that adds several words at once, or removes words, shows nothing', () => {
  assert.equal(popupPoints(1, [start, nine, nine, nine], 'solo'), null);
  assert.equal(popupPoints(5, [start, nine], 'solo'), null);
});

// ── Timeline and sparks ───────────────────────────────────────────────────────

test('timeline: pops in 0.2 s, sparks at 0.4 s, gone at 1.1 s', () => {
  assert.deepEqual([POPUP_POP_MS, POPUP_SPARKS_MS, POPUP_TOTAL_MS], [200, 400, 1100]);
});

test('a few more sparks from 15 points', () => {
  assert.equal(BIG_HIT_POINTS, 15);
  assert.deepEqual([0.5, 6, 9, 14].map(sparkCount), [SPARKS_NORMAL, SPARKS_NORMAL, SPARKS_NORMAL, SPARKS_NORMAL]);
  assert.deepEqual([15, 18, 21].map(sparkCount), [SPARKS_BIG, SPARKS_BIG, SPARKS_BIG]);
  assert.ok(SPARKS_BIG > SPARKS_NORMAL);
});

test('the spark ring has the right number, fixed positions, and every spark ends before the number is gone', () => {
  for (const n of [SPARKS_NORMAL, SPARKS_BIG]) {
    const ring = sparkLayout(n);
    assert.equal(ring.length, n);
    assert.deepEqual(ring, sparkLayout(n));                               // same hit, same look
    assert.equal(new Set(ring.map(s => `${s.dx},${s.dy}`)).size, n);      // every spark flies somewhere else
    for (const s of ring) {
      assert.ok(s.size > 0 && s.size <= 0.4);
      assert.ok(POPUP_SPARKS_MS + s.delay + 550 <= POPUP_TOTAL_MS, `spark delay ${s.delay} ends after the number`);
    }
  }
});

test('the CSS runs the same timeline as the code: 1.1 s total, pop at 18 %, sparks after 0.4 s, no spark outlives the number', () => {
  const css = read('src/components/scorePopup.module.css');
  assert.match(css, /animation: scoreRise 1\.1s /);
  assert.equal(Math.round(0.18 * POPUP_TOTAL_MS / 10) * 10, POPUP_POP_MS);          // the pop keyframe sits at about 0.2 s
  assert.match(css, /18% +\{ opacity: 1; transform: translateY\(-0\.05em\) scale\(1\.15\)/);
  assert.match(css, /animation: scoreSpark 0\.55s ease-out calc\(0\.4s \+ var\(--delay, 0ms\)\) both/);
  assert.match(css, /100% \{ opacity: 0; transform: translateY\(-0\.85em\)/);         // gone at the end, drifting upward
});

// ── The component ─────────────────────────────────────────────────────────────

test('the number is removed by its own timer, never by animationend (the sparks are children whose animationend bubbles up)', () => {
  const src = read('src/components/ScorePopup.tsx');
  assert.ok(!/onAnimationEnd=|addEventListener\('animationend'/.test(src));
  assert.match(src, /setTimeout\(\(\) => setLast\(l => \(l\.length === last\.length \? \{ \.\.\.l, points: null \} : l\)\), POPUP_TOTAL_MS\)/);
  assert.match(src, /return \(\) => clearTimeout\(timer\)/);                                   // a new hit restarts it
  assert.match(src, /\}, \[last\.length, last\.points\]\)/);                                   // a clock tick or other update does not
  assert.match(src, /<ScorePopupView key=\{last\.length\} ref=\{ref\} points=\{last\.points\} chengyuMs=\{last\.chengyuMs\} \/>/);   // each hit starts a fresh animation
});

test('the popup never takes pointer events and is hidden from screen readers (the message line already says it)', () => {
  const css = read('src/components/scorePopup.module.css');
  assert.match(css, /pointer-events: none/);
  assert.match(css, /user-select: none/);
  assert.match(read('src/components/ScorePopup.tsx'), /aria-hidden="true"/);
});

test('reduced motion: no pop, rise or sparks, only a fade out at 1.1 s', () => {
  const css = read('src/components/scorePopup.module.css');
  const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(block, /\.popup \{[^}]*animation: scoreFade 1\.1s linear both/);
  assert.match(block, /\.spark \{ display: none; \}/);
  assert.match(css, /@keyframes scoreFade \{\s*0%, 75% \{ opacity: 1; \}\s*100% \{ opacity: 0; \}/);
});

test('colours come from the design tokens', () => {
  const css = read('src/components/scorePopup.module.css');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(css));
  for (const t of ['score-fill', 'score-outline', 'score-glow', 'score-spark-core', 'score-spark-edge']) {
    assert.match(read('src/design/tokens.css'), new RegExp(`--tea-${t}:`));
    assert.match(css, new RegExp(`var\\(--tea-${t}\\)`));
  }
});

test('placement: on the score panel, above the input while the keyboard is open, never on the tiles or the input', () => {
  const table = read('src/components/TeahouseTable.tsx');
  assert.match(table, /<div className=\{styles\.info\} data-score-anchor="panel">/);
  assert.match(table, /<div className=\{styles\.entry\} data-score-anchor="entry">/);
  const src = read('src/components/ScorePopup.tsx');
  assert.match(src, /visible\('panel'\)/);
  assert.match(src, /panel \? null : visible\('entry'\)/);                       // the panel is hidden while typing, then the strip above the input
  assert.match(table, /StudyMenu\s+\? <div className=\{styles\.tools\} data-score-anchor="panel">/);
  assert.match(table, /!StudyMenu && <div className=\{styles\.info\}/); // only one panel is mounted
  assert.deepEqual([...table.matchAll(/data-score-anchor="(\w+)"/g)].map(m => m[1]), ['panel', 'panel', 'entry']);   // the mat, its tiles and the input are never an anchor
});

test('wired into the solo / vs computer / pass and play page and into the online room', () => {
  assert.match(read('src/app/game/page.tsx'), /<ScorePopup chain=\{chain\} mode=\{mode\} \/>/);
  assert.match(read('src/app/room/[roomId]/page.tsx'), /<ScorePopup chain=\{roomState\.chain\} mode="online" myIndex=\{myIndex\} \/>/);
});

test('the design-system preview shows the popup for every size', () => {
  const preview = read('src/app/dev/design-system/DesignSystemPreview.tsx');
  assert.match(preview, /import \{ ScorePopupView \} from '@\/components\/ScorePopup'/);
  assert.match(preview, /\[0\.5, 1\.5, 9, 15, 21\]\.map/);
});
