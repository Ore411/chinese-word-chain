// Lightweight sound effects. Plays short local audio clips on game events.
// Designed to never throw: missing files, autoplay blocks, or SSR are all
// swallowed silently so gameplay is never interrupted.

export type SoundName = 'correct' | 'wrong';

// Several variants per sound: one is picked at random so it never gets monotonous.
// The "correct" sounds are half-second guzheng plucks cut from the menu music.
const SOUND_FILES: Record<SoundName, string[]> = {
  correct: ['/sounds/correct-1.wav', '/sounds/correct-2.wav', '/sounds/correct-3.wav'],
  wrong: ['/sounds/wrong.wav'],
};

// Cache one Audio element per sound so we don't refetch on every play.
const cache: Record<string, HTMLAudioElement> = {};

let muted = false;

/** Globally enable/disable sound effects (e.g. for a settings toggle). */
export function setMuted(value: boolean): void {
  muted = value;
}

export function isMuted(): boolean {
  return muted;
}

/**
 * Play a short sound effect. Safe to call anywhere — never throws and
 * silently no-ops when audio is unavailable or blocked by the browser.
 */
export function playSound(name: SoundName): void {
  if (muted) return;
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;

  if (name === 'correct') {
    strikeCorrect().catch(() => playWithAudioElement(name));
    return;
  }
  if (name === 'wrong') {
    strikeWrong().catch(() => playWithAudioElement(name));
    return;
  }
  playWithAudioElement(name);
}

function playWithAudioElement(name: SoundName): void {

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
    const p = audio.play();
    // play() returns a promise in modern browsers; swallow rejections
    // (e.g. autoplay policy blocks before first user interaction).
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {
    // Ignore — audio is non-essential.
  }
}

// ── Mahjong tile click (synthesised, no file) ─────────────────────────────────

let clickContext: AudioContext | null = null;

/** A soft wooden "tile on table" click for the menu. Respects the sound-effects setting. */
export function playTileClick(): void {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem('soundMuted') === '1') return;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    clickContext ??= new Ctx();
    const ctx = clickContext;
    void ctx.resume();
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
    noise.start(now);

    // a short low knock underneath
    const knock = ctx.createOscillator();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(240, now);
    knock.frequency.exponentialRampToValueAtTime(90, now + 0.07);
    const knockGain = ctx.createGain();
    knockGain.gain.setValueAtTime(0.18, now);
    knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    knock.connect(knockGain).connect(ctx.destination);
    knock.start(now);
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

function bellAudioContext(): AudioContext {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  bellContext ??= new Ctx();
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
  if (localStorage.getItem('soundMuted') === '1') return;
  try {
    const ctx = bellAudioContext();
    void ctx.resume();
    prepareGameStart();
    const { buffer, offset } = await bellReady!;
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
    bellSource = source;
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
    void ctx.resume();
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

async function strikeCorrect(): Promise<void> {
  if (localStorage.getItem('soundMuted') === '1') return;
  const ctx = bellAudioContext();
  void ctx.resume();
  prepareCorrectSound();
  const { buffer, offset } = await correctReady!;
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
  correctSource = source;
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

async function strikeWrong(): Promise<void> {
  if (localStorage.getItem('soundMuted') === '1') return;
  const ctx = bellAudioContext();
  void ctx.resume();
  prepareWrongSound();
  const { buffer, offset, length } = await wrongReady!;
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
  wrongSource = source;
}
