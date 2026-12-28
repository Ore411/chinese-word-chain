import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// UI-18: My Vocabulary on an iPad held sideways (a smaller sign, a list that scrolls to its last word) and its dialogs above everything.

const read = (p: string) => readFileSync(p, 'utf-8');
const screen = read('src/components/vocabulary/VocabularyScreen.tsx');
const css = read('src/components/vocabulary/vocabularyScreen.module.css');
const shell = read('src/components/teahouse/TeahouseScreen.tsx');
const shellCss = read('src/components/teahouse/teahouseScreen.module.css');
const dialog = read('src/components/teahouse/TeahouseDialog.tsx');
const dialogCss = read('src/components/teahouse/teahouseDialog.module.css');
const signCss = read('src/components/hangingSign.module.css');
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : /\.tsx$/.test(name) ? [path] : [];
  });
}

test('the sign: a compact sign only where it is asked for, with a rule that does not depend on the order the stylesheets load in', () => {
  assert.match(shell, /compactSign\?: boolean;/);
  assert.match(shell, /compactSign = false/);
  assert.match(shell, /compactSign \? styles\.compactSign : ''/);
  // HangingSign's own width has no specificity (:where) since UI-20, and the shell's rule has two classes: neither depends on the load order
  assert.match(signCss, /^:where\(\.sign\) \{ width: 100%; \}/m);
  assert.match(shellCss, /^\.chrome \.sign \{ width: var\(--sign-w\); max-width: 100%; \}/m);
  // since UI-20 the compact variant is only a different value of the one variable --sign-w (no width or position rule of its own); the width and the buttons read the variable
  const compact = shellCss.slice(shellCss.indexOf('/* compactSign (My Vocabulary and Study)'), shellCss.indexOf(":global([data-typing]) .sign { display: none; }"));
  assert.match(compact, /@media \(orientation: landscape\) and \(pointer: coarse\) and \(min-height: 521px\) \{\s+\.compactSign \{ --sign-w: max\(var\(--sign-min\), min\(calc\(\(100vw - 2 \* var\(--tea-space-4\)\) \* 0\.7\), 230px, 21dvh\)\); \}/);
  assert.doesNotMatch(strip(compact), /\.sign \{|\.back|\.music|width:|top:/);
  assert.match(shellCss, /^\.screen \{[^}]*--sign-min: 186px;[^}]*--sign-w: max\(var\(--sign-min\), min\(calc\(\(100vw - 2 \* var\(--tea-space-4\)\) \* 0\.7\), 300px, 30dvh\)\);/m);
  assert.equal(shellCss.match(/--sign-w:/g)?.length, 3);                                  // declared three times: the screen, a low upright screen, and the compact touch case
  // 186 px is the least width at which the title (18 px) and the subtitle (11 px) both fit the text area, which is 33% of the sign's height (564/1100 of its width)
  const textArea = 186 * (564 / 1100) * (1 - 0.525 - 0.145);
  assert.ok(textArea >= 18 + 11 + 0.8 * 186 / 100, `text area ${textArea}`);
  // only My Vocabulary and its flashcards ask for it
  const users = sourceFiles('src').filter(f => /<TeahouseScreen[^>]*compactSign/.test(read(f)));
  assert.deepEqual(users.sort(), ['src/components/study/StudyScreen.tsx', 'src/components/vocabulary/VocabularyScreen.tsx']);   // My Vocabulary and its flashcards (UI-19)
  assert.match(screen, /backLabel="Back to the menu" fill wide compactSign>/);
});

test('an iPad sideways: two columns, search and flashcards left, the scroll at full height right; a desktop window keeps the stacked layout', () => {
  const tablet = css.slice(css.indexOf('/* An iPad held sideways'));
  assert.match(tablet, /@media \(orientation: landscape\) and \(pointer: coarse\) and \(min-height: 521px\) and \(max-height: 900px\) \{/);
  assert.match(tablet, /\.layout \{ display: grid; flex: 1; min-height: 0; grid-template-columns: minmax\(0, 1fr\) min\(26rem, 46%\);/);
  assert.match(tablet, /\.layout \.scrollSlot \{ width: 100%; max-width: 26rem; min-height: 0;/);
  assert.match(tablet, /:global\(\[data-typing\]\) \.layout \.scrollSlot \{ min-height: 0; \}/);   // the open keyboard cannot make the scroll taller than its row
  // outside the media queries the screen is the stacked column
  assert.match(css, /^\.layout, \.side \{ display: contents; \}/m);
  // the phone layout is untouched
  assert.match(css, /@media \(orientation: landscape\) and \(max-height: 520px\) \{\s+\.layout \{ display: grid; flex: 1; min-height: 0; grid-template-columns: minmax\(0, 1fr\) 21rem;/);
  // the last word clears the fade at the foot of the paper
  assert.match(css, /^\.list \{ margin: 0; padding: 0 0 var\(--tea-space-4\);/m);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
});

test('every dialog of My Vocabulary is portalled above the sign and keeps its title and buttons in view', () => {
  assert.equal(screen.match(/<TeahouseDialog/g)?.length, 4);
  assert.equal(screen.match(/^\s+portal$/gm)?.length, 4);
  assert.equal(screen.match(/^\s+scrollContent$/gm)?.length, 4);
  assert.match(css, /^\.options \{[^}]*flex: 1 1 auto; min-height: 0;[^}]*overflow-y: auto; overscroll-behavior: contain;/m);   // only the content scrolls: the title and Done stay
  assert.match(css, /^\.summary, \.details \{[^}]*flex: 1 1 auto; min-height: 0;[^}]*overflow-y: auto;/m);
  assert.match(screen, /<TeahouseButton data-autofocus onClick=\{\(\) => setDialog\(null\)\}>Done<\/TeahouseButton>/);
});

test('the shared dialog only renders in <body> when asked to by vocabulary, Pinyin or Academy', () => {
  assert.match(dialog, /portal\?: boolean;/);
  assert.match(dialog, /portal = false \}: TeahouseDialogProps/);
  assert.match(dialog, /return portal && typeof document !== 'undefined' \? createPortal\(dialog, document\.body\) : dialog;/);
  assert.match(dialogCss, /^\.portaled \{ overscroll-behavior: contain; \}/m);
  const users = sourceFiles('src').filter(f => /<TeahouseDialog[\s\S]*?\bportal\b/.test(read(f)) && !f.endsWith('TeahouseDialog.tsx'));
  assert.deepEqual(users.sort(), [
    'src/components/PinyinPicker.tsx',
    'src/components/academy/GuidedMatch.tsx',
    'src/components/academy/IndependentPlay.tsx',
    'src/components/academy/LessonMenu.tsx',
    'src/components/academy/Onboarding.tsx',
    'src/components/menu/HowToPlayDialog.tsx',
    'src/components/vocabulary/VocabularyScreen.tsx',
  ]);
  // the cause of the bug: the sign sits above the content's stacking layer, so a dialog inside the screen cannot cover it
  assert.match(shellCss, /^\.chrome \{[^}]*z-index: var\(--tea-z-chrome\);/m);
  assert.match(shellCss, /^\.content \{[^}]*z-index: 1;/m);
});

test('focus, Escape and Tab: the dialog still traps and restores focus, a portal dialog also reacts when the focus is outside it, and a removed word hands the focus to the list', () => {
  assert.match(dialog, /if \(e\.key === 'Escape' && dismissible\) \{ e\.stopPropagation\(\); onClose\(\); return; \}/);
  assert.match(dialog, /if \(!open \|\| !portal\) return;/);
  assert.match(dialog, /document\.addEventListener\('keydown', onDocumentKey\);/);
  assert.match(dialog, /document\.removeEventListener\('keydown', onDocumentKey\);/);
  assert.match(dialog, /if \(!node \|\| node\.contains\(e\.target as Node\)\) return;/);
  // Tab and Shift+Tab of a portal dialog go to the next or previous control modulo the number of controls, whatever the browser would do (WebKit skips buttons)
  assert.match(dialog, /if \(portal\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); moveFocus\(dialogRef\.current, e\.shiftKey\); return; \}/);
  assert.match(dialog, /\(at \+ \(backwards \? -1 : 1\) \+ items\.length\) % items\.length/);
  assert.match(dialog, /at === -1 \? \(backwards \? items\.length - 1 : 0\)/);
  assert.match(dialog, /moveFocus\(node, e\.shiftKey\);/);                                  // from outside the dialog too
  // Safari does not focus a pressed button: the opener is the last control pressed before the dialog opened, and the focus goes back to it
  assert.match(dialog, /document\.addEventListener\('pointerdown', remember, true\);/);
  assert.match(dialog, /portal && \(!active \|\| active === document\.body\) && pressed\.current\?\.isConnected \? pressed\.current : active/);
  assert.match(dialog, /return \(\) => \{ if \(opener\?\.isConnected\) opener\.focus\?\.\(\); \};/);
  assert.match(dialog, /if \(isOpen\.current\) return;/);                                    // a press inside the open dialog is not an opener
  assert.match(screen, /requestAnimationFrame\(\(\) => viewportRef\.current\?\.focus\(\{ preventScroll: true \}\)\);/);
});

test('nothing about the saved words, their progress or the other screens changes', () => {
  assert.match(screen, /store\.deleteWord\(word\.hanzi\);/);
  assert.match(screen, /localStorage\.setItem\(DISPLAY_KEY, JSON\.stringify\(next\)\)/);
  assert.doesNotMatch(screen, /localStorage\.(setItem|removeItem)\([^)]*myVocabulary/i);
  assert.doesNotMatch(shellCss.slice(0, shellCss.indexOf('/* compactSign')), /compactSign/);   // the plain rules for every other screen are as they were
});
