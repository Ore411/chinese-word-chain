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

// ── Game start: a rising guzheng run ──────────────────────────────────────────

let startContext: AudioContext | null = null;
let startPluck: AudioBuffer | null = null;

// pentatonic steps above the recorded pluck (about G4): D4 G4 A4 D5 E5 G5
const RUN_RATES = [0.75, 1, 1.122, 1.5, 1.682, 2];
const RUN_TIMES = [0, 0.07, 0.14, 0.215, 0.295, 0.385];

/** An energising rising run of guzheng plucks, played when a training game starts. */
export async function playGameStart(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem('soundMuted') === '1') return;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    startContext ??= new Ctx();
    const ctx = startContext;
    void ctx.resume();
    startPluck ??= await ctx.decodeAudioData(await (await fetch('/sounds/correct-1.wav')).arrayBuffer());
    const buffer = startPluck;

    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);
    const now = ctx.currentTime + 0.02;
    RUN_RATES.forEach((rate, i) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      const last = i === RUN_RATES.length - 1;
      gain.gain.value = last ? 1 : 0.45 + i * 0.1; // each note a little stronger
      source.connect(gain).connect(master);
      source.start(now + RUN_TIMES[i]);
    });
  } catch {
    // audio is non-essential
  }
}
