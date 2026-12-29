import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE_TURN_MS, initialTurnState, turnReducer, type TurnEvent, type TurnMenu, type TurnState } from '../src/lib/menuTurn';

// UI-05 step 2: Play Online in the same layout, all three tiles turn together, forward and backward, and the sign changes halfway.
const MAIN: TurnMenu = { key: 'main', depth: 0 };
const ONLINE: TurnMenu = { key: 'online', depth: 1 };
const read = (p: string) => readFileSync(p, 'utf-8');

const run = (events: TurnEvent<TurnMenu>[], from: TurnState<TurnMenu> = initialTurnState<TurnMenu>()) => events.reduce(turnReducer, from);
const target = (t: TurnMenu | null, reduced = false): TurnEvent<TurnMenu> => ({ type: 'target', target: t, reduced });
const show = (m: TurnMenu) => run([target(m)]);
const keys = (s: TurnState<TurnMenu>) => [s.shown?.key ?? null, s.sign?.key ?? null, s.incoming?.key ?? null, s.phase];

test('the first menu appears without a turn', () => {
  assert.deepEqual(keys(show(MAIN)), ['main', 'main', null, 'idle']);
});

test('forward: Main → Play Online turns +180°, the sign changes halfway, the turn ends with Play Online on the front', () => {
  let s = run([target(ONLINE)], show(MAIN));
  assert.deepEqual(keys(s), ['main', 'main', 'online', 'prep']);
  assert.equal(s.dir, 1);
  s = run([{ type: 'run' }], s);
  assert.deepEqual(keys(s), ['main', 'main', 'online', 'run'], 'before the midpoint the sign still shows the old menu');
  s = run([{ type: 'mid' }], s);
  assert.deepEqual(keys(s), ['main', 'online', 'online', 'run'], 'halfway: the sign changes, the tiles are still turning');
  s = run([{ type: 'end' }], s);
  assert.deepEqual(keys(s), ['online', 'online', null, 'idle']);
});

test('backward: Play Online → Main turns the other way (-180°)', () => {
  const s = run([target(MAIN)], show(ONLINE));
  assert.equal(s.dir, -1);
  assert.deepEqual(keys(s), ['online', 'online', 'main', 'prep']);
  assert.deepEqual(keys(run([{ type: 'run' }, { type: 'mid' }, { type: 'end' }], s)), ['main', 'main', null, 'idle']);
});

test('the same menu again, or a request while a turn runs, never starts a second turn at once', () => {
  assert.deepEqual(keys(run([target(MAIN)], show(MAIN))), ['main', 'main', null, 'idle']);
  const turning = run([target(ONLINE), { type: 'run' }], show(MAIN));
  const asked = run([target(MAIN)], turning);
  assert.deepEqual(keys(asked), ['main', 'main', 'online', 'run'], 'the running turn goes on');
  assert.equal(asked.wanted?.key, 'main', 'the newest request is remembered');
});

test('fast input: whatever was asked last is what ends up on screen', () => {
  // forward, then back before the turn is over: the turn finishes, then it turns back
  let s = run([target(ONLINE), { type: 'run' }, target(MAIN), { type: 'mid' }, { type: 'end' }], show(MAIN));
  assert.deepEqual(keys(s), ['online', 'online', 'main', 'prep'], 'the second turn starts right after the first');
  assert.equal(s.dir, -1);
  s = run([{ type: 'run' }, { type: 'mid' }, { type: 'end' }], s);
  assert.deepEqual(keys(s), ['main', 'main', null, 'idle']);
  // forward, back, forward, back in quick succession: still ends on Main
  s = run([target(ONLINE), { type: 'run' }, target(MAIN), target(ONLINE), target(MAIN), { type: 'mid' }, { type: 'end' }], show(MAIN));
  assert.equal(s.wanted?.key, 'main');
  // the first turn arrives on Online although Main is wanted → it turns back, never stays wrong
  assert.deepEqual(keys(s), ['online', 'online', 'main', 'prep']);
  assert.deepEqual(keys(run([{ type: 'run' }, { type: 'mid' }, { type: 'end' }], s)), ['main', 'main', null, 'idle']);
  // a request for the menu that is already arriving needs no second turn
  s = run([target(ONLINE), { type: 'run' }, target(MAIN), target(ONLINE), { type: 'mid' }, { type: 'end' }], show(MAIN));
  assert.deepEqual(keys(s), ['online', 'online', null, 'idle']);
});

test('three menus: Training turns like Play Online; two menus of the same depth turn forward; the last request wins', () => {
  const TRAINING: TurnMenu = { key: 'training', depth: 1 };
  assert.equal(run([target(TRAINING)], show(MAIN)).dir, 1);
  assert.equal(run([target(MAIN)], show(TRAINING)).dir, -1);
  assert.equal(run([target(TRAINING)], show(ONLINE)).dir, 1, 'neighbours (not reachable today) turn forward');
  // Main → Training → back → Play Online, all quickly: ends on Play Online
  let s = run([target(TRAINING), { type: 'run' }, target(MAIN), target(ONLINE), { type: 'mid' }, { type: 'end' }], show(MAIN));
  assert.deepEqual(keys(s), ['training', 'training', 'online', 'prep']);
  s = run([{ type: 'run' }, { type: 'mid' }, { type: 'end' }], s);
  assert.deepEqual(keys(s), ['online', 'online', null, 'idle']);
});

test('late events of a turn that no longer exists change nothing', () => {
  const idle = show(MAIN);
  assert.deepEqual(run([{ type: 'run' }, { type: 'mid' }, { type: 'end' }], idle), idle);
  const cleared = run([target(ONLINE), { type: 'run' }, target(null), { type: 'mid' }, { type: 'end' }], show(MAIN));
  assert.deepEqual(keys(cleared), [null, null, null, 'idle'], 'a page without these menus clears everything');
});

test('reduced motion: the menu switches at once, no turn, no back face', () => {
  const s = run([target(ONLINE, true)], show(MAIN));
  assert.deepEqual(keys(s), ['online', 'online', null, 'idle']);
  assert.deepEqual(keys(run([target(MAIN, true)], s)), ['main', 'main', null, 'idle']);
  // the preference can change between two requests
  assert.deepEqual(keys(run([target(ONLINE, false)], show(MAIN))), ['main', 'main', 'online', 'prep']);
});

test('the turn takes 480 ms (UI-22: calmer than the 360 ms before), the sign changes at half of it, and the hook uses timers that always end', () => {
  assert.equal(TILE_TURN_MS, 480);
  const hook = read('src/components/teahouse/useMenuTurn.ts');
  assert.match(hook, /window\.setTimeout\(\(\) => dispatch\(\{ type: 'mid' \}\), TILE_TURN_MS \/ 2\)/);
  assert.match(hook, /window\.setTimeout\(\(\) => dispatch\(\{ type: 'end' \}\), TILE_TURN_MS \+ 30\)/);
  assert.match(hook, /prefers-reduced-motion: reduce/);
  assert.match(hook, /clearTimeout/, 'timers are cleared when the page changes');
});

test('while a turn runs nothing on either face can be focused, clicked or read; focus returns to the same place afterwards', () => {
  const shelf = read('src/components/teahouse/TeahouseTileShelf.tsx');
  assert.match(shelf, /inert=\{turning \|\| undefined\}/);
  assert.match(shelf, /aria-busy=\{turning \|\| undefined\}/);
  assert.match(shelf, /data-side=\{isFront \? 'front' : 'back'\} aria-hidden=\{isFront \? undefined : true\}/);
  assert.match(shelf, /\[data-slot="\$\{focusSlot\.current\}"\] a, \[data-slot="\$\{focusSlot\.current\}"\] button/);
  const css = read('src/components/teahouse/teahouseTileShelf.module.css');
  assert.match(css, /\.turn\[data-phase='run'\] \{ animation: tileTurn var\(--turn-ms, 480ms\) ease-in-out both; \}/);
  assert.match(css, /@keyframes tileTurn \{ from \{ transform: rotateY\(var\(--rest, 0deg\)\); \} to \{ transform: rotateY\(calc\(var\(--rest, 0deg\) \+ var\(--dir, 1\) \* 180deg\)\); \} \}/);
  assert.match(css, /\.face\[data-face='1'\] \{ transform: rotateY\(180deg\); \}\n\.face\[data-side='back'\] \{ visibility: hidden; \}/, 'the back is turned the other way round, so the writing is never mirrored');
  assert.match(css, /prefers-reduced-motion: reduce\) \{[\s\S]*?\.turn\[data-phase='run'\][^}]*\{ animation: none; \}/);
});

test('Play Online uses the same sign and shelf as the main menu; Quick Match opens the search; the old Play Online grid is gone', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /key: 'online', depth: 1, label: 'Play Online', title: SIGN_TITLES\.online\.title, parts: SIGN_TITLES\.online\.parts, chinese: '在线对战',/);
  assert.match(page, /label: 'Create Room', src: '\/art\/tile-lion-gold\.webp'[^}]*router\.push\(`\/room\/\$\{randomRoomId\(\)\}`\)/);
  assert.match(page, /label: 'Join Room', src: '\/art\/tile-ox\.webp'[^}]*setJoining\(true\)/);
  assert.match(page, /label: 'Quick Match', src: '\/art\/tile-horse\.webp', width: 700, height: 932, onSelect: \(\) => \{ playTileClick\(\); router\.push\('\/room\/quick'\)/);
  assert.doesNotMatch(page, /<TileMenu label="Play Online"/);
  assert.match(page, /useMenuTurn<StageMenu>\(stageTarget, slotsRef\)/);
  // main menu and Play Online have the same room above the sign and the same place for the buttons
  const css = read('src/app/menu.module.css');
  assert.match(css, /\.menuStage \{ padding-top: calc\(max\(8px, env\(safe-area-inset-top\)\) \+ 54px\); \}/);
  // How to Play and Settings are always there and usable, at the same place, in all three menus (UI-22): nothing hides or disables them
  assert.match(page, /<div className=\{styles\.mainActions\}>\s*<TeahouseButton variant="secondary" fullWidth onClick=\{\(\) => \{ playTileClick\(\); setSheet\('howto'\); \}\}>How to Play<\/TeahouseButton>/);
  assert.doesNotMatch(css, /\.mainActions\[data-away\]/);
  assert.doesNotMatch(page, /mainActions\}[^>]*(data-away|inert|aria-hidden)/);
});

test('Training: sign Training · 练习模式, the three modes with their old destinations, on the shelf; the old grid and its code are gone', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /key: 'training', depth: 1, label: 'Training', title: SIGN_TITLES\.training\.title, parts: SIGN_TITLES\.training\.parts, chinese: '练习模式',/);
  assert.match(page, /label: 'Play vs Computer', src: '\/art\/tile-tiger\.webp', width: 700, height: 840, href: VS_COMPUTER_HREF \+ preference, onLink: e => startGame\(e, VS_COMPUTER_HREF \+ preference\)/);
  assert.match(page, /label: 'Solo Practice', src: '\/art\/tile-mouse\.webp', width: 700, height: 840, href: '\/game\?mode=solo' \+ preference, onLink: e => startGame\(e, '\/game\?mode=solo' \+ preference\)/);
  assert.match(page, /label: 'Pass & Play', src: '\/art\/tile-monkeys\.webp', width: 700, height: 840, href: PASS_AND_PLAY_HREF \+ preference, onLink: e => startGame\(e, PASS_AND_PLAY_HREF \+ preference\)/);
  // with the ruleset choice switched on, the first and the last tile open the setup pages as before
  assert.match(page, /RULESET_CHOICE\s*\? \{ label: 'Play vs Computer'[^}]*onSelect: \(\) => go\('computer'\)/);
  assert.match(page, /RULESET_CHOICE\s*\? \{ label: 'Pass & Play'[^}]*onSelect: \(\) => go\('pass'\)/);
  assert.match(page, /const stageTarget = view === 'main' \? mainMenu : view === 'online' \? onlineMenu : view === 'training' \? trainingMenu : null;/);
  assert.doesNotMatch(page, /function TileMenu|<TileMenu|interface MenuTile/);
  for (const f of ['tile-tiger', 'tile-mouse', 'tile-monkeys', 'tile-lion-gold', 'tile-ox', 'tile-horse']) assert.match(page, new RegExp(`/art/${f}\\.webp`), f);
  assert.match(page, /const BACK_PICTURES = \[[^\]]*tile-tiger\.webp[^\]]*tile-mouse\.webp[^\]]*tile-monkeys\.webp/, 'all pictures behind the main menu are loaded in advance');
  // wide tiles (5:6) may use a little more width so that they stay as high as the others
  assert.match(read('src/components/teahouse/teahouseTileShelf.module.css'), /\.art \{ display: block; flex: none; width: calc\(var\(--w\) \* 1\.14\); height: var\(--art-h\); \}/);
});
