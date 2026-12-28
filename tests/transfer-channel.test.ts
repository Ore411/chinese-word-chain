import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { receiveTransfer, sendTransfer, type Host, type ReceiveState, type SendState } from '../src/lib/transfer/channel';
import type { TransferData } from '../src/lib/transfer/data';
import { parseOrigin, transferPair, transferRole } from '../src/lib/site';

// The two windows of a transfer. A message counts only from the right window AND the right origin, and is only ever sent to one named origin.

const OLD = 'https://old.example', NEW = 'https://new.example';
const DATA: TransferData = { words: [{ hanzi: '好', pinyin: 'hǎo', meaning: 'good', savedAt: '2026-12-01T10:00:00.000Z' }], settings: { soundMuted: '1' } };

/** Two browser windows that deliver messages as a browser does: only when the target origin is that of the receiving page */
function windows() {
  const make = (origin: string) => {
    const listeners = new Set<(e: { origin: string; source: unknown; data: unknown }) => void>();
    const timers = new Map<number, () => void>(); let id = 0;
    const add = (run: () => void) => { timers.set(++id, run); return id; };
    const drop = (n: number) => { timers.delete(n); };
    const host: Host = { addEventListener: (_, l) => { listeners.add(l); }, removeEventListener: (_, l) => { listeners.delete(l); }, setInterval: add, clearInterval: drop, setTimeout: add, clearTimeout: drop };
    return { origin, host, listeners, timers, tick: () => [...timers.values()].forEach(run => run()), deliver: (e: { origin: string; source: unknown; data: unknown }) => [...listeners].forEach(l => l(e)) };
  };
  const old = make(OLD), fresh = make(NEW);
  const sent: { to: 'old' | 'new'; target: string; message: Record<string, unknown> }[] = [];
  const oldPeer = { closed: false, postMessage(message: unknown, target: string) { sent.push({ to: 'old', target, message: message as Record<string, unknown> }); if (target === OLD) old.deliver({ origin: NEW, source: newPeer, data: structuredClone(message) }); } };
  const newPeer = { closed: false, postMessage(message: unknown, target: string) { sent.push({ to: 'new', target, message: message as Record<string, unknown> }); if (target === NEW) fresh.deliver({ origin: OLD, source: oldPeer, data: structuredClone(message) }); } };
  return { old, fresh, oldPeer, newPeer, sent };
}
function storage(limit = Infinity) {
  const map = new Map<string, string>();
  return { map, limit, getItem: (k: string) => map.get(k) ?? null, setItem(k: string, v: string) { if (v.length > this.limit) throw new Error('full'); map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } };
}
function start(w = windows(), store = storage()) {
  const send: SendState[] = [], receive: ReceiveState[] = [];
  let url = '';
  const stop = sendTransfer({ host: w.old.host, open: u => { url = u; return w.newPeer; }, to: NEW, id: 'one', data: DATA, onState: s => send.push(s) });
  const arrive = () => receiveTransfer({ host: w.fresh.host, opener: w.oldPeer, from: OLD, storage: () => store as unknown as Storage, onState: s => receive.push(s) });
  return { ...w, store, send, receive, stop, arrive, url: () => url };
}

test('the whole way: opened, ready, data, consent, saved, confirmed; nothing is saved before the consent and nothing is in the address', () => {
  const t = start();
  assert.equal(t.url(), `${NEW}/transfer`);
  assert.equal(t.sent.length, 0, 'no data before the new page has asked');
  const target = t.arrive();
  assert.deepEqual([t.send, t.receive.map(s => s.step)], [['opening', 'sent'], ['offer']]);
  assert.equal(t.store.map.size, 0);
  target.accept();
  assert.deepEqual([t.send.at(-1), t.receive.at(-1)], ['done', { step: 'done', result: { added: 1, updated: 0, settings: 1 } }]);
  assert.equal(t.store.map.size, 2);
  assert.deepEqual([...new Set(t.sent.map(m => `${m.to} ${m.target}`))].sort(), [`new ${NEW}`, `old ${OLD}`]);
  assert.deepEqual([t.old.listeners.size, t.old.timers.size, t.fresh.listeners.size, t.fresh.timers.size], [0, 0, 0, 0]);
  target.accept();
  assert.equal(t.receive.length, 2, 'a second tap does nothing');
});

test('the old address hands the data to nobody else: wrong window, wrong origin, similar origins, wrong messages', () => {
  const t = start();
  const ready = { app: 'mandomino-transfer', kind: 'ready' };
  for (const origin of ['https://evil.example', 'https://new.example.evil.com', 'http://new.example', 'https://new.example:444', 'https://www.new.example', OLD, 'null', '']) t.old.deliver({ origin, source: t.newPeer, data: ready });
  t.old.deliver({ origin: NEW, source: {}, data: ready });
  t.old.deliver({ origin: NEW, source: null, data: ready });
  for (const data of [null, 'ready', {}, { kind: 'ready' }, { app: 'mandomino-transfer', kind: 'done' }, { app: 'mandomino-transfer', kind: 'done', id: 'other' }]) t.old.deliver({ origin: NEW, source: t.newPeer, data });
  assert.deepEqual([t.sent, t.send], [[], ['opening']]);
});

test('the new address takes data only from the window that opened it, at the old address, and only something that is game data', () => {
  const w = windows(); const store = storage(); const states: ReceiveState[] = [];
  receiveTransfer({ host: w.fresh.host, opener: w.oldPeer, from: OLD, storage: () => store as unknown as Storage, onState: s => states.push(s) });
  const data = { app: 'mandomino-transfer', kind: 'data', id: 'x', data: DATA };
  w.fresh.deliver({ origin: 'https://evil.example', source: w.oldPeer, data });
  w.fresh.deliver({ origin: OLD, source: {}, data });
  w.fresh.deliver({ origin: OLD, source: w.oldPeer, data: { ...data, app: 'other' } });
  assert.deepEqual(states, []);
  w.fresh.deliver({ origin: OLD, source: w.oldPeer, data: { ...data, data: 'nonsense' } });
  assert.deepEqual([states, store.map.size], [[{ step: 'invalid' }], 0]);
});

test('blocked window: said at once, nothing is left running; also when opening throws or gives a closed window', () => {
  for (const open of [() => null, () => { throw new Error('no'); }, () => ({ closed: true, postMessage() {} })]) {
    const w = windows(); const states: SendState[] = [];
    sendTransfer({ host: w.old.host, open, to: NEW, id: 'x', data: DATA, onState: s => states.push(s) });
    assert.deepEqual([states, w.old.listeners.size, w.old.timers.size], [['blocked'], 0, 0]);
  }
});

test('declined, closed, silent: each is told, and a late answer still works', () => {
  const no = start(); no.arrive().decline();
  assert.deepEqual([no.send.at(-1), no.receive.at(-1), no.store.map.size], ['declined', { step: 'declined' }, 0]);
  const closed = start(); closed.arrive(); closed.newPeer.closed = true; closed.old.tick();
  assert.deepEqual([closed.send.at(-1), closed.old.listeners.size], ['closed', 0]);
  const slow = start(); slow.old.tick();
  assert.equal(slow.send.at(-1), 'silent');
  slow.arrive();
  assert.equal(slow.send.at(-1), 'sent');
});

test('the new page asks again until the old window is awake', () => {
  const w = windows(); const states: ReceiveState[] = [];
  receiveTransfer({ host: w.fresh.host, opener: w.oldPeer, from: OLD, storage: () => storage() as unknown as Storage, onState: s => states.push(s) });
  assert.equal(w.sent.length, 1);
  w.fresh.tick();
  assert.equal(w.sent.length, 2);
  assert.deepEqual(states, [{ step: 'silent' }]);
});

test('storage full: both sides are told, nothing is half saved, and trying again in the same window works', () => {
  const t = start(windows(), storage(5)); const target = t.arrive();
  target.accept();
  const last = t.receive.at(-1)!;
  assert.ok(last.step === 'offer' && last.failure === 'storage');
  assert.deepEqual([t.send.at(-1), t.store.map.size], ['failed', 0]);
  t.store.limit = Infinity;
  target.accept();
  assert.deepEqual([t.send.at(-1), t.receive.at(-1)?.step], ['done', 'done']);
});

test('addresses: exact origins only; without two different ones there is no transfer, and any other host, a preview or a frame gets none', () => {
  assert.equal(parseOrigin('https://new.example/'), NEW);
  assert.equal(parseOrigin(' https://new.example '), NEW);
  assert.equal(parseOrigin('http://localhost:3000'), 'http://localhost:3000');
  for (const bad of [undefined, '', 'new.example', 'http://new.example', 'https://new.example/game', 'https://new.example?x=1', 'https://a:b@new.example', '*', 'javascript:alert(1)']) assert.equal(parseOrigin(bad), null, String(bad));
  const pair = transferPair(NEW, OLD)!;
  assert.deepEqual(pair, { from: OLD, to: NEW });
  for (const [site, previous] of [[NEW, null], [null, OLD], [NEW, NEW], [null, null]] as const) assert.equal(transferPair(site, previous), null);
  assert.deepEqual([OLD, NEW, 'https://www.new.example', 'http://new.example', 'null'].map(o => transferRole(o, false, pair)), ['source', 'target', 'none', 'none', 'none']);
  assert.equal(transferRole(OLD, true, pair), 'none');
  assert.equal(transferRole(OLD, false, null), 'none');
});

test('in the code: never a wildcard target, nothing to a server or into an address, the old storage is only read', () => {
  const files = ['src/lib/transfer/channel.ts', 'src/lib/transfer/data.ts', 'src/components/transfer/TransferScreen.tsx', 'src/app/transfer/page.tsx'].map(f => readFileSync(f, 'utf-8'));
  for (const text of files) assert.doesNotMatch(text.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /postMessage\([^)]*['"]\*['"]|fetch\(|sendBeacon|WebSocket|XMLHttpRequest|localStorage\.(clear|removeItem)|searchParams|location\.(href|hash|search)/);
  assert.match(files[2], /open: url => window\.open\(url, '_blank'\)/);
  assert.match(files[3], /if \(!pair\) notFound\(\);/);
});

test('metadata: absolute preview picture, a canonical address for the main menu only, room links keep their own address', () => {
  const layout = readFileSync('src/app/layout.tsx', 'utf-8').replace(/\/\/.*/g, '');
  assert.match(layout, /metadataBase: new URL\(SITE_ORIGIN\)/);
  assert.match(layout, /twitter: \{ card: "summary_large_image" \}/);
  assert.doesNotMatch(layout, /canonical|url:/);
  assert.match(readFileSync('src/app/page.tsx', 'utf-8'), /\{SITE_ORIGIN && <link rel="canonical" href=\{`\$\{SITE_ORIGIN\}\/`\} \/>\}/);
  const site = readFileSync('src/lib/site.ts', 'utf-8');
  assert.match(site, /process\.env\.NEXT_PUBLIC_SITE_URL\b/);
  assert.match(site, /process\.env\.NEXT_PUBLIC_PREVIOUS_SITE_URL\b/);
  const settings = readFileSync('src/components/menu/SettingsDialog.tsx', 'utf-8');
  assert.match(settings, /\(role === 'source' \|\| role === 'target'\) && \(\s*<p><Link href="\/transfer">/);
});
