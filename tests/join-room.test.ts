import * as nodeModule from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { normalizeRoomCode, isCompleteRoomCode, roomCodeProblem, ROOM_CODE_LENGTH } from '../src/lib/roomCode';

const read = (p: string) => readFileSync(p, 'utf-8');

test('a room code is exactly four digits, and leading zeros belong to it', () => {
  assert.equal(ROOM_CODE_LENGTH, 4);
  for (const code of ['0000', '0042', '4200', '9999']) { assert.equal(isCompleteRoomCode(code), true, code); assert.equal(normalizeRoomCode(code), code); assert.equal(roomCodeProblem(code), null); }
  for (const code of ['', '0', '004', '00420', 'cw8v', '00a2', '００４２', '٠٠٤٢', '-042', '4.20', '1e10', ' 042', '0042\n']) assert.equal(isCompleteRoomCode(code), false, JSON.stringify(code));
});

test('full-width digits and spaces around the code are understood', () => {
  assert.equal(normalizeRoomCode('００４２'), '0042');
  assert.equal(normalizeRoomCode('0０4２'), '0042');
  assert.equal(normalizeRoomCode(' 0042\n'), '0042');
  assert.equal(normalizeRoomCode('　0042　'), '0042');
  assert.equal(normalizeRoomCode(''), '');
});

test('nothing is ever cut off or filtered out: a wrong code stays wrong and says why', () => {
  for (const [raw, kept, problem] of [
    ['00421', '00421', 'length'], ['１２３４５', '12345', 'length'], ['CW8V', 'CW8V', 'characters'], ['00a42', '00a42', 'characters'], ['00-42', '00-42', 'characters'],
    ['00 42', '00 42', 'characters'], ['中文', '中文', 'characters'], ['４２二', '42二', 'characters'], ['https://x.test/room/0042', 'https://x.test/room/0042', 'characters'],
  ] as const) {
    assert.equal(normalizeRoomCode(raw), kept);
    assert.equal(roomCodeProblem(kept), problem, raw);
    assert.equal(isCompleteRoomCode(kept), false, raw);
  }
  for (const unfinished of ['', '0', '00', '004']) assert.equal(roomCodeProblem(unfinished), null);   // still typing: no complaint
});

/** The dialog as HTML, without a browser. CSS modules become objects that return the class name itself. */
type Load = (url: string, context: unknown) => unknown;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { load: (url: string, context: unknown, next: Load) => unknown }) => void };
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', shortCircuit: true, source: 'export default new Proxy({}, { get: (_, k) => typeof k === "string" && k !== "then" ? k : undefined });' };
    return next(url, context);
  },
});
async function render(props: { code: string; busy?: boolean; error?: string }) {
  const { default: JoinRoomDialog } = await import('../src/components/menu/JoinRoomDialog');
  const html = renderToStaticMarkup(h(JoinRoomDialog, { onCode: () => {}, onSubmit: () => {}, onClose: () => {}, ...props }));
  const field = html.match(/<input[^>]*>/)![0];
  const [join, back] = html.match(/<button[\s\S]*?<\/button>/g)!;
  const status = html.match(/<p id="([^"]+)" role="status"[^>]*>([^<]*)<\/p>/)!;
  return { html, field, join, back, messageId: status[1], message: status[2], tiles: [...html.matchAll(/<span class="face">([^<]*)<\/span>/g)].map(m => m[1]) };
}
const off = (button: string) => / disabled=""/.test(button);

test('Join Room is one real text field for digits under four visible tiles', async () => {
  const { html, field, tiles, message, messageId } = await render({ code: '004' });
  assert.equal((html.match(/<input/g) ?? []).length, 1);
  for (const attribute of ['type="text"', 'inputMode="numeric"', 'pattern="[0-9]{4}"', 'autoCapitalize="none"', 'autoCorrect="off"', 'spellCheck="false"', 'value="004"', 'aria-label="Room code, 4 digits"', `aria-describedby="${messageId}"`]) assert.ok(field.includes(attribute), attribute);
  assert.doesNotMatch(field, /maxlength/i);                                              // the browser must not cut a pasted text either
  assert.doesNotMatch(field, /aria-invalid|readOnly/i);
  assert.deepEqual(tiles, ['0', '0', '4', '']);
  assert.match(html, /<div class="slots" aria-hidden="true">/);                          // the tiles are only a picture of the field
  assert.equal(message, 'Enter the 4-digit code from a friend.');
});

test('Join is on with exactly four digits only', async () => {
  for (const code of ['', '004', '00421', 'cw8v', '00a2']) assert.equal(off((await render({ code })).join), true, code);
  const ready = await render({ code: '0042' });
  assert.equal(off(ready.join), false);
  assert.match(ready.join, />Join</);
  assert.equal(off(ready.back), false);
});

test('a wrong code stays visible and one linked sentence says what to do', async () => {
  const letters = await render({ code: 'cw8v' });
  assert.deepEqual(letters.tiles, ['c', 'w', '8', 'v']);
  assert.match(letters.message, /digits only.*older code.*invitation link/);
  const long = await render({ code: '00421' });
  assert.ok(long.field.includes('value="00421"'));
  assert.match(long.message, /^“00421” is too long\. .*4 digits/);                        // the tiles show four, the sentence shows all of it
  assert.match((await render({ code: '0042a' })).message, /^“0042a” is not a room code/);
  assert.match((await render({ code: 'https://x.test/room/0042' })).message, /^“https:\/\/x\.te…” is not/);
  for (const { field, html } of [letters, long]) { assert.match(field, /aria-invalid="true"/); assert.equal((html.match(/class="tile[^"]*invalid/g) ?? []).length, 4); }
});

test('while the room is looked up Join and the field wait, Back does not; a failure is said in the same line and Join works again', async () => {
  const busy = await render({ code: '0042', busy: true, error: 'old' });
  assert.equal(off(busy.join), true);
  assert.equal(off(busy.back), false);
  assert.match(busy.join, />Joining…</);
  assert.match(busy.field, /readOnly=""/i);
  assert.equal(busy.message, 'Looking for the room…');
  const failed = await render({ code: '0042', error: 'No open room has this code.' });
  assert.equal(failed.message, 'No open room has this code.');
  assert.match(failed.field, /aria-invalid="true"/);
  assert.doesNotMatch(failed.field, /readOnly/i);
  assert.equal(off(failed.join), false);
  const fine = await render({ code: '0042', error: '' });                                // an empty error is no error
  assert.equal(fine.message, 'Enter the 4-digit code from a friend.');
  assert.doesNotMatch(fine.field, /aria-invalid/);
  assert.equal((await render({ code: '004', error: 'No open room has this code.' })).message, 'Enter the 4-digit code from a friend.');   // corrected: the old failure is gone
});

test('nothing is submitted while an IME composes, and its text reaches the field untouched', () => {
  const dialog = read('src/components/menu/JoinRoomDialog.tsx');
  assert.match(dialog, /<TeahouseDialog[\s\S]*?\bopen\b[\s\S]*?\bcorners\b/);
  assert.match(dialog, /const ready = complete && !composing && !busy;/);
  assert.match(dialog, /const submit = \(\) => \{\n    if \(!ready\) return;/);           // the one way in, for Join and for Enter
  assert.match(dialog, /onEnter=\{submit\}/);
  assert.match(dialog, /onClick=\{submit\}/);
  assert.doesNotMatch(dialog, /useEffect/);                                              // the fourth digit never joins by itself
  const input = read('src/components/teahouse/TeahouseCodeInput.tsx');
  assert.match(input, /if \(composing\.current\) setDraft\(e\.target\.value\); else onChange\(e\.target\.value\);/);
  assert.match(input, /onCompositionEnd=\{e => \{ composing\.current = false; [\s\S]*?setDraft\(null\); onChange\(e\.currentTarget\.value\); onComposing\?\.\(false\);/);
  assert.match(input, /isSubmitEnter\(/);                                                // Safari's Enter right after compositionend does not count
  assert.match(input, /if \(composing\.current\) \{ e\.stopPropagation\(\); return; \}/);    // Escape closes the candidates, not the dialog
});

test('the Join Room page checks the code again, passes on busy and error, and clears the error when the code changes', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /const joinRoom = \(\) => \{ if \(isCompleteRoomCode\(joinCode\)\)/);   // the page checks the code once more
  assert.match(page, /<JoinRoomDialog [^\n]*setJoinCode\(value\); setRoomError\(''\);[^\n]*busy=\{roomBusy\} error=\{roomError\}/);   // correcting the code clears the old failure
  assert.match(page, /\{joining && <JoinRoomDialog /);
  assert.doesNotMatch(page, /function JoinDialog/);
});

test('"Main menu" and "Training" are the shared secondary button, one hit area, same centre line as the music button', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /<TeahouseButton variant="secondary" size="sm" className=\{plaque\.backPlaque\} onClick=\{back\}>/);
  assert.match(page, /view === 'computer' \|\| view === 'pass' \? 'Training' : 'Main menu'/);   // the label changes as before
  assert.match(page, /const back = \(\) => go\(view === 'computer' \|\| view === 'pass' \? 'training' : 'main'\)/);
  assert.doesNotMatch(page, /styles\.backButton/);
  const css = read('src/app/menu.module.css');
  const plaque = read('src/components/teahouse/backPlaque.module.css');
  assert.match(plaque, /\.backPlaque\.backPlaque \{[^}]*margin-bottom: 0/);              // no bottom margin: centred like the music button
  assert.match(plaque, /\.backPlaque\.backPlaque \{[^}]*min-width: var\(--tea-touch-min\)/);
  assert.match(css, /left: max\(12px, env\(safe-area-inset-left\)\)/);                   // sideways phone: clear of the notch
  const tokens = read('src/design/tokens.css');
  assert.ok(Number(tokens.match(/--tea-button-h-sm:\s*(\d+)px/)?.[1]) >= 44);            // the plaque is at least 44 px high
});

test('UI-25: My Vocabulary goes back with the same plaque and the same rule; every other screen keeps the round button', () => {
  const shell = read('src/components/teahouse/TeahouseScreen.tsx');
  assert.match(shell, /import plaque from '\.\/backPlaque\.module\.css';/);
  assert.match(shell, /\{backText\s*\? <TeahouseButton variant="secondary" size="sm" className=\{plaque\.backPlaque\} \{\.\.\.back\}><TeahouseIcon name="back" size=\{20\} \/>\{backText\}<\/TeahouseButton>\s*: <TeahouseButton variant="icon"/);   // one or the other, never both
  assert.match(read('src/app/page.tsx'), /import plaque from '@\/components\/teahouse\/backPlaque\.module\.css';/);
  for (const file of ['src/app/menu.module.css', 'src/components/teahouse/teahouseScreen.module.css']) assert.doesNotMatch(read(file), /\.backPlaque/, file);   // no copy of the rule
  // the fade of the menu plaque: one shared transition, off with reduced motion; only the plaque arrives with it, never the round button
  const rule = read('src/components/teahouse/backPlaque.module.css');
  assert.match(rule, /^\.fade \{ transition: opacity 260ms ease, visibility 0s; \}/m);
  assert.match(rule, /@starting-style \{ \.arriving \{ opacity: 0; \} \}/);
  assert.match(rule, /prefers-reduced-motion: reduce\) \{ \.fade \{ transition: none; \} \}/);
  assert.match(read('src/app/menu.module.css'), /\.topbarBack \{ composes: fade from '\.\.\/components\/teahouse\/backPlaque\.module\.css'; \}/);
  assert.match(shell, /className=\{backText \? `\$\{styles\.back\} \$\{plaque\.fade\} \$\{plaque\.arriving\}` : styles\.back\}/);
  assert.match(read('src/components/vocabulary/VocabularyScreen.tsx'), /<TeahouseScreen [^>]*backHref="\/" backText="Main menu"/);
  for (const file of ['src/components/study/StudyScreen.tsx', 'src/components/lobby/Lobby.tsx', 'src/components/lobby/RoomEntry.tsx', 'src/app/not-found.tsx']) assert.doesNotMatch(read(file), /backText/, file);
});

test('the code tiles use tokens only and are part of the design system', () => {
  const css = read('src/components/teahouse/teahouseCodeInput.module.css');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  assert.match(css, /var\(--tea-/);
  assert.match(css, /\.invalid \.face \{ border-color: var\(--tea-cinnabar-400\); \}/);
  assert.match(css, /font-size: 16px/);                                                  // iPhone does not zoom in on focus
  assert.match(read('src/components/teahouse/index.ts'), /TeahouseCodeInput/);
  assert.match(read('src/app/dev/design-system/DesignSystemPreview.tsx'), /<TeahouseCodeInput/);
  assert.match(read('DESIGN-SYSTEM.md'), /TeahouseCodeInput/);
});
