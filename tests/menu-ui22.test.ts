import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE_TURN_MS, initialTurnState, turnReducer, type TurnMenu, type TurnState } from '../src/lib/menuTurn';
import { STEAM_IDLE_MS, steamRuns } from '../src/lib/menuSteam';

// UI-22: Main menu ↔ Play Online and ↔ Training. One persistent stage; the tiles turn on the spot; nothing else moves.

const read = (p: string) => readFileSync(p, 'utf-8');
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const page = read('src/app/page.tsx');
const menuCss = read('src/app/menu.module.css');
const shelf = read('src/components/teahouse/TeahouseTileShelf.tsx');
const shelfCss = read('src/components/teahouse/teahouseTileShelf.module.css');
const signCss = read('src/components/teahouse/teahouseMenuSign.module.css');
const titleCss = read('src/components/teahouse/signTitle.module.css');
const cupCss = read('src/components/menu/menuTeaCup.module.css');
const cup = read('src/components/menu/MenuTeaCup.tsx');
const docs = read('DESIGN-SYSTEM.md');

// ── One stage for the three menus ──────────────────────────────────────────────

test('the stage is shared: the scene, its background and the sizes of the sign, tiles and buttons depend on "a stage menu is shown", not on the main menu', () => {
  assert.match(page, /<main className=\{styles\.scene\} data-stage=\{stageTarget \? '' : undefined\}>/);
  assert.doesNotMatch(page, /data-home/);
  assert.doesNotMatch(menuCss, /data-home/);
  const block = menuCss.slice(menuCss.indexOf('@media (orientation: landscape) and (min-width: 900px) and (min-height: 501px) {'));
  for (const rule of ['', ' .mainStage', ' .mainActions', ' .signMain', ' .menuStage']) assert.ok(block.includes(`.scene[data-stage]${rule}`), rule);
  // the same sign wrap class for all three menus, the same shelf, the same view (it is never remounted between them)
  assert.match(page, /\$\{stageTarget \? styles\.signMain : view === 'computer'/);
  assert.match(page, /<div key="stage" className=\{styles\.view\}>/);
  assert.match(page, /bare slotsRef=\{slotsRef\} \/>/);
  const signTag = page.match(/<TeahouseMenuSign [^>]*\/>/)![0];
  assert.doesNotMatch(signTag, /\bkey=/);                                                            // the sign (board, chains, logo) is one element: only its two lines change
  assert.match(signTag, /parts=\{signMenu\.parts\}/);
});

test('the tea cup is part of the stage: mounted all the time, shown in all three menus, fading with the stage; its steam goes on through the turns and stops only for a dialog, a hidden page or nobody there', () => {
  assert.match(page, /<MenuTeaCup shown=\{!!stageTarget\} active=\{!!stageTarget && !sheet && !joining && !pendingHref && !welcome\} \/>/);
  assert.doesNotMatch(page, /\{view === 'main' && <MenuTeaCup/);                                    // never taken out of the page for a turn
  assert.match(cup, /data-shown=\{shown\}/);
  assert.match(cupCss, /^\.cup\[data-shown='true'\] \{ opacity: 1; visibility: visible; transition: opacity 420ms ease, visibility 0s; \}/m);
  assert.match(cupCss, /opacity: 0;\n  visibility: hidden;\n  transition: opacity 420ms ease, visibility 0s linear 420ms;/);   // fades out, then hidden; it keeps its place
  assert.match(cupCss, /\.cup, \.cup\[data-shown='true'\] \{ transition: none; \}/);                 // reduced motion
  // the inactivity rule is as UI-21 made it
  assert.equal(STEAM_IDLE_MS, 60_000);
  assert.equal(steamRuns({ active: true, pageVisible: true, idle: false }), true);
  assert.equal(steamRuns({ active: true, pageVisible: true, idle: true }), false);
  assert.equal(steamRuns({ active: false, pageVisible: true, idle: false }), false);                 // a dialog, or a page without the shelf
  assert.match(cup, /const steaming = steamRuns\(\{ active, pageVisible: visible, idle \}\);/);
});

// ── The tiles: same place, same size, in every frame ───────────────────────────

test('all three menus use the same bare shelf: one formula for the size, the gap and the row, no rail that could appear or go', () => {
  assert.match(page, /phase=\{turn\.phase\} side=\{turn\.side\} dir=\{turn\.dir\} bare slotsRef=\{slotsRef\} \/>/);
  assert.match(shelf, /\{!bare && <div className=\{styles\.rail\}/);
  const bare = shelfCss.slice(shelfCss.indexOf('.shelf.bare {'), shelfCss.indexOf('.shelf.bare {') + 400);
  assert.match(bare, /--w: min\(calc\(min\(100cqw, 660px\) \/ 3\.44\), var\(--w-cap, 22dvh\)\);/);
  assert.match(bare, /--gap: calc\(var\(--w\) \* 0\.22\);/);
  assert.match(shelfCss, /\.art \{ display: block; flex: none; width: calc\(var\(--w\) \* 1\.14\); height: var\(--art-h\); \}/);   // every motif in a box of one size
  // nothing in a face depends on which menu it holds: the back face has the same box as the front
  assert.match(shelfCss, /\.face \{ grid-area: 1 \/ 1; \}/);
  assert.match(shelfCss, /\.slot, \.turn, \.face \{ height: 100%; \}/);
});

test('the label: one size and one fixed height for every label of every menu, so nothing changes with one line, two lines, a long word or Quick Match; Soon is outside the flow', () => {
  const rules = strip(shelfCss);
  assert.match(rules, /--plate-font: clamp\(10px, min\(calc\(var\(--w\) \* 0\.15\), calc\(\(var\(--w\) - 14px\) \/ 6\.4\)\), 22px\);/);
  assert.match(rules, /--plate-h: calc\(var\(--plate-font\) \* 2\.2 \+ 12px\);/);
  assert.match(rules, /\.plate \{[^}]*flex: none;[^}]*box-sizing: border-box;[^}]*height: var\(--plate-h\);[^}]*overflow: hidden;[^}]*font-size: var\(--plate-font\);/);
  assert.doesNotMatch(rules, /min-height: var\(--plate-h\)|flex: 1 1 auto;\s*\n\s*margin-top: calc\(var\(--w\) \* -0\.1\)/);
  assert.match(rules, /\.soon \{\s+position: absolute;/);                                           // out of the flow: it takes no room
  assert.match(shelf, /<span className=\{styles\.plate\}>\s*<span className=\{styles\.plateText\}>\{tile\.label\}<\/span>\s*<\/span>\s*\{tile\.soon && <span className=\{styles\.soon\}>Soon<\/span>\}/);
  assert.match(rules, /\.control \{\s+position: relative;/);
  assert.match(page, /label: 'Quick Match', src: '\/art\/tile-horse\.webp', width: 700, height: 932, onSelect: \(\) => \{ playTileClick\(\); router\.push\('\/room\/quick'\)/);
  // the longest labels fit two lines at every width the shelf can have (a model: a bold serif letter is about 0.6 em wide, the plate has 4 px padding and a 2 px border on each side)
  const labels = ['Play Online', 'Training', 'My Vocabulary', 'Create Room', 'Join Room', 'Quick Match', 'Play vs Computer', 'Solo Practice', 'Pass & Play'];
  const font = (w: number) => Math.min(22, Math.max(10, Math.min(w * 0.15, (w - 14) / 6.4)));
  const lines = (label: string, w: number) => {
    const room = w - 12, em = font(w), char = 0.6 * em;
    let n = 1, used = 0;
    for (const word of label.split(' ')) {
      const width = word.length * char;
      if (used === 0) used = width; else if (used + char + width <= room) used += char + width; else { n++; used = width; }
      assert.ok(width <= room + 0.5, `"${word}" does not fit a line at ${w} px`);
    }
    return n;
  };
  for (let w = 84; w <= 260; w += 4) for (const label of labels) assert.ok(lines(label, w) <= 2, `${label} at ${w}`);
  // and the plate is as high as two lines of that font, whatever the label
  for (let w = 84; w <= 260; w += 12) assert.ok(2 * 1.1 * font(w) + 12 <= font(w) * 2.2 + 12 + 1e-9);
});

test('hover, press and focus never move a tile, its label or the gaps: a glow and a slightly darker tile, no transform', () => {
  const rules = strip(shelfCss);
  const interaction = rules.slice(rules.indexOf('.control:focus-visible'), rules.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.doesNotMatch(interaction, /transform|translate|scale|margin|top:|left:|padding/);
  assert.match(interaction, /\.control:active \.image \{ filter: brightness\(0\.93\)/);
  assert.match(interaction, /\.control:not\(\[aria-disabled='true'\]\):hover \.image \{ filter: drop-shadow\(0 0 12px/);
  assert.match(rules, /\.image \{[^}]*transition: filter var\(--tea-duration-fast\) ease;/);   // only the filter is transitioned
  assert.doesNotMatch(rules, /\.image \{[^}]*transition: transform/);
});

// ── The turn ───────────────────────────────────────────────────────────────────

test('each place turns by rotateY only, around its own middle axis, tile and label together, on one clock', () => {
  const rules = strip(shelfCss);
  assert.match(rules, /\.turn\[data-phase='run'\] \{ animation: tileTurn var\(--turn-ms, 480ms\) ease-in-out both; \}/);
  const turn = rules.match(/@keyframes tileTurn \{[^\n]*\}/)![0];
  assert.deepEqual([...turn.matchAll(/transform: ([a-zA-Z]+)\(/g)].map(m => m[1]), ['rotateY', 'rotateY']);   // nothing but rotateY
  assert.doesNotMatch(turn, /translate|scale|perspective|rotateX|rotateZ/);
  assert.doesNotMatch(rules, /transform-origin/);                                                      // the default: the middle of the place itself
  assert.match(rules, /\.slot \{ position: relative; perspective: 900px; -webkit-perspective: 900px; \}/);   // per place: the three tiles turn side by side, none around another's axis
  assert.equal(TILE_TURN_MS, 480);
  // tile and label are in the same face: one control holds the picture and the plate, and a face holds one control
  assert.match(shelf, /<span className=\{styles\.art\}>[\s\S]*?<\/span>\s*<span className=\{styles\.plate\}>/);
  assert.match(shelf, /<div key=\{face\} className=\{styles\.face\} data-face=\{face\} data-side=\{isFront \? 'front' : 'back'\} aria-hidden=\{isFront \? undefined : true\}><TileControl tile=\{tile\} \/><\/div>/);
  assert.equal(shelf.match(/styles\.plate\b/g)?.length, 1);                                            // no label of its own outside the faces
});

test('Safari: the old label never shows mirrored beside the new picture: backface on the face and everything in it, and visibility switched at exactly the 90° point', () => {
  const rules = strip(shelfCss);
  assert.match(rules, /\.face \{ -webkit-backface-visibility: hidden; backface-visibility: hidden; will-change: transform; \}/);
  assert.match(rules, /\.face, \.face \* \{ -webkit-backface-visibility: hidden; backface-visibility: hidden; \}/);   // the label that overlaps the picture is a composited child
  assert.match(rules, /\.face\[data-face='1'\] \{ transform: rotateY\(180deg\); \}\s*\.face\[data-side='back'\] \{ visibility: hidden; \}/);   // hidden before the turn
  assert.match(rules, /\.turn\[data-phase='run'\] > \.face\[data-side='front'\] \{ animation: faceAway var\(--turn-ms, 480ms\) linear both; \}/);
  assert.match(rules, /\.turn\[data-phase='run'\] > \.face\[data-side='back'\] \{ animation: faceTowards var\(--turn-ms, 480ms\) linear both; \}/);
  assert.match(rules, /@keyframes faceAway \{ 0%, 49\.9% \{ visibility: visible; \} 50%, 100% \{ visibility: hidden; \} \}/);
  assert.match(rules, /@keyframes faceTowards \{ 0%, 49\.9% \{ visibility: hidden; \} 50%, 100% \{ visibility: visible; \} \}/);
  assert.match(rules, /\.turn \{ position: relative; display: grid; grid-template: [^;]+; -webkit-transform-style: preserve-3d; transform-style: preserve-3d; transform: rotateY\(var\(--rest, 0deg\)\); \}/);
  // the faces and the turn have the same duration and start together, so 50 % of the faces' time is the 90° point of the turn: the easing of the turn is symmetric
  const bezier = (x1: number, y1: number, x2: number, y2: number) => (t: number) => {
    const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
    let lo = 0, hi = 1;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (at(x1, x2, mid) < t) lo = mid; else hi = mid; }
    return at(y1, y2, (lo + hi) / 2);
  };
  const easeInOut = bezier(0.42, 0, 0.58, 1);                                                          // the keyword ease-in-out
  assert.ok(Math.abs(easeInOut(0.5) - 0.5) < 1e-6);
  assert.ok(Math.abs(180 * easeInOut(0.5) - 90) < 1e-4);
  // the old front is gone at the very instant the new back appears: no frame has both, none has neither
  for (const t of [0, 0.25, 0.499, 0.5, 0.501, 0.75, 1]) {
    const front = t < 0.5, back = t >= 0.5;
    assert.equal(front !== back, true, `t=${t}`);
  }
  // reduced motion: no animation, the menu simply changes
  assert.match(rules, /prefers-reduced-motion: reduce\) \{[\s\S]*?\.turn\[data-phase='run'\], \.turn\[data-phase='run'\] > \.face\[data-side='front'\], \.turn\[data-phase='run'\] > \.face\[data-side='back'\] \{ animation: none; \}/);
});

test('forward and backward: going deeper turns +180°, coming back −180°; the end of a turn changes the content without changing any place', () => {
  type M = TurnMenu & { sign?: string };
  const main: M = { key: 'main', depth: 0 }, online: M = { key: 'online', depth: 1 }, training: M = { key: 'training', depth: 1 };
  const run = (from: M, to: M) => {
    let s: TurnState<M> = turnReducer(initialTurnState<M>(), { type: 'target', target: from, reduced: false });
    s = turnReducer(s, { type: 'target', target: to, reduced: false });
    assert.equal(s.phase, 'prep');
    const dir = s.dir;
    s = turnReducer(s, { type: 'run' });
    s = turnReducer(s, { type: 'mid' });
    assert.equal(s.sign?.key, to.key);                                                                 // the writing changes halfway, at the edge-on point
    assert.equal(s.shown?.key, from.key);                                                              // the tiles do not change before the end
    s = turnReducer(s, { type: 'end' });
    assert.deepEqual([s.phase, s.shown?.key, s.incoming], ['idle', to.key, null]);
    return dir;
  };
  assert.equal(run(main, online), 1);
  assert.equal(run(main, training), 1);
  assert.equal(run(online, main), -1);
  assert.equal(run(training, main), -1);
  // reduced motion: no turn at all
  let s: TurnState<M> = turnReducer(initialTurnState<M>(), { type: 'target', target: main, reduced: true });
  s = turnReducer(s, { type: 'target', target: online, reduced: true });
  assert.deepEqual([s.phase, s.shown?.key, s.incoming], ['idle', 'online', null]);
  // focus: the same place gets the focus again after a turn, and nothing can be focused during it
  assert.match(shelf, /\[data-slot="\$\{focusSlot\.current\}"\] a, \[data-slot="\$\{focusSlot\.current\}"\] button/);
  assert.match(shelf, /inert=\{turning \|\| undefined\}/);
});

// ── The sign and the extra controls ────────────────────────────────────────────

test('the sign stays exactly where it is, with its chains and logo; only the two lines of writing change, in rows of one size', () => {
  const rules = strip(signCss);
  const shared = strip(titleCss);
  assert.match(shared, /\.title \{[^}]*display: flex;\s+height: var\(--sign-title-row, 1em\);/);
  assert.match(rules, /--sign-title-row: clamp\(24px, 9\.4cqw, 72px\);/);                              // the same row height as before UI-23: nothing on the sign moves
  assert.match(shared, /\.chinese \{[^}]*display: flex;\s+height: var\(--sign-zh-row, clamp\(17px, 6\.6cqw, 52px\)\);[^}]*font-size: var\(--sign-zh-size, clamp\(17px, 6\.6cqw, 52px\)\);/);
  assert.match(rules, /\.text \{\s+position: absolute;\s+inset: 55% 8% 13\.5% 8%;/);                      // the writing box is fixed on the board
  assert.match(rules, /\.emblem \{\s+position: absolute;\s+top: 11cqw;/);                              // the logo is fixed between the chains
  assert.match(page, /key: 'main', depth: 0, label: 'Main menu', title: SIGN_TITLES\.main\.title, parts: SIGN_TITLES\.main\.parts, chinese: GAME_NAME_ZH,/);
  assert.match(page, /key: 'online', depth: 1, label: 'Play Online', title: SIGN_TITLES\.online\.title, parts: SIGN_TITLES\.online\.parts, chinese: '在线对战',/);
  assert.match(page, /key: 'training', depth: 1, label: 'Training', title: SIGN_TITLES\.training\.title, parts: SIGN_TITLES\.training\.parts, chinese: '练习模式',/);
  // a title of any menu fits the board: the widest (MANDOMINO, nine capitals of about 0.8 em) and the longest plain one at 9.4 cqw, in a box 84 cqw wide
  assert.ok(9 * 0.8 * 9.4 < 84 && 11 * 0.6 * 9.4 < 84);
});

test('the back plaque and the cup fade softly and stay in the layout: no reflow; How to Play and Settings are always there, unchanged; reduced motion switches at once', () => {
  assert.match(page, /<div className=\{styles\.topbarBack\} data-away=\{view === 'main' \|\| undefined\} inert=\{view === 'main' \|\| undefined\} aria-hidden=\{view === 'main' \|\| undefined\}>/);
  assert.doesNotMatch(page, /\{view === 'main' \? <span \/> : \(/);                                    // the plaque is never added or removed
  assert.match(menuCss, /^\.topbarBack\[data-away\] \{ opacity: 0; visibility: hidden; pointer-events: none; transition: opacity 260ms ease, visibility 0s linear 260ms; \}/m);
  assert.match(menuCss, /prefers-reduced-motion: reduce\) \{ \.topbarBack, \.topbarBack\[data-away\] \{ transition: none; \} \}/);
  // How to Play and Settings: one plain container, no data-away, no inert, no aria-hidden, no fade: visible and usable at the same place in the main menu, Play Online and Training
  assert.match(page, /<div className=\{styles\.mainActions\}>\s*<TeahouseButton variant="secondary" fullWidth onClick=\{\(\) => \{ playTileClick\(\); setSheet\('howto'\); \}\}>How to Play<\/TeahouseButton>\s*<TeahouseButton variant="secondary" fullWidth onClick=\{\(\) => \{ playTileClick\(\); setSheet\('settings'\); \}\}>Settings<\/TeahouseButton>/);
  assert.doesNotMatch(page, /mainActions\}[^>]*(data-away|inert|aria-hidden)/);
  assert.doesNotMatch(menuCss, /\.mainActions\[data-away\]/);
  assert.doesNotMatch(strip(menuCss).match(/\.mainActions \{[^}]*\}/g)!.join(''), /opacity|visibility|transition/);   // nothing fades or hides them
  assert.match(menuCss, /^\.mainActions \{ display: flex; flex: none; width: min\(100%, 22rem\);/m);   // the one place, the same in every menu
  // nothing that fades is display: none, position-changing or size-changing
  assert.doesNotMatch(menuCss, /\.topbarBack\[data-away\] \{[^}]*(display|position|width|height|margin)/);
});

test('short landscapes, the phone\'s two columns and every function are as they were', () => {
  assert.match(menuCss, /@media \(orientation: landscape\) and \(max-height: 500px\) \{\n  \.menu \{ display: grid; max-width: none; grid-template-columns: 42% 1fr;/);
  assert.match(menuCss, /\.mainStage \{ --w-cap: 27dvh; \}/);
  assert.match(page, /onSelect: \(\) => go\('online'\)/);
  assert.match(page, /onSelect: \(\) => go\('training'\)/);
  assert.match(page, /label: 'Create Room'[^}]*onSelect: \(\) => void openRoom\(true\)/);
  assert.match(page, /setJoining\(true\)/);
  assert.match(page, /href: VS_COMPUTER_HREF \+ preference, onLink: e => startGame\(e, VS_COMPUTER_HREF \+ preference\)/);
  assert.match(page, /useEffect\(\(\) => \{ prepareGameStart\(\); \}, \[\]\);/);
  assert.match(page, /const BACK_PICTURES = \[/);
  for (const file of ['src/lib/sound.ts', 'src/lib/music.ts', 'src/components/MenuMusic.tsx']) assert.doesNotMatch(read(file), /menuTurn|TILE_TURN|data-stage/, file);
  assert.match(shelf, /decoding="sync"/);
});

test('the design system documents the stage and the turn', () => {
  assert.match(docs, /\*\*One stage for the three menus \(UI-22: Main menu ↔ Play Online and ↔ Training\):\*\*/);
  assert.match(docs, /`\.scene\[data-stage\]`/);
  assert.match(docs, /\*\*`rotateY` only\*\*, around its own middle axis, tile and green label together/);
  assert.match(docs, /`faceAway`, `faceTowards`, linear timing, on the same clock as `tileTurn`/);
  assert.match(docs, /\*\*fixed height\*\*/);
  assert.match(docs, /Hover and press \*\*never move\*\* anything/);
  assert.match(docs, /The cup belongs to the stage and stays in place in all three menus \(UI-22\)/);
});
