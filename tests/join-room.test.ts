import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeRoomCode, isCompleteRoomCode, ROOM_CODE_LENGTH } from '../src/lib/roomCode';

const read = (p: string) => readFileSync(p, 'utf-8');

test('the room code is cleaned like before: lowercase letters and digits, four at most', () => {
  assert.equal(ROOM_CODE_LENGTH, 4);
  assert.equal(normalizeRoomCode('CW8V'), 'cw8v');
  assert.equal(normalizeRoomCode(' c-w 8!v '), 'cw8v');
  assert.equal(normalizeRoomCode('ABCDEFG'), 'abcd');
  assert.equal(normalizeRoomCode('中文'), '');
  assert.equal(normalizeRoomCode(''), '');
});

test('only four characters make a complete code', () => {
  assert.equal(isCompleteRoomCode('cw8'), false);
  assert.equal(isCompleteRoomCode('cw8v'), true);
  assert.equal(isCompleteRoomCode(''), false);
});

test('Join Room is the shared dialog around one real input; Join needs four characters, Enter and Escape work', () => {
  const dialog = read('src/components/menu/JoinRoomDialog.tsx');
  assert.match(dialog, /<TeahouseDialog[\s\S]*?\bopen\b[\s\S]*?\bcorners\b/);
  assert.match(dialog, /title="Join Room"/);
  assert.match(dialog, /description="Enter the code from a friend\."/);
  assert.match(dialog, /<TeahouseButton fullWidth disabled=\{!complete\}/);             // jade Join, off until four characters
  assert.match(dialog, /variant="secondary"[\s\S]*?>Back</);                               // wooden Back
  assert.match(dialog, /normalizeRoomCode\(raw\)/);
  assert.match(dialog, /onEnter=\{\(\) => \{ if \(complete\) onSubmit\(\); \}\}/);
  const input = read('src/components/teahouse/TeahouseCodeInput.tsx');
  assert.equal((input.match(/<input/g) ?? []).length, 1);                                // one single accessible field
  assert.match(input, /aria-label=\{label\}/);
  assert.match(input, /aria-hidden="true"/);                                             // the tiles are only a picture of it
  assert.match(input, /maxLength=\{length\}/);
  assert.match(input, /isComposing/);                                                    // Enter while composing does not submit
});

test('the Join Room page keeps its navigation: four characters go to /room/<code>', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /if \(joinCode\.length === 4\) \{ playTileClick\(\); router\.push\(`\/room\/\$\{joinCode\}`\); \}/);
  assert.match(page, /\{joining && <JoinRoomDialog /);
  assert.doesNotMatch(page, /function JoinDialog/);
});

test('"Main menu" and "Training" are the shared secondary button, one hit area, same centre line as the music button', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /<TeahouseButton variant="secondary" size="sm" className=\{styles\.backPlaque\} onClick=\{back\}>/);
  assert.match(page, /view === 'computer' \|\| view === 'pass' \? 'Training' : 'Main menu'/);   // the label changes as before
  assert.match(page, /const back = \(\) => go\(view === 'computer' \|\| view === 'pass' \? 'training' : 'main'\)/);
  assert.doesNotMatch(page, /styles\.backButton/);
  const css = read('src/app/menu.module.css');
  assert.match(css, /\.topbar \.backPlaque \{[^}]*margin-bottom: 0/);                    // no bottom margin: centred like the music button
  assert.match(css, /\.topbar \.backPlaque \{[^}]*min-width: var\(--tea-touch-min\)/);
  assert.match(css, /left: max\(12px, env\(safe-area-inset-left\)\)/);                   // sideways phone: clear of the notch
  const tokens = read('src/design/tokens.css');
  assert.ok(Number(tokens.match(/--tea-button-h-sm:\s*(\d+)px/)?.[1]) >= 44);            // the plaque is at least 44 px high
});

test('the code tiles use tokens only and are part of the design system', () => {
  const css = read('src/components/teahouse/teahouseCodeInput.module.css');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  assert.match(css, /var\(--tea-/);
  assert.match(css, /font-size: 16px/);                                                  // iPhone does not zoom in on focus
  assert.match(read('src/components/teahouse/index.ts'), /TeahouseCodeInput/);
  assert.match(read('src/app/dev/design-system/DesignSystemPreview.tsx'), /<TeahouseCodeInput/);
  assert.match(read('DESIGN-SYSTEM.md'), /TeahouseCodeInput/);
});
