// Lightweight sound effects. Plays short local audio clips on game events.
// Designed to never throw: missing files, autoplay blocks, or SSR are all
// swallowed silently so gameplay is never interrupted.

import { useSyncExternalStore } from 'react';

export type SoundName = 'correct' | 'wrong';

// Several variants per sound: one is picked at random so it never gets monotonous.
// The "correct" sounds are half-second guzheng plucks cut from the menu music.
const SOUND_FILES: Record<SoundName, string[]> = {
  correct: ['/sounds/correct-1.wav', '/sounds/correct-2.wav', '/sounds/correct-3.wav'],
  wrong: ['/sounds/wrong.wav'],
};

// Cache one Audio element per sound so we don't refetch on every play.
const cache: Record<string, HTMLAudioElement> = {};
const playIds = new WeakMap<HTMLAudioElement, number>();

// ── Sound effects on/off: one switch for the settings, the table and every effect ─────────────────────────
// The setting lives in localStorage ('soundMuted'), so the settings sheet and the table always show the same state. Muting stops what is playing at once,
// and every sound that was still loading or waiting for the audio system is dropped: nothing is heard after it is switched on again.

const MUTE_KEY = 'soundMuted';
/** A sound that is later than this when the audio system is finally ready is dropped, not played late (after a background phase, a phone call, a slow load) */
export const MAX_LATE_MS = 2000;

let memoryMuted: boolean | null = null;   // the setting as set in this page: it holds even if storage refuses to save it (null: read the storage)
let epoch = 0;                        // changes whenever pending sounds must be forgotten (mute, unmute, page hidden)
const muteListeners = new Set<() => void>();

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Whether the sound effects are switched off */
export function isMuted(): boolean {
  if (memoryMuted !== null) return memoryMuted;
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

/** Switch the sound effects on or off (the settings sheet and the table both call this). Muting silences everything that is playing or about to play. */
export function setMuted(value: boolean): void {
  if (value === isMuted()) return;
  memoryMuted = value;
  try { localStorage.setItem(MUTE_KEY, value ? '1' : '0'); } catch { /* the setting just lasts for this visit */ }
  epoch++;
  if (value) stopAllEffects();
  muteListeners.forEach(notify => notify());
}

/** For useSyncExternalStore: tells when the setting changed here or in another tab */
export function subscribeMuted(notify: () => void): () => void {
  muteListeners.add(notify);
  const onStorage = (e: StorageEvent) => { if (e.key === MUTE_KEY || e.key === null) { memoryMuted = null; epoch++; if (isMuted()) stopAllEffects(); notify(); } };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    muteListeners.delete(notify);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

/** The effects setting as a hook, for the settings sheet and the table */
export function useEffectsMuted(): boolean {
  return useSyncExternalStore(subscribeMuted, isMuted, () => false);
}

/** A sound asked for at `startedAt` may still be played: nothing was muted or interrupted since, and it is not too late */
function fresh(startedAt: number, ticket: number): boolean {
  return ticket === epoch && !isMuted() && !pageHidden() && now() - startedAt <= MAX_LATE_MS;
}
/** A hidden page plays nothing, also not what arrives while it is hidden (an online event) */
const pageHidden = () => typeof document !== 'undefined' && document.hidden === true;

/** Resume an audio context without ever throwing or leaving a rejected promise behind */
function resumeQuietly(ctx: AudioContext | null): Promise<void> {
  if (!ctx || (ctx.state as string) === 'closed') return Promise.resolve();
  try { return Promise.resolve(ctx.resume()).catch(() => {}); } catch { return Promise.resolve(); }
}

/**
 * An audio context that is really running, or null. After a tap it resumes; in the background, after an interruption (a call, the lock screen)
 * or without a tap it may not: then nothing is scheduled on it, because a sound started on a suspended context would be heard much later, when it wakes up.
 */
async function runningContext(startedAt: number, ticket: number, waking: Promise<void>): Promise<AudioContext | null> {
  const ctx = bellAudioContext();
  await waking;
  if (ctx.state !== 'running') await resumeQuietly(ctx);
  if (ctx.state !== 'running' || !fresh(startedAt, ticket)) return null;
  return ctx;
}

/** Starts resuming the shared context right now, before any await: inside the first tap or key press, also when the context was only created in that handler */
function wakeNow(): Promise<void> {
  const ctx = bellAudioContext();
  return ctx.state === 'running' ? Promise.resolve() : resumeQuietly(ctx);
}

const liveSources = new Set<AudioScheduledSourceNode>();
function track<T extends AudioScheduledSourceNode>(source: T): T {
  liveSources.add(source);
  source.addEventListener?.('ended', () => liveSources.delete(source));
  return source;
}

/** Stops every sound effect that is playing: buffers, oscillators and the plain audio elements of the fallback */
function stopAllEffects(): void {
  for (const source of liveSources) { try { source.stop(); } catch { /* already finished */ } }
  liveSources.clear();
  for (const audio of Object.values(cache)) { try { audio.pause(); audio.currentTime = 0; } catch { /* nothing to stop */ } }
}

let recoveryInstalled = false;
/**
 * Once per page: any tap, click or key press wakes a context that was suspended or interrupted (iOS), and a page that goes to the background
 * forgets the sounds that were waiting, so nothing is heard late when it comes back.
 */
function installRecovery(): void {
  if (recoveryInstalled || typeof window === 'undefined') return;
  recoveryInstalled = true;
  const wake = () => { void resumeQuietly(bellContext); void resumeQuietly(clickContext); };
  for (const name of ['pointerdown', 'touchend', 'click', 'keydown'] as const) window.addEventListener(name, wake, { capture: true, passive: true });
  const interrupt = () => { epoch++; stopAllEffects(); };
  window.addEventListener('pagehide', interrupt);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); else wake(); });
}

/**
 * Play a short sound effect. Safe to call anywhere — never throws and
 * silently no-ops when audio is unavailable or blocked by the browser.
 */
export function playSound(name: SoundName): void {
  if (isMuted() || pageHidden()) return;
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  const startedAt = now();
  const ticket = epoch;

  if (name === 'correct') {
    strikeCorrect(startedAt, ticket).catch(() => playWithAudioElement(name, startedAt, ticket));
    return;
  }
  if (name === 'wrong') {
    strikeWrong(startedAt, ticket).catch(() => playWithAudioElement(name, startedAt, ticket));
    return;
  }
  playWithAudioElement(name, startedAt, ticket);
}

function playWithAudioElement(name: SoundName, startedAt: number, ticket: number): void {
  if (!fresh(startedAt, ticket)) return;   // muted, interrupted or too late while the first way was tried
  try {
    const files = SOUND_FILES[name];
    const file = files[Math.floor(Math.random() * files.length)];
    let audio = cache[file];
    if (!audio) {
      audio = new Audio(file);
      audio.preload = 'auto';
      audio.volume = 0.4;
      cache[file] = audio;
    }
    // Rewind so rapid repeats still play from the start.
    audio.currentTime = 0;
    const playId = (playIds.get(audio) ?? 0) + 1;
    playIds.set(audio, playId);
    const p = audio.play();
    // play() returns a promise in modern browsers; swallow rejections
    // (e.g. autoplay policy blocks before first user interaction). If it only starts after the sound was muted or interrupted, it is stopped again.
    if (p && typeof p.then === 'function') {
      // (only the latest play of this element may stop it: an older one that resolves late must not cut a newer playback short)
      p.then(() => { if (playIds.get(audio) === playId && (ticket !== epoch || isMuted() || pageHidden())) { audio.pause(); audio.currentTime = 0; } }, () => {});
    }
  } catch {
    // Ignore — audio is non-essential.
  }
}

// ── Mahjong tile click (synthesised, no file) ─────────────────────────────────

let clickContext: AudioContext | null = null;

/** A soft wooden "tile on table" click for the menu. Respects the sound-effects setting. */
export function playTileClick(): void {
  if (typeof window === 'undefined') return;
  if (isMuted() || pageHidden()) return;
  installRecovery();
  const startedAt = now();
  const ticket = epoch;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!clickContext) { clickContext = new Ctx(); watchState(clickContext); }
    const ctx = clickContext;
    // inside the tap the context is usually running at once; if it is not, the click is played only if it wakes up in time
    if (ctx.state === 'running') { strikeClick(ctx); return; }
    void resumeQuietly(ctx).then(() => { if (ctx.state === 'running' && fresh(startedAt, ticket)) strikeClick(ctx); });
  } catch {
    // audio is non-essential
  }
}

function strikeClick(ctx: AudioContext): void {
  try {
    const now = ctx.currentTime;

    // short burst of filtered noise: the click
    const length = Math.floor(ctx.sampleRate * 0.05);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1900;
    band.Q.value = 1.1;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.28;
    noise.connect(band).connect(noiseGain).connect(ctx.destination);
    track(noise).start(now);

    // a short low knock underneath
    const knock = ctx.createOscillator();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(240, now);
    knock.frequency.exponentialRampToValueAtTime(90, now + 0.07);
    const knockGain = ctx.createGain();
    knockGain.gain.setValueAtTime(0.18, now);
    knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    knock.connect(knockGain).connect(ctx.destination);
    track(knock).start(now);
    knock.stop(now + 0.1);
  } catch {
    // audio is non-essential
  }
}

// ── Game start: bianzhong bell ───────────────────────────────────────────────

const BELL_FILE = '/sounds/game-start.mp3';
const BELL_GAIN = 0.7;
const BELL_FADE_START = 3; // seconds after the strike
const BELL_FADE_LENGTH = 2; // then fades out smoothly over this long

let bellContext: AudioContext | null = null;
let bellReady: Promise<{ buffer: AudioBuffer; offset: number }> | null = null;
let bellSource: AudioBufferSourceNode | null = null;
let bellPlayedFromMenu = false;

/** A context that is no longer running (iOS: interrupted by a call or the lock screen) takes its sounds with it: they are stopped and the waiting ones forgotten */
function watchState(ctx: AudioContext): void {
  ctx.addEventListener?.('statechange', () => { if (ctx.state !== 'running') { epoch++; stopAllEffects(); } });
}

function bellAudioContext(): AudioContext {
  if (!bellContext) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    bellContext = new Ctx();
    watchState(bellContext);
  }
  installRecovery();
  return bellContext;
}

/** Loads the bell ahead of time and finds where the strike really begins (the file opens with silence). */
export function prepareGameStart(): void {
  if (typeof window === 'undefined' || bellReady) return;
  prepareCorrectSound();
  prepareWrongSound();
  bellReady = (async () => {
    const ctx = bellAudioContext();
    const buffer = await ctx.decodeAudioData(await (await fetch(BELL_FILE)).arrayBuffer());
    const data = buffer.getChannelData(0);
    let first = 0;
    while (first < data.length && Math.abs(data[first]) < 0.01) first++;
    return { buffer, offset: Math.max(0, first / buffer.sampleRate - 0.01) };
  })();
  bellReady.catch(() => { bellReady = null; });
}

async function strikeBell(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (isMuted() || pageHidden()) return;
  const startedAt = now();
  const ticket = epoch;
  try {
    const waking = wakeNow();
    prepareGameStart();
    const loaded = await bellReady!;
    const ctx = await runningContext(startedAt, ticket, waking);   // after the load: muted, interrupted or too late means no bell
    if (!ctx) return;
    const { buffer, offset } = loaded;
    try { bellSource?.stop(); } catch { /* already finished */ }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(BELL_GAIN, now);
    gain.gain.setValueAtTime(BELL_GAIN, now + BELL_FADE_START);
    gain.gain.linearRampToValueAtTime(0, now + BELL_FADE_START + BELL_FADE_LENGTH);
    source.connect(gain).connect(ctx.destination);
    source.start(0, offset);
    source.stop(now + BELL_FADE_START + BELL_FADE_LENGTH + 0.1);
    bellSource = track(source);
  } catch {
    // audio is non-essential
  }
}

/** Called on the tap on a start button in the menu, so the bell rings at that very moment. */
export function playGameStart(): void {
  bellPlayedFromMenu = true;
  void strikeBell();
}

/** Called when a game actually begins: rings only if the menu tap did not already do it (Play Again). */
export function playGameStartIfNew(): void {
  if (bellPlayedFromMenu) { bellPlayedFromMenu = false; return; }
  void strikeBell();
}

/** Ring the bell for a game that just began (used for online games, where every player hears it). */
export function ringGameStart(): void {
  void strikeBell();
}

/**
 * Call inside a tap or click. iPhone Safari only lets a page play sound later (for example when the
 * server starts an online game) once audio has been switched on by a tap.
 */
export function unlockGameAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    const ctx = bellAudioContext();
    void resumeQuietly(ctx);
    const silent = ctx.createBufferSource();
    silent.buffer = ctx.createBuffer(1, 1, 22050);
    silent.connect(ctx.destination);
    silent.start(0);
    prepareGameStart();
    prepareCorrectSound();
    prepareWrongSound();
  } catch {
    // audio is non-essential
  }
}

// ── Correct word: ascending guzheng chord ─────────────────────────────────────

const CORRECT_FILE = '/sounds/correct-chord.mp3';
const CORRECT_GAIN = 0.75;
const CORRECT_FADE_START = 1.0; // seconds after the chord begins
const CORRECT_FADE_LENGTH = 1.0;

let correctReady: Promise<{ buffer: AudioBuffer; offset: number }> | null = null;
let correctSource: AudioBufferSourceNode | null = null;

/** Loads the chord ahead of time and finds where it really begins (the file opens with silence). */
export function prepareCorrectSound(): void {
  if (typeof window === 'undefined' || correctReady) return;
  correctReady = (async () => {
    const ctx = bellAudioContext();
    const buffer = await ctx.decodeAudioData(await (await fetch(CORRECT_FILE)).arrayBuffer());
    const data = buffer.getChannelData(0);
    let first = 0;
    while (first < data.length && Math.abs(data[first]) < 0.01) first++;
    return { buffer, offset: Math.max(0, first / buffer.sampleRate - 0.01) };
  })();
  correctReady.catch(() => { correctReady = null; });
}

async function strikeCorrect(startedAt: number, ticket: number): Promise<void> {
  if (isMuted() || pageHidden()) return;
  const waking = wakeNow();
  prepareCorrectSound();
  const { buffer, offset } = await correctReady!;
  const ctx = await runningContext(startedAt, ticket, waking);   // after the load: muted, interrupted or too late means no sound
  if (!ctx) return;
  try { correctSource?.stop(); } catch { /* already finished */ }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(CORRECT_GAIN, now);
  gain.gain.setValueAtTime(CORRECT_GAIN, now + CORRECT_FADE_START);
  gain.gain.linearRampToValueAtTime(0, now + CORRECT_FADE_START + CORRECT_FADE_LENGTH);
  source.connect(gain).connect(ctx.destination);
  source.start(0, offset);
  source.stop(now + CORRECT_FADE_START + CORRECT_FADE_LENGTH + 0.1);
  correctSource = track(source);
}

// ── Wrong word: xiaoluo gong ──────────────────────────────────────────────────
// "xiaoluo_65" by ajaysm, Freesound, CC BY 4.0 (https://freesound.org/s/222361/), trimmed.

const WRONG_FILE = '/sounds/wrong-gong.wav';
const WRONG_GAIN = 0.7;

let wrongReady: Promise<{ buffer: AudioBuffer; offset: number; length: number }> | null = null;
let wrongSource: AudioBufferSourceNode | null = null;

/** Loads the gong ahead of time and finds where the sound really begins and ends. */
export function prepareWrongSound(): void {
  if (typeof window === 'undefined' || wrongReady) return;
  wrongReady = (async () => {
    const ctx = bellAudioContext();
    const buffer = await ctx.decodeAudioData(await (await fetch(WRONG_FILE)).arrayBuffer());
    const data = buffer.getChannelData(0);
    let first = 0;
    while (first < data.length && Math.abs(data[first]) < 0.01) first++;
    let last = data.length - 1;
    while (last > first && Math.abs(data[last]) < 0.004) last--;
    const offset = Math.max(0, first / buffer.sampleRate - 0.005);
    return { buffer, offset, length: Math.max(0.2, last / buffer.sampleRate - offset + 0.03) };
  })();
  wrongReady.catch(() => { wrongReady = null; });
}

async function strikeWrong(startedAt: number, ticket: number): Promise<void> {
  if (isMuted() || pageHidden()) return;
  const waking = wakeNow();
  prepareWrongSound();
  const { buffer, offset, length } = await wrongReady!;
  const ctx = await runningContext(startedAt, ticket, waking);   // after the load: muted, interrupted or too late means no sound
  if (!ctx) return;
  try { wrongSource?.stop(); } catch { /* already finished */ }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  const fade = Math.min(0.25, length / 2);
  gain.gain.setValueAtTime(WRONG_GAIN, now);
  gain.gain.setValueAtTime(WRONG_GAIN, now + length - fade);
  gain.gain.linearRampToValueAtTime(0, now + length);
  source.connect(gain).connect(ctx.destination);
  source.start(0, offset, length);
  wrongSource = track(source);
}
