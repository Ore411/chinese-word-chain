import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_NAME, GAME_NAME_PARTS } from '../src/lib/brand';
import { SIGN_TITLES, VOCABULARY_SIGN_ZH, signTitleEm, SIGN_CAPITAL_EM, SIGN_WORD_SPACE_EM, SIGN_LETTER_SPACING_EM } from '../src/lib/signTitle';

// UI-23: the writing of the wooden signs. One typography (the one of MANDOMINO), ivory #FFF0D5 and gold #E5B74B, on the menu signs and on the sign of My Vocabulary.

const read = (p: string) => readFileSync(p, 'utf-8');
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const titleCss = read('src/components/teahouse/signTitle.module.css');
const titleSrc = read('src/components/teahouse/SignTitle.tsx');
const menuSign = read('src/components/teahouse/TeahouseMenuSign.tsx');
const menuSignCss = read('src/components/teahouse/teahouseMenuSign.module.css');
const hanging = read('src/components/HangingSign.tsx');
const hangingCss = read('src/components/hangingSign.module.css');
const page = read('src/app/page.tsx');
const tokens = read('src/design/tokens.css');
const docs = read('DESIGN-SYSTEM.md');
const joined = (parts: readonly { text: string; spaceBefore?: boolean }[]) => parts.map(p => (p.spaceBefore ? ' ' : '') + p.text).join('');

// ── The words and the colours ──────────────────────────────────────────────────

test('PLAY ONLINE: PLAY ivory, ONLINE gold with a word space; TRAIN·ING: TRAIN ivory and ING gold without a space; MY VOCABULARY: MY ivory, VOCABULARY gold with a word space', () => {
  assert.deepEqual(SIGN_TITLES.online.parts, [{ text: 'PLAY', tone: 'ivory' }, { text: 'ONLINE', tone: 'gold', spaceBefore: true }]);
  assert.deepEqual(SIGN_TITLES.training.parts, [{ text: 'TRAIN', tone: 'ivory' }, { text: 'ING', tone: 'gold' }]);
  assert.deepEqual(SIGN_TITLES.vocabulary.parts, [{ text: 'MY', tone: 'ivory' }, { text: 'VOCABULARY', tone: 'gold', spaceBefore: true }]);
  assert.equal(joined(SIGN_TITLES.online.parts), 'PLAY ONLINE');
  assert.equal(joined(SIGN_TITLES.training.parts), 'TRAINING');                                       // no space: TRAIN and ING touch
  assert.equal(joined(SIGN_TITLES.vocabulary.parts), 'MY VOCABULARY');
  // the names for screen readers are the plain words; the pieces are capitals
  assert.deepEqual([SIGN_TITLES.online.title, SIGN_TITLES.training.title, SIGN_TITLES.vocabulary.title], ['Play Online', 'Training', 'My Vocabulary']);
  for (const spec of [SIGN_TITLES.online, SIGN_TITLES.training, SIGN_TITLES.vocabulary]) assert.equal(joined(spec.parts), spec.title.toUpperCase());
  // MANDOMINO is as it was: MAN DO MI NO, no spaces, ivory and gold in turn
  assert.equal(SIGN_TITLES.main.title, GAME_NAME);
  assert.equal(SIGN_TITLES.main.parts, GAME_NAME_PARTS);
  assert.deepEqual(GAME_NAME_PARTS.map(p => [p.text, p.tone]), [['MAN', 'ivory'], ['DO', 'gold'], ['MI', 'ivory'], ['NO', 'gold']]);
  assert.ok(!SIGN_TITLES.main.parts.some(p => 'spaceBefore' in p));
  assert.ok(!SIGN_TITLES.training.parts.some(p => 'spaceBefore' in p));
  // the colours are the two tokens, exactly
  assert.match(tokens, /--tea-sign-ivory:\s*#fff0d5;/i);
  assert.match(tokens, /--tea-sign-gold:\s*#e5b74b;/i);
  assert.match(titleCss, /^\.ivory \{ color: var\(--tea-sign-ivory\); \}/m);
  assert.match(titleCss, /^\.gold \{ color: var\(--tea-sign-gold\); \}/m);
  assert.doesNotMatch(titleCss, /#[0-9a-fA-F]{3,8}\b/);
});

test('the Chinese lines under the titles, centred: 在线对战, 练习模式, 生词本', () => {
  assert.match(page, /parts: SIGN_TITLES\.online\.parts, chinese: '在线对战'/);
  assert.match(page, /parts: SIGN_TITLES\.training\.parts, chinese: '练习模式'/);
  assert.equal(VOCABULARY_SIGN_ZH, '生词本');
  assert.match(menuSign, /<p className=\{titleStyles\.chinese\} lang="zh-Hans">\{chinese\}<\/p>/);
  assert.match(hanging, /\{subtitle && <p className=\{titleStyles\.chinese\} lang="zh-Hans">\{subtitle\}<\/p>\}/);
  assert.match(titleCss, /^\.chinese \{[^}]*align-items: center;\s+justify-content: center;/m);        // in the middle
  assert.match(menuSignCss, /\.text \{[^}]*align-items: center;/);
  assert.match(hangingCss, /\.text \{[^}]*align-items: center;/);
});

test('the sign of My Vocabulary reverses its two lines: MY VOCABULARY on top, 生词本 under it (it was 生词本 over My Vocabulary); the flashcards sign is as it was', () => {
  const vocabulary = read('src/components/vocabulary/VocabularyScreen.tsx');
  assert.match(vocabulary, /<TeahouseScreen title=\{SIGN_TITLES\.vocabulary\.title\} titleParts=\{SIGN_TITLES\.vocabulary\.parts\} subtitle=\{VOCABULARY_SIGN_ZH\} backHref="\/" backLabel="Back to the menu" fill wide compactSign>/);
  assert.doesNotMatch(vocabulary, /title="生词本"/);
  assert.match(read('src/components/study/StudyScreen.tsx'), /<TeahouseScreen title="生词本" subtitle="Study Flashcards" backHref="\/vocabulary"/);
  const screen = read('src/components/teahouse/TeahouseScreen.tsx');
  assert.match(screen, /titleParts\?: readonly SignTitlePart\[\];/);
  assert.match(screen, /<HangingSign className=\{styles\.sign\} title=\{title\} subtitle=\{subtitle\} titleParts=\{titleParts\} \/>/);
});

// ── One component, one typography ──────────────────────────────────────────────

test('one shared component writes every title; the typography is the one MANDOMINO has, and it exists only once', () => {
  assert.match(menuSign, /<SignTitle title=\{title\} parts=\{parts \?\? \[\{ text: title, tone: 'ivory' \}\]\} \/>/);
  assert.match(hanging, /<SignTitle title=\{title\} parts=\{titleParts\} \/>/);
  const rules = strip(titleCss);
  assert.match(rules, /\.title \{[^}]*font-family: var\(--tea-font-serif\);/);
  assert.match(rules, /font-weight: var\(--tea-weight-black\);\s+letter-spacing: 0\.02em;\s+line-height: 1;\s+white-space: nowrap;\s+color: var\(--tea-ivory-bright\);\s+text-shadow: 0 2px 0 var\(--tea-gold-800\), 0 4px 10px rgba\(0, 0, 0, 0\.7\);/);
  // no second copy of the typography in the signs' own modules
  assert.doesNotMatch(strip(menuSignCss), /font-family|letter-spacing|text-shadow|\.title|\.ivory|\.gold|\.chinese/);
  assert.doesNotMatch(strip(hangingCss).slice(strip(hangingCss).indexOf('.partsText')), /\.partsText \{[^}]*font-family/);
  // the word space is a margin of 0.3 em on the piece that asks for it; there is no text between the spans, so TRAIN·ING and MAN·DO·MI·NO never get a gap
  assert.match(titleCss, /^\.space \{ margin-inline-start: 0\.3em; \}/m);
  assert.match(titleSrc, /part\.spaceBefore \? styles\.space : ''/);
  assert.equal(SIGN_WORD_SPACE_EM, 0.3);
  assert.match(titleSrc, /aria-label=\{title\}/);
  assert.match(titleSrc, /aria-hidden="true">\{part\.text\}<\/span>/);
  assert.doesNotMatch(titleSrc, /\{' '\}|&nbsp;|> </);                                                // no space characters in the markup
});

// ── Responsive size ────────────────────────────────────────────────────────────

test('the size is the larger of what fits the room of the writing: MANDOMINO, PLAY ONLINE and TRAINING keep 9.4 cqw on the menu sign; MY VOCABULARY is fitted to the hanging sign', () => {
  assert.match(titleCss, /font-size: clamp\(12px, min\(var\(--sign-title-size, 9\.4cqw\), calc\(var\(--sign-title-room, 84cqw\) \/ var\(--sign-title-em, 7\.4\)\)\), var\(--sign-title-cap, 72px\)\);/);
  assert.match(titleSrc, /style=\{\{ '--sign-title-em': signTitleEm\(parts\) \} as CSSProperties\}/);
  assert.ok(Math.abs(SIGN_CAPITAL_EM + SIGN_LETTER_SPACING_EM - 0.82) < 1e-12);
  assert.equal(signTitleEm(SIGN_TITLES.main.parts), 7.38);
  assert.equal(signTitleEm(SIGN_TITLES.online.parts), 8.5);
  assert.equal(signTitleEm(SIGN_TITLES.training.parts), 6.56);
  assert.equal(signTitleEm(SIGN_TITLES.vocabulary.parts), 10.14);
  // the menu sign: 9.4 cqw in a room of 84 cqw: every title of the stage is exactly as large as MANDOMINO has always been
  const menuSize = (parts: Parameters<typeof signTitleEm>[0]) => Math.min(9.4, 84 / signTitleEm(parts));
  for (const spec of [SIGN_TITLES.main, SIGN_TITLES.online, SIGN_TITLES.training]) assert.equal(menuSize(spec.parts), 9.4, spec.title);
  assert.match(menuSignCss, /--sign-title-size: 9\.4cqw;\n  --sign-title-room: 84cqw;\n  --sign-title-row: clamp\(24px, 9\.4cqw, 72px\);\n  --sign-title-cap: 72px;/);
  // the hanging sign: its gold frame is 78 cqw wide; MY VOCABULARY takes what fits (7.69 cqw), the writing never leaves the frame
  const hangingSize = Math.min(7.8, 78 / signTitleEm(SIGN_TITLES.vocabulary.parts));
  assert.ok(Math.abs(hangingSize - 7.692) < 0.001);
  assert.match(hangingCss, /\.partsText \{ gap: 0\.6cqw; --sign-title-size: 7\.8cqw; --sign-title-room: 78cqw; --sign-title-row: 8\.2cqw; --sign-title-cap: 46px; --sign-zh-size: clamp\(10px, 5\.4cqw, 40px\); --sign-zh-row: clamp\(10px, 5\.4cqw, 40px\); \}/);
  assert.match(hanging, /<div className=\{`\$\{styles\.text\} \$\{styles\.partsText\}`\}>/);
});

test('at every width of a sign, from the compact 186 px to the largest, every title fits its room, also on the narrow phones; the two rows fit the board', () => {
  const px = (cqw: number, width: number) => cqw * width / 100;
  const fits = (parts: Parameters<typeof signTitleEm>[0], width: number, size: number, room: number, cap: number) => {
    const em = signTitleEm(parts);
    const font = Math.min(Math.max(12, Math.min(px(size, width), px(room, width) / em)), cap);
    return { font, textWidth: em * font, room: px(room, width) };
  };
  // the hanging sign (My Vocabulary): 186 px (compact) up to 300 px
  for (let width = 186; width <= 300; width += 6) {
    const { font, textWidth, room } = fits(SIGN_TITLES.vocabulary.parts, width, 7.8, 78, 46);
    assert.ok(textWidth <= room + 0.01, `MY VOCABULARY at ${width}: ${textWidth} > ${room}`);
    assert.ok(font >= 12, `readable at ${width}`);
    const rows = px(8.2, width) + Math.max(10, px(5.4, width)) + px(0.6, width);
    assert.ok(rows <= 0.33 * width * (564 / 1100), `the two rows fit the frame at ${width}: ${rows}`);
  }
  // the menu signs: from a narrow phone (an upright sign of 220 px) up to 520 px
  for (let width = 220; width <= 520; width += 10) {
    for (const spec of [SIGN_TITLES.main, SIGN_TITLES.online, SIGN_TITLES.training]) {
      const { textWidth, room } = fits(spec.parts, width, 9.4, 84, 72);
      assert.ok(textWidth <= room + 0.01, `${spec.title} at ${width}: ${textWidth} > ${room}`);
    }
  }
  // the narrow phones: a 320 px iPhone upright (menu sign 288 px; hanging sign 186 px)
  assert.ok(fits(SIGN_TITLES.online.parts, 288, 9.4, 84, 72).textWidth <= px(84, 288));
  assert.ok(fits(SIGN_TITLES.vocabulary.parts, 186, 7.8, 78, 46).font >= 14);                        // 14 px, still readable
});

// ── Everything else is as it was ───────────────────────────────────────────────

test('the position and size of the boards, chains, logo, the animation, the graphics, the functions and all other screens are unchanged', () => {
  assert.match(menuSignCss, /\.text \{\s+position: absolute;\s+inset: 55% 8% 13\.5% 8%;/);
  assert.match(menuSignCss, /\.emblem \{\s+position: absolute;\s+top: 11cqw;\s+left: 50%;\s+width: 17\.5cqw;\s+height: 17\.5cqw;/);
  assert.match(hangingCss, /^\.text \{ position: absolute; inset: 52\.5% 11% 14\.5%;/m);
  assert.match(menuSign, /src="\/art\/menu-sign\.webp"/);
  assert.match(hanging, /src="\/art\/menu-sign\.webp"/);
  // a HangingSign without pieces (the game table, the flashcards, every other screen) writes its title as before
  assert.match(hanging, /<h1 className=\{styles\.title\}>\{title\}<\/h1>\s+\{subtitle && <p className=\{styles\.subtitle\}>\{subtitle\}<\/p>\}/);
  assert.match(hangingCss, /^\.title \{\n  margin: 0;\n  font-size: clamp\(18px, 10\.4cqw, 46px\);/m);
  assert.match(read('src/components/TeahouseTable.tsx'), /<HangingSign className=\{styles\.sign\} title=\{GAME_NAME\} subtitle=\{subtitle\} \/>/);
  // the turn between the menus changes the pieces at the same half of the turn as before, and the sign element is the same one
  assert.match(page, /<TeahouseMenuSign title=\{signMenu\.title\} chinese=\{signMenu\.chinese\} logo=\{GAME_LOGO\} parts=\{signMenu\.parts\} \/>/);
  assert.doesNotMatch(read('src/lib/menuTurn.ts'), /SIGN_TITLES|signTitle/);
  // the page title of the browser tab and every other text of the pages are untouched
  assert.match(read('src/app/dev/vocabulary/page.tsx'), /title: 'My Vocabulary · MandoMino'/);
  for (const file of ['src/lib/sound.ts', 'src/lib/music.ts', 'src/hooks/useGameState.ts', 'party/src/game.ts']) assert.doesNotMatch(read(file), /signTitle|SIGN_TITLES/, file);
});

test('the design system documents the shared writing and the preview shows it', () => {
  assert.match(docs, /\*\*Sign writing \(UI-23\):\*\*/);
  assert.match(docs, /`SignTitle`/);
  assert.match(docs, /PLAY\*\* ivory · \*\*ONLINE\*\* gold with a word space/);
  assert.match(docs, /TRAIN\*\* ivory · \*\*ING\*\* gold without a space/);
  assert.match(docs, /MY\*\* ivory · \*\*VOCABULARY\*\* gold with a word space/);
  assert.match(docs, /在线对战/);
  assert.match(docs, /生词本/);
  const preview = read('src/app/dev/design-system/DesignSystemPreview.tsx');
  assert.match(preview, /<TeahouseMenuSign title=\{SIGN_TITLES\.online\.title\} parts=\{SIGN_TITLES\.online\.parts\} chinese="在线对战" logo=\{GAME_LOGO\} \/>/);
  assert.match(preview, /<TeahouseMenuSign title=\{SIGN_TITLES\.training\.title\} parts=\{SIGN_TITLES\.training\.parts\} chinese="练习模式" logo=\{GAME_LOGO\} \/>/);
  assert.match(preview, /<HangingSign title=\{SIGN_TITLES\.vocabulary\.title\} titleParts=\{SIGN_TITLES\.vocabulary\.parts\} subtitle=\{VOCABULARY_SIGN_ZH\} \/>/);
});
