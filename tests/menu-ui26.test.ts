import * as nodeModule from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { initialTurnState, turnReducer, type TurnEvent, type TurnMenu, type TurnState } from '../src/lib/menuTurn';
import { DECODE_WAIT_MS, PICTURE_WAIT_MS, picturesReady } from '../src/lib/pictures';

// UI-26: the tiles flickered on iPhone Safari. The face that arrived was taken out at the end of the turn and the other one got its pictures; and the turn did not
// wait until the pictures were loaded and decoded.

type Load = (url: string, context: unknown) => unknown;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { load: (url: string, context: unknown, next: Load) => unknown }) => void };
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', shortCircuit: true, source: 'export default new Proxy({}, { get: (_, k) => typeof k === "string" && k !== "then" ? k : undefined });' };
    return next(url, context);
  },
});

const read = (p: string) => readFileSync(p, 'utf-8');
const css = read('src/components/teahouse/teahouseTileShelf.module.css').replace(/\/\*[\s\S]*?\*\//g, '');
const MAIN: TurnMenu = { key: 'main', depth: 0 };
const ONLINE: TurnMenu = { key: 'online', depth: 1 };
const TRAINING: TurnMenu = { key: 'training', depth: 1 };
const target = (t: TurnMenu, reduced = false): TurnEvent<TurnMenu> => ({ type: 'target', target: t, reduced });
const go = (from: TurnState<TurnMenu>, ...events: TurnEvent<TurnMenu>[]) => events.reduce(turnReducer, from);
const TURN: TurnEvent<TurnMenu>[] = [{ type: 'run' }, { type: 'mid' }, { type: 'end' }];
const main = go(initialTurnState<TurnMenu>(), target(MAIN));

test('the face that arrives stays the front: over several turns no visible face changes its picture', async () => {
  const Shelf = (await import('../src/components/teahouse/TeahouseTileShelf')).default as ComponentType<Record<string, unknown>>;
  const tiles = (m: TurnMenu | null) => m && [0, 1, 2].map(i => ({ label: `${m.key} ${i}`, src: `/art/${m.key}-${i}.webp`, width: 700, height: 900, onSelect() {} }));
  const faces = (s: TurnState<TurnMenu>) => {
    const html = renderToStaticMarkup(h(Shelf, { label: 'x', tiles: tiles(s.shown), back: tiles(s.incoming), phase: s.phase, side: s.side, dir: s.dir, bare: true }));
    return [...html.matchAll(/data-face="(\d)" data-side="(front|back)"( aria-hidden="true")?>.*?src="([^"]+)"/g)].map(m => ({ face: m[1], side: m[2], hidden: !!m[3], src: m[4] }));
  };
  let s = main;
  for (const next of [ONLINE, MAIN, TRAINING, MAIN]) {
    s = go(s, target(next), { type: 'run' }, { type: 'mid' });
    const arriving = faces(s).filter(f => f.side === 'back');
    assert.equal(arriving.length, 3);
    assert.ok(arriving.every(f => f.hidden), 'not read out while it turns');
    s = go(s, { type: 'end' });
    const shown = faces(s);
    assert.deepEqual(shown.map(f => [f.face, f.src]), arriving.map(f => [f.face, f.src]), `${next.key}: the same face with the same picture`);
    assert.ok(shown.every(f => f.side === 'front' && !f.hidden));
  }
});

test('the piece rests where the turn ended, forward and backward, and both faces keep one cell of the grid', () => {
  assert.match(css, /transform: rotateY\(var\(--rest, 0deg\)\); \}/);
  assert.match(css, /@keyframes tileTurn \{ from \{ transform: rotateY\(var\(--rest, 0deg\)\); \} to \{ transform: rotateY\(calc\(var\(--rest, 0deg\) \+ var\(--dir, 1\) \* 180deg\)\); \} \}/);
  assert.match(read('src/components/teahouse/TeahouseTileShelf.tsx'), /'--rest': `\$\{side \* 180\}deg`/);
  let s = main;
  for (const next of [ONLINE, MAIN, TRAINING, MAIN]) {
    s = go(s, target(next));
    const end = s.side * 180 + s.dir * 180;
    s = go(s, ...TURN);
    assert.equal((((end - s.side * 180) % 360) + 360) % 360, 0);
  }
  assert.match(css, /\.face \{ grid-area: 1 \/ 1; \}/);
});

test('fast changes of direction before the turn has started: the newest request takes over, the menu on screen cancels', () => {
  const prep = go(main, target(ONLINE));
  assert.equal(prep.phase, 'prep');
  const other = go(prep, target(TRAINING));
  assert.deepEqual([other.phase, other.incoming?.key, other.side], ['prep', 'training', 0]);
  const back = go(prep, target(MAIN));
  assert.deepEqual([back.phase, back.incoming, back.shown?.key, back.sign?.key, back.side], ['idle', null, 'main', 'main', 0]);
  assert.deepEqual(go(back, ...TURN), back, 'the turn that was called off changes nothing any more');
  // while it runs the request waits, and the next turn goes on from the face that arrived
  const chained = go(prep, { type: 'run' }, target(MAIN), { type: 'mid' }, { type: 'end' });
  assert.deepEqual([chained.phase, chained.shown?.key, chained.incoming?.key, chained.side, chained.dir], ['prep', 'online', 'main', 1, -1]);
});

test('reduced motion: the menu changes at once, on a fresh face, never by replacing the picture on screen', () => {
  const s = go(main, target(ONLINE, true));
  assert.deepEqual([s.phase, s.shown?.key, s.incoming, s.side], ['idle', 'online', null, 1]);
});

/** A picture whose loading and decoding the test controls */
function picture(state: { loaded?: boolean; decode?: () => Promise<void> } = {}) {
  const heard = new Map<string, Set<() => void>>([['load', new Set()], ['error', new Set()]]);
  let decodes = 0;
  const p = {
    complete: !!state.loaded, naturalWidth: state.loaded ? 700 : 0,
    decode() { decodes++; return (state.decode ?? (() => Promise.resolve()))(); },
    addEventListener(name: string, fn: () => void) { heard.get(name)!.add(fn); },
    removeEventListener(name: string, fn: () => void) { heard.get(name)!.delete(fn); },
  };
  const fire = (name: 'load' | 'error') => { p.complete = true; p.naturalWidth = name === 'load' ? 700 : 0; [...heard.get(name)!].forEach(fn => fn()); };
  return { p: p as unknown as HTMLImageElement, fire, decodes: () => decodes, listeners: () => heard.get('load')!.size + heard.get('error')!.size };
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

test('a picture that is still loading: the turn waits for it, longer than any decode, and asks for decode() only when it is loaded', async () => {
  const slow = picture({ decode: () => (slow.p.complete ? Promise.resolve() : Promise.reject(new Error('not loaded yet')))});
  let done = false;
  const waiting = picturesReady([picture({ loaded: true }).p, slow.p]).then(() => { done = true; });
  await wait(DECODE_WAIT_MS + 150);
  assert.deepEqual([done, slow.decodes()], [false, 0], 'no turn towards an empty tile');
  slow.fire('load');
  await waiting;
  assert.deepEqual([slow.decodes(), slow.listeners()], [1, 0]);
});

test('a missing picture lets the turn go at once; a decode without an answer soon; a network that hangs after some seconds', async () => {
  const limits = async (pictures: HTMLImageElement[], limit?: number) => { const from = Date.now(); await picturesReady(pictures, limit); return Date.now() - from; };
  const gone = picture(); setTimeout(() => gone.fire('error'), 20);
  const broken = picture(); broken.p.addEventListener = () => { throw new Error('nobody should wait'); }; broken.fire('error');
  assert.ok(await limits([gone.p, broken.p]) < 300);
  assert.equal(gone.decodes(), 0);
  assert.ok(await limits([picture({ loaded: true, decode: () => Promise.reject(new Error('no')) }).p, picture({ loaded: true, decode() { throw new Error('no decode'); } }).p]) < 300);
  const silent = await limits([picture({ loaded: true, decode: () => new Promise(() => {}) }).p]);
  assert.ok(silent >= DECODE_WAIT_MS - 20 && silent < DECODE_WAIT_MS + 400);
  assert.ok(await limits([picture().p], 60) < 400);
  assert.ok(PICTURE_WAIT_MS >= 3000 && PICTURE_WAIT_MS <= 10_000);
  assert.ok(await limits([]) < 100);
});

test('the hook waits for the pictures on the back faces, and Back during the wait calls the turn off', () => {
  const hook = read('src/components/teahouse/useMenuTurn.ts');
  assert.match(hook, /querySelectorAll<HTMLImageElement>\('\[data-side="back"\] img'\)/);
  assert.match(hook, /if \(!current\) return;[^\n]*\n\s*void turnRef\.current\?\.getBoundingClientRect\(\);\s*dispatch\(\{ type: 'run' \}\);/);
  assert.match(hook, /return \(\) => \{ current = false; \};/);
  assert.match(read('src/app/page.tsx'), /keepPictures\(\[\.\.\.BACK_PICTURES, \.\.\.MAIN_PICTURES\]\)/);
});

test('a touch: no grey flash, no animated filter; mouse and trackpad keep the soft glow', () => {
  assert.match(css, /@media \(hover: none\) \{ \.image \{ transition: none; \} \}/);
  assert.ok(css.indexOf('@media (hover: none)') > css.indexOf('transition: filter'), 'it comes after the rule it switches off');
  assert.match(css, /-webkit-tap-highlight-color: transparent;/);
  assert.match(css, /\.control:active \.image \{ filter: brightness\(0\.93\)/);
});
