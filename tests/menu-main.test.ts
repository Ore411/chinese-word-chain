import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

// UI-05 step 1: the main menu of MandoMino (sign with logo, three tiles on one shelf). Source-level checks; the sizes are
// checked in the browser (320×568, 390×844, 820×1180, 1440×900 and a phone held sideways).
const read = (p: string) => readFileSync(p, 'utf-8');
const page = read('src/app/page.tsx');
const shelf = read('src/components/teahouse/TeahouseTileShelf.tsx');
const shelfCss = read('src/components/teahouse/teahouseTileShelf.module.css');
const signCss = read('src/components/teahouse/teahouseMenuSign.module.css');
const sign = read('src/components/teahouse/TeahouseMenuSign.tsx');

test('the main menu shows MandoMino and 蛮多接龙 on the new sign, without "Chinese Word Chain"', () => {
  assert.match(page, /<TeahouseMenuSign title=\{signMenu\.title\} chinese=\{signMenu\.chinese\} logo=\{GAME_LOGO\} parts=\{signMenu\.parts\} \/>/);
  assert.match(page, /key: 'main', depth: 0, label: 'Main menu', title: SIGN_TITLES\.main\.title, parts: SIGN_TITLES\.main\.parts, chinese: GAME_NAME_ZH,/);
  assert.match(read('src/lib/brand.ts'), /GAME_NAME_ZH = '蛮多接龙'/);
  assert.doesNotMatch(sign, /GAME_TAGLINE|Chinese Word Chain/);
  assert.match(sign, /<SignTitle title=\{title\} parts=\{parts \?\? \[\{ text: title, tone: 'ivory' \}\]\} \/>/);   // since UI-23 every title is written by the shared component
  assert.match(sign, /<p className=\{titleStyles\.chinese\} lang="zh-Hans">\{chinese\}<\/p>/);
  assert.match(signCss, /\.emblem \{[^}]*left: 50%;[^}]*transform: translateX\(-50%\)/);
});

test('the main menu has the three tiles Play Online, Training and My Vocabulary with their old destinations', () => {
  assert.match(page, /<TeahouseTileShelf label=\{front\.label\} tiles=\{front\.tiles\}/);   // (UI-21: and bare for the main menu)
  assert.match(page, /label: 'Play Online', src: '\/art\/tile-dragon-gold\.webp'[^}]*onSelect: \(\) => go\('online'\)/);
  assert.match(page, /label: 'Training', src: '\/art\/tile-bamboo-panda\.webp'[^}]*onSelect: \(\) => go\('training'\)/);
  assert.match(page, /label: 'My Vocabulary', src: '\/art\/teahouse\/turtle-scroll\.webp'[^}]*href: '\/vocabulary'/);
  for (const f of ['tile-dragon-gold', 'tile-bamboo-panda', 'teahouse/turtle-scroll', 'menu-sign', 'mandomino-logo']) assert.ok(existsSync(`public/art/${f}.webp`), f);
  // How to Play, Settings, the music button and the other menus are still there
  assert.match(page, />How to Play<\/TeahouseButton>/);
  assert.match(page, />Settings<\/TeahouseButton>/);
  assert.match(page, /<MenuMusic \/>/);
  assert.doesNotMatch(page, /TileMenu/, 'the earlier tile grid is gone: all three menus use the shelf');
});

test('three tiles in one row on every width: three equal columns, no wrapping, no sideways scrolling', () => {
  assert.match(shelfCss, /\.slots \{[^}]*display: grid;[^}]*grid-template-columns: repeat\(3, var\(--w\)\);/);
  assert.doesNotMatch(shelfCss, /flex-wrap|overflow-x: ?(scroll|auto)/);
  assert.match(shelfCss, /--w: min\(calc\(\(min\(100cqw, 660px\) - 2 \* var\(--pad\) - 2 \* var\(--gap\)\) \/ 3\), var\(--w-cap, 21dvh\)\);/);
  assert.match(shelfCss, /\.plate \{[\s\S]*?flex: none;[\s\S]*?height: var\(--plate-h\);/, 'the three labels are equally high, in every menu (UI-22: a fixed height)');
  assert.match(shelfCss, /text-wrap: balance/);
  assert.match(read('src/app/menu.module.css'), /\.mainStage \{ --w-cap: 27dvh; \}/, 'a phone held sideways gets bigger tiles');
});

test('tile and jade label are one control; keyboard focus shows around both', () => {
  assert.match(shelf, /<span className=\{styles\.art\}>[\s\S]*?<\/span>\s*<span className=\{styles\.plate\}>/);
  assert.match(shelf, /<Link href=\{tile\.href\} className=\{cls\} onClick=\{tile\.onLink\}>\{body\}<\/Link>/);
  assert.match(shelf, /<button type="button" className=\{cls\} onClick=\{tile\.onSelect\}>\{body\}<\/button>/);
  assert.match(shelf, /aria-disabled="true"/);
  assert.match(shelfCss, /\.control:focus-visible \{ outline: 3px solid var\(--tea-gold-400\);/);
  assert.match(shelfCss, /\.plate \{[\s\S]*?border: 2px solid var\(--tea-gold-500\);/);
  assert.match(shelfCss, /prefers-reduced-motion: reduce/);
});

test('three stable places hold the turning pieces: front face always, back face only while a turn runs', () => {
  assert.match(shelf, /export \{ TILE_TURN_MS \};/);
  assert.match(shelf, /<div className=\{styles\.slot\} data-slot=\{index\}>\s*<div className=\{styles\.turn\} data-phase=\{phase\}/);
  assert.match(shelf, /<div className=\{styles\.face\} data-side="front">/);
  assert.match(shelf, /\{back && <div className=\{`\$\{styles\.face\} \$\{styles\.back\}`\} data-side="back" aria-hidden="true">/);
  assert.match(shelf, /key=\{index\}/, 'a place keeps its identity when the tiles change');
  assert.match(shelfCss, /\.slot \{ position: relative; perspective: 900px; -webkit-perspective: 900px; \}/);
  assert.match(shelfCss, /\.turn \{ position: relative; -webkit-transform-style: preserve-3d; transform-style: preserve-3d; \}/);
  assert.match(shelfCss, /\.face \{ -webkit-backface-visibility: hidden; backface-visibility: hidden; will-change: transform; \}/);
});

test('the new components only use design tokens for colours and are exported with the design system', () => {
  for (const css of [shelfCss, signCss]) assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  const index = read('src/components/teahouse/index.ts');
  assert.match(index, /TeahouseMenuSign/);
  assert.match(index, /TeahouseTileShelf, TILE_TURN_MS/);
  assert.match(read('src/app/dev/design-system/DesignSystemPreview.tsx'), /<Section title="Menu: sign and tile shelf"/);
});
