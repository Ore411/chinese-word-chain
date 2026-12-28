import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import {
  createMusicController, chooseTrack, readMusicMuted, startLoop, gameTrackFor, gameLoopRegion, isGameTrack,
  GAME_TRACKS, GAME_LOOP_START, GAME_VOLUME, TRACK_VOLUME, TRACK_FADE_IN, SWITCH_FADE_SECONDS, FADE_OUT_SECONDS,
  type GameTrackId, type MusicEnv, type MusicTrack,
} from '../src/lib/music';
import { readGameMusic, setGameMusic, subscribeGameMusic } from '../src/lib/gameMusic';

// AUDIO-05/06: the music during a running game. The menu track stays on the audio element; each game track is a decoded buffer played as a seamless loop
// over its region (AudioBufferSourceNode.loop, loopStart, loopEnd) on the same gain and context.

const read = (p: string) => readFileSync(p, 'utf-8');
const tick = () => new Promise(r => setTimeout(r, 0));
const JADE: GameTrackId = 'jade-garden'; const BAMBOO: GameTrackId = 'bamboo-river'; const TEA: GameTrackId = 'teahouse-afternoon';

interface Started { buffer: { id: GameTrackId }; region: { start: number; end: number }; offset: number; stopped: boolean }

function setup(flags: { selectThrows?: boolean; startThrows?: boolean; loadAuto?: boolean } = {}) {
  const plays: { resolve: () => void; reject: (e?: unknown) => void }[] = [];
  const loads: { id: GameTrackId; resolve: () => void; reject: (e?: unknown) => void }[] = [];
  const started: Started[] = [];
  const attempts: MusicTrack[] = [];
  const selected: string[] = [];
  const ramps: number[] = [];
  const timers = new Map<number, { run: () => void; ms: number }>();
  let timerId = 0; let resumes = 0; let graphs = 0; let maxSounding = 0;
  const sounding = () => (audio.paused ? 0 : 1) + started.filter(s => !s.stopped).length;
  const audio = {
    paused: true, readyState: 4, duration: 195, currentTime: 0,
    play() { audio.paused = false; maxSounding = Math.max(maxSounding, sounding()); const index = plays.length; return new Promise<void>((resolve, reject) => plays.push({ resolve, reject: e => { if (index === plays.length - 1) audio.paused = true; reject(e); } })); },
    pause() { audio.paused = true; },
  };
  const context = { state: 'running', currentTime: 0, resume() { resumes++; return Promise.resolve(); }, close() {} };
  const gain = { value: 0, cancelScheduledValues() {}, setValueAtTime(v: number) { gain.value = v; }, linearRampToValueAtTime(v: number) { ramps.push(v); gain.value = v; } };
  const env: MusicEnv = {
    audio,
    createGraph: () => { graphs++; return { context, gain }; },
    selectTrack: () => { attempts.push('menu'); if (flags.selectThrows) throw new Error('no'); selected.push('menu'); },
    loadGame: id => new Promise((resolve, reject) => {
      const entry = { id, resolve: () => resolve({ id }), reject };
      loads.push(entry);
      if (flags.loadAuto) entry.resolve();
    }),
    startGame: (buffer, region, offset) => {
      if (flags.startThrows) throw new Error('no source');
      const record: Started = { buffer: buffer as { id: GameTrackId }, region, offset, stopped: false };
      started.push(record);
      maxSounding = Math.max(maxSounding, sounding());
      return { stop() { record.stopped = true; } };
    },
    setTimer: (run, ms) => { timers.set(++timerId, { run, ms }); return timerId; },
    clearTimer: id => { timers.delete(id); },
    random: () => 0.5,
  };
  const fire = () => { for (const [id, t] of [...timers]) { timers.delete(id); t.run(); } };
  return { env, audio, context, gain, plays, loads, started, attempts, selected, ramps, timers, flags, fire, resumes: () => resumes, graphs: () => graphs, maxSounding: () => maxSounding, control: createMusicController(env) };
}

// ── The tracks ─────────────────────────────────────────────────────────────────

test('one track for each kind of game: Solo jade-garden, vs Computer bamboo-river, Pass & Play and online teahouse-afternoon', () => {
  assert.equal(gameTrackFor('solo'), JADE);
  assert.equal(gameTrackFor('vs-computer'), BAMBOO);
  assert.equal(gameTrackFor('pass-and-play'), TEA);
  assert.equal(gameTrackFor('online'), TEA);
  assert.deepEqual(Object.fromEntries(Object.entries(GAME_TRACKS).map(([id, t]) => [id, [t.url, t.loopSeconds]])), {
    'jade-garden': ['/music/jade-garden.mp3', 35.2], 'bamboo-river': ['/music/bamboo-river.mp3', 34.3], 'teahouse-afternoon': ['/music/teahouse-afternoon.mp3', 25.6],
  });
});

test('the loop region is loopStart 0.5 to 0.5 + the loop length, and lies inside each file (160 kbps: 20 000 bytes a second)', () => {
  assert.equal(GAME_LOOP_START, 0.5);
  for (const id of [JADE, BAMBOO, TEA]) {
    const region = gameLoopRegion(id);
    assert.equal(region.start, 0.5);
    assert.ok(Math.abs(region.end - (0.5 + GAME_TRACKS[id].loopSeconds)) < 1e-9);
    const file = `public${GAME_TRACKS[id].url}`;
    assert.ok(existsSync(file), file);
    const seconds = statSync(file).size / 20_000;
    assert.ok(region.end < seconds, `${id}: loopEnd ${region.end} is not inside the ${seconds} s of the file`);   // the reserve after the loop
  }
});

test('the game tracks play at 0.12 with a 3 s fade-in; the menu track keeps 0.3 and 5 s', () => {
  assert.equal(GAME_VOLUME, 0.12);
  for (const id of [JADE, BAMBOO, TEA]) { assert.equal(TRACK_VOLUME[id], 0.12); assert.equal(TRACK_FADE_IN[id], 3); }
  assert.deepEqual([TRACK_VOLUME.menu, TRACK_FADE_IN.menu], [0.3, 5]);
  assert.equal(isGameTrack('menu'), false);
  assert.equal(isGameTrack(JADE), true);
  assert.equal(isGameTrack(null), false);
});

test('which track: nothing while muted, the game track while a game is playing, the menu track on the menu pages, nothing elsewhere', () => {
  assert.equal(chooseTrack({ muted: true, gameTrack: JADE, menuPage: true }), null);
  assert.equal(chooseTrack({ muted: true, gameTrack: null, menuPage: true }), null);
  assert.equal(chooseTrack({ muted: false, gameTrack: BAMBOO, menuPage: false }), BAMBOO);
  assert.equal(chooseTrack({ muted: false, gameTrack: TEA, menuPage: true }), TEA);
  assert.equal(chooseTrack({ muted: false, gameTrack: null, menuPage: true }), 'menu');
  assert.equal(chooseTrack({ muted: false, gameTrack: null, menuPage: false }), null);        // lobby, results, loading
});

// ── The loop itself ────────────────────────────────────────────────────────────

test('the loop source: loop = true over loopStart..loopEnd only, started inside the region, on the shared gain; never the whole file', () => {
  const log: Record<string, unknown> = {};
  const gainNode = { name: 'gain' };
  const ctx = { createBufferSource: () => { const s = { buffer: null as unknown, loop: false, loopStart: 0, loopEnd: 0, connect: (d: unknown) => { log.destination = d; return d; }, disconnect: () => { log.disconnected = true; }, start: (when: number, offset: number) => { log.start = [when, offset]; }, stop: () => { log.stopped = true; } }; log.source = s; return s; } };
  const buffer = { duration: 36.24 };
  const region = gameLoopRegion(JADE);
  const handle = startLoop(ctx, gainNode, buffer, region, 12);
  const source = log.source as { buffer: unknown; loop: boolean; loopStart: number; loopEnd: number };
  assert.equal(source.buffer, buffer);
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 0.5);
  assert.ok(Math.abs(source.loopEnd - 35.7) < 1e-9);                                          // 0.5 + 35.2, not the 36.24 s of the file
  assert.equal(log.destination, gainNode);
  assert.deepEqual(log.start, [0, 12]);
  handle.stop();
  assert.deepEqual([log.stopped, log.disconnected], [true, true]);
  // the offset is held inside the region, and the end inside the buffer
  startLoop(ctx, gainNode, buffer, region, 0);
  assert.equal((log.start as number[])[1], 0.5);
  startLoop(ctx, gainNode, buffer, region, 99);
  assert.ok((log.start as number[])[1] < 35.7);
  startLoop(ctx, gainNode, { duration: 20 }, region, 30);
  assert.equal((log.source as { loopEnd: number }).loopEnd, 20);
  assert.ok((log.start as number[])[1] < 20);
  // a source that is already stopped does not make stop() throw
  const stubborn = { createBufferSource: () => ({ buffer: null, loop: false, loopStart: 0, loopEnd: 0, connect() {}, disconnect() { throw new Error('x'); }, start() {}, stop() { throw new Error('y'); } }) };
  assert.doesNotThrow(() => startLoop(stubborn, gainNode, buffer, region, 5).stop());
});

// ── The controller with game tracks ────────────────────────────────────────────

test('a game track is requested only when it is wanted, then played as a loop over its region, from a random place inside it, at 0.12 after a 3 s fade-in', async () => {
  const t = setup();
  t.control.setMusic(null); t.control.gesture();
  assert.equal(t.loads.length, 0);                                                              // nothing before a game plays
  t.control.setMusic(BAMBOO);
  assert.deepEqual(t.loads.map(l => l.id), [BAMBOO]);
  assert.equal(t.started.length, 0);                                                            // still loading
  t.loads[0].resolve(); await tick();
  assert.equal(t.started.length, 1);
  const [s] = t.started;
  assert.deepEqual(s.region, { start: 0.5, end: 0.5 + 34.3 });
  assert.ok(s.offset >= s.region.start && s.offset < s.region.end);
  assert.equal(t.gain.value, 0.12);
  assert.deepEqual(t.ramps.slice(-2), [0, 0.12]);                                               // silent first, then up
  assert.equal(t.graphs(), 1);
  assert.equal(t.audio.paused, true);                                                           // the menu element was never started
  assert.deepEqual(t.attempts, []);                                                             // and no menu file was requested
});

test('each mode starts its own track', async () => {
  for (const id of [JADE, BAMBOO, TEA]) {
    const t = setup({ loadAuto: true });
    t.control.setMusic(id); await tick();
    assert.equal(t.started.length, 1);
    assert.equal(t.started[0].buffer.id, id);
    assert.deepEqual(t.started[0].region, gameLoopRegion(id));
  }
});

test('menu → game: the menu fades out, the game track loads meanwhile, and the two never sound at once', async () => {
  const t = setup({ loadAuto: true });
  t.control.setMusic('menu'); t.plays[0].resolve(); await tick();
  assert.equal(t.gain.value, 0.3);
  t.control.setMusic(JADE);
  assert.equal(t.gain.value, 0);                                                                // fading out
  assert.equal(t.loads.length, 1);                                                              // the load began with the fade-out
  assert.equal([...t.timers.values()][0].ms, SWITCH_FADE_SECONDS * 1000 + 100);
  await tick();
  assert.equal(t.started.length, 0);                                                            // not before the menu is silent
  assert.equal(t.audio.paused, false);
  t.fire();
  assert.equal(t.audio.paused, true);
  assert.equal(t.started.length, 1);
  assert.equal(t.gain.value, 0.12);
  assert.equal(t.maxSounding(), 1);                                                             // never the element and a loop together
  assert.equal(t.graphs(), 1);                                                                  // one context, one gain
});

test('game → menu: the loop fades out and stops, then the menu element starts; nothing overlaps', async () => {
  const t = setup({ loadAuto: true });
  t.control.setMusic(TEA); await tick();
  t.control.setMusic('menu');
  assert.equal(t.gain.value, 0);
  assert.equal(t.started[0].stopped, false);                                                    // still fading
  t.fire();
  assert.equal(t.started[0].stopped, true);
  assert.deepEqual(t.attempts, ['menu']);
  assert.equal(t.plays.length, 1);
  t.plays[0].resolve(); await tick();
  assert.equal(t.gain.value, 0.3);
  assert.equal(t.maxSounding(), 1);
});

test('no restart per move: the same wish again, taps and key presses never load, start or fade again', async () => {
  const t = setup({ loadAuto: true });
  t.control.setMusic(JADE); await tick();
  const loads = t.loads.length; const starts = t.started.length; const ramps = t.ramps.length;
  for (let i = 0; i < 40; i++) { t.control.setMusic(JADE); t.control.gesture(); }
  assert.equal(t.loads.length, loads);
  assert.equal(t.started.length, starts);
  assert.equal(t.ramps.length, ramps);
  assert.equal(t.started[0].stopped, false);
});

test('game over and a re-match: faded out and stopped, then the kept buffer starts again without a new load', async () => {
  const t = setup({ loadAuto: true });
  t.control.setMusic(BAMBOO); await tick();
  t.control.setMusic(null);                                                                     // results
  assert.equal(t.gain.value, 0);
  assert.equal([...t.timers.values()][0].ms, FADE_OUT_SECONDS * 1000 + 100);
  t.fire();
  assert.equal(t.started[0].stopped, true);
  t.control.setMusic(BAMBOO);                                                                   // the next game
  assert.equal(t.loads.length, 1);                                                              // the one buffer is kept
  assert.equal(t.started.length, 2);
  assert.equal(t.started[1].stopped, false);
  assert.equal(t.gain.value, 0.12);
  assert.equal(t.maxSounding(), 1);
});

test('a re-match inside the fade-out just fades the running loop back in', async () => {
  const t = setup({ loadAuto: true });
  t.control.setMusic(TEA); await tick();
  t.control.setMusic(null);
  t.control.setMusic(TEA);
  t.fire();
  assert.equal(t.started.length, 1);
  assert.equal(t.started[0].stopped, false);
  assert.equal(t.gain.value, 0.12);
});

test('stale asynchronous starts: a track that was asked for and dropped never starts, whatever order the loads finish in', async () => {
  const t = setup();
  t.control.setMusic(JADE);                                                                     // load A
  t.control.setMusic(BAMBOO);                                                                   // load B replaces it
  assert.deepEqual(t.loads.map(l => l.id), [JADE, BAMBOO]);
  t.loads[1].resolve(); await tick();                                                           // B first
  t.loads[0].resolve(); await tick();                                                           // A later: ignored
  assert.deepEqual(t.started.map(s => s.buffer.id), [BAMBOO]);
  // wanted again: A's buffer was not kept (one buffer only), so it loads again
  t.control.setMusic(JADE);
  t.fire();
  assert.equal(t.loads.length, 3);
  assert.equal(t.loads[2].id, JADE);
  // asked for, then no music before it arrives: it never starts
  const u = setup();
  u.control.setMusic(TEA);
  u.control.setMusic(null);
  u.loads[0].resolve(); await tick(); u.fire();
  assert.equal(u.started.length, 0);
  // the same track wanted again while it loads: one load, one start
  const v = setup();
  v.control.setMusic(TEA); v.control.setMusic(null); v.control.setMusic(TEA);
  assert.equal(v.loads.length, 1);
  v.loads[0].resolve(); await tick();
  assert.equal(v.started.length, 1);
});

test('a quick change of mind between menu and game: nothing is switched, the menu music fades back in', async () => {
  const t = setup({ loadAuto: true });
  t.control.setMusic('menu'); t.plays[0].resolve(); await tick();
  t.control.setMusic(JADE);
  t.control.setMusic('menu');
  t.fire(); await tick();
  assert.equal(t.audio.paused, false);
  assert.equal(t.gain.value, 0.3);
  assert.equal(t.started.length, 0);
});

test('hidden: the loop stops and nothing starts while hidden, not even a load that finishes; shown again it starts from the kept buffer', async () => {
  const t = setup();
  t.control.setMusic(JADE); t.loads[0].resolve(); await tick();
  assert.equal(t.started.length, 1);
  t.control.visibility(true);
  assert.equal(t.started[0].stopped, true);
  t.control.visibility(false);
  assert.equal(t.started.length, 2);
  assert.equal(t.loads.length, 1);                                                              // no new load
  // hidden while loading
  const u = setup();
  u.control.setMusic(BAMBOO);
  u.control.visibility(true);
  u.loads[0].resolve(); await tick();
  assert.equal(u.started.length, 0);
  u.control.visibility(false);
  assert.equal(u.started.length, 1);
});

test('iOS: every tap or key press resumes the context and none starts a second loop; a start that was refused waits for the tap', async () => {
  const t = setup();
  t.control.setMusic(JADE);
  const before = t.resumes();
  t.control.gesture(); t.control.gesture();
  assert.ok(t.resumes() >= before + 2);
  assert.equal(t.loads.length, 1);                                                              // taps while loading do not load again
  t.loads[0].resolve(); await tick();
  for (let i = 0; i < 5; i++) t.control.gesture();
  assert.equal(t.started.length, 1);
  assert.equal(t.started.filter(s => !s.stopped).length, 1);
});

test('errors: a track that cannot be loaded or started is silent, never throws, and the next tap tries once more', async () => {
  const t = setup();
  t.control.setMusic(JADE);
  t.loads[0].reject(new Error('404')); await tick();
  assert.equal(t.started.length, 0);
  assert.doesNotThrow(() => t.control.gesture());
  assert.equal(t.loads.length, 2);
  t.loads[1].resolve(); await tick();
  assert.equal(t.started.length, 1);
  // a source that cannot be created
  const u = setup({ startThrows: true, loadAuto: true });
  assert.doesNotThrow(() => u.control.setMusic(BAMBOO));
  await tick();
  assert.equal(u.started.length, 0);
  assert.doesNotThrow(() => u.control.gesture());
  u.flags.startThrows = false;
  u.control.gesture();
  assert.equal(u.started.length, 1);
  assert.equal(u.loads.length, 1);                                                              // the kept buffer, no new load
  // a context that cannot be built
  const v = setup();
  v.env.createGraph = () => { throw new Error('no audio'); };
  assert.doesNotThrow(() => { v.control.setMusic(TEA); v.control.gesture(); });
  assert.equal(v.loads.length, 0);
});

test('dispose stops the loop and drops a load that is still on its way', async () => {
  const t = setup();
  t.control.setMusic(TEA); t.loads[0].resolve(); await tick();
  t.control.dispose();
  assert.equal(t.started[0].stopped, true);
  const u = setup();
  u.control.setMusic(TEA); u.control.dispose();
  u.loads[0].resolve(); await tick();
  assert.equal(u.started.length, 0);
});

test('the menu music is as it was: first request when wanted, no restart, the failures of selectTrack never loop', async () => {
  const t = setup();
  t.control.setMusic('menu');
  assert.deepEqual(t.attempts, ['menu']);
  t.plays[0].resolve(); await tick();
  for (let i = 0; i < 10; i++) { t.control.setMusic('menu'); t.control.gesture(); }
  assert.deepEqual(t.attempts, ['menu']);
  assert.equal(t.loads.length, 0);                                                              // the menu never loads a game track
  const broken = setup({ selectThrows: true });
  assert.doesNotThrow(() => broken.control.setMusic('menu'));
  assert.equal(broken.attempts.length, 1);
  broken.control.gesture();
  assert.equal(broken.attempts.length, 2);
  broken.flags.selectThrows = false;
  broken.control.gesture();
  assert.equal(broken.plays.length, 1);
});

test('no file at all when muted from the start, including the hydration case where the render still says "not muted"', async () => {
  const muted = setup();
  muted.control.setMusic(null); muted.control.gesture(); muted.control.visibility(false);
  assert.deepEqual(muted.attempts, []); assert.equal(muted.loads.length, 0);
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => (k === 'musicMuted' ? '1' : null), setItem() {} }, configurable: true, writable: true });
  try {
    const renderSaysMuted = false;
    assert.equal(readMusicMuted(), true);
    const wanted = chooseTrack({ muted: renderSaysMuted, gameTrack: JADE, menuPage: false });
    assert.equal(wanted, JADE);                                                                 // the render alone would have asked for the game file
    const t = setup();
    t.control.setMusic(readMusicMuted() ? null : wanted);
    t.control.gesture();
    assert.equal(t.loads.length, 0);
    assert.deepEqual(t.attempts, []);
    assert.equal(t.started.length, 0);
  } finally {
    if (real) Object.defineProperty(globalThis, 'localStorage', real); else delete (globalThis as Record<string, unknown>).localStorage;
  }
  assert.match(read('src/components/MenuMusic.tsx'), /controlRef\.current\?\.setMusic\(readMusicMuted\(\) \? null : wantedTrack\);\n  \}, \[wantedTrack\]\);/);
});

// ── The flag and the wiring ────────────────────────────────────────────────────

test('the game-music flag carries the track of the running game; the pages switch it with the status "playing" only', () => {
  const seen: (GameTrackId | null)[] = [];
  const stop = subscribeGameMusic(() => seen.push(readGameMusic()));
  setGameMusic(JADE); setGameMusic(JADE); setGameMusic(null); setGameMusic(null); setGameMusic(TEA);
  stop(); setGameMusic(null);
  assert.deepEqual(seen, [JADE, null, TEA]);
  const solo = read('src/app/game/page.tsx');
  assert.match(solo, /useGameMusic\(status === 'playing', activeMode\);/);                       // Solo, vs Computer and Pass & Play share this page
  assert.ok(solo.indexOf('useGameMusic(') < solo.indexOf('if (dictionaryLoading'));              // before the early return: a hook
  const room = read('src/app/room/[roomId]/page.tsx');
  assert.match(room, /useGameMusic\(roomState\?\.status === 'playing', 'online'\);/);              // not 'waiting' (lobby), not 'game-over' (results)
  assert.ok(room.indexOf('useGameMusic(') < room.indexOf('if (roomFull)'));
  const store = read('src/lib/gameMusic.ts');
  assert.match(store, /setGameMusic\(playing \? gameTrackFor\(mode\) : null\);/);
  assert.match(store, /return \(\) => setGameMusic\(null\);/);                                     // leaving the page ends the game music
});

test('one long-lived audio element, one context and one gain: the player never builds a second of them; the game tracks use the buffer loop, never the element', () => {
  const src = read('src/components/MenuMusic.tsx');
  assert.equal(src.match(/new Audio\(/g)?.length, 1);
  assert.match(src, /const audio = new Audio\(\);/);                                              // no source at start-up
  assert.equal(src.match(/createMediaElementSource\(/g)?.length, 1);
  assert.equal(src.match(/new Ctx\(\)/g)?.length, 1);
  assert.equal(src.match(/createGain\(\)/g)?.length, 1);
  assert.match(src, /selectTrack: \(\) => \{ audio\.src = MUSIC_URL; audio\.load\(\); \},/);       // the element only ever holds the menu track
  assert.doesNotMatch(src, /still-tea|GAME_MUSIC_URL|audio\.src = .*game/);
  assert.match(src, /startGame: \(buffer, region, offset\) => startLoop\(ctx as unknown as LoopContext, gainNode, buffer as AudioBuffer, region, offset\),/);
  assert.match(src, /loadGame: async id => \{\s+const response = await fetch\(GAME_TRACKS\[id\]\.url\);/);
  assert.match(src, /return ctx!\.decodeAudioData\(await response\.arrayBuffer\(\)\);/);
  assert.match(src, /const MUSIC_PAGES = \['\/', '\/vocabulary', '\/vocabulary\/study', '\/academy\/match', '\/academy\/challenge'\];/);       // the menu music pages are as they were
  const music = read('src/lib/music.ts');
  assert.match(music, /source\.loop = true;\n  source\.loopStart = region\.start;\n  source\.loopEnd = end;/);
  assert.doesNotMatch(music, /audio\.loop/);
  assert.doesNotMatch(music + src, /still-tea/);                                                  // the first game track was set aside and is not referenced any more
});

test('nothing else changed: no new dependency, no pronunciation playback to lower, the effects untouched', () => {
  assert.doesNotMatch(read('src/components/MenuMusic.tsx') + read('src/lib/music.ts') + read('src/lib/gameMusic.ts'), /speechSynthesis/);
  const pkg = JSON.parse(read('package.json'));
  assert.ok(!Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).some(d => /howler|tone|pizzicato|wavesurfer/i.test(d)));
  assert.doesNotMatch(read('src/lib/sound.ts'), /gameMusic|jade-garden|bamboo-river|teahouse-afternoon/);
});
