import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMusicController, VOLUME, FADE_OUT_SECONDS, readMusicMuted, writeMusicMuted, subscribeMusicMuted, type MusicEnv } from '../src/lib/music';

// AUDIO-01 phase 1: the menu music state machine, with mocks for the audio element, the audio context and the timers.

function setup() {
  const plays: { resolve: () => void; reject: (e?: unknown) => void }[] = [];
  const ramps: number[] = [];
  const timers = new Map<number, { run: () => void; ms: number }>();
  let timerId = 0;
  const log = { pause: 0, resume: 0, closed: 0 };
  const audio = {
    paused: true, readyState: 4, duration: 195, currentTime: 0,
    play() { audio.paused = false; return new Promise<void>((resolve, reject) => plays.push({ resolve, reject: e => { audio.paused = true; reject(e); } })); },   // a refused play() leaves the element paused, as in a browser
    pause() { audio.paused = true; log.pause++; },
  };
  const context = { state: 'running', currentTime: 0, resume() { log.resume++; return Promise.resolve(); }, close() { log.closed++; } };
  const gain = {
    value: 0,
    cancelScheduledValues() {},
    setValueAtTime(v: number) { gain.value = v; },
    linearRampToValueAtTime(v: number) { ramps.push(v); gain.value = v; },
  };
  const env: MusicEnv = {
    audio, createGraph: () => ({ context, gain }),
    setTimer: (run, ms) => { timers.set(++timerId, { run, ms }); return timerId; },
    clearTimer: id => { timers.delete(id); },
    random: () => 0.5,
  };
  const fire = () => { for (const [id, t] of [...timers]) { timers.delete(id); t.run(); } };
  return { env, audio, context, gain, plays, ramps, timers, log, fire, control: createMusicController(env) };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

test('the first start plays silent, picks a random position and fades in', async () => {
  const t = setup();
  t.control.setWanted(true);
  assert.equal(t.audio.paused, false);
  assert.equal(t.gain.value, 0);
  t.plays[0].resolve(); await tick();
  assert.equal(t.audio.currentTime, 0.5 * (195 - 25));
  assert.equal(t.gain.value, VOLUME);
});

test('switching the music off and on again within the fade-out brings it back (it used to stay silent for good)', async () => {
  const t = setup();
  t.control.setWanted(true); t.plays[0].resolve(); await tick();
  t.control.setWanted(false);
  assert.equal(t.ramps.at(-1), 0);                                   // fading out
  assert.equal([...t.timers.values()][0].ms, FADE_OUT_SECONDS * 1000 + 100);
  t.control.setWanted(true);                                         // 300 ms later: on again
  assert.equal(t.ramps.at(-1), VOLUME);                              // faded back in from where it was, not left at 0
  assert.equal(t.timers.size, 0);                                    // the pending pause was cancelled
  t.fire();
  assert.equal(t.audio.paused, false);
  assert.equal(t.plays.length, 1);                                   // no second play(): the track just keeps running
});

test('leaving a music page and coming back inside 700 ms is the same: the sound stays', async () => {
  const t = setup();
  t.control.setWanted(true); t.plays[0].resolve(); await tick();
  t.control.setWanted(false); t.control.setWanted(true); t.control.setWanted(false); t.control.setWanted(true);
  t.fire();
  assert.equal(t.audio.paused, false);
  assert.equal(t.ramps.at(-1), VOLUME);
});

test('a pause that fires after the music was wanted again does nothing; one that fires while it is still off pauses', async () => {
  const t = setup();
  t.control.setWanted(true); t.plays[0].resolve(); await tick();
  t.control.setWanted(false);
  t.fire();
  assert.equal(t.audio.paused, true);
});

test('a play() that is still pending when the music is switched off never starts it afterwards', async () => {
  const t = setup();
  t.control.setWanted(true);                    // play() pending (a slow load, a browser waiting for a tap)
  t.control.setWanted(false);
  t.plays[0].resolve(); await tick();           // it resolves late
  assert.equal(t.audio.paused, true);           // stopped again
  assert.ok(!t.ramps.includes(VOLUME));         // and never faded in
});

test('off and on again within 700 ms while the first play() is still pending: the old play() resolving late must not pause the music', async () => {
  const t = setup();
  t.control.setWanted(true);                    // play() sets paused = false at once, its promise stays pending
  t.control.setWanted(false);
  t.control.setWanted(true);                    // inside the fade-out time
  t.fire();                                     // the pause timer of the "off" is gone
  t.plays[0].resolve(); await tick();           // the old promise resolves
  assert.equal(t.audio.paused, false);          // measured before the fix: true although the music was wanted
  assert.equal(t.gain.value, VOLUME);
  assert.equal(t.ramps.at(-1), VOLUME);
  assert.equal(t.audio.currentTime, 0.5 * (195 - 25));   // and the random start position was still applied, once
  assert.equal(t.plays.length, 1);
});

test('an old pending play() that resolves after the music was really switched off pauses it, and never fades in', async () => {
  const t = setup();
  t.control.setWanted(true);
  t.control.setWanted(false);
  t.plays[0].resolve(); await tick();
  assert.equal(t.audio.paused, true);
  assert.ok(!t.ramps.includes(VOLUME));
});

test('a start after a complete stop is not disturbed by the play() of the start before it', async () => {
  const t = setup();
  t.control.setWanted(true);                    // play #1 pending
  t.control.setWanted(false);
  t.fire();                                     // paused after the fade-out
  t.control.setWanted(true);                    // play #2
  t.plays[0].resolve(); await tick();           // #1 resolves late: music is wanted, so it must not pause it
  assert.equal(t.audio.paused, false);
  t.plays[1].resolve(); await tick();
  assert.equal(t.audio.paused, false);
  assert.equal(t.ramps.at(-1), VOLUME);
});

test('a page that is hidden when it mounts does not start the music; the first time it is shown, it does', async () => {
  const t = setup();
  t.control.visibility(true);
  t.control.setWanted(true);
  assert.equal(t.plays.length, 0);
  t.control.gesture();
  assert.equal(t.plays.length, 0);
  t.control.visibility(false);
  assert.equal(t.plays.length, 1);
});

test('going to the background pauses; the pending play is cancelled; coming back starts again', async () => {
  const t = setup();
  t.control.setWanted(true);                    // pending
  t.control.visibility(true);
  t.plays[0].resolve(); await tick();
  assert.equal(t.audio.paused, true);
  assert.ok(!t.ramps.includes(VOLUME));
  t.control.visibility(false);
  assert.equal(t.audio.paused, false);
  assert.equal(t.plays.length, 2);
  t.plays[1].resolve(); await tick();
  assert.equal(t.ramps.at(-1), VOLUME);
});

test('after the system stopped the audio (iOS interruption) the next gesture plays it again', async () => {
  const t = setup();
  t.control.setWanted(true); t.plays[0].resolve(); await tick();
  t.audio.paused = true;                        // a call, the lock screen
  t.control.gesture();
  assert.equal(t.plays.length, 2);
  t.plays[1].resolve(); await tick();
  assert.equal(t.ramps.at(-1), VOLUME);
});

test('an interrupted context under a playing element is resumed by the next gesture, without a second play()', async () => {
  const t = setup();
  t.control.setWanted(true); t.plays[0].resolve(); await tick();
  t.context.state = 'interrupted';
  const before = t.log.resume;
  t.control.gesture();
  assert.equal(t.log.resume, before + 1);
  assert.equal(t.plays.length, 1);
});

test('repeated taps do not restart the fade', async () => {
  const t = setup();
  t.control.setWanted(true); t.plays[0].resolve(); await tick();
  const ramps = t.ramps.length;
  for (let i = 0; i < 5; i++) t.control.gesture();
  assert.equal(t.ramps.length, ramps);
});

test('a refused play(), a refused resume() and a context that throws never break anything', async () => {
  const t = setup();
  t.context.resume = () => Promise.reject(new Error('interrupted'));
  t.control.setWanted(true);
  t.plays[0].reject(new Error('NotAllowedError')); await tick();
  assert.doesNotThrow(() => t.control.gesture());
  t.plays[1].resolve(); await tick();
  assert.equal(t.ramps.at(-1), VOLUME);
  t.context.resume = () => { throw new Error('closed'); };
  assert.doesNotThrow(() => t.control.gesture());
  const broken = setup();
  broken.env.createGraph = () => { throw new Error('no audio'); };
  const control = createMusicController(broken.env);
  assert.doesNotThrow(() => { control.setWanted(true); control.gesture(); control.setWanted(false); });
});

test('dispose silences a pending start and closes the context', async () => {
  const t = setup();
  t.control.setWanted(true);
  t.control.dispose();
  t.plays[0].resolve(); await tick();
  assert.equal(t.audio.paused, true);
  assert.equal(t.log.closed, 1);
  t.control.gesture();                          // nothing after dispose
  assert.equal(t.plays.length, 1);
});

// ── The music setting with blocked storage ────────────────────────────────────

function withStorage(storage: { getItem: () => string | null; setItem: () => void }) {
  const listeners: Record<string, (e?: unknown) => void> = {};
  const set = (key: string, value: unknown) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  set('localStorage', storage);
  set('window', { addEventListener: (n: string, h: (e?: unknown) => void) => { listeners[n] = h; }, removeEventListener: () => {}, dispatchEvent: (e: { type: string }) => { listeners[e.type]?.(); return true; } });
  set('Event', class { constructor(public type: string) {} });
  return listeners;
}

test('the music setting: reading blocked storage does not throw, and a setting that cannot be saved still works in this page', async () => {
  const seen: boolean[] = [];
  const listeners = withStorage({ getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('QuotaExceededError'); } });
  assert.doesNotThrow(() => readMusicMuted());
  assert.equal(readMusicMuted(), false);
  const stop = subscribeMusicMuted(() => seen.push(readMusicMuted()));
  assert.doesNotThrow(() => writeMusicMuted(true));
  assert.equal(readMusicMuted(), true);        // held in memory
  assert.deepEqual(seen, [true]);
  writeMusicMuted(false);
  assert.equal(readMusicMuted(), false);
  assert.deepEqual(seen, [true, false]);
  assert.ok(listeners['storage']);
  stop();
});

test('the music setting is stored when storage works, and another tab\'s change is read again', () => {
  const store = new Map<string, string>();
  const listeners = withStorage({ getItem: () => store.get('musicMuted') ?? null, setItem: ((k: string, v: string) => { store.set(k, v); }) as () => void });
  writeMusicMuted(true);
  assert.equal(store.get('musicMuted'), '1');
  store.set('musicMuted', '0');
  const stop = subscribeMusicMuted(() => {});
  listeners['storage']?.({ key: 'musicMuted' } as unknown);
  assert.equal(readMusicMuted(), false);
  stop();
});
