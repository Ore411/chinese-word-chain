import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

// AUDIO-01 phase 1: the sound effects (src/lib/sound.ts) with a mocked page, audio context, audio element, fetch and storage.

type Handler = (e?: unknown) => void;
interface Source { started: number; stopped: number; connect(n: unknown): unknown; start(): void; stop(): void; addEventListener(n: string, h: Handler): void; ended: Handler[] }

let clock = 0;
let sources: Source[] = [];
let contexts: MockContext[] = [];
let audios: MockAudio[] = [];
let handlers: Record<string, Handler[]> = {};
let docHandlers: Record<string, Handler[]> = {};
let store: Map<string, string> = new Map();
let storageWritable = true;
let fetchGate: Promise<void> = Promise.resolve();
let fetchFails = false;
let resumeMode: 'ok' | 'pending' | 'reject' = 'ok';
let startState = 'running';
let n = 0;
const original: Record<string, PropertyDescriptor | undefined> = {};
const KEYS = ['window', 'document', 'localStorage', 'Audio', 'fetch', 'performance'];

class MockContext {
  state = startState; currentTime = 0; sampleRate = 44100; destination = {};
  resumeCalls = 0; handlers: Handler[] = [];
  constructor() { contexts.push(this); }
  resume() {
    this.resumeCalls++;
    if (resumeMode === 'reject') return Promise.reject(new Error('closed'));
    if (resumeMode === 'pending') return new Promise<void>(() => {});
    this.state = 'running';
    return Promise.resolve();
  }
  addEventListener(name: string, h: Handler) { if (name === 'statechange') this.handlers.push(h); }
  setState(state: string) { this.state = state; this.handlers.forEach(h => h()); }
  async decodeAudioData() { const data = new Float32Array(44100); data.fill(0.5); return { sampleRate: 44100, getChannelData: () => data }; }
  node() { const node: Record<string, unknown> = { connect: (next: unknown) => next ?? node, gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: { value: 0 }, frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() {}, stop() {} }; return node; }
  createGain() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createOscillator() { const o = this.node() as unknown as Source; return mockSource(o); }
  createBuffer(_c: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  createBufferSource() { return mockSource(this.node() as unknown as Source); }
}
function mockSource(o: Source): Source {
  o.started = 0; o.stopped = 0; o.ended = [];
  o.start = () => { o.started++; };
  o.stop = () => { o.stopped++; };
  o.addEventListener = (name, h) => { if (name === 'ended') o.ended.push(h); };
  sources.push(o);
  return o;
}
class MockAudio {
  paused = true; currentTime = 0; volume = 1; preload = ''; playCalls = 0; pauseCalls = 0; pending: { resolve: () => void; reject: () => void }[] = []; manual = false;
  constructor(public src: string) { audios.push(this); }
  play() {
    this.playCalls++; this.paused = false;
    if (!this.manual) return Promise.resolve();
    return new Promise<void>((resolve, reject) => this.pending.push({ resolve, reject }));
  }
  pause() { this.pauseCalls++; this.paused = true; }
}

function install() {
  clock = 0; sources = []; contexts = []; audios = []; handlers = {}; docHandlers = {}; store = new Map(); storageWritable = true;
  fetchGate = Promise.resolve(); fetchFails = false; resumeMode = 'ok'; startState = 'running';
  const doc = { hidden: false, addEventListener: (name: string, h: Handler) => { (docHandlers[name] ??= []).push(h); } };
  const win = {
    AudioContext: MockContext,
    addEventListener: (name: string, h: Handler) => { (handlers[name] ??= []).push(h); },
    removeEventListener: () => {},
  };
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { if (!storageWritable) throw new Error('QuotaExceededError'); store.set(k, v); },
  };
  const set = (key: string, value: unknown) => { original[key] ??= Object.getOwnPropertyDescriptor(globalThis, key); Object.defineProperty(globalThis, key, { value, configurable: true, writable: true }); };
  set('window', win); set('document', doc); set('localStorage', storage); set('Audio', MockAudio);
  set('performance', { now: () => clock });
  set('fetch', async () => { await fetchGate; if (fetchFails) throw new Error('offline'); return { arrayBuffer: async () => new ArrayBuffer(8) }; });
  return { doc, win };
}
const flush = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
const load = async () => (await import(`../src/lib/sound.ts?case=${++n}`)) as typeof import('../src/lib/sound');
const fire = (name: string, e?: unknown) => (handlers[name] ?? []).forEach(h => h(e));
const buffers = () => sources.filter(s => s.started > 0);

let env: ReturnType<typeof install>;
beforeEach(() => { env = install(); });
afterEach(() => { for (const key of KEYS) { const d = original[key]; if (d) Object.defineProperty(globalThis, key, d); else delete (globalThis as Record<string, unknown>)[key]; } });

test('a correct-word sound plays once the file is ready and the context is running', async () => {
  const sound = await load();
  sound.playSound('correct'); await flush();
  assert.equal(buffers().length, 1);
});

test('muting stops a sound that is playing at once', async () => {
  const sound = await load();
  sound.playSound('correct'); await flush();
  const [playing] = buffers();
  sound.setMuted(true);
  assert.equal(playing.stopped >= 1, true);
});

test('a sound that was still loading when it was muted is not heard after unmuting', async () => {
  let release!: () => void;
  fetchGate = new Promise<void>(r => { release = r; });
  const sound = await load();
  sound.playSound('correct');                    // the file is still loading
  sound.setMuted(true); sound.setMuted(false);   // muted and unmuted again
  release(); await flush();
  assert.equal(buffers().length, 0);
  sound.playSound('correct'); await flush();     // a new request after unmuting plays
  assert.equal(buffers().length, 1);
});

test('muted: nothing is requested, loaded or played, for every effect', async () => {
  const sound = await load();
  sound.setMuted(true);
  sound.playSound('correct'); sound.playSound('wrong'); sound.playTileClick(); sound.playGameStart(); sound.ringGameStart(); await flush();
  assert.equal(buffers().length, 0);
  assert.equal(audios.filter(a => a.playCalls > 0).length, 0);
});

test('a fallback effect (plain audio element) is stopped by mute and a late play() cannot restart it', async () => {
  fetchFails = true;
  const sound = await load();
  sound.playSound('wrong'); await flush();       // the buffer way failed: the plain element plays
  const audio = audios.find(a => a.playCalls > 0)!;
  assert.ok(audio);
  sound.setMuted(true);
  assert.equal(audio.paused, true);
  assert.equal(audio.currentTime, 0);
  sound.setMuted(false);
  sound.playSound('wrong'); await flush();
  assert.equal(audio.playCalls, 2);              // only the new request after unmuting
});

test('a fallback whose first way failed after the mute is not played', async () => {
  let release!: () => void;
  fetchGate = new Promise<void>(r => { release = r; });
  fetchFails = true;
  const sound = await load();
  sound.playSound('wrong');
  sound.setMuted(true);
  release(); await flush();
  assert.equal(audios.filter(a => a.playCalls > 0).length, 0);
});

test('an old pending play() of the fallback element never stops a newer playback', async () => {
  fetchFails = true;
  const sound = await load();
  sound.playSound('wrong'); await flush();
  const audio = audios.find(a => a.playCalls > 0)!;
  audio.manual = true;
  sound.playSound('wrong'); await flush();       // play #2 pending (the element is shared)
  fire('pagehide');                              // an interruption makes older tickets stale
  sound.playSound('wrong'); await flush();       // play #3, newer
  const before = audio.pauseCalls;
  audio.pending[0].resolve(); await flush();     // the old one resolves late
  assert.equal(audio.pauseCalls, before);
});

test('a context that does not wake up plays nothing, and the sound is not played later when it does', async () => {
  startState = 'suspended'; resumeMode = 'pending';
  const sound = await load();
  sound.playSound('correct'); await flush();
  assert.equal(buffers().length, 0);
  contexts[0].setState('running');               // much later
  await flush();
  assert.equal(buffers().length, 0);
});

test('a sound whose context wakes up too late is dropped', async () => {
  startState = 'suspended';
  let wake!: () => void;
  const sound = await load();
  const ctx = () => contexts[0];
  resumeMode = 'ok';
  const original = MockContext.prototype.resume;
  MockContext.prototype.resume = function (this: MockContext) { this.resumeCalls++; return new Promise<void>(r => { wake = () => { this.state = 'running'; r(); }; }); };
  try {
    sound.playSound('wrong'); await flush();
    clock += 5000;                                // five seconds pass in the background
    wake(); await flush();
    assert.equal(buffers().length, 0);
    assert.ok(ctx());
  } finally { MockContext.prototype.resume = original; }
});

test('a refused resume() is swallowed and never blocks the caller', async () => {
  startState = 'suspended'; resumeMode = 'reject';
  const sound = await load();
  assert.doesNotThrow(() => { sound.playSound('correct'); sound.playSound('wrong'); sound.playTileClick(); sound.playGameStart(); });
  await flush();
  assert.equal(buffers().length, 0);
  assert.doesNotThrow(() => sound.unlockGameAudio());   // its silent unlock buffer is not a sound
});

test('the context is resumed synchronously inside the first tap, before any await', async () => {
  startState = 'suspended';
  const sound = await load();
  sound.playSound('correct');                    // no flush: only what happened synchronously counts
  assert.equal(contexts.length, 1);
  assert.ok(contexts[0].resumeCalls >= 1);
  const second = await load();
  contexts = [];
  second.playTileClick();
  assert.ok(contexts[0].resumeCalls >= 1);
});

test('the next tap, click or key press wakes a suspended or interrupted context', async () => {
  const sound = await load();
  sound.prepareGameStart(); await flush();
  contexts[0].state = 'interrupted';
  const before = contexts[0].resumeCalls;
  fire('keydown');
  assert.equal(contexts[0].resumeCalls, before + 1);
  assert.equal(contexts[0].state, 'running');
  for (const name of ['pointerdown', 'touchend', 'click']) assert.ok((handlers[name] ?? []).length >= 1, name);
});

test('an interruption stops what is playing and forgets what was waiting', async () => {
  const sound = await load();
  sound.playSound('correct'); await flush();
  const [playing] = buffers();
  contexts[0].setState('interrupted');
  assert.ok(playing.stopped >= 1);
  contexts[0].setState('running');
  await flush();
  assert.equal(buffers().length, 1);             // nothing new was caught up
});

test('going to the background stops the sounds, and nothing that arrives while hidden is played', async () => {
  const sound = await load();
  sound.playSound('correct'); await flush();
  const [playing] = buffers();
  env.doc.hidden = true;
  (docHandlers['visibilitychange'] ?? []).forEach(h => h());
  assert.ok(playing.stopped >= 1);
  sound.playSound('correct'); sound.playSound('wrong'); sound.playTileClick(); sound.ringGameStart(); await flush();   // an online event while hidden
  assert.equal(buffers().length, 1);
  assert.equal(audios.filter(a => a.playCalls > 0).length, 0);
  env.doc.hidden = false;
  (docHandlers['visibilitychange'] ?? []).forEach(h => h());
  sound.playSound('correct'); await flush();
  assert.equal(buffers().length, 2);
});

test('the sound setting is one switch: the settings sheet and the table read and write the same entry, also across tabs', async () => {
  const sound = await load();
  const seen: boolean[] = [];
  const stop = sound.subscribeMuted(() => seen.push(sound.isMuted()));
  sound.setMuted(true);
  assert.equal(store.get('soundMuted'), '1');
  sound.setMuted(false);
  assert.equal(store.get('soundMuted'), '0');
  assert.deepEqual(seen, [true, false]);
  store.set('soundMuted', '1');                  // another tab
  fire('storage', { key: 'soundMuted' });
  assert.equal(sound.isMuted(), true);
  stop();
});

test('if storage is readable but refuses to save, the mute still works in memory', async () => {
  const sound = await load();
  storageWritable = false;
  assert.doesNotThrow(() => sound.setMuted(true));
  assert.equal(sound.isMuted(), true);
  sound.playSound('correct'); sound.playTileClick(); await flush();
  assert.equal(buffers().length, 0);
  sound.setMuted(false);
  assert.equal(sound.isMuted(), false);
  sound.playSound('correct'); await flush();
  assert.equal(buffers().length, 1);
});

test('a tile click plays inside the tap and is stopped by mute', async () => {
  const sound = await load();
  sound.playTileClick();
  const clicks = buffers();
  assert.ok(clicks.length >= 2);                 // the noise burst and the knock
  sound.setMuted(true);
  assert.ok(clicks.every(s => s.stopped >= 1));
});
