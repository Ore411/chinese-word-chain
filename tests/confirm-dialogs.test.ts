import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf-8');

test('the old slate "ConfirmModal" is gone; every leave question uses the shared Teahouse dialog', () => {
  assert.equal(existsSync('src/components/ConfirmModal.tsx'), false);
  for (const file of ['src/app/game/page.tsx', 'src/app/room/[roomId]/page.tsx']) {
    const text = read(file);
    assert.doesNotMatch(text, /ConfirmModal/, file);
    assert.match(text, /TeahouseConfirmDialog/, file);
  }
});

test('the confirmation dialog: cinnabar or jade to confirm, wood Cancel with the first focus, on the shared dialog and button', () => {
  const dlg = read('src/components/teahouse/TeahouseConfirmDialog.tsx');
  assert.match(dlg, /import TeahouseDialog from '.\/TeahouseDialog'/);
  assert.match(dlg, /import TeahouseButton from '.\/TeahouseButton'/);
  assert.match(dlg, /confirmTone === 'danger' \? 'danger' : 'primary'/);
  assert.match(dlg, /data-autofocus variant="secondary" onClick=\{onCancel\}/);   // Cancel gets the focus
  assert.match(dlg, /onClose=\{onCancel\}/);                                       // Escape and a tap outside cancel
  assert.doesNotMatch(dlg, /tone="danger"/, 'rosewood with the fine gold edge, not the cinnabar frame');
  assert.doesNotMatch(dlg, /\p{Extended_Pictographic}/u);
});

test('"Quit game?" and "Stop practice?" keep their texts and actions', () => {
  const game = read('src/app/game/page.tsx');
  assert.match(game, /title="Quit game\?"[\s\S]*?message="Are you sure you want to quit the game\? Your current progress will be lost\."[\s\S]*?confirmLabel="Quit game"[\s\S]*?onConfirm=\{\(\) => router\.push\('\/'\)\}/);
  assert.match(game, /title="Stop practice\?"[\s\S]*?message="Are you sure you want to stop and review the vocabulary\?"[\s\S]*?confirmLabel="Review vocabulary"[\s\S]*?confirmTone="primary"[\s\S]*?onConfirm=\{\(\) => \{ setModal\(null\); finishGame\(\); \}\}/);
  const room = read('src/app/room/[roomId]/page.tsx');
  assert.match(room, /title="Quit game\?"[\s\S]*?confirmLabel="Quit game"[\s\S]*?onConfirm=\{leave\}/);
});

test('a question about leaving is closed when the game ends, so it cannot come back with the next game and never doubles the results page', () => {
  assert.match(read('src/app/game/page.tsx'), /if \(status === 'game-over'\) setModal\(null\)/);
  assert.match(read('src/app/room/[roomId]/page.tsx'), /roomState\.status !== 'playing'\) \{ setConfirmLeave\(false\); setOffer\(null\); \}/);
});

test('the loading view: Teahouse scene, sign and wooden panel; an endless bar, no made-up percentage, no extra actions', () => {
  const loading = read('src/components/DictionaryLoading.tsx');
  assert.match(loading, /TeahouseScreen title=\{GAME_NAME\}/);
  assert.match(loading, /TeahousePanel variant="wood" ornaments/);
  assert.match(loading, /<TeahouseProgress label="Loading dictionary" \/>/);          // no `value`: endless
  assert.doesNotMatch(loading, /value=|width:|setTimeout|TeahouseButton/);
  assert.match(loading, /Loading dictionary…/);
  const game = read('src/app/game/page.tsx');
  assert.match(game, /if \(dictionaryLoading \|\| status === 'loading' \|\| status === 'ready'\) return <DictionaryLoading \/>/);   // the real loading states
  assert.doesNotMatch(game, /animate-pulse|w-3\/4/);
});

test('the new files use tokens only (no hard-coded colours)', () => {
  assert.doesNotMatch(read('src/components/dictionaryLoading.module.css'), /#[0-9a-fA-F]{3,8}\b/);
});

test('leaving the waiting room asks first; the question is closed when the game starts', () => {
  const room = read('src/app/room/[roomId]/page.tsx');
  assert.match(room, /onLeave=\{\(\) => setConfirmLeaveTable\(true\)\}/);                              // the lobby back button asks, it no longer leaves at once
  assert.match(room, /title="Leave the table\?"[\s\S]*?confirmLabel="Leave table"[\s\S]*?onConfirm=\{leave\}[\s\S]*?onCancel=\{\(\) => setConfirmLeaveTable\(false\)\}/);
  assert.match(room, /roomState\.status !== 'waiting'\) setConfirmLeaveTable\(false\)/);              // the game started: the question goes away
  assert.match(room, /host role passes to the next player/);                                            // what really happens on the server
  assert.match(read('party/src/game.ts'), /this\.state\.hostId = this\.state\.players\[0\]\?\.id \?\? null/);   // ...and this is the proof
});
