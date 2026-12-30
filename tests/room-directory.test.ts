import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import {
  CodePool, randomIndex, networkKey, RESERVE_MS, RECONNECT_MS, REUSE_PAUSE_MS, LEASE_MS, LEGACY_WINDOW_MS,
} from '../party/src/roomDirectory';
import { GENERATION, invitationPath, isQuickRoom, NUMERIC_ROOM, ROOM_MESSAGES, roomRetryDelay } from '../src/lib/roomProtocol';
import { requestRoom } from '../src/lib/roomRequest';

// Run the same SQL as the Durable Object against a fresh in-memory SQLite database.
// Project type definitions predate node:sqlite. Node 24 also runs our browser component tests.
function setup() {
  const { DatabaseSync } = createRequire(process.cwd() + '/package.json')('node:sqlite');
  const db = new DatabaseSync(':memory:');
  const sql = {
    exec(query: string, ...params: (string | number)[]) {
      const stmt = db.prepare(query);
      const rows = stmt.all(...params);
      return {
        toArray: () => rows,
        one() { assert.equal(rows.length, 1); return rows[0]; },
        rowsWritten: db.prepare('SELECT changes() AS n').get().n,
      };
    },
  };
  const pool = new CodePool(sql as unknown as ConstructorParameters<typeof CodePool>[0], fn => {
    db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); db.exec('COMMIT'); return result; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  });
  pool.init(0);
  return { pool, db };
}

test('all 10,000 unique text codes, including the boundaries and leading zeros, survive startup', () => {
  const { db, pool } = setup();
  pool.init(75);
  const rows = db.prepare('SELECT code FROM room_slots ORDER BY code').all();
  assert.equal(rows.length, 10_000);
  for (const [n, row] of rows.entries()) assert.equal(row.code, String(n).padStart(4, '0'));
  assert.ok(pool.legacyWindow(LEGACY_WINDOW_MS - 1));
  assert.ok(!pool.legacyWindow(LEGACY_WINDOW_MS));
  for (const [index, code] of [[0, '0000'], [42, '0042'], [9999, '9999']] as const) {
    const result = pool.claim(0, () => index)!;
    assert.equal(result.code, code);
    assert.match(result.generation, GENERATION);
    assert.equal(invitationPath(result), '/room/' + code + '?v=' + result.generation);
    assert.ok(pool.activate(result, 1));
    assert.equal(pool.lookup(code).active, 1);
  }
  db.close();
});

test('uniform draws reject the biased tail and fail in bounded time', () => {
  const draws = [65_535, 60_000, 59_999];
  assert.equal(randomIndex(10_000, () => draws.shift()!), 9_999);
  let n = 0;
  assert.throws(() => randomIndex(10_000, () => { n++; return 65_535; }));
  assert.equal(n, 32);
  for (const size of [0, 10_001, 5.2]) assert.throws(() => randomIndex(size));
});

test('simultaneous claims, repeated collisions, the last free slot, then exhaustion', async () => {
  const { db, pool } = setup();
  const results = await Promise.all(Array.from({ length: 25 }, async () => pool.claim(0, () => 0)!));
  assert.equal(new Set(results.map(r => r.code)).size, 25);
  assert.equal(new Set(results.map(r => r.generation)).size, 25);
  db.exec("UPDATE room_slots SET until_ms=5000,active=1 WHERE code!='9999'");
  assert.equal(pool.claim(0, () => 0)?.code, '9999');
  assert.equal(pool.claim(0), null);
  db.close();
});

test('a lost hold expires. Late activation, renewal and cleanup cannot affect a reused code', () => {
  const { db, pool } = setup();
  const first = pool.claim(0, () => 42)!;
  assert.equal(pool.activate(first, RESERVE_MS), false);
  const second = pool.claim(RESERVE_MS, () => 42)!;
  assert.equal(first.code, second.code);
  assert.notEqual(first.generation, second.generation);
  assert.ok(!pool.activate(first, RESERVE_MS));
  assert.ok(pool.activate(second, RESERVE_MS));
  assert.ok(!pool.activate(second, RESERVE_MS));
  const now = RESERVE_MS + RECONNECT_MS;
  assert.ok(pool.renew(second, now));
  assert.ok(!pool.renew(first, now));
  pool.release(first, now);
  assert.equal(pool.lookup('0042').until_ms, now + LEASE_MS);
  pool.release(second, now);
  assert.equal(pool.lookup('0042').active, 0);
  assert.notEqual(pool.claim(now + REUSE_PAUSE_MS - 1, () => 42)?.code, '0042');
  const third = pool.claim(now + REUSE_PAUSE_MS, () => 42)!;
  assert.equal(third.code, '0042');
  assert.ok(pool.activate(third, now + REUSE_PAUSE_MS));
  const end = now + REUSE_PAUSE_MS + LEASE_MS;
  assert.ok(!pool.renew(third, end));
  assert.equal(pool.claim(end, () => 42)?.code, '0042');
  db.close();
});

test('a classroom shares successful requests. Miss limits apply to the whole IPv6 /64 for one minute', () => {
  const { db, pool } = setup();
  const network = networkKey('2001:db8:0:1::1');
  assert.equal(network, networkKey('2001:0DB8::1:ffff:abcd:aa:bb'));
  assert.notEqual(network, networkKey('2001:db8:0:2::1'));
  assert.equal(networkKey('127.0.0.1'), '127.0.0.1');
  for (let i = 0; i < 100; i++) assert.ok(pool.canLookUp(network, 0, false));
  for (let i = 0; i < 30; i++) {
    assert.ok(pool.canLookUp(network, 0, true));
    pool.confirmLegacy(network, 0);
  }
  for (let i = 0; i < 20; i++) assert.ok(pool.canLookUp(network, 1, true));
  assert.ok(!pool.canLookUp(network, 10, false));
  assert.ok(!pool.canLookUp(network, 10, true));
  assert.ok(pool.canLookUp('other', 10, true));
  assert.ok(pool.canLookUp(network, 60_001, false));
  db.close();
});

test('client rejects malformed codes and wrong destinations, hides internal errors, keeps Quick Match separate', async t => {
  const signal = new AbortController().signal;
  const host = 'example.invalid';
  const generation = crypto.randomUUID();
  assert.ok(isQuickRoom('q-' + generation));
  assert.ok(!isQuickRoom('p-' + generation));
  assert.ok(!NUMERIC_ROOM.test('0042x'));
  assert.equal(invitationPath({ code: 'a7b2', generation: null }), '/room/a7b2');
  let response = Response.json({ code: '0042', generation });
  const request = t.mock.method(globalThis, 'fetch', async () => response.clone());
  assert.equal(await requestRoom(host, {code:'00a2'}, signal), ROOM_MESSAGES.invalid);
  assert.equal(request.mock.calls.length, 0);
  assert.deepEqual(await requestRoom(host, {createFor: generation}, signal), {code:'0042', generation});
  assert.equal(request.mock.calls[0].arguments[0], 'https://example.invalid/api/rooms');
  assert.equal(await requestRoom(host, {code:'9999'}, signal), ROOM_MESSAGES.offline);
  response = Response.json({issue:'capacity'}, {status:503});
  assert.equal(await requestRoom(host, {createFor:generation}, signal), ROOM_MESSAGES.capacity);
  response = new Response('internal stack trace', {status:500});
  assert.equal(await requestRoom(host, {code:'0042'}, signal), ROOM_MESSAGES.offline);
});

test('retry only transient failures, with bounded backoff and a full minute for a shared network', () => {
  for (const issue of ['missing', 'expired', 'full', 'playing', 'invalid'] as const) assert.equal(roomRetryDelay(issue, 0), null);
  for (const issue of ['waiting', 'offline'] as const) {
    assert.deepEqual([0, 1, 2, 3].map(i => roomRetryDelay(issue, i)), [2000, 5000, 10000, null]);
  }
  assert.equal(roomRetryDelay('busy', 0), 60_000);
  assert.equal(roomRetryDelay('busy', 1), null);
});

// Use the real route handler. Only Cloudflare's 101 Response, socket pair and
// RPC endpoints are substitutes. No global Response or network interception.
function routes() {
  const path = process.cwd() + '/party/src/roomRoutes.ts';
  const { outputText } = transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { target: ScriptTarget.ES2022, module: ModuleKind.CommonJS },
  });
  const handler = {} as { handleRooms: (req: Request, services: object) => Promise<Response> };
  class Pair {
    0 = {issue: ''};
    1 = {accept() {}, close() {}, send: (body: string) => { this[0].issue = JSON.parse(body).issue; }};
  }
  class WorkerResponse extends Response {
    constructor(body: BodyInit | null, init: ResponseInit & {webSocket?: {issue: string}}) {
      if (init.webSocket) super(init.webSocket.issue);
      else super(body, init);
    }
  }
  new Function('exports', 'require', 'WebSocketPair', 'Response', outputText)(handler, createRequire(path), Pair, WorkerResponse);
  const generation = crypto.randomUUID();
  let offline = false, lookups = 0, refunds = 0;
  const services = {
    directory: async () => {
      if (offline) throw Error('down');
      return {
        allow: () => true, migrating: () => true, claim: () => null,
        lookup: (code: string) => {
          lookups++;
          return code === '0042' ? {current: generation} : {current: null, chargedAt: 10};
        },
        confirmLegacy: () => { refunds++; },
      };
    },
    room: async (id: string) => ({
      hasLegacyRoom: () => id === '2678' || id === 'a7b2',
      acceptsInvitation: (code: string, v: string) => id === 'p-' + generation && code === '0042' && v === generation,
    }),
    route: async (req: Request) => new Response(new URL(req.url).pathname),
  };
  const request = (path: string, init: RequestInit) => handler.handleRooms(new Request('https://test.invalid' + path, init), services);
  const socket = async (code: string) => (await request('/parties/game-room/' + code, {headers: {Upgrade: 'websocket'}})).text();
  return { request, socket, generation, disconnect: () => { offline = true; }, counts: () => [lookups, refunds] };
}

test('legacy links stay on their original object. Unversioned and stale requests never follow a reused code', async () => {
  const {socket, generation, counts} = routes();
  assert.equal(await socket('a7b2'), '/parties/game-room/a7b2');
  assert.equal(await socket('2678'), '/parties/game-room/2678');
  assert.deepEqual(counts(), [2, 2]);
  assert.equal(await socket('0042'), 'missing');
  assert.equal(await socket('0042?v=' + crypto.randomUUID()), 'expired');
  assert.equal(await socket('0042?v=' + generation), '/parties/game-room/p-' + generation);
  assert.equal(await socket('0042?v=' + generation + '&v=' + generation), 'invalid');
  assert.equal(await socket('p-' + generation), 'invalid');
  assert.deepEqual(counts(), [5, 2]);
});

test('directory outage checks both the original code and the version. Creation fails closed', async () => {
  const {socket, request, disconnect, generation} = routes();
  const headers = {'X-MandoMino':'1', 'Content-Length':'36'};
  const create = () => request('/api/rooms', {method: 'POST', headers, body: crypto.randomUUID()});
  assert.deepEqual(await (await create()).json(), {issue: 'capacity'});
  disconnect();
  assert.equal(await socket('0042?v=' + generation), '/parties/game-room/p-' + generation);
  assert.equal(await socket('0043?v=' + generation), 'offline');
  assert.equal(await socket('0042?v=' + crypto.randomUUID()), 'offline');
  assert.equal(await socket('0042'), 'offline');
  assert.deepEqual(await (await create()).json(), {issue: 'create'});
});
