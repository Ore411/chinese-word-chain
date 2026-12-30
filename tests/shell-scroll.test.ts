import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// UI-20: the shared screen shell. The sign (with its chains) is compact whatever the order of the stylesheets, and it is the top of the scrolling content,
// so the whole height can be scrolled and the sign leaves with the content. Screens that fill the height keep their own list scroll.

const read = (p: string) => readFileSync(p, 'utf-8');
const shell = read('src/components/teahouse/TeahouseScreen.tsx');
const css = read('src/components/teahouse/teahouseScreen.module.css');
const signCss = read('src/components/hangingSign.module.css');
const tokens = read('src/design/tokens.css');

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path, ext) : ext.test(name) ? [path] : [];
  });
}
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');

// ── The cause: the order of two stylesheets ────────────────────────────────────

test('the sign width never depends on the order the stylesheets load in: HangingSign\'s own width has zero specificity, the shell\'s rule has two classes', () => {
  assert.match(signCss, /^:where\(\.sign\) \{ width: 100%; \}/m);
  assert.doesNotMatch(strip(signCss), /(^|\n)\.sign\s*\{[^}]*\bwidth\b/);                                   // no one-class `.sign` rule sets the width
  assert.match(css, /^\.chrome \.sign \{ width: var\(--sign-w\); max-width: 100%; \}/m);
  // a page that places the sign by its own class (the game table) wins against the default too, in any order
  const table = read('src/components/teahouse.module.css');
  assert.match(table, /^\.sign \{ width: min\(70%, 300px, 30cqh\); \}/m);
  // nothing else gives HangingSign a one-class width that could lose or win by order
  for (const file of files('src', /\.module\.css$/)) {
    if (file.endsWith('hangingSign.module.css') || file.endsWith('teahouseMenuSign.module.css')) continue;   // the menu sign is as wide as its parent by design; no page gives it a class of its own
    const text = strip(read(file));
    assert.doesNotMatch(text, /(^|\n)\.sign\s*\{[^}]*width: 100%/, file);
  }
});

test('the sign and its chains are compact and in proportion: one width variable, never below 186 px (both lines fit), never above 300 px or 30 % of the height', () => {
  assert.match(css, /^\.screen \{\n  --sign-min: 186px;[^\n]*\n  --sign-top: max\(6px, env\(safe-area-inset-top\)\);\n  --sign-w: max\(var\(--sign-min\), min\(calc\(\(100vw - 2 \* var\(--tea-space-4\)\) \* 0\.7\), 300px, 30dvh\)\);\n\}/m);
  assert.match(css, /@media \(max-height: 620px\) and \(orientation: portrait\) \{ \.screen \{ --sign-w: max\(var\(--sign-min\), min\(calc\(\(100vw - 2 \* var\(--tea-space-4\)\) \* 0\.7\), 300px, 24dvh\)\); \} \}/);
  // the picture is one image: chains and board scale together by their width (1100 × 564)
  const signHeight = (width: number) => width * 564 / 1100;
  const width = (vw: number, vh: number) => Math.max(186, Math.min((vw - 32) * 0.7, 300, vh * 0.30));
  // the case of the report: WebKit 1024 × 640 was 992 × 509, now
  assert.equal(width(1024, 640), 192);
  assert.ok(Math.abs(signHeight(192) - 98.4) < 0.1);
  assert.ok(signHeight(992) > 500);                                                    // what the order bug produced
  for (const [vw, vh] of [[320, 568], [375, 667], [390, 844], [667, 320], [844, 390], [1024, 640], [1180, 550], [1024, 768], [1366, 1024], [1920, 1080]]) {
    const w = width(vw, vh);
    assert.ok(w >= 186 && w <= 300, `${vw}×${vh}: ${w}`);
    assert.ok(signHeight(w) <= 154, `${vw}×${vh}: sign height ${signHeight(w)}`);     // never more than about a quarter of a tall screen
  }
  // the round buttons beside the board follow the same width
  assert.match(css, /^\.withSign \.back, \.withSign \.music \{ top: calc\(var\(--sign-top\) \+ var\(--sign-w\) \* 0\.354 - var\(--tea-icon-button\) \/ 2\); \}/m);
  assert.match(css, /^:global\(\[data-typing\]\) \.sign \{ display: none; \}/m);       // with the keyboard open the sign gives way, as before
});

// ── The scroll ─────────────────────────────────────────────────────────────────

test('a low screen: the sign sits closer to the top edge (the safe area still counts), and the round buttons are centred on the middle of the board, at every size', () => {
  assert.match(css, /^\.chrome \{[^}]*padding: var\(--sign-top\) var\(--tea-space-4\) 0;/m);
  assert.match(css, /@media \(max-height: 760px\) \{ \.screen \{ --sign-top: max\(2px, env\(safe-area-inset-top\)\); \} \}/);
  assert.ok(/env\(safe-area-inset-top\)/.test(css.match(/--sign-top: [^;]+;/g)!.join('')));
  const iconButton = Number(tokens.match(/--tea-icon-button:\s*(\d+)px/)![1]);
  const boardCentre = 0.69 * (564 / 1100);                                          // the writing frame of the picture is centred at 69 % of its height
  assert.ok(Math.abs(0.354 - boardCentre) < 0.001);
  for (const width of [186, 192, 230, 262, 300]) {
    for (const top of [0, 2, 6, 20]) {                                              // the room above the chains (the safe area can make it more)
      const buttonTop = top + width * 0.354 - iconButton / 2;
      const buttonMiddle = buttonTop + iconButton / 2;
      assert.ok(Math.abs(buttonMiddle - (top + width * boardCentre)) < 0.5, `${width}/${top}`);   // button middle = board middle
      assert.ok(buttonTop >= 0, `the button is on screen at ${width}/${top}`);
    }
  }
  // without a sign (or with the keyboard open and the sign gone) the buttons sit at the top as they did
  assert.match(css, /^\.back, \.music \{ position: absolute; top: max\(8px, env\(safe-area-inset-top\)\); \}/m);
  assert.match(css, /^:global\(\[data-typing\]\) \.withSign \.back, :global\(\[data-typing\]\) \.withSign \.music \{ top: max\(8px, env\(safe-area-inset-top\)\); \}/m);
});

test('the sign and the round buttons are the first part of the scrolling content, not a band outside it', () => {
  const body = shell.slice(shell.indexOf('<div className={styles.content}>'), shell.indexOf('</div>\n    </div>\n  );'));
  assert.ok(body.indexOf('styles.chrome') > body.indexOf('styles.content') && body.indexOf('styles.chrome') < body.indexOf('styles.inner'));
  assert.ok(body.indexOf('<HangingSign') < body.indexOf('styles.inner'));
  assert.match(body, /styles\.back/);
  assert.match(body, /styles\.music/);
  assert.match(css, /^\.content \{ position: relative; z-index: 1; width: 100%; min-height: 0; flex: 1; overflow-y: auto; overscroll-behavior: contain; \}/m);
  assert.match(css, /^\.chrome \{ position: relative; z-index: var\(--tea-z-chrome\); display: flex; flex: none;/m);   // not sticky, not fixed: it scrolls away
  assert.doesNotMatch(strip(css).slice(strip(css).indexOf('.chrome {'), strip(css).indexOf('.chrome {') + 300), /position: (sticky|fixed)/);
  // the old arrangement, the cause of "only 125 px to scroll": a chrome row outside .content, 509 px tall at 1024 × 640, left 131 px for the content
  const old = (viewport: number, signH: number) => viewport - signH;
  assert.equal(old(640, 509), 131);
  // the new one: the content area is the whole screen, so the scrollable distance is the content's height minus the screen's, whatever the sign
  const scrollRange = (contentH: number, viewport: number) => Math.max(0, contentH - viewport);
  assert.equal(scrollRange(98 + 1400, 640), 858);                                    // sign + a long page
});

test('a screen that fills the height keeps its sign at the top and scrolls only its own list; everything else in the column is arranged as before', () => {
  assert.match(css, /^\.fill \.content \{ display: flex; flex-direction: column; overflow: hidden; \}/m);
  assert.match(css, /^\.fill \.inner \{ display: flex; flex: 1 1 0; height: auto; min-height: 0; flex-direction: column;/m);
  for (const file of ['src/components/vocabulary/VocabularyScreen.tsx', 'src/components/study/StudyScreen.tsx']) assert.match(read(file), /<TeahouseScreen [^>]* fill/, file);
  assert.match(read('src/components/vocabulary/vocabularyScreen.module.css'), /\.scrollSlot|\.layout/);   // My Vocabulary's own list scroll and layout are untouched
  assert.equal(read('src/components/teahouse/TeahouseScroll.tsx').includes('viewportRef'), true);
});

test('the screens: lobby, entering a table, connecting, table full, results, not found and loading scroll as a whole; vocabulary and study fill; the menu has its own scene', () => {
  const plain = ['src/components/lobby/Lobby.tsx', 'src/components/lobby/RoomEntry.tsx', 'src/components/lobby/RoomConnecting.tsx', 'src/components/lobby/RoomFull.tsx',
    'src/components/teahouse/TeahouseResultsScreen.tsx', 'src/app/not-found.tsx', 'src/components/DictionaryLoading.tsx'];
  for (const file of plain) { const tag = read(file).match(/<TeahouseScreen [^>]*>/)?.[0] ?? ''; assert.ok(tag, file); assert.doesNotMatch(tag, /\bfill\b/, file); }
  // the main menu (Play Online, Create / Join, Training, How to Play) has its own scene and its own sign and does not use the shell or HangingSign
  const menu = read('src/app/page.tsx');
  assert.doesNotMatch(menu, /TeahouseScreen|HangingSign/);
  assert.match(menu, /<TeahouseMenuSign /);
  const menuCss = read('src/app/menu.module.css');
  assert.match(menuCss, /\.signWrap \{ position: relative; width: min\(100%, 440px, 50dvh\);/);
  assert.match(menuCss, /overflow-y: auto;/);
  // HangingSign is only used by the shell and the game table (and shown in the design-system preview)
  const users = files('src', /\.tsx$/).filter(f => /<HangingSign\b/.test(read(f))).sort();
  assert.deepEqual(users, ['src/app/dev/design-system/DesignSystemPreview.tsx', 'src/components/TeahouseTable.tsx', 'src/components/teahouse/TeahouseScreen.tsx']);
});

test('dialogs stay above the sign and the buttons and can be reached: the dialog layer is above the chrome layer, and both live in the content\'s own stacking context', () => {
  const layer = (name: string) => Number(tokens.match(new RegExp(`--tea-z-${name}:\\s*(\\d+)`))![1]);
  assert.ok(layer('dialog') > layer('chrome'));
  assert.match(read('src/components/teahouse/teahouseDialog.module.css'), /^\.overlay \{ position: fixed; inset: 0; z-index: var\(--tea-z-dialog\);/m);
  assert.match(css, /^\.content \{[^}]*z-index: 1;/m);
  // a dialog that has a long list scrolls inside itself, and its buttons stay in view (scrollContent), as before
  assert.match(read('src/components/teahouse/teahouseDialog.module.css'), /\.scrollContent \{ display: flex; flex-direction: column; max-height: calc\(var\(--app-height, 100dvh\) - 2 \* var\(--tea-space-4\)\); \}/);
  assert.match(read('src/components/menu/HowToPlayDialog.tsx'), /<TeahouseDialog/);
});

test('the compact variant of My Vocabulary and Study is only another value of --sign-w (after the central rules, so it wins); nothing of the design or the game changed', () => {
  const stripped = strip(css);
  assert.ok(stripped.indexOf('.screen {') < stripped.indexOf('.compactSign {'));
  assert.equal(stripped.match(/\.compactSign/g)?.length, 1);                                               // one rule, no width and no position of its own
  assert.doesNotMatch(stripped, /\.compactSign[^{]*\{[^}]*(width|top):/);
  assert.match(css, /\.dusk \{ background: var\(--tea-wood-900\) url\('\/art\/menu-background\.webp'\) center 30% \/ cover no-repeat; \}/);
  assert.match(css, /^\.screen \{\n/m);
  for (const file of ['src/hooks/useGameState.ts', 'src/hooks/useMultiplayerGame.ts', 'party/src/game.ts']) assert.doesNotMatch(read(file), /sign-w|teahouseScreen/, file);
});

test('the main menu sign: a tablet held sideways with little height gets a smaller sign that sits higher, without touching the top bar; the phone\'s two columns and desktop windows are as they were', () => {
  const menu = read('src/app/menu.module.css');
  const block = menu.slice(menu.indexOf('/* ── A tablet held sideways with little height'));
  assert.match(block, /@media \(orientation: landscape\) and \(pointer: coarse\) and \(min-width: 760px\) and \(min-height: 501px\) and \(max-height: 760px\) \{/);
  assert.match(block, /\.menuStage \{ padding-top: max\(6px, env\(safe-area-inset-top\)\); \}/);                  // higher (it was 54 px below the top bar row)
  assert.match(menu, /^\.menuStage \{ padding-top: calc\(max\(8px, env\(safe-area-inset-top\)\) \+ 54px\); \}/m);
  const widths = { main: [440, 40], compact: [270, 44], training: [270, 32] };            // px cap, dvh
  assert.match(block, /\.signMain \{ width: min\(100%, 440px, 40dvh\); \}/);
  assert.match(block, /\.signCompact \{ width: min\(66%, 270px, 44dvh\); \}/);
  assert.match(block, /\.signTraining \{ width: min\(66%, 270px, 32dvh\); \}/);
  // smaller than before at every height of the range (the old widths: main 520 / 56 dvh, compact 270 / 58 dvh, training 270 / 38 dvh)
  for (const height of [501, 560, 640, 700, 760]) {
    assert.ok(Math.min(440, height * 0.40) < Math.min(520, height * 0.56), `main ${height}`);
    assert.ok(Math.min(270, height * 0.44) <= Math.min(270, height * 0.58) && Math.min(270, height * 0.32) < Math.min(270, height * 0.38), `compact/training ${height}`);
  }
  // no overlap with the top bar: the sign is at most 304 px wide in the middle of 760 px or more, the plaque and the music button sit at the edges (14 px in, plaque about 190 px wide)
  const widest = Math.max(widths.main[0], widths.compact[0]);
  const signMax = Math.min(widest, 760 * widths.main[1] / 100);
  assert.equal(signMax, 304);
  assert.ok(760 / 2 - signMax / 2 >= 14 + 190 + 8, 'the sign clears the plaque at the narrowest width of the range');
  // the phone's two columns and their sign widths are untouched, and so are the rules before the new block
  assert.match(menu, /@media \(orientation: landscape\) and \(max-height: 500px\) \{\n  \.menu \{ display: grid; max-width: none; grid-template-columns: 42% 1fr;/);
  assert.match(menu, /\.signMain \{ width: 100%; \}\n  \.menuStage \{ padding-top: max\(10px, env\(safe-area-inset-top\)\); \}/);
  assert.match(menu, /\.signWrap \{ position: relative; width: min\(100%, 440px, 50dvh\);/);
  assert.ok(menu.indexOf('/* ── A tablet held sideways') > menu.indexOf('.signMain { width: min(100%, 520px, 56dvh); }'));   // later in the file, so it wins
});

test('Join Room with the keyboard open on a low screen: the dialog sits in the area above the keyboard, scrolls inside itself, and its buttons share a row', () => {
  const join = read('src/components/menu/JoinRoomDialog.tsx');
  assert.match(join, /open\n      corners\n      scrollContent\n/);
  assert.match(join, /<TeahouseCodeInput\n\s+data-autofocus/);
  const dialogCss = read('src/components/teahouse/teahouseDialog.module.css');
  // the overlay follows the visible area (--app-top, --app-height from ViewportHeight), only for dialogs that ask for scrollContent
  assert.match(dialogCss, /^\.overlay:has\(\.scrollContent\) \{ top: var\(--app-top, 0px\); bottom: auto; height: var\(--app-height, 100dvh\); \}/m);
  assert.match(dialogCss, /^\.overlay \{ position: fixed; inset: 0;/m);                      // every other dialog is as it was
  assert.match(dialogCss, /^\.dialog \{[\s\S]*?max-height: 88dvh;\s+overflow-y: auto;/m);   // what does not fit scrolls inside the dialog
  assert.match(dialogCss, /\.dialog\.scrollContent \{ max-height: calc\(var\(--app-height, 100dvh\) - 2 \* var\(--tea-space-1\)\);/);
  // sideways the tiles and the two buttons share one row under the message, so Join stays above the keyboard
  assert.match(read('src/components/menu/joinRoomDialog.module.css'), /@media \(orientation: landscape\) and \(max-height: 500px\) \{\n  \.layout \{ display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);[\s\S]*?\.message \{ grid-column: 1 \/ -1;[\s\S]*?\.actions \{ flex-direction: row;/);
  // with the keyboard up (a 245 px high visible area) the dialog is at most 213 px high and its content needs more than that stacked: it scrolls, so Join and Back are reachable
  const available = 245 - 2 * 16;
  const stacked = 30 + 44 + 90 + 2 * 56 + 12 + 40;                                      // title, text, four tiles, two buttons, gap, padding (a generous model)
  assert.ok(stacked > available);
  // the two other users of scrollContent keep working: the word lists
  assert.match(read('src/components/results/KeepWordsDialog.tsx'), /scrollContent/);
  assert.match(read('src/components/vocabulary/VocabularyScreen.tsx'), /scrollContent/);
  assert.ok(Number(tokens.match(/--tea-z-dialog:\s*(\d+)/)![1]) > 10);
});
