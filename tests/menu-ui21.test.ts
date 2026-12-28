import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_NAME, GAME_NAME_PARTS, GAME_NAME_ZH, GAME_LOGO } from '../src/lib/brand';
import { STEAM_IDLE_MS, steamRuns } from '../src/lib/menuSteam';

// UI-21: the main menu. Bare tiles, the coloured title on the sign, the jade tea cup with its steam. Only the main menu changed.

const read = (p: string) => readFileSync(p, 'utf-8');
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const page = read('src/app/page.tsx');
const sign = read('src/components/teahouse/TeahouseMenuSign.tsx');
const signCss = read('src/components/teahouse/teahouseMenuSign.module.css');
const titleCss = read('src/components/teahouse/signTitle.module.css');
const titleSrc = read('src/components/teahouse/SignTitle.tsx');
const shell = read('src/components/teahouse/TeahouseTileShelf.tsx');
const shelfCss = read('src/components/teahouse/teahouseTileShelf.module.css');
const cup = read('src/components/menu/MenuTeaCup.tsx');
const cupCss = read('src/components/menu/menuTeaCup.module.css');
const tokens = read('src/design/tokens.css');

// ── The sign ───────────────────────────────────────────────────────────────────

test('the title is MAN DO MI NO in serif capitals, ivory #FFF0D5 and gold #E5B74B in turn, without spaces; the Chinese name, the logo and the chains stay', () => {
  assert.deepEqual(GAME_NAME_PARTS.map(p => [p.text, p.tone]), [['MAN', 'ivory'], ['DO', 'gold'], ['MI', 'ivory'], ['NO', 'gold']]);
  assert.equal(GAME_NAME_PARTS.map(p => p.text).join(''), GAME_NAME.toUpperCase());                 // MANDOMINO: nothing in between
  assert.ok(GAME_NAME_PARTS.every(p => !/\s/.test(p.text)));
  assert.match(tokens, /--tea-sign-ivory:\s*#fff0d5;/i);
  assert.match(tokens, /--tea-sign-gold:\s*#e5b74b;/i);
  assert.match(titleCss, /^\.ivory \{ color: var\(--tea-sign-ivory\); \}/m);                          // since UI-23 the typography is the shared one (signTitle.module.css)
  assert.match(titleCss, /^\.gold \{ color: var\(--tea-sign-gold\); \}/m);
  assert.doesNotMatch(titleCss + signCss, /#[0-9a-fA-F]{3,8}\b/);                                      // the colours come from the tokens
  // the pieces are spans one right after the other (a map, no text between them), the name for screen readers is the title
  assert.match(titleSrc, /<h1 className=\{\[styles\.title, className \?\? ''\]\.filter\(Boolean\)\.join\(' '\)\} aria-label=\{title\}/);
  assert.match(titleSrc, /\{parts\.map\(\(part, i\) => \(\n\s+<span key=\{i\} className=\{\[part\.tone === 'gold' \? styles\.gold : styles\.ivory, part\.spaceBefore \? styles\.space : ''\]\.filter\(Boolean\)\.join\(' '\)\} aria-hidden="true">\{part\.text\}<\/span>\n\s+\)\)\}/);
  assert.match(titleCss, /^\.title \{[^}]*font-family: var\(--tea-font-serif\);/m);
  assert.match(titleCss, /^\.title \{[^}]*letter-spacing: 0\.02em;/m);
  // MANDOMINO keeps its size on the menu sign: 9.4 cqw (it fits: 7.4 letter sizes wide in a room of 84 cqw), with a size of its own only where the old floor of 24 px would not have fitted
  assert.match(signCss, /--sign-title-size: 9\.4cqw;\n  --sign-title-room: 84cqw;\n  --sign-title-row: clamp\(24px, 9\.4cqw, 72px\);\n  --sign-title-cap: 72px;/);
  // the rest of the sign: the Chinese line, the logo between the chains, the picture with the chains
  assert.equal(GAME_NAME_ZH, '蛮多接龙');
  assert.match(sign, /<p className=\{titleStyles\.chinese\} lang="zh-Hans">\{chinese\}<\/p>/);
  assert.match(sign, /src="\/art\/menu-sign\.webp"/);
  assert.match(sign, /<Image src=\{logo\}/);
  assert.equal(GAME_LOGO, '/art/mandomino-logo.webp');
  // the writing still fits the frame: 9 capitals of about 0.8 em at 9.4 cqw, in a text box 84 cqw wide
  assert.ok(9 * 0.8 * 9.4 < 84);
  // every menu gives its own pieces (UI-23: PLAY ONLINE, TRAIN·ING as well)
  assert.match(page, /parts=\{signMenu\.parts\}/);
  assert.match(page, /key: 'online', depth: 1, label: 'Play Online', title: SIGN_TITLES\.online\.title, parts: SIGN_TITLES\.online\.parts, chinese: '在线对战'/);
  assert.match(page, /key: 'training', depth: 1, label: 'Training', title: SIGN_TITLES\.training\.title, parts: SIGN_TITLES\.training\.parts, chinese: '练习模式'/);
});

// ── The tiles ──────────────────────────────────────────────────────────────────

test('the tiles stand free: no board, no rail, no rivets, no inlay and none of their room (since UI-22 in all three menus of the stage); the shelf component keeps its rail for other uses', () => {
  assert.match(shell, /bare = false/);
  assert.match(shell, /\{!bare && <div className=\{styles\.rail\} aria-hidden="true"><span className=\{styles\.inlay\} \/><\/div>\}/);   // the rail, with its rivets (::before, ::after) and its inlay, is not in the page
  assert.match(shell, /className=\{bare \? `\$\{styles\.shelf\} \$\{styles\.bare\}` : styles\.shelf\}/);
  assert.match(page, /phase=\{turn\.phase\} side=\{turn\.side\} dir=\{turn\.dir\} bare slotsRef=\{slotsRef\} \/>/);          // UI-22: Play Online and Training stand on the same bare stage
  const bare = shelfCss.slice(shelfCss.indexOf('.shelf.bare {'), shelfCss.indexOf('/* ── the shelf: a rosewood board'));
  assert.match(bare, /--pad: 0px;/);
  assert.match(bare, /--w: min\(calc\(min\(100cqw, 660px\) \/ 3\.44\), var\(--w-cap, 22dvh\)\);/);
  assert.match(bare, /--gap: calc\(var\(--w\) \* 0\.22\);/);
  assert.match(bare, /padding-bottom: 6px;/);                                                          // the normal shelf reserves w × 0.2 + 12 px under the tiles for the rail
  assert.match(shelfCss, /padding-bottom: calc\(var\(--w\) \* 0\.2 \+ 12px\);/);                       // ... and still does, for Play Online and Training
  assert.match(shelfCss, /^\.rail \{/m);
  // the main menu's tiles are bigger where the height decides (it does on every screen that is not very tall) and have a fifth of a tile of air between them
  const oldW = (cqw: number, vh: number) => Math.min((Math.min(cqw, 660) - 2 * 0.03 * cqw - 2 * 0.024 * cqw) / 3, 0.21 * vh);
  const newW = (cqw: number, vh: number) => Math.min(Math.min(cqw, 660) / 3.44, 0.22 * vh);
  for (const vh of [500, 600, 640, 700, 768, 820, 834, 860]) assert.ok(newW(672, vh) > oldW(672, vh), `${vh}`);
  for (const [cqw, vh] of [[672, 820], [600, 700], [372, 700], [343, 640]]) {
    const w = newW(cqw, vh);
    assert.ok(Math.abs(w * 0.22 * 2 + 3 * w - 3.44 * w) < 1e-9);
    assert.ok(3.44 * w <= Math.min(cqw, 660) + 1e-9, `the row fits the parent: ${cqw}/${vh}`);       // never wider than its parent: no wrapping, no sideways scrolling
  }
  // the three original tiles with their green labels, and How to Play and Settings, are as they were
  assert.match(page, /label: 'Play Online', src: '\/art\/tile-dragon-gold\.webp'/);
  assert.match(page, /label: 'Training', src: '\/art\/tile-bamboo-panda\.webp'/);
  assert.match(page, /label: 'My Vocabulary', src: '\/art\/teahouse\/turtle-scroll\.webp'/);
  assert.match(page, />How to Play<\/TeahouseButton>/);
  assert.match(page, />Settings<\/TeahouseButton>/);
  assert.match(shelfCss, /background: linear-gradient\(180deg, var\(--tea-jade-600\), var\(--tea-jade-800\) 55%, var\(--tea-jade-900\)\);/);   // the green label
  assert.match(shelfCss, /--plate-font: clamp\(10px, min\(calc\(var\(--w\) \* 0\.15\), calc\(\(var\(--w\) - 14px\) \/ 6\.4\)\), 22px\);/);   // (UI-22: one label size in every menu)
});

// ── The tea cup ────────────────────────────────────────────────────────────────

test('the cup: the transparent picture 600 × 400, middle at 85 % × 72 %, about 15 vw wide, with a soft contact shadow; the tea at 20 % of the height is where the steam starts', () => {
  assert.match(cup, /export const TEA_CUP_SRC = '\/art\/teahouse\/jade-cup\.webp';/);
  assert.match(cup, /<Image src=\{TEA_CUP_SRC\} alt="" width=\{600\} height=\{400\}/);
  assert.match(cupCss, /^\.cup \{[^}]*position: absolute;[^}]*left: 85%;[^}]*top: 72%;[^}]*width: min\(15vw, 360px\);[^}]*aspect-ratio: 3 \/ 2;[^}]*translate: -50% -50%;/m);
  assert.match(cupCss, /^\.shadow \{[^}]*radial-gradient\(ellipse at center, rgba\(0, 0, 0, 0\.42\)[^}]*filter: blur\(3px\);/m);   // an ellipse under the saucer
  assert.match(cupCss, /^\.steam \{[^}]*bottom: 80%;/m);                                                // the tea is at 20 % from the top: 80 % from the bottom
  assert.doesNotMatch(cupCss, /#[0-9a-fA-F]{3,8}\b/);
  assert.match(cupCss, /color: var\(--tea-sign-ivory\);/);
  assert.match(page, /<MenuTeaCup shown=\{!!stageTarget\} active=\{!!stageTarget && !sheet && !joining && !pendingHref && !welcome\} \/>/);   // UI-22: part of the stage of all three menus
  assert.ok(page.indexOf('<MenuTeaCup') < page.indexOf('<div className={`${styles.menu}'));              // behind the menu, a decoration of the scene
});

test('three fine curved strands with soft edges, moved by CSS transform and opacity only, slowly, staggered, endless', () => {
  assert.equal(cup.match(/className: '(one|two|three)'/g)?.length, 3);
  assert.equal(cup.match(/d: 'M12 100 C/g)?.length, 3);
  const paths = [...cup.matchAll(/d: '([^']+)'/g)].map(m => m[1]);
  assert.equal(new Set(paths).size, 3);                                                                 // three different bends
  assert.ok(paths.every(p => /\bC\b[^S]*\bS\b/.test(p)));                                             // curves, not straight lines
  assert.match(cupCss, /\.thread path \{[^}]*stroke-width: 2\.2; stroke-linecap: round;/);
  assert.match(cupCss, /filter: blur\(1\.1px\);/);
  assert.match(cupCss, /mask-image: linear-gradient\(to top, transparent 0%, black 22%, black 62%, transparent 100%\);/);   // soft ends
  const keyframes = cupCss.match(/@keyframes steamRise \{[\s\S]*?\n\}/)![0];
  const properties = [...keyframes.matchAll(/(?:^|[{;])\s*([a-z-]+):/gm)].map(m => m[1]);
  assert.deepEqual([...new Set(properties)].sort(), ['opacity', 'transform']);                          // nothing else is animated
  assert.match(cupCss, /\.thread \{[^}]*animation: steamRise 9s ease-in-out infinite;/);
  assert.match(cupCss, /\.one \{ left: 4%; animation-duration: 9s; animation-delay: 0s; \}/);
  assert.match(cupCss, /\.two \{ left: 33%; animation-duration: 11s; animation-delay: -3\.7s; \}/);
  assert.match(cupCss, /\.three \{ left: 62%; animation-duration: 10s; animation-delay: -7\.1s; \}/);   // staggered: three different lengths and starts
  assert.equal(new Set([9, 11, 10]).size, 3);
});

test('the steam stops behind a dialog, on a hidden page and when nobody is there; reduced motion has no movement', () => {
  assert.equal(STEAM_IDLE_MS, 60_000);
  for (const active of [true, false]) for (const pageVisible of [true, false]) for (const idle of [true, false]) assert.equal(steamRuns({ active, pageVisible, idle }), active && pageVisible && !idle);
  assert.match(cup, /data-steam=\{steaming \? 'on' : 'off'\}/);
  assert.match(cup, /const steaming = steamRuns\(\{ active, pageVisible: visible, idle \}\);/);
  assert.match(cup, /document\.addEventListener\('visibilitychange', onVisibility\);/);
  assert.match(cup, /const events = \['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel'\] as const;/);
  assert.match(cup, /window\.clearTimeout\(timer\);\n      events\.forEach\(name => window\.removeEventListener\(name, wake\)\);\n      document\.removeEventListener\('visibilitychange', onVisibility\);/);   // nothing is left running
  assert.match(cupCss, /\.cup\[data-steam='off'\] \.steam \{ opacity: 0; \}/);
  assert.match(cupCss, /\.cup\[data-steam='off'\] \.thread \{ animation-play-state: paused; \}/);
  const reduced = cupCss.slice(cupCss.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reduced, /\.thread \{ animation: none; opacity: 0\.34; \}/);
  // the dialogs of the page: How to Play, Settings, Join Room and the Pinyin reminder all switch the steam off
  assert.match(page, /\{joining && <JoinRoomDialog/);
  assert.match(page, /\{pendingHref && <PinyinNotice/);
  assert.match(page, /\{sheet === 'howto' && <HowToPlayDialog/);
  assert.match(page, /\{sheet === 'settings' && <SettingsDialog/);
});

test('the cup is no control: no pointer, no focus, hidden from screen readers, silent; a missing picture leaves nothing', () => {
  assert.match(cupCss, /^\.cup \{[^}]*pointer-events: none;[^}]*user-select: none;/m);
  assert.match(cup, /aria-hidden="true" inert data-steam=/);
  assert.doesNotMatch(cup, /tabIndex|onClick|onKeyDown|href=|<button|<a /);
  assert.match(cup, /onError=\{\(\) => setFailed\(true\)\}/);
  assert.match(cup, /if \(failed\) return null;/);
  assert.doesNotMatch(cup + read('src/lib/menuSteam.ts'), /lib\/sound|playTileClick|Audio/);
  assert.doesNotMatch(cup + read('src/lib/menuSteam.ts'), /localStorage/);
});

test('the cup only shows where there is room beside the tiles: landscape, at least 900 × 501, including 4:3; it never touches the tiles', () => {
  assert.match(cupCss, /\.cup \{[^}]*display: none;/);
  assert.match(cupCss, /@media \(orientation: landscape\) and \(min-width: 900px\) and \(min-height: 501px\) \{ \.cup \{ display: block; \} \}/);
  // geometry: the tiles' row (centred, 3.44 tiles wide) against the cup (middle at 85 % of the width, 15 vw wide, at most 360 px), for every size the media query admits
  let checked = 0;
  for (let width = 900; width <= 3000; width += 50) {
    for (let height = 501; height <= 1700; height += 33) {
      if (width <= height) continue;
      const measure = Math.min(704, width) - 32;                                                       // .menu: max-width 44rem, 16 px on each side
      const w = Math.min(Math.min(measure, 660) / 3.44, 0.15 * width, 0.22 * height);
      const rowRight = width / 2 + 1.72 * w;
      const cupLeft = 0.85 * width - Math.min(0.15 * width, 360) / 2;
      assert.ok(cupLeft - rowRight >= 8, `${width}×${height}: ${cupLeft - rowRight}`);
      checked++;
    }
  }
  assert.ok(checked > 500);
  assert.match(read('src/app/menu.module.css'), /--w-cap: min\(15vw, 22dvh\)/);
  assert.match(page, /<MenuTeaCup shown=\{!!stageTarget\}/);                                           // UI-22: mounted for all three menus of the stage

});

test('everything else is as it was: the sub menus, the navigation, the audio, the other screens', () => {
  const menu = read('src/app/menu.module.css');
  assert.match(menu, /\.mainStage \{ --w-cap: 27dvh; \}/);                                              // a phone held sideways: its own bigger tiles
  assert.match(menu, /@media \(orientation: landscape\) and \(max-height: 500px\) \{\n  \.menu \{ display: grid; max-width: none; grid-template-columns: 42% 1fr;/);   // the two columns
  assert.match(page, /onSelect: \(\) => go\('online'\)/);
  assert.match(page, /onSelect: \(\) => go\('training'\)/);
  assert.match(page, /href: '\/vocabulary', onLink: \(\) => playTileClick\(\)/);
  assert.match(page, /const go = \(next: View\) => \{ playTileClick\(\); setView\(next\); \};/);
  assert.match(page, /useEffect\(\(\) => \{ prepareGameStart\(\); \}, \[\]\);/);
  for (const file of ['src/lib/sound.ts', 'src/lib/music.ts', 'src/components/MenuMusic.tsx']) assert.doesNotMatch(read(file), /menuSteam|MenuTeaCup|GAME_NAME_PARTS/, file);
  assert.doesNotMatch(strip(read('src/components/teahouse/teahouseScreen.module.css')), /tea-sign-/);   // the shared screens do not use the main menu's colours
  assert.doesNotMatch(read('src/components/hangingSign.module.css'), /tea-sign-/);
});

test('the design system documents it, and its preview shows the sign and both shelves', () => {
  const docs = read('DESIGN-SYSTEM.md');
  assert.match(docs, /\*\*Main menu look \(UI-21\):\*\*/);
  assert.match(docs, /MAN\*\* `#FFF0D5` · \*\*DO\*\* `#E5B74B` · \*\*MI\*\* `#FFF0D5` · \*\*NO\*\* `#E5B74B`/);
  assert.match(docs, /85 % of the width and 72 % of the height/);
  assert.match(docs, /`\/art\/teahouse\/jade-cup\.webp` \(600 × 400, the tea surface at 20 % of its height\)/);
  assert.match(docs, /`transform` and `opacity` only/);
  const preview = read('src/app/dev/design-system/DesignSystemPreview.tsx');
  assert.match(preview, /parts=\{GAME_NAME_PARTS\}/);
  assert.match(preview, /label="Main menu example \(bare\)" bare/);
  assert.match(preview, /label="Menu example" tiles=/);
});
