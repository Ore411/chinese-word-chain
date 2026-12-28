import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planReward, pitchClass, layerPower, PENTATONIC, FINALE_POINTS, MIX_TARGET, NOTE, type RewardInfo, type RewardLayer } from '../src/lib/moveReward';

// AUDIO-03: the musical reward of an accepted move. First the plan (pure data), then the Web Audio that plays it, with a mocked page.

const info = (over: Partial<RewardInfo> = {}): RewardInfo => ({ baseScore: 1, speedMultiplier: 1, bonusType: 'none', totalScore: 1, ...over });
const samples = (layers: RewardLayer[]) => layers.filter((l): l is Extract<RewardLayer, { kind: 'sample' }> => l.kind === 'sample');
const hz = (l: Extract<RewardLayer, { kind: 'sample' }>) => (l.sample === 'c2' ? NOTE.D5 : NOTE.G4) * 2 ** (l.semitones / 12);

// ── The plan ───────────────────────────────────────────────────────────────────

test('base 1: one gentle guzheng tone; base 2: two rising tones; base 3: the existing chord', () => {
  const one = planReward(info({ baseScore: 1 }));
  assert.equal(one.tier, 1);
  assert.deepEqual(samples(one.layers).map(l => [l.sample, l.semitones]), [['c1', 0]]);
  const two = planReward(info({ baseScore: 2, totalScore: 2 }));
  assert.deepEqual(samples(two.layers).map(l => l.sample), ['c1', 'c2']);
  assert.ok(one.layers.some(l => l.kind === 'bell' && l.freq === NOTE.B4 && l.at > 0 && l.decay < 0.4));
  assert.ok(two.layers.some(l => l.kind === 'bell' && l.freq === NOTE.G5 && l.at > 0.075 && l.decay < 0.4));
  assert.equal(planReward(info({baseScore:1, speedMultiplier:3, totalScore:3})).tier, 1);
  const [a, b] = samples(two.layers);
  assert.ok(b.at > a.at && hz(b) > hz(a));                                   // ascending: G4 then D5
  const three = planReward(info({ baseScore: 3, totalScore: 3 }));
  assert.equal(three.tier, 3);
  assert.equal(three.layers.length, 1);
  const chord = three.layers[0] as Extract<RewardLayer, { kind: 'sample' }>;
  assert.deepEqual([chord.sample, chord.gain, chord.dur, chord.fadeFrom], ['chord', 0.75, 2, 1]);   // exactly the chord it always was: its level and its fade
});

test('base 4: a bright rising arpeggio with the chord and a fine, short bell', () => {
  const plan = planReward(info({ baseScore: 4, totalScore: 4 }));
  assert.equal(plan.tier, 4);
  const notes = samples(plan.layers).filter(l => l.sample !== 'chord').sort((x, y) => x.at - y.at);
  assert.equal(notes.length, 5);
  const pitches = notes.map(hz);
  for (let i = 1; i < pitches.length; i++) assert.ok(pitches[i] > pitches[i - 1], 'rising');
  assert.ok(notes.at(-1)!.at - notes[0].at <= 0.25);                         // quick
  assert.ok(plan.layers.some(l => l.kind === 'sample' && l.sample === 'chord'));
  const bells = plan.layers.filter(l => l.kind === 'bell');
  assert.equal(bells.length, 1);
  assert.ok(bells[0].kind === 'bell' && bells[0].decay <= 0.8);              // short
  assert.equal(planReward(info({ baseScore: 7 })).tier, 4);                    // anything from 4 up is the same-character reward
});

test('the time factor: ×2 adds a warmer fullness, ×3 that and a bright accent; ×1 adds nothing', () => {
  for (const base of [1, 2, 3, 4]) {
    const x1 = planReward(info({ baseScore: base, speedMultiplier: 1 }));
    const x2 = planReward(info({ baseScore: base, speedMultiplier: 2 }));
    const x3 = planReward(info({ baseScore: base, speedMultiplier: 3 }));
    assert.equal(x2.layers.length, x1.layers.length + 1, `base ${base} ×2`);
    assert.equal(x3.layers.length, x1.layers.length + 2, `base ${base} ×3`);
    const warm = samples(x2.layers).at(-1)!;
    assert.deepEqual([warm.sample, warm.semitones, warm.primary], ['c1', -12, false]);   // an octave below, never the one the reward depends on
    const accent = samples(x3.layers).at(-1)!;
    assert.deepEqual([accent.sample, accent.semitones, accent.primary, accent.dur <= 0.4], ['c2', 12, false, true]);
    assert.ok(accent.gain < warm.gain);
    assert.deepEqual(samples(x3.layers).at(-2), warm);          // the warmth is still there
  }
});

test('a verified Chengyu adds a quick pipa-like run and tremolo; no other bonus makes a sound of its own', () => {
  for (const bonusType of ['none', 'length', 'long', undefined, null]) {
    assert.equal(planReward(info({ baseScore: 3, bonusType })).layers.filter(l => l.kind === 'pluck').length, 0, String(bonusType));
  }
  const plan = planReward(info({ baseScore: 2, bonusType: 'chengyu', totalScore: 8 }));
  const plucks = plan.layers.filter((l): l is Extract<RewardLayer, { kind: 'pluck' }> => l.kind === 'pluck').sort((a, b) => a.at - b.at);
  assert.equal(plucks.length, 8);
  const mainEnd = Math.max(...plan.layers.filter(l => l.kind !== 'pluck').map(l => l.at));
  assert.ok(plucks[0].at > mainEnd);                                         // after the main strike, not on top of it
  const gaps = plucks.slice(1).map((p, i) => p.at - plucks[i].at);
  assert.ok(gaps.every(g => g > 0 && g <= 0.041));                           // fast
  assert.ok(plucks.at(-1)!.at - plucks[0].at < 0.35);                        // short
  assert.deepEqual([...new Set(plucks.slice(5).map(p => p.freq))], [NOTE.E6]);   // the tremolo on the top note
});

test('15 points in all add a short festive finale; 14 do not; everything combines', () => {
  const bells = (p: ReturnType<typeof planReward>) => p.layers.filter(l => l.kind === 'bell').length;
  assert.equal(FINALE_POINTS, 15);
  assert.equal(bells(planReward(info({ baseScore: 3, totalScore: 14 }))), 0);
  assert.equal(bells(planReward(info({ baseScore: 3, totalScore: 15 }))), 3);
  assert.equal(bells(planReward(info({ baseScore: 4, totalScore: 21 }))), 4);          // the arpeggio's own bell and the finale
  const all = planReward(info({ baseScore: 4, speedMultiplier: 3, bonusType: 'chengyu', totalScore: 18 }));
  assert.equal(all.layers.filter(l => l.kind === 'pluck').length, 8);
  assert.equal(all.layers.filter(l => l.kind === 'bell').length, 4);
  assert.ok(Math.max(...all.layers.map(l => l.at)) < 0.9);                              // still compact
  // the finale comes last
  const finale = all.layers.filter(l => l.kind === 'bell').slice(1);
  assert.ok(finale.every(b => b.at >= Math.max(...all.layers.filter(l => l.kind === 'pluck').map(l => l.at))));
});

test('everything is in the pentatonic scale of the G/D sound: G A B D E', () => {
  const classes = new Set<number>(PENTATONIC);
  for (const base of [1, 2, 3, 4]) for (const speed of [1, 2, 3]) for (const bonusType of ['none', 'chengyu']) for (const totalScore of [3, 30]) {
    for (const layer of planReward(info({ baseScore: base, speedMultiplier: speed, bonusType, totalScore })).layers) {
      assert.ok(classes.has(pitchClass(layer)!), `${JSON.stringify(layer)} is out of the scale`);
    }
  }
});

test('gain staging: the sum of any reward stays under the target, and the biggest is only a little louder than the smallest', () => {
  let smallest = Infinity; let biggest = 0;
  for (const base of [1, 2, 3, 4]) for (const speed of [1, 2, 3]) for (const bonusType of ['none', 'chengyu']) for (const totalScore of [3, 30]) {
    const plan = planReward(info({ baseScore: base, speedMultiplier: speed, bonusType, totalScore }));
    const power = Math.sqrt(plan.layers.reduce((s, l) => s + layerPower(l) ** 2, 0)) * plan.scale;
    assert.ok(power <= MIX_TARGET + 1e-9, `${base}/${speed}/${bonusType}/${totalScore}: ${power}`);
    assert.ok(plan.scale > 0.5 && plan.scale <= 1);                                      // never squashed to nothing
    smallest = Math.min(smallest, power); biggest = Math.max(biggest, power);
  }
  assert.ok(biggest / smallest <= 2.2, `${biggest} / ${smallest}`);                      // about 7 dB from the softest tone to everything at once
});

test('the plan follows the points that were scored: only the base, the time factor, the bonus type and the total matter', () => {
  const a = planReward(info({ baseScore: 3, speedMultiplier: 2, bonusType: 'length', totalScore: 10 }));
  const b = planReward(info({ baseScore: 3, speedMultiplier: 2, bonusType: 'none', totalScore: 10 }));
  assert.deepEqual(a, b);
  assert.deepEqual(planReward(info({ baseScore: Number.NaN })).tier, 1);
});

// ── The Web Audio that plays it ────────────────────────────────────────────────

type Handler = (e?: unknown) => void;
interface Param { value: number; ramps: [number, number][]; sets: [number, number][]; setValueAtTime(v: number, t: number): void; linearRampToValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void; cancelScheduledValues(): void }
interface Node { connect(n: unknown): unknown; gain: Param; frequency: Param; playbackRate: Param; type?: string; buffer?: { id: number }; started: number; stopped: number; startArgs: unknown[][]; kind: string }
let nodes: Node[] = []; let compressors = 0;
let handlers: Record<string, Handler[]> = {}; let docHandlers: Record<string, Handler[]> = {};
let store = new Map<string, string>(); let fetchOk: (url: string) => boolean = () => true; let doc: { hidden: boolean };
const original: Record<string, PropertyDescriptor | undefined> = {};
const KEYS = ['window', 'document', 'localStorage', 'Audio', 'fetch', 'performance'];
let n = 0; let audios: { playCalls: number }[] = [];
let gates: Record<string, Promise<void>> = {};

const param = (): Param => ({ value: 0, ramps: [], sets: [], setValueAtTime(v, t) { this.sets.push([v, t]); }, linearRampToValueAtTime(v, t) { this.ramps.push([v, t]); }, exponentialRampToValueAtTime(v, t) { this.ramps.push([v, t]); }, cancelScheduledValues() {} });
class MockContext {
  state = 'running'; currentTime = 0; sampleRate = 44100; destination = {};
  constructor() {}
  resume() { return Promise.resolve(); }
  addEventListener() {}
  async decodeAudioData(ab: ArrayBuffer) { if (ab.byteLength === 0) throw new Error('EncodingError'); const data = new Float32Array(44100); data.fill(0.5); return { id: ab.byteLength, sampleRate: 44100, getChannelData: () => data }; }
  make(kind: string): Node {
    const node: Node = { kind, connect: (next: unknown) => next ?? node, gain: param(), frequency: param(), playbackRate: { ...param(), value: 1 }, started: 0, stopped: 0, startArgs: [] } as unknown as Node;
    Object.assign(node, { start: (...args: unknown[]) => { node.started++; node.startArgs.push(args); }, stop: () => { node.stopped++; }, addEventListener: () => {} });
    nodes.push(node);
    return node;
  }
  createGain() { return this.make('gain'); }
  createOscillator() { return this.make('osc'); }
  createBufferSource() { return this.make('source'); }
  createBiquadFilter() { const node = this.make('filter'); Object.assign(node, { Q: param() }); return node; }
  createBuffer(_c: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  createDynamicsCompressor() { compressors++; const node = this.make('limiter'); Object.assign(node, { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); return node; }
}
class MockAudio { paused = true; currentTime = 0; volume = 1; preload = ''; playCalls = 0; constructor(public src: string) { audios.push(this); } play() { this.playCalls++; this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } }

beforeEach(() => {
  nodes = []; gates = {}; compressors = 0; handlers = {}; docHandlers = {}; store = new Map(); fetchOk = () => true; audios = [];
  doc = { hidden: false };
  const set = (key: string, value: unknown) => { original[key] ??= Object.getOwnPropertyDescriptor(globalThis, key); Object.defineProperty(globalThis, key, { value, configurable: true, writable: true }); };
  set('window', { AudioContext: MockContext, addEventListener: (name: string, h: Handler) => { (handlers[name] ??= []).push(h); }, removeEventListener: () => {} });
  set('document', { get hidden() { return doc.hidden; }, addEventListener: (name: string, h: Handler) => { (docHandlers[name] ??= []).push(h); } });
  set('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } });
  set('Audio', MockAudio);
  set('performance', { now: () => 0 });
  set('fetch', async (url: string) => { await (gates[url] ?? Promise.resolve()); return (fetchOk(url) ? { ok: true, arrayBuffer: async () => new ArrayBuffer(8 + (url.includes('correct-1') ? 1 : url.includes('correct-2') ? 2 : url.includes('chord') ? 3 : 0)) } : { ok: false, arrayBuffer: async () => new ArrayBuffer(0) }); });
});
afterEach(() => { for (const key of KEYS) { const d = original[key]; if (d) Object.defineProperty(globalThis, key, d); else delete (globalThis as Record<string, unknown>)[key]; } });

const flush = async () => { for (let i = 0; i < 14; i++) await new Promise(r => setImmediate(r)); };
const load = async () => (await import(`../src/lib/sound.ts?reward=${++n}`)) as typeof import('../src/lib/sound');
const started = (kind: string) => nodes.filter(x => x.kind === kind && x.started > 0);
const sampleIds = () => started('source').map(x => (x.buffer as { id: number }).id - 8);   // 1 c1, 2 c2, 3 chord

test('base 1 plays one guzheng tone; base 2 two; base 3 the chord; nothing else, no fallback elements', async () => {
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 1 })); await flush();
  assert.deepEqual(sampleIds(), [1]);
  nodes = [];
  sound.playMoveReward(info({ baseScore: 2 })); await flush();
  assert.deepEqual(sampleIds(), [1, 2]);
  nodes = [];
  sound.playMoveReward(info({ baseScore: 3 })); await flush();
  assert.deepEqual(sampleIds(), [3]);
  assert.equal(started('osc').length, 0);
  assert.equal(audios.filter(a => a.playCalls > 0).length, 0);
});

test('base 4 plays the arpeggio at the pitches of the scale, the chord and the bell', async () => {
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 4, totalScore: 4 })); await flush();
  const sources = started('source');
  assert.equal(sources.length, 6);                                                        // five notes and the chord
  const rates = sources.filter(s => (s.buffer as { id: number }).id !== 11).map(s => Number(s.playbackRate.value.toFixed(3)));
  assert.deepEqual(rates, [1, 2 ** (4 / 12), 1, 2 ** (9 / 12), 2].map(r => Number(r.toFixed(3))));
  const bellFreqs = started('osc').map(o => Math.round(o.frequency.value));
  assert.deepEqual(bellFreqs, [1568, Math.round(1568 * 2.43), Math.round(1568 * 3.92)]);   // the bell's partials
});

test('×2 adds a warm octave below, ×3 a bright high accent; the plain move has neither', async () => {
  const sound = await load();
  const rates = () => started('source').map(s => Number(s.playbackRate.value.toFixed(3)));
  sound.playMoveReward(info({ baseScore: 1, speedMultiplier: 1 })); await flush();
  assert.deepEqual(rates(), [1]);
  nodes = []; sound.playMoveReward(info({ baseScore: 1, speedMultiplier: 2 })); await flush();
  assert.deepEqual(rates().sort(), [0.5, 1]);
  nodes = []; sound.playMoveReward(info({ baseScore: 1, speedMultiplier: 3 })); await flush();
  assert.deepEqual(rates().sort(), [0.5, 1, 2]);
});

test('a Chengyu adds the pipa ornament, played with oscillators only (no file); a finale adds bells', async () => {
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 2, bonusType: 'chengyu', totalScore: 8 })); await flush();
  const freqs = started('osc').map(o => Math.round(o.frequency.value));
  assert.equal(started('osc').length, 19);  // eight plucks with two oscillators plus three bell partials
  for (const f of [784, 880, 988, 1175, 1319]) assert.ok(freqs.includes(f), String(f));
  nodes = [];
  sound.playMoveReward(info({ baseScore: 3, totalScore: 15 })); await flush();
  assert.equal(started('osc').length, 9);                                                 // three bells of three partials
  nodes = [];
  sound.playMoveReward(info({ baseScore: 3, totalScore: 14 })); await flush();
  assert.equal(started('osc').length, 0);
});

test('every reward runs through one master gain and a limiter, and the master carries the plan\'s scale', async () => {
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 4, speedMultiplier: 3, bonusType: 'chengyu', totalScore: 18 })); await flush();
  assert.equal(compressors, 1);
  const master = nodes.find(x => x.kind === 'gain')!;
  const plan = planReward(info({ baseScore: 4, speedMultiplier: 3, bonusType: 'chengyu', totalScore: 18 }));
  assert.deepEqual(master.gain.sets[0], [plan.scale, 0]);
  const limiter = nodes.find(x => x.kind === 'limiter') as unknown as { threshold: Param; ratio: Param };
  assert.ok(limiter.threshold.value < 0 && limiter.ratio.value > 1);
});

test('the reward before fades out quickly when the next one starts, and a first reward fades nothing', async () => {
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 3 })); await flush();
  const firstMaster = nodes.find(x => x.kind === 'gain')!;
  assert.equal(firstMaster.gain.ramps.length, 0);
  sound.playMoveReward(info({ baseScore: 1 })); await flush();
  assert.deepEqual(firstMaster.gain.ramps.at(-1), [0, 0.12]);                             // ramped to silence within 120 ms
  const secondMaster = nodes.filter(x => x.kind === 'gain').find(x => x !== firstMaster && x.gain.sets.length === 1 && x.gain.sets[0][1] === 0 && x.gain.ramps.length === 0)!;
  assert.ok(secondMaster);                                                                // the new one is untouched
});

test('mute stops a reward at once; one that was loading is not heard after unmuting; hidden, interrupted and late rewards are dropped', async () => {
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 4 })); await flush();
  const playing = nodes.filter(x => (x.kind === 'source' || x.kind === 'osc') && x.started > 0);
  assert.ok(playing.length > 0);
  sound.setMuted(true);
  assert.ok(playing.every(x => x.stopped >= 1));
  nodes = [];
  sound.playMoveReward(info({ baseScore: 1 })); await flush();
  assert.equal(started('source').length, 0);
  sound.setMuted(false);
  doc.hidden = true;
  sound.playMoveReward(info({ baseScore: 1 })); await flush();
  assert.equal(started('source').length, 0);
  doc.hidden = false;
  sound.playMoveReward(info({ baseScore: 1 })); await flush();
  assert.equal(started('source').length, 1);
});

test('a missing sample: the old plucks play if the reward cannot do without it, an optional layer is just left out', async () => {
  fetchOk = url => !url.includes('correct-1');
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 1 })); await flush();                            // c1 carries a base-1 reward
  assert.equal(started('source').length, 0);
  assert.equal(audios.filter(a => a.playCalls > 0).length, 1);                           // the fallback element
  nodes = [];
  sound.playMoveReward(info({ baseScore: 3, speedMultiplier: 3 })); await flush();       // the chord does not need c1: only the warm layer is missing
  assert.deepEqual(sampleIds(), [3, 2]);                                                    // the chord and the bright accent; the warm layer (c1) is left out
});

test('no sample at all: still no exception, and the old plucks play once', async () => {
  fetchOk = () => false;
  const sound = await load();
  assert.doesNotThrow(() => sound.playMoveReward(info({ baseScore: 4, totalScore: 4 })));
  await flush();
  assert.equal(started('source').length, 0);
  assert.equal(audios.filter(a => a.playCalls > 0).length, 1);
});

test('preloading: the two tones and the chord are fetched ahead of time, once, and the cache is used for every reward', async () => {
  const requested: string[] = [];
  const real = globalThis.fetch;
  Object.defineProperty(globalThis, 'fetch', { value: async (url: string) => { requested.push(url); return real(url); }, configurable: true, writable: true });
  const sound = await load();
  sound.prepareRewardSounds(); await flush();
  assert.ok(['/sounds/correct-1.wav', '/sounds/correct-2.wav', '/sounds/correct-chord.mp3'].every(u => requested.includes(u)));
  const before = requested.length;
  for (let i = 0; i < 5; i++) { sound.playMoveReward(info({ baseScore: 4 })); await flush(); }
  assert.equal(requested.length, before);
  sound.unlockGameAudio(); sound.prepareGameStart(); await flush();                       // the existing preloads include the reward
  assert.equal(requested.filter(u => u === '/sounds/correct-1.wav').length, 1);
});

test('the start bell, the gong, the music and the menu click are as they were', () => {
  const src = readFileSync('src/lib/sound.ts', 'utf-8');
  assert.match(src, /const BELL_GAIN = 0\.7;\nconst BELL_FADE_START = 3;/);
  assert.match(src, /const BELL_FADE_LENGTH = 2;/);
  assert.match(src, /const WRONG_GAIN = 0\.7;/);
  assert.match(src, /band\.frequency\.value = 1900;/);
  assert.equal(readFileSync('src/components/MenuMusic.tsx', 'utf-8').includes('moveReward'), false);
});

test('the call sites: own moves only, with what the move scored; nothing for the computer, a start or a reconnect', () => {
  const offline = readFileSync('src/hooks/useGameState.ts', 'utf-8');
  assert.match(offline, /playMoveReward\(\{ baseScore: result\.baseScore, speedMultiplier: result\.speedMultiplier, bonusType: result\.bonusType, totalScore: result\.totalScore \}\);/);
  assert.equal(offline.match(/playMoveReward\(/g)?.length, 1);
  const computer = offline.slice(offline.indexOf('const move = pickComputerMove'), offline.indexOf('const newChain = [...afterChain, entry];'));
  assert.doesNotMatch(computer, /playMoveReward|playSound/);
  const online = readFileSync('src/hooks/useMultiplayerGame.ts', 'utf-8');
  assert.match(online, /const own = added\.filter\(e => e\.playedBy !== 'start' && e\.playerIndex === msg\.you\)\.at\(-1\);/);
  assert.match(online, /playMoveReward\(\{ baseScore: linkPoints\(own\.connectionType as ConnectionType, own\.word\.wordLength\), speedMultiplier: own\.speedMultiplier, bonusType: own\.bonusType, totalScore: own\.score \}\)/);
  assert.match(online, /chain\.length > prevChainLenRef\.current && prevChainLenRef\.current > 0 && msg\.you !== null/);
  assert.match(online, /prevChainLenRef\.current = 0; prevStatusRef\.current = null;/);
  assert.doesNotMatch(online, /playSound\('correct'\)/);
  assert.doesNotMatch(readFileSync('src/lib/newChain.ts', 'utf-8'), /playMoveReward/);
});

test('an old reward that is still loading is dropped when a newer one was asked for: it does not play, does not fade the newer one and does not fall back', async () => {
  let releaseChord!: () => void;
  gates['/sounds/correct-chord.mp3'] = new Promise<void>(r => { releaseChord = r; });
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 3, totalScore: 3 })); await flush();             // the chord is still loading
  assert.equal(started('source').length, 0);
  sound.playMoveReward(info({ baseScore: 1 })); await flush();                              // the faster single tone
  assert.deepEqual(sampleIds(), [1]);
  const master = nodes.find(x => x.kind === 'gain')!;
  releaseChord(); await flush();                                                            // the chord arrives late
  assert.deepEqual(sampleIds(), [1]);                                                       // it never plays
  assert.equal(master.gain.ramps.length, 0);                                                // and the newer reward was not faded out
  assert.equal(nodes.filter(x => x.kind === 'limiter').length, 1);                          // not even built
  assert.equal(audios.filter(a => a.playCalls > 0).length, 0);
});

test('an old reward that fails to load after a newer one was asked for does not play the plucks either', async () => {
  let releaseChord!: () => void;
  gates['/sounds/correct-chord.mp3'] = new Promise<void>(r => { releaseChord = r; });
  fetchOk = url => !url.includes('chord');                                                  // the chord turns out to be missing
  const sound = await load();
  sound.playMoveReward(info({ baseScore: 3, totalScore: 3 })); await flush();
  sound.playMoveReward(info({ baseScore: 1 })); await flush();
  releaseChord(); await flush();
  assert.deepEqual(sampleIds(), [1]);
  assert.equal(audios.filter(a => a.playCalls > 0).length, 0);                               // no fallback for the outdated one
  // the newest reward still falls back, as before
  sound.playMoveReward(info({ baseScore: 3, totalScore: 3 })); await flush();
  assert.equal(audios.filter(a => a.playCalls > 0).length, 1);
});

test('the reward numbers are their own counter, separate from the epoch of mute and interruption', () => {
  const src = readFileSync('src/lib/sound.ts', 'utf-8');
  assert.match(src, /let rewardSeq = 0;/);
  assert.match(src, /const id = \+\+rewardSeq;/);
  assert.match(src, /if \(id === rewardSeq\) playWithAudioElement\('correct', startedAt, ticket\)/);
  assert.match(src, /if \(!ctx \|\| id !== rewardSeq\) return;/);
  assert.doesNotMatch(src.slice(src.indexOf('let rewardSeq')), /rewardSeq = epoch|epoch = rewardSeq|epoch\+\+[^\n]*rewardSeq/);
});
