import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clockCue, clockSnapshotOf, onlineClockCue, COUNTDOWN_FROM, type ClockSnapshot, type HeardCue } from '../src/lib/countdownSound';

// AUDIO-07: the clock's sounds. A quiet wooden knock at exactly 3, 2 and 1 seconds left, one soft gong when the time really ran out.

const read = (p: string) => readFileSync(p, 'utf-8');

// ── Which second is which cue ──────────────────────────────────────────────────

test('exactly 3, 2 and 1 left are knocks, exactly 0 is the time-out; every other value is silent, including fractions, negatives and nonsense', () => {
  assert.equal(COUNTDOWN_FROM, 3);
  for (let left = 60; left >= -3; left--) {
    const expected = left === 0 ? 'timeout' : left >= 1 && left <= 3 ? 'tick' : null;
    assert.equal(clockCue(left), expected, `${left} s left`);
  }
  for (const odd of [3.5, 2.5, 1.5, 0.5, 0.001, -0.5, -1, 4, 3.0001, Number.NaN, Infinity, -Infinity]) assert.equal(clockCue(odd), null, String(odd));
});

// ── Online: the table's clock for every player ─────────────────────────────────

const players = (lives = [3, 3], timeouts = [0, 0]) => ({ lives, timeouts });
const state = (over: Partial<ClockSnapshot> = {}): ClockSnapshot => ({ turnId: 5, status: 'playing', timeRemaining: 10, currentPlayerIndex: 0, ...players(), ...over });
/** Plays a list of states through the cue logic as a client with seat `you` would, and returns what it heard (state index → cue) */
function listen(states: ClockSnapshot[], you: number | null = 1): string[] {
  let prev: ClockSnapshot | null = null; let heard: HeardCue | null = null;
  const log: string[] = [];
  states.forEach((s, i) => {
    const r = onlineClockCue(prev, s, you, heard);
    prev = s; heard = r.heard;
    if (r.cue) log.push(`${i}:${r.cue}`);
  });
  return log;
}
const countdown = (turnId: number, from: number, player = 0) => Array.from({ length: from + 1 }, (_, i) => state({ turnId, timeRemaining: from - i, currentPlayerIndex: player }));

test('every player at the table hears the clock of every turn, also somebody else\'s, like the shared clock', () => {
  const ticks = countdown(5, 5);                                       // 5 4 3 2 1 0
  for (const you of [0, 1, 2]) assert.deepEqual(listen(ticks, you), ['2:tick', '3:tick', '4:tick', '5:timeout'], `seat ${you}`);
  assert.deepEqual(listen(countdown(5, 5, 1), 0), ['2:tick', '3:tick', '4:tick', '5:timeout']);
  assert.deepEqual(listen(ticks, null), []);                          // somebody who is not at the table hears nothing
});

test('never the first state after joining or reconnecting, never a clock that did not count down, never another turn or status', () => {
  assert.deepEqual(listen([state({ timeRemaining: 3 }), state({ timeRemaining: 3 }), state({ timeRemaining: 3 })]), []);   // joined at 3: not a knock, and the same second again is not one either
  assert.deepEqual(listen([state({ timeRemaining: 4 }), state({ timeRemaining: 3 })]), ['1:tick']);
  assert.deepEqual(listen([state({ turnId: 5, timeRemaining: 8 }), state({ turnId: 6, timeRemaining: 3 })]), []);          // a new turn that begins at 3: no knock
  assert.deepEqual(listen([state({ status: 'waiting', timeRemaining: 4 }), state({ status: 'waiting', timeRemaining: 3 })]), []);
  assert.deepEqual(listen([state({ timeRemaining: 4 }), state({ timeRemaining: 3, status: 'game-over' })]), []);
  assert.deepEqual(listen([state({ timeRemaining: 5 }), state({ timeRemaining: 6 }), state({ timeRemaining: 5 })]), []);      // a clock that goes up is not a knock
});

test('the same second is never answered twice, also when a state is sent again for another reason', () => {
  const t = [state({ timeRemaining: 4 }), state({ timeRemaining: 3 }), state({ timeRemaining: 3 }), state({ timeRemaining: 3, lastMoveError: 'x' } as never), state({ timeRemaining: 2 }), state({ timeRemaining: 2 }), state({ timeRemaining: 1 }), state({ timeRemaining: 0 }), state({ timeRemaining: 0 })];
  assert.deepEqual(listen(t), ['1:tick', '4:tick', '6:tick', '7:timeout']);
});

test('a skipped second is not made up: 4 → 2 is one knock (for 2), never three', () => {
  assert.deepEqual(listen([state({ timeRemaining: 4 }), state({ timeRemaining: 2 }), state({ timeRemaining: 1 })]), ['1:tick', '2:tick']);
  assert.deepEqual(listen([state({ timeRemaining: 2 }), state({ timeRemaining: 0 })]), ['1:timeout']);
});

test('a late word ends the turn at once, with no state that says 0: the time-out is found by the lost life or the strike of the player whose turn it was, once', () => {
  // lives game: 3 → 2 lives, the next state is already the next turn
  const lives = [state({ timeRemaining: 2 }), state({ turnId: 6, timeRemaining: 30, currentPlayerIndex: 1, lives: [2, 3] })];
  assert.deepEqual(listen(lives), ['0:tick'.replace('0:', '1:')].filter(() => false).concat(['1:timeout']));
  // strikes game (no lives): a strike
  const strikes = [state({ timeRemaining: 1 }), state({ turnId: 6, timeRemaining: 30, currentPlayerIndex: 1, timeouts: [1, 0] })];
  assert.deepEqual(listen(strikes), ['1:timeout']);
  // the time-out that ends the game (the player is out): the state is game-over, the lives or strikes tell
  assert.deepEqual(listen([state({ timeRemaining: 2, lives: [1, 3] }), state({ status: 'game-over', timeRemaining: 0, lives: [0, 3] })]), ['1:timeout']);
  assert.deepEqual(listen([state({ timeRemaining: 2, timeouts: [2, 0] }), state({ status: 'game-over', timeRemaining: 0, timeouts: [3, 0] })]), ['1:timeout']);
  // ... and a New Chain after everybody failed (the same turn change, the same counters)
  assert.deepEqual(listen([state({ timeRemaining: 2 }), state({ turnId: 6, currentPlayerIndex: 1, timeRemaining: 30, lives: [2, 3] })]), ['1:timeout']);
  // every seat hears it, also the one that is not the loser
  for (const you of [0, 1]) assert.deepEqual(listen(lives, you), ['1:timeout']);
});

test('never twice: a time-out that was announced with a 0 is not found again in the counters, and an answered turn stays answered', () => {
  const announced = [
    state({ timeRemaining: 1 }), state({ timeRemaining: 0 }),                                          // the 0 is heard
    state({ turnId: 6, timeRemaining: 30, currentPlayerIndex: 1, lives: [2, 3] }),                    // the turn ends: the counters changed, but it was announced
    state({ turnId: 6, timeRemaining: 29, currentPlayerIndex: 1, lives: [2, 3] }),
  ];
  assert.deepEqual(listen(announced), ['1:timeout']);
  // the same state arriving twice
  const twice = [state({ timeRemaining: 2 }), state({ turnId: 6, currentPlayerIndex: 1, timeRemaining: 30, lives: [2, 3] }), state({ turnId: 6, currentPlayerIndex: 1, timeRemaining: 30, lives: [2, 3] })];
  assert.deepEqual(listen(twice), ['1:timeout']);
  // a word accepted in time changes neither lives nor strikes: no gong for the next turn
  assert.deepEqual(listen([state({ timeRemaining: 2 }), state({ turnId: 6, currentPlayerIndex: 1, timeRemaining: 30 })]), []);
  // the first state of a connection never counts, whatever the counters say
  assert.deepEqual(listen([state({ turnId: 6, currentPlayerIndex: 1, lives: [2, 3] })]), []);
});

test('the snapshot reads the table state: turn, status, clock, seat to play, lives and strikes per seat', () => {
  const snapshot = clockSnapshotOf({ turnId: 9, status: 'playing', timeRemaining: 7, currentPlayerIndex: 1, players: [{ lives: 3, timeouts: 0 }, { lives: 2, timeouts: 1 }] });
  assert.deepEqual(snapshot, { turnId: 9, status: 'playing', timeRemaining: 7, currentPlayerIndex: 1, lives: [3, 2], timeouts: [0, 1] });
});

// ── The sounds, with a mocked page ─────────────────────────────────────────────

type Handler = (e?: unknown) => void;
interface Param { value: number; sets: [number, number][]; ramps: [number, number][]; setValueAtTime(v: number, t: number): void; linearRampToValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void; cancelScheduledValues(): void }
interface Node { kind: string; connect(n: unknown): unknown; gain: Param; frequency: Param; Q: Param; playbackRate: Param; started: number; stopped: number; startArgs: unknown[][]; buffer?: { url?: string } }
let nodes: Node[] = []; let clock = 0; let contexts: MockContext[] = []; let docHidden = false; let handlers: Record<string, Handler[]> = {}; let store = new Map<string, string>();
let fetched: string[] = []; let startState = 'running'; let wakeLater: (() => void) | null = null; let holdResume = false; let audios: { playCalls: number }[] = [];
const original: Record<string, PropertyDescriptor | undefined> = {};
const KEYS = ['window', 'document', 'localStorage', 'Audio', 'fetch', 'performance'];
let n = 0;
const param = (): Param => ({ value: 0, sets: [], ramps: [], setValueAtTime(v, t) { this.sets.push([v, t]); }, linearRampToValueAtTime(v, t) { this.ramps.push([v, t]); }, exponentialRampToValueAtTime(v, t) { this.ramps.push([v, t]); }, cancelScheduledValues() {} });
class MockContext {
  state = startState; currentTime = 0; sampleRate = 44100; destination = {};
  constructor() { contexts.push(this); }
  resume() {
    if (holdResume) return new Promise<void>(r => { wakeLater = () => { this.state = 'running'; r(); }; });
    this.state = 'running'; return Promise.resolve();
  }
  addEventListener() {}
  async decodeAudioData(ab: ArrayBuffer) { const data = new Float32Array(44100); data.fill(0.5); return { id: ab.byteLength, sampleRate: 44100, getChannelData: () => data }; }
  make(kind: string): Node {
    const node = { kind, connect: (next: unknown) => next ?? node, gain: param(), frequency: param(), Q: param(), playbackRate: { ...param(), value: 1 }, started: 0, stopped: 0, startArgs: [] as unknown[][] } as unknown as Node;
    Object.assign(node, { start: (...args: unknown[]) => { node.started++; node.startArgs.push(args); }, stop: () => { node.stopped++; }, addEventListener: () => {} });
    nodes.push(node);
    return node;
  }
  createGain() { return this.make('gain'); }
  createOscillator() { return this.make('osc'); }
  createBufferSource() { return this.make('source'); }
  createBiquadFilter() { return this.make('filter'); }
  createBuffer(_c: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
}
class MockAudio { paused = true; currentTime = 0; volume = 1; preload = ''; playCalls = 0; constructor(public src: string) { audios.push(this); } play() { this.playCalls++; return Promise.resolve(); } pause() { this.paused = true; } }

beforeEach(() => {
  nodes = []; contexts = []; clock = 0; docHidden = false; handlers = {}; store = new Map(); fetched = []; startState = 'running'; wakeLater = null; holdResume = false; audios = [];
  const set = (key: string, value: unknown) => { original[key] ??= Object.getOwnPropertyDescriptor(globalThis, key); Object.defineProperty(globalThis, key, { value, configurable: true, writable: true }); };
  set('window', { AudioContext: MockContext, addEventListener: (name: string, h: Handler) => { (handlers[name] ??= []).push(h); }, removeEventListener: () => {} });
  set('document', { get hidden() { return docHidden; }, addEventListener: () => {} });
  set('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } });
  set('Audio', MockAudio);
  set('performance', { now: () => clock });
  set('fetch', async (url: string) => { fetched.push(url); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; });
});
afterEach(() => { for (const key of KEYS) { const d = original[key]; if (d) Object.defineProperty(globalThis, key, d); else delete (globalThis as Record<string, unknown>)[key]; } });

const flush = async () => { for (let i = 0; i < 14; i++) await new Promise(r => setImmediate(r)); };
const load = async () => (await import(`../src/lib/sound.ts?clock=${++n}`)) as typeof import('../src/lib/sound');
const started = (kind: string) => nodes.filter(x => x.kind === kind && x.started > 0);
/** The gains of the click sound: the noise burst sets .value, the knock uses setValueAtTime(…) */
const clickLevels = () => ({ noise: nodes.filter(x => x.kind === 'gain' && x.gain.value > 0).map(x => x.gain.value), knock: nodes.filter(x => x.kind === 'gain').flatMap(x => x.gain.sets.map(s => s[0])) });
const unlocked = async (sound: Awaited<ReturnType<typeof load>>) => { sound.prepareGameStart(); await flush(); nodes = []; };   // a game is on: the shared context exists and is running

test('a knock is the wooden click of the menu, much quieter, played at once on the context that is already unlocked', async () => {
  const sound = await load();
  sound.playTileClick();
  const menu = clickLevels();
  nodes = [];
  await unlocked(sound);
  sound.playCountdownTick();                                  // no flush: nothing in it waits
  assert.equal(started('source').length + started('osc').length, 2);   // the noise burst and the knock
  const tick = clickLevels();
  assert.ok(Math.abs(tick.noise[0] - menu.noise[0] * sound.TICK_LEVEL) < 1e-9);
  assert.ok(Math.abs(tick.knock[0] - menu.knock[0] * sound.TICK_LEVEL) < 1e-9);
  assert.equal(sound.TICK_LEVEL, 0.5);
  assert.equal(fetched.filter(u => u.includes('tick')).length, 0);       // no file, no asset
});

test('no knock on a context that is not running, and none later: nothing is made up for a sleeping context', async () => {
  startState = 'suspended'; holdResume = true;
  const sound = await load();
  sound.prepareGameStart(); await flush(); nodes = [];
  sound.playCountdownTick();
  assert.equal(nodes.length, 0);
  wakeLater?.(); await flush();
  assert.equal(nodes.length, 0);                                           // woken up much later: still nothing
  assert.ok(contexts.length >= 1);
  // without any context at all (nothing has been unlocked yet): nothing is built just for a knock
  const fresh = await load();
  contexts = []; nodes = [];
  fresh.playCountdownTick();
  assert.deepEqual([contexts.length, nodes.length], [0, 0]);
});

test('muted, hidden: no knock and no gong; after an interruption nothing is caught up', async () => {
  const sound = await load();
  await unlocked(sound);
  sound.setMuted(true);
  sound.playCountdownTick(); sound.playTimeoutGong(); await flush();
  assert.equal(nodes.filter(x => x.started > 0).length, 0);
  sound.setMuted(false);
  docHidden = true;
  sound.playCountdownTick(); sound.playTimeoutGong(); await flush();
  assert.equal(nodes.filter(x => x.started > 0).length, 0);
  docHidden = false;
  contexts[0].state = 'interrupted';
  sound.playCountdownTick(); await flush();
  assert.equal(nodes.filter(x => x.started > 0).length, 0);
  contexts[0].state = 'running';
  await flush();
  assert.equal(nodes.filter(x => x.started > 0).length, 0);
});

test('muting silences a knock that is sounding', async () => {
  const sound = await load();
  await unlocked(sound);
  sound.playCountdownTick();
  const sounding = nodes.filter(x => x.started > 0);
  sound.setMuted(true);
  assert.ok(sounding.every(x => x.stopped >= 1));
});

test('the time-out gong is the existing gong sample, softer and lower than the wrong-word gong, one source, no new file', async () => {
  const sound = await load();
  sound.playTimeoutGong(); await flush();
  const sources = started('source');
  assert.equal(sources.length, 1);
  assert.equal(sources[0].playbackRate.value, sound.TIMEOUT_GONG_RATE);
  assert.equal(sound.TIMEOUT_GONG_RATE, 0.84);
  const gain = nodes.find(x => x.kind === 'gain')!;
  assert.equal(gain.gain.sets[0][0], sound.TIMEOUT_GONG_GAIN);
  assert.ok(sound.TIMEOUT_GONG_GAIN > 0 && sound.TIMEOUT_GONG_GAIN <= 0.15);
  assert.deepEqual(fetched.filter(u => u.includes('gong')), ['/sounds/wrong-gong.wav']);   // the sample that was already there
  assert.equal(sources[0].startArgs[0][0], 0);
  assert.equal(gain.gain.ramps.at(-1)![0], 0);                            // it fades away
});

test('exactly one gong per time-out: the same moment twice is one, the next turn\'s is another, and it is not bundled with a wrong-word gong', async () => {
  const sound = await load();
  sound.playTimeoutGong(); sound.playTimeoutGong(); sound.playTimeoutGong(); await flush();
  assert.equal(started('source').length, 1);
  clock += 500; sound.playTimeoutGong(); await flush();
  assert.equal(started('source').length, 1);                              // inside a second: still the same time-out
  clock += 1200; sound.playTimeoutGong(); await flush();
  assert.equal(started('source').length, 2);
  nodes = []; clock += 5000;
  sound.playSound('wrong'); sound.playTimeoutGong(); await flush();       // a rejected word and a time-out are two different things
  assert.equal(started('source').length, 2);
});

test('a gong that has to wait for a sleeping context is dropped when it wakes up late, and after a mute', async () => {
  startState = 'suspended'; holdResume = true;
  const sound = await load();
  sound.playTimeoutGong(); await flush();
  clock += 5000;
  wakeLater?.(); await flush();
  assert.equal(started('source').length, 0);
  holdResume = false; startState = 'running';
  const muted = await load();
  muted.playTimeoutGong();
  muted.setMuted(true); muted.setMuted(false);
  await flush();
  assert.equal(started('source').length, 0);
});

// ── The wiring ─────────────────────────────────────────────────────────────────

test('offline: the cue comes from the clock\'s own second, before the turn is handed on, and no timer, rule or computer logic was added', () => {
  const hook = read('src/hooks/useGameState.ts');
  assert.match(hook, /const cue = clockCue\(timeRemainingRef\.current\);\n\s+if \(cue === 'tick'\) playCountdownTick\(\); else if \(cue === 'timeout'\) playTimeoutGong\(\);/);
  assert.ok(hook.indexOf("const cue = clockCue(") < hook.indexOf('handleTimeoutRef.current();'));          // the gong is for the time-out, whatever the time-out leads to
  assert.equal(hook.match(/setInterval\(/g)?.length, 1);                                                       // the same one interval
  assert.equal(hook.match(/setTimeout\(/g)?.length, 1);                                                        // and the same one timeout (the computer's thinking time) as before
  assert.equal(hook.match(/playCountdownTick\(\)/g)?.length, 1);
  assert.equal(hook.match(/playTimeoutGong\(\)/g)?.length, 1);
  // the computer's thinking time has no clock, so nothing sounds then
  assert.match(hook, /setIsComputerThinking\(true\);\n\s+computerTimerRef\.current = setTimeout/);
});

test('online: every player hears the table clock; the server\'s "That turn is already over" makes no extra gong; reconnecting forgets the clock; the server is untouched', () => {
  const hook = read('src/hooks/useMultiplayerGame.ts');
  assert.match(hook, /const heard = onlineClockCue\(prevClockRef\.current, clock, msg\.you, heardClockRef\.current\);/);
  assert.match(hook, /if \(heard\.cue === 'tick'\) playCountdownTick\(\); else if \(heard\.cue === 'timeout'\) playTimeoutGong\(\);/);
  assert.match(hook, /if \(!\/already over\/i\.test\(msg\.message\)\) playSound\('wrong'\);/);
  assert.equal(hook.match(/prevClockRef\.current = null/g)?.length, 2);                                        // joining or reconnecting, and closing
  assert.doesNotMatch(read('src/lib/countdownSound.ts'), /currentPlayerIndex === you|next\.currentPlayerIndex !== you/);   // no "only my turn"
  assert.doesNotMatch(read('party/src/game.ts'), /countdownSound|playTimeoutGong/);
  assert.equal(read('party/src/game.ts').includes("'That turn is already over'"), true);                        // the server message is as it was
});

test('the knock uses the shared, already unlocked context and builds no extra one', () => {
  const sound = read('src/lib/sound.ts');
  assert.doesNotMatch(sound, /ensureClickContext/);
  const tick = sound.slice(sound.indexOf('export function playCountdownTick'), sound.indexOf('/** One soft gong')).replace(/\/\/.*$/gm, '');
  assert.match(tick, /const ctx = bellContext;/);
  assert.match(tick, /strikeClick\(ctx, TICK_LEVEL\);/);
  assert.doesNotMatch(tick, /new Ctx|resume|await|clickContext/);
  assert.match(sound, /function strikeClick\(ctx: AudioContext, level = 1\): void \{/);                         // the menu click is the same function with level 1
  assert.match(sound, /band\.frequency\.value = 1900;/);
  assert.doesNotMatch(read('src/lib/music.ts'), /countdown|TICK/);                                              // the music is untouched
});
