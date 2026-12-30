import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript';
import type { WordEntry } from '../src/lib/gameRules';
import { TIMEOUT_PENALTY } from '../src/lib/timeoutRules';

// Run the actual Worker handlers in Node. Only the Cloudflare transport, storage
// and asset binding are fixtures. Rules, deadlines and dictionary are real.
const path = process.cwd() + '/party/src/game.ts';
const load = createRequire(path);
const compiled = transpileModule(readFileSync(path, 'utf8'), {
  compilerOptions: { target: ScriptTarget.ES2022, module: ModuleKind.CommonJS },
});
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const worker: { GameRoom: new () => any; QuickQueue: new () => any } = { GameRoom: class {}, QuickQueue: class {} };
new Function('exports', 'require', compiled.outputText)(worker, (name: string) =>
  name === 'partyserver' ? { Server: class {}, getServerByName: (binding: unknown) => binding } : load(name));

// The generated TSV is absent on a clean checkout. Use the same five columns
// and real entries for the start, legal replies and a possible continuation.
const dictionary = (JSON.parse(readFileSync('public/dictionary.json', 'utf8')) as WordEntry[])
  .filter(w => ['今天', '天气', '甜点', '电脑', '气球', '点心', '学生', '生日', '天崩地裂'].includes(w.simplified))
  .map(w => [w.simplified, w.pinyin, w.english, w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t'))
  .join('\n');

function connection() {
  return {
    readyState: 1, state: {}, last: { type: '', roomId: '', state: { winnerId: null, status: '' } },
    send(message: string) { this.last = JSON.parse(message); },
    setState(value: object) { this.state = value; },
  };
}

async function fixture(count = 2, quick = false) {
  const clients = Array.from({ length: count }, connection);
  const saved = new Map<string, unknown>();
  const restart = async () => {
    // The worker has no Node runtime types. Access private turn state only in this fixture.
    const room = new worker.GameRoom();
    room.env = { ASSETS: { fetch: async () => new Response(dictionary) } };
    room.getConnections = () => clients;
    room.ctx = { storage: {
      get: async () => structuredClone(saved),
      put: async (obj: object) => Object.entries(obj).forEach(([k, v]) => saved.set(k, structuredClone(v))),
    } };
    await room.onStart();
    return room;
  };
  const room = await restart();
  if (quick) await room.reserveQuick(['client0', 'client1']);
  for (const [i, client] of clients.entries()) await room.handleJoin(client, 'Player ' + i, 'client' + i);
  if (!quick) await room.onMessage(clients[0], JSON.stringify({ type: 'start', turnSeconds: 30, targetScore: 200, livesMode: 1 }));
  room.stopTimer();
  const state = room.state;
  assert.equal(state.targetScore, 100);
  assert.equal(state.livesMode, 3);
  if (!quick) state.currentPlayerIndex = 0;
  state.turnDeadline = null;
  state.timeRemaining = quick ? 30 : 5;
  state.chain[0].word = room.words.get('今天');
  room.usedWords = new Set(['今天']);
  return { room, clients, restart, state };
}

for (const [start, word, finish] of [[96, '天气', 100], [98, '天气', 102], [98, '甜点', 101], [92, '天崩地裂', 100]] as const) {
  test('worker awards exactly one win at ' + start + ' → ' + finish + ', including after reconnect', async () => {
    const { room, clients, restart, state } = await fixture();
    state.players[0].score = start;
    const play = () => room.handlePlay(clients[0], word, state.turnId);
    await Promise.all([play(), play(), room.handleTurnTimeout(state.turnId)]);
    assert.equal(state.players[0].score, finish);
    assert.equal(state.chain.length, 2);
    assert.equal(state.players[0].lives, 3);
    assert.equal(state.status, 'game-over');
    assert.equal(state.winnerId, state.players[0].id);
    assert.equal(state.turnDeadline, null);
    assert.equal(room.timerInterval, null);
    assert.deepEqual(clients[0].last.state, clients[1].last.state);
    assert.ok(!JSON.stringify(clients[0].last.state).includes('clientId'));
    const end = structuredClone(state);
    assert.equal(room.applyTurnTimeout(state.turnId), false);
    await room.handlePlay(clients[1], '气球', state.turnId);
    assert.deepEqual(state, end);
    const restored = await restart();
    await restored.handleJoin(clients[1], 'Reconnect', 'client1');
    assert.deepEqual(restored.state, end);
    assert.equal(restored.timerInterval, null);
    assert.equal(clients[1].last.state.winnerId, end.winnerId);
    await restored.handleRematch(clients[0]);
    assert.equal(restored.state.winnerId, null);
    assert.equal(restored.state.status, 'waiting');
  });
}

test('three players keep playing until one survives, even with the lowest score', async () => {
  const { room, clients, state } = await fixture(3);
  for (const [i, score] of [85, 73, 52].entries()) {
    state.players[i].score = score + (i < 2 ? TIMEOUT_PENALTY : 0);
    state.players[i].lives = i === 2 ? 2 : 1;
  }
  const turn = state.turnId;
  await room.handleTurnTimeout(turn);
  assert.equal(state.status, 'playing');
  assert.equal(state.players[0].eliminated, true);
  assert.equal(room.applyTurnTimeout(turn), false);
  assert.equal(state.currentPlayerIndex, 1);
  await room.handleTurnTimeout(state.turnId);
  assert.equal(state.status, 'game-over');
  assert.equal(state.winnerId, state.players[2].id);
  assert.equal(state.turnDeadline, null);
  assert.equal(room.timerInterval, null);
  for (const c of clients) assert.deepEqual(c.last.state, clients[0].last.state);
});

test('a late move loses to the expired deadline, with no second timeout', async () => {
  const { room, state, clients } = await fixture();
  Object.assign(state.players[0], { score: 99, lives: 1 });
  state.turnDeadline = Date.now() - 1;
  await room.handlePlay(clients[0], '天气', state.turnId);
  assert.equal(state.winnerId, state.players[1].id);
  assert.equal(state.players[0].score, 99 - TIMEOUT_PENALTY);
  assert.equal(room.applyTurnTimeout(state.turnId), false);
  assert.equal(state.players[0].lives, 0);
});

test('legacy running rooms retain their own goal and lives across restart', async () => {
  const { room, state, restart } = await fixture();
  Object.assign(state, { targetScore: null, livesMode: 5 });
  state.players[0].score = 99;
  await room.saveState();
  const resumed = await restart();
  try {
    assert.equal(resumed.state.targetScore, null);
    assert.equal(resumed.state.livesMode, 5);
    assert.equal(resumed.state.status, 'playing');
  } finally { resumed.stopTimer(); }
});

// Quick Match reserves a dedicated two-seat room. Transport is the only stub.
test('queue removes cancelled searches, rejects a second tab and pairs exactly two different IDs', async () => {
  const queue = new worker.QuickQueue();
  const seats: string[][] = [];
  queue.env = { GameRoom: { reserveQuick: (ids: string[]) => seats.push(ids) } };
  const search = (c: ReturnType<typeof connection>, id: string) =>
    queue.onMessage(c, JSON.stringify({ type: 'search', clientId: id }));
  const [cancelled, a, duplicate, b, c] = Array.from({ length: 5 }, connection);
  await search(cancelled, 'cancelled');
  queue.onClose(cancelled);
  await search(a, 'A');
  await search(duplicate, 'A');
  assert.equal(duplicate.last.type, 'error');
  queue.onClose(duplicate);
  await Promise.all([search(b, 'B'), search(c, 'C')]);
  assert.deepEqual(seats, [['A', 'B']]);
  assert.equal(c.last.type, 'searching');
  assert.equal(a.last.type, 'paired');
  assert.deepEqual(a.last, b.last);
  assert.match(a.last.roomId, /^q-[0-9a-f-]{36}$/);
  assert.deepEqual(Object.keys(a.last).sort(), ['roomId', 'type']);
});

for (const seat of [0, 1]) {
  test('Quick Match draws seat ' + seat + ', scores the opening in full and rotates after each accepted offer', async t => {
    // A deterministic draw on either side of 0.5 also fixes the test dictionary choices.
    t.mock.method(Math, 'random', () => seat ? 0.75 : 0.25);
    const { room, clients, restart, state } = await fixture(2, true);
    const [a, b] = clients;
    const outsider = connection();
    room.onConnect(outsider);
    assert.equal(outsider.last.type, '');
    await room.handleJoin(outsider, 'Other', 'third');
    assert.equal(outsider.last.type, 'error');
    assert.equal(state.players.length, 2);
    assert.equal(state.hostId, null);
    assert.equal(state.currentPlayerIndex, seat);
    assert.equal(state.turnSeconds, 30);
    assert.deepEqual(state.quick.wins, [0, 0]);
    assert.ok(!JSON.stringify(a.last).includes('client0'));

    state.players[seat].score = 94;
    const play = (i: number) => room.handlePlay(clients[i], '天气', state.turnId);
    await play(seat);
    assert.equal(state.status, 'game-over');
    assert.equal(state.players[seat].score, 100);
    assert.equal(state.chain[1].timeBonus, 2);
    assert.equal(state.chain[1].score, 6);
    assert.deepEqual([state.chain[1].baseScore, state.chain[1].levelBonus, state.chain[1].level], [4, 0, 'beginner']);
    await play(1 - seat);
    assert.equal(state.chain.length, 2);
    assert.equal(state.quick.wins[seat], 1);
    const id = state.turnId;
    const send = (i: number, action: string, revision = state.quick.revision, turnId = id) =>
      room.onMessage(clients[i], JSON.stringify({ type: 'rematch', action, turnId, revision }));
    await send(1, 'offer');
    const old = state.quick.revision;
    await send(1, 'accept'); // no self-acceptance
    await send(0, 'decline');
    assert.equal(state.quick.offeredBy, null);
    await send(1, 'offer');
    await send(0, 'accept', old); // late click after a decline
    assert.equal(state.status, 'game-over');
    assert.equal(state.quick.game, 1);
    await send(0, 'accept');
    room.stopTimer();
    assert.equal(state.currentPlayerIndex, 1 - seat);
    assert.equal(state.quick.game, 2);
    assert.equal(state.chain.length, 1);
    assert.notEqual(state.chain[0].word.simplified, '今天');
    assert.equal(room.usedWords.size, 1);
    assert.ok(state.turnId > id);
    for (const p of state.players) assert.deepEqual([p.score, p.lives, p.eliminated], [0, 3, false]);

    // Now the opener loses. The next starter must still change.
    state.players[1 - seat].lives = 1;
    await room.handleTurnTimeout(state.turnId);
    assert.equal(state.winnerId, state.players[seat].id);
    assert.equal(state.quick.wins[seat], 2);
    await send(0, 'offer'); // stale turn
    assert.equal(state.quick.offeredBy, null);
    await send(0, 'offer', state.quick.revision, state.turnId);
    await room.onClose(b);
    assert.equal(state.quick.offeredBy, null);
    const fresh = await restart();
    await fresh.handleJoin(outsider, 'Other', 'third');
    assert.equal(outsider.last.type, 'error');
    await fresh.handleJoin(a, 'Rejoin', 'client0');
    await fresh.handleJoin(b, 'Rejoin', 'client1');
    const current = fresh.state;
    assert.deepEqual(current.quick.wins, state.quick.wins);
    await fresh.handleRematch(a, 'offer', current.turnId, current.quick.revision);
    await fresh.handleRematch(b, 'accept', current.turnId, current.quick.revision);
    fresh.stopTimer();
    assert.equal(current.quick.game, 3);
    assert.equal(current.currentPlayerIndex, seat);
  });
}

test('the Worker scores the level of the word and sends every part of the score', async () => {
  const { room, clients, state } = await fixture();
  await room.handlePlay(clients[0], '天崩地裂', state.turnId);
  room.stopTimer();
  // an Advanced Chengyu on the same character, in the last seconds: 4 + 2 + 2 + 0
  const move = clients[1].last.state as unknown as { chain: Record<string, unknown>[] };
  const { baseScore, bonusScore, bonusType, levelBonus, level, timeBonus, score } = move.chain[1];
  assert.deepEqual({ baseScore, bonusScore, bonusType, levelBonus, level, timeBonus, score },
    { baseScore: 4, bonusScore: 2, bonusType: 'chengyu', levelBonus: 2, level: 'advanced', timeBonus: 0, score: 8 });
  assert.equal(state.players[0].score, 8);
});

test('a private table keeps its host lobby and rotates the previous opener for a rematch', async () => {
  const {room, state, clients} = await fixture();
  const former = state.starterId;
  state.players[0].score = 96;
  await room.handlePlay(clients[0], '天气', state.turnId);
  await room.handleRematch(clients[0]);
  assert.equal(state.status, 'waiting');
  await room.handleStart(clients[0], 30);
  room.stopTimer();
  assert.notEqual(state.starterId, former);
  assert.equal(state.players[state.currentPlayerIndex].id, state.starterId);
});

test('a private room survives restart near its first deadline, then expires without leaking a seat', async t => {
  const { HEARTBEAT_MS, LEASE_MS, RECONNECT_MS } = await import('../party/src/roomDirectory');
  let now = 10_000;
  t.mock.method(Date, 'now', () => now);
  const claim = {code: '0042', generation: crypto.randomUUID()};
  const owner = crypto.randomUUID();
  const saved = new Map<string, unknown>();
  const release: string[] = [];
  const sockets: ReturnType<typeof connection>[] = [];
  let alarm = 0, down = false;
  const directory = {
    renew: () => { if (down) throw Error('offline'); return true; },
    release: (a: typeof claim) => release.push(a.generation),
  };
  const restart = async () => {
    const room = new worker.GameRoom();
    room.name = 'p-' + claim.generation;
    room.env = { RoomDirectory: directory, ASSETS: {fetch: async () => new Response(dictionary)} };
    room.getConnections = () => sockets;
    room.ctx = {waitUntil: () => {}, storage: {
      get: async (key: string | string[]) => structuredClone(typeof key === 'string' ? saved.get(key) : saved),
      put: async (key: string | object, value: unknown) => {
        if (typeof key === 'string') saved.set(key, structuredClone(value));
        else for (const [k, v] of Object.entries(key)) saved.set(k, structuredClone(v));
      },
      delete: async (keys: string[]) => keys.forEach(k => saved.delete(k)),
      setAlarm: async (time: number) => { alarm = time; },
    }};
    await room.onStart();
    return room;
  };
  let room = await restart();
  await room.reservePrivate(claim, owner);
  const early = {...connection(), close() { this.readyState = 3; }};
  await room.handleJoin(early, 'Guest', crypto.randomUUID());
  assert.equal(early.last.type, 'unavailable');
  assert.equal(room.state.players.length, 0);
  const host = connection();
  sockets.push(host);
  await room.handleJoin(host, '小明', owner);
  const seat = room.state.hostId;
  assert.equal(seat, room.state.players[0].id);
  assert.ok(!JSON.stringify(host.last).includes(owner));
  const firstDeadline = now + RECONNECT_MS;
  assert.equal(alarm, now + HEARTBEAT_MS);
  now = alarm;
  await room.onAlarm();
  assert.equal(room.access.leaseUntil, now + LEASE_MS);

  sockets.length = 0; // Worker restart without an onClose
  now = firstDeadline + 1;
  room = await restart();
  assert.equal(room.acceptsInvitation('0042', claim.generation), true);
  assert.equal(room.acceptsInvitation('0042', crypto.randomUUID()), false);
  const again = connection();
  sockets.push(again);
  await room.handleJoin(again, 'Changed', owner);
  assert.equal(room.state.players[0].id, seat);
  assert.equal(room.state.players[0].name, '小明');
  assert.equal(room.access.expires, now + RECONNECT_MS);
  down = true;
  const before = room.access.leaseUntil;
  await room.onAlarm();
  assert.equal(room.access.leaseUntil, before);
  assert.ok(alarm > now && alarm < before);
  down = false;
  sockets.length = 0;
  await room.onClose(again);
  now += RECONNECT_MS;
  assert.equal(room.acceptsInvitation('0042', claim.generation), false);
  await room.onAlarm();
  assert.deepEqual(release, [claim.generation]);
  assert.equal(saved.size, 0);
  assert.equal((await restart()).acceptsInvitation('0042', claim.generation), false);
});
