import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { popupInfo, popupPoints, keepInside, POPUP_POP_MS, POPUP_TOTAL_MS, CHENGYU_LABEL_SPARKS, SPARKS_NORMAL } from '../src/lib/scorePopup';
import { planReward, chengyuAccentMs, type RewardInfo } from '../src/lib/moveReward';
import { linkPoints } from '../src/lib/gameRules';

// AUDIO-04: the “成语 Chengyu” label of the points popup, for every own accepted move with bonusType chengyu, timed to the last rising pipa tone.

const read = (p: string) => readFileSync(p, 'utf-8');
const start = { playedBy: 'start', score: 0 };
const move = (over: Record<string, unknown> = {}) => ({ playedBy: 0, score: 18, connectionType: 'sameCharacter', speedMultiplier: 3, bonusType: 'chengyu', word: { wordLength: 4 }, ...over });
const COMBOS = [1, 2, 3, 4].flatMap(base => [1, 2, 3].flatMap(speed => [3, 7, 20].map(total => ({ base, speed, total }))));
const CONNECTION_OF = { 1: 'relatedInitial', 2: 'relatedInitial', 3: 'samePronunciation', 4: 'sameCharacter' } as const;
const entryFor = ({ base, speed, total }: { base: number; speed: number; total: number }) => move({ score: total, speedMultiplier: speed, connectionType: base === 1 ? 'relatedInitial' : CONNECTION_OF[base as 1 | 2 | 3 | 4], word: { wordLength: base === 1 ? 1 : 4 } });

test('every own accepted Chengyu shows the label, whatever it scored, at any multiplier and even ×1 in the last ten seconds', () => {
  for (const combo of COMBOS) {
    const info = popupInfo(1, [start, entryFor(combo)], 'solo');
    assert.ok(info, JSON.stringify(combo));
    assert.equal(info.points, combo.total);
    assert.notEqual(info.chengyuMs, null, `no label for ${JSON.stringify(combo)}`);
  }
  // ×1, the last third of the turn, a low score: still the label
  assert.notEqual(popupInfo(1, [start, move({ score: 3, speedMultiplier: 1, connectionType: 'samePronunciation' })], 'solo')!.chengyuMs, null);
});

test('no label without a verified Chengyu: the other bonuses and old chains show the normal popup', () => {
  for (const bonusType of ['none', 'length', 'long', undefined, null, '', 'Chengyu']) {
    const info = popupInfo(1, [start, move({ bonusType })], 'solo');
    assert.deepEqual(info, { points: 18, chengyuMs: null }, String(bonusType));
  }
  assert.equal(popupInfo(1, [start, { playedBy: 0, score: 9 }], 'solo')!.chengyuMs, null);          // a chain without the fields
});

test('the same moves as before get a popup: your own only, once, none for the computer, the others, a start or a reconnect', () => {
  assert.equal(popupInfo(1, [start, move({ playedBy: 1 })], 'vs-computer'), null);
  assert.notEqual(popupInfo(1, [start, move({ playedBy: 1 })], 'pass-and-play'), null);          // the second player of Pass & Play is a player
  assert.notEqual(popupInfo(1, [start, move()], 'vs-computer'), null);
  const online = [start, move({ playedBy: 'p', playerIndex: 2 })];
  assert.notEqual(popupInfo(1, online, 'online', 2)!.chengyuMs, null);
  assert.equal(popupInfo(1, online, 'online', 0), null);
  assert.equal(popupInfo(1, online, 'online', null), null);
  assert.equal(popupInfo(2, online, 'online', 2), null);                                              // a clock tick: nothing new
  assert.equal(popupInfo(1, [start, move(), move(), move()], 'solo'), null);                         // a reconnect adding several words
  assert.equal(popupInfo(0, [start], 'solo'), null);                                                  // the first snapshot
  assert.equal(popupInfo(1, [start, move({ score: 0 })], 'solo'), null);
  assert.equal(popupInfo(1, [start, move(), start], 'solo')!.chengyuMs !== null, true);              // the move that ended the chain, with the new starting word
  // the points part is exactly the old function's answer
  for (const c of COMBOS) assert.equal(popupInfo(1, [start, entryFor(c)], 'solo')!.points, popupPoints(1, [start, entryFor(c)], 'solo'));
});

test('the label pops at the last rising pipa tone: the timing is the sound plan\'s own', () => {
  for (const c of COMBOS) {
    const entry = entryFor(c);
    const info: RewardInfo = { baseScore: linkPoints(entry.connectionType as 'sameCharacter', entry.word.wordLength), speedMultiplier: c.speed, bonusType: 'chengyu', totalScore: c.total };
    const plan = planReward(info);
    const plucks = plan.layers.filter(l => l.kind === 'pluck').sort((a, b) => a.at - b.at);
    assert.equal(plucks.length, 8);                                                                   // the ornament plays, once, for every Chengyu
    const run = plucks.slice(0, 5);                                                                   // the rising run; then the tremolo on the same top note
    for (let i = 1; i < run.length; i++) assert.ok(run[i].freq > run[i - 1].freq);
    assert.equal(plan.chengyuAccentAt, run.at(-1)!.at);
    const popup = popupInfo(1, [start, entry], 'solo')!;
    assert.equal(popup.chengyuMs, Math.round(run.at(-1)!.at * 1000));
    assert.equal(popup.chengyuMs, chengyuAccentMs(info));
    // the label has time to pop and to be seen before the common fade-out
    assert.ok(popup.chengyuMs! > 0 && popup.chengyuMs! + POPUP_POP_MS < POPUP_TOTAL_MS * 0.72, `${popup.chengyuMs} ms`);
  }
  assert.equal(chengyuAccentMs({ baseScore: 2, speedMultiplier: 1, bonusType: 'length', totalScore: 4 }), null);
  assert.equal(planReward({ baseScore: 2, speedMultiplier: 1, bonusType: 'none', totalScore: 4 }).chengyuAccentAt, null);
});

test('the sound is unchanged: the ornament is played once per Chengyu move, from the same single call as before, and the popup does not depend on sound or mute', () => {
  const offline = read('src/hooks/useGameState.ts');
  assert.equal(offline.match(/playMoveReward\(/g)?.length, 1);
  const online = read('src/hooks/useMultiplayerGame.ts');
  assert.equal(online.match(/playMoveReward\(/g)?.length, 1);
  for (const file of ['src/components/ScorePopup.tsx', 'src/lib/scorePopup.ts']) {
    const src = read(file);
    assert.doesNotMatch(src, /lib\/sound|from '\.\/sound'|isMuted|setMuted|soundMuted/, file);       // the animation is kept when the sound is muted
  }
  // nothing in the plan's sound layers changed for the other bonuses
  const plain = planReward({ baseScore: 3, speedMultiplier: 2, bonusType: 'length', totalScore: 9 });
  assert.equal(plain.layers.filter(l => l.kind === 'pluck').length, 0);
});

test('the label sits beside the number as a child of the popup, so both fade out together; a normal popup is exactly as it was', () => {
  const tsx = read('src/components/ScorePopup.tsx');
  assert.match(tsx, /chengyuMs === null \? styles\.popup : `\$\{styles\.popup\} \$\{styles\.withChengyu\}`/);
  assert.match(tsx, /\{chengyuMs !== null && \(\s*<span className=\{styles\.chengyu\} style=\{\{ '--chengyu-delay': `\$\{chengyuMs\}ms` \} as CSSProperties\}>/);
  assert.match(tsx, /<span lang="zh-Hans">成语<\/span> Chengyu/);
  assert.match(tsx, /aria-hidden="true" data-score-popup/);
  const popupOpen = tsx.slice(tsx.indexOf('<span ref={ref}'), tsx.indexOf('{chengyuMs !== null && ('));
  assert.ok(popupOpen.includes('<span className={styles.number}>{popupLabel(points)}</span>'));
  assert.match(tsx, /labelSparks\.map/);
  assert.equal(CHENGYU_LABEL_SPARKS, SPARKS_NORMAL - 1);                                              // fewer, smaller sparks
  const css = read('src/components/scorePopup.module.css');
  assert.match(css, /animation: scoreRise 1\.1s cubic-bezier\(0\.22, 0\.61, 0\.36, 1\) both;/);        // the popup's own timeline is untouched: label and number leave together
  assert.match(css, /display: flex; align-items: center; gap: 0\.22em;\n  animation-name: scoreRiseChengyu;/);
  assert.match(css, /\.chengyu \{[^}]*font-size: 0\.46em;/);                                           // smaller than the number
  assert.match(css, /animation: chengyuPop 0\.2s ease-out var\(--chengyu-delay, 0ms\) both;/);        // the same 0.2 s pop, at the tone, hidden before
  assert.match(css, /\.chengyuSpark \{ animation-delay: calc\(var\(--chengyu-delay, 0ms\) \+ var\(--delay, 0ms\)\); \}/);
  assert.match(css, /60% {2}\{ opacity: 1; transform: translateY\(-0\.05em\) scale\(1\.15\); \}/);
  assert.doesNotMatch(css.slice(css.indexOf('.chengyu {'), css.indexOf('@keyframes scoreRise')), /pointer-events: auto/);
  assert.ok(css.indexOf('.chengyuSpark') > css.indexOf('.spark {'));                                  // later, so its delay wins over the spark's own
});

test('reduced motion: the label is simply there with the number, no pop, no sparks; colours from tokens', () => {
  const css = read('src/components/scorePopup.module.css');
  const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(block, /\.chengyu \{ animation: none; \}/);
  assert.match(block, /\.spark \{ display: none; \}/);                                                 // the label's sparks are .spark too
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(css));
  const label = css.slice(css.indexOf('.chengyu {'), css.indexOf('.chengyuText'));
  for (const token of ['score-fill', 'score-outline', 'score-drop', 'score-glow']) assert.match(label, new RegExp(`var\\(--tea-${token}\\)`));
});

test('edges and small displays: a popup with the label is kept inside the screen; a normal one is placed as before', () => {
  // on a 320 px wide, 480 px high table, a label popup 230 px wide
  assert.equal(keepInside(160, 230, 320), 160);                                                      // centred fits
  assert.equal(keepInside(20, 230, 320), 115 + 8 + 23);                                              // near the left edge: pushed in
  assert.equal(keepInside(310, 230, 320), 320 - 115 - 8 - 23);                                       // near the right edge
  assert.equal(keepInside(100, 320, 320), 160);                                                      // wider than the screen: centred
  assert.equal(keepInside(0, 60, 480), 30 + 8 + 6);                                                  // the top edge
  assert.equal(keepInside(479, 60, 480), 480 - 30 - 8 - 6);
  for (const v of [-50, 0, 10, 100, 200, 400, 1000]) {
    const k = keepInside(v, 200, 360);
    assert.ok(k - 100 >= 8 && k + 100 <= 352, `${v} → ${k}`);
  }
  const tsx = read('src/components/ScorePopup.tsx');
  assert.match(tsx, /if \(popup\.dataset\.chengyu !== undefined\) \{\s+x = keepInside\(x, popup\.offsetWidth, box\.width\);/);   // the vertical placement follows below (placeRising)
  assert.match(read('src/components/scorePopup.module.css'), /font-size: clamp\(38px, min\(13vw, 9dvh\), 62px\);/);   // small displays: the number shrinks, the label with it (em)
});

test('the design-system preview shows the Chengyu popup next to the normal ones', () => {
  const preview = read('src/app/dev/design-system/DesignSystemPreview.tsx');
  assert.match(preview, /chengyuMs=\{popup\.chengyuMs \?\? null\}/);
  assert.match(preview, /chengyuMs: 320/);
});

// ── Little height: the whole ride stays on screen ─────────────────────────────

import { chengyuExtent, placeRising } from '../src/lib/scorePopup';

const compact = { fontSize: 28, height: 28, riseEm: 0.1, liftEm: 0.05, popScale: 1.05, reduced: false };
const normal = { fontSize: 38, height: 38, riseEm: 0.85, liftEm: 0.3, popScale: 1.15, reduced: false };

test('the ride of a popup is its half height with the pop, plus the drift up and the start below; with reduced motion 85 % above and 15 % below', () => {
  const e = chengyuExtent(normal);
  assert.ok(Math.abs(e.up - (19 * 1.15 + 0.85 * 38)) < 1e-9);
  assert.ok(Math.abs(e.down - (19 * 1.15 + 0.3 * 38)) < 1e-9);
  assert.deepEqual(chengyuExtent({ ...normal, reduced: true }), { up: 38 * 0.85, down: 38 * 0.15 });
});

test('with the keyboard open on a 245 px high screen (QA: y = −22 at 585 ms) the compact popup stays in the free band 0–40 px above the message, in every animation frame', () => {
  const extent = chengyuExtent(compact);
  for (const wanted of [-30, 0, 8, 48, 60, 200]) {
    const y = placeRising(wanted, extent, 245, 40);
    assert.ok(y - extent.up >= 0, `top ${y - extent.up} for ${wanted}`);            // the highest point of the ride is on screen
    assert.ok(y + extent.down <= 40, `bottom ${y + extent.down} for ${wanted}`);     // and the lowest still above the message line
  }
  assert.ok(extent.up + extent.down + 4 <= 40);                                      // it fits the band at all
  // the same for reduced motion
  const still = chengyuExtent({ ...compact, reduced: true });
  const y = placeRising(48, still, 245, 40);
  assert.ok(y - still.up >= 0 && y + still.down <= 40);
});

test('the uncompacted popup would not have fitted: it needs its whole rise above the point (the cause of the cut-off)', () => {
  const extent = chengyuExtent(normal);
  assert.ok(extent.up > 48);                                                         // more than the 48 px of room the old placement left
  const y = placeRising(8, extent, 640, null);
  assert.ok(y - extent.up >= 0);
  assert.equal(placeRising(300, extent, 640, null), 300);                            // with room, where it was wanted
  assert.ok(placeRising(10_000, extent, 640, null) + extent.down <= 640);            // the bottom edge too
  assert.equal(placeRising(0, extent, 40, null), extent.up + 2);                     // no room at all: the top of the ride is kept
});

test('with the keyboard open and a larger free band the popup rides just above the message, not on it', () => {
  const extent = chengyuExtent(compact);
  const y = placeRising(158, extent, 400, 150);                                      // wanted: on the message
  assert.ok(y + extent.down <= 150 && y + extent.down >= 150 - 4);
});

test('the CSS: smaller and a short rise with the keyboard open or a very low screen, its own keyframes with the same 1.1 s timeline, normal popups untouched, reduced motion a plain fade', () => {
  const css = read('src/components/scorePopup.module.css');
  assert.match(css, /\.withChengyu \{\s+--rise-em: 0\.85; --lift-em: 0\.3; --pop-scale: 1\.15;/);
  assert.match(css, /animation-name: scoreRiseChengyu;/);
  assert.match(css, /:global\(\[data-typing\]\) \.withChengyu \{ --rise-em: 0\.1; --lift-em: 0\.05; --pop-scale: 1\.05; font-size: 28px; \}/);
  assert.match(css, /@media \(max-height: 360px\) \{\s+\.withChengyu \{ --rise-em: 0\.1; --lift-em: 0\.05; --pop-scale: 1\.05; font-size: 28px; \}/);
  const keyframes = css.slice(css.indexOf('@keyframes scoreRiseChengyu'), css.indexOf('@keyframes scoreSpark'));
  for (const stop of ['0%', '18%', '28%', '76%', '100%']) assert.match(keyframes, new RegExp(`${stop} +\\{`));   // the stops of scoreRise
  assert.match(keyframes, /100% \{ opacity: 0; transform: translateY\(calc\(var\(--rise-em\) \* -1em\)\) scale\(0\.97\); \}/);
  // 0.85 em is what scoreRise drifts, so the default popup with a label moves as before
  assert.match(css, /100%\s+\{ opacity: 0; transform: translateY\(-0\.85em\) scale\(0\.97\); \}/);
  // the normal popup rule and keyframes are as they were
  assert.match(css, /font-size: clamp\(38px, min\(13vw, 9dvh\), 62px\);\n  font-weight: 900;/);
  assert.match(css, /animation: scoreRise 1\.1s cubic-bezier\(0\.22, 0\.61, 0\.36, 1\) both;/);
  assert.ok(css.indexOf('.withChengyu {') > css.indexOf('.popup {'));
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reduced, /\.withChengyu \{ animation-name: scoreFade; \}/);
  const src = read('src/components/ScorePopup.tsx');
  assert.match(src, /y = placeRising\(y, extent, box\.height, freeAbove\);/);
  assert.match(src, /reduced: window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches/);
  assert.match(src, /const freeAbove = !panel && entry \? Math\.max\(0, entry\.top - box\.top\) : null;/);
  assert.match(src, /if \(popup\.dataset\.chengyu !== undefined\) \{/);                // only the Chengyu popup takes this path
});
