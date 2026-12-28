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
const worker = { GameRoom: class {} };
new Function('exports', 'require', compiled.outputText)(worker, (name: string) =>
  name === 'partyserver' ? { Server: class {} } : load(name));

// The generated TSV is absent on a clean checkout. Use the same five columns
// and real entries for the start, legal replies and a possible continuation.
const dictionary = (JSON.parse(readFileSync('public/dictionary.json', 'utf8')) as WordEntry[])
  .filter(w => ['今天', '天气', '甜点', '电脑', '气球', '点心', '学生', '生日'].includes(w.simplified))
  .map(w => [w.simplified, w.pinyin, w.english, w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t'))
  .join('\n');

function connection() {
  return {
    state: {}, last: { state: { winnerId: null, status: '' } },
    send(message: string) { this.last = JSON.parse(message); },
    setState(value: object) { this.state = value; },
  };
}

async function fixture(count = 2) {
  const clients = Array.from({ length: count }, connection);
  const saved = new Map<string, unknown>();
  const restart = async () => {
    // The worker has no Node runtime types. Access private turn state only in this fixture.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const room: any = new worker.GameRoom();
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
  for (const [i, client] of clients.entries()) await room.handleJoin(client, 'Player ' + i, 'client' + i);
  await room.onMessage(clients[0], JSON.stringify({ type: 'start', turnSeconds: 30, targetScore: 200, livesMode: 1 }));
  room.stopTimer();
  const state = room.state;
  assert.equal(state.targetScore, 100);
  assert.equal(state.livesMode, 3);
  state.currentPlayerIndex = 0;
  state.turnDeadline = null;
  state.timeRemaining = 5;
  state.chain[0].word = room.words.get('今天');
  room.usedWords = new Set(['今天']);
  return { room, clients, restart, state };
}

for (const [start, word, finish] of [[96, '天气', 100], [98, '天气', 102], [99, '甜点', 102]] as const) {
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
