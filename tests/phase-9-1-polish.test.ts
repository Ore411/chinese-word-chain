import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf-8');

test('settings links get a 44 px tap area without changing the line height of the credits', () => {
  const css = read('src/components/menu/settingsDialog.module.css');
  const rule = css.split('\n').find(l => l.startsWith('.credits a {')) ?? '';
  assert.match(rule, /padding: 14px 8px; margin: -14px -8px/);
  assert.doesNotMatch(rule, /inline-flex/);
});

test('the keep-words list keeps its instruction (hidden only in short landscape windows)', () => {
  assert.match(read('src/components/results/KeepWordsDialog.tsx'), /Tick the words you want to add to My Vocabulary/);
  assert.match(read('src/components/results/keepWordsDialog.module.css'), /max-height: 520px\) \{\s*\.hint \{ display: none; \}/);
});

test('on phones the results actions follow the outcome, so the next game is always in view', () => {
  assert.match(read('src/components/teahouse/teahouseResultsScreen.module.css'), /grid-template-areas: "header" "actions" "board" "stats" "review"/);
  const tsx = read('src/components/teahouse/TeahouseResultsScreen.tsx');
  assert.ok(tsx.indexOf('styles.actions') < tsx.indexOf('styles.board'));
});
