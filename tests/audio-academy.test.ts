import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createMusicController, TRACK_VOLUME, type MusicEnv } from '../src/lib/music';

// AUDIO-08: the menu music goes on in How to Play, the Academy, its film, the welcome and the two practice tables.

const read = (p: string) => readFileSync(p, 'utf-8');
const tick = () => new Promise(r => setTimeout(r, 0));

async function playing() {
  let plays = 0, pauses = 0, refuse = false; const ramps: number[] = []; const timers = new Map<number, () => void>(); let id = 0;
  const audio = {
    paused: true, readyState: 4, duration: 195, currentTime: 0,
    play() { plays++; if (refuse) return Promise.reject(new Error('NotAllowed')); audio.paused = false; return Promise.resolve(); },
    pause() { if (!audio.paused) pauses++; audio.paused = true; },
  };
  const context = { state: 'running', currentTime: 10, resume() {}, close() {} };
  const gain = { value: 0, cancelScheduledValues() {}, setValueAtTime(v: number) { gain.value = v; }, linearRampToValueAtTime(v: number) { ramps.push(v); gain.value = v; } };
  const env: MusicEnv = { audio, createGraph: () => ({ context, gain }), selectTrack() {}, setTimer: run => { timers.set(++id, run); return id; }, clearTimer: t => { timers.delete(t); }, random: () => 0.5 };
  const control = createMusicController(env);
  control.setMusic('menu'); await tick();
  audio.currentTime = 42;
  return { control, audio, context, gain, ramps, plays: () => plays, pauses: () => pauses, refuse: (v: boolean) => { refuse = v; }, fire: () => { for (const [t, run] of [...timers]) { timers.delete(t); run(); } } };
}

test('the music player no longer knows a quiet room: one list of pages, one player in the root layout', () => {
  assert.equal(existsSync('src/lib/academy/quietRoom.ts'), false);
  const player = read('src/components/MenuMusic.tsx');
  assert.match(player, /const active = MUSIC_PAGES\.includes\(pathname\);/);
  assert.match(player, /'\/academy\/match', '\/academy\/challenge'\];/);
  for (const page of ['match', 'challenge']) assert.ok(existsSync(`src/app/academy/${page}/page.tsx`), page);
  assert.equal(read('src/app/layout.tsx').match(/<MusicPlayer \/>/g)?.length, 1);
  for (const file of readdirSync('src/components/academy').filter(f => f.endsWith('.tsx'))) {
    assert.doesNotMatch(read(`src/components/academy/${file}`), /useQuietRoom|MusicPlayer|setMusicMuted|setGameMusic|useGameMusic/, file);
  }
});

test('moving between pages that want the menu music never pauses, restarts, seeks or fades', async () => {
  const m = await playing();
  const before = [m.plays(), m.ramps.length];
  for (let i = 0; i < 5; i++) { m.control.setMusic('menu'); m.control.gesture(); }
  assert.deepEqual([m.plays(), m.ramps.length, m.pauses(), m.audio.currentTime, m.gain.value], [...before, 0, 42, TRACK_VOLUME.menu]);
});

test('a film that makes the browser pause the music: it carries on from the same place at the same volume, without a new fade', async () => {
  const m = await playing();
  const ramps = m.ramps.length;
  m.audio.paused = true; m.control.pausedByFilm(); await tick();
  assert.deepEqual([m.audio.paused, m.plays(), m.audio.currentTime, m.gain.value, m.ramps.length], [false, 2, 42, TRACK_VOLUME.menu, ramps]);
  // no circle: paused again at once, it waits for a tap
  m.audio.paused = true; m.control.pausedByFilm(); await tick();
  assert.deepEqual([m.audio.paused, m.plays()], [true, 2]);
  m.control.gesture(); await tick();
  assert.equal(m.audio.paused, false);
});

test('it never starts what is not wanted: muted, in the background, during a call, or when the browser refuses', async () => {
  const muted = await playing();
  muted.control.setMusic(null); muted.fire(); muted.control.pausedByFilm(); await tick();
  assert.deepEqual([muted.audio.paused, muted.plays()], [true, 1]);
  const hidden = await playing();
  hidden.control.visibility(true); hidden.control.pausedByFilm();
  assert.equal(hidden.plays(), 1);
  const call = await playing();
  call.audio.paused = true; call.context.state = 'interrupted'; call.control.pausedByFilm();
  assert.equal(call.plays(), 1);
  const refused = await playing();
  refused.audio.paused = true; refused.refuse(true); refused.control.pausedByFilm(); await tick();
  assert.equal(refused.audio.paused, true);
  refused.refuse(false); refused.control.gesture(); await tick();
  assert.equal(refused.audio.paused, false);
  // switched off while it was coming back: it stays off
  const late = await playing();
  late.audio.paused = true; late.control.pausedByFilm(); late.control.setMusic(null); await tick();
  assert.equal(late.audio.paused, true);
});

test('only a running film counts as the cause; a pause from the media keys is respected', () => {
  assert.match(read('src/components/MenuMusic.tsx'), /if \(\[\.\.\.document\.querySelectorAll\('video'\)\]\.some\(film => !film\.paused\)\) control\.pausedByFilm\(\);/);
});
