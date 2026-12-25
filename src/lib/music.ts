// The menu music as a small state machine with no React and no globals of its own, so its behaviour can be tested with mocks.
// `MusicPlayer` (components/MenuMusic.tsx) gives it the real audio element, audio context and timers.
//
// What it guarantees:
//  - switching the music off and on again (or leaving and re-entering a music page) within the fade-out time brings the sound back: a half-faded track is faded in again
//  - a play() that is still pending when the music is switched off, a page is left or the app goes to the background never starts the music afterwards
//  - after the system stopped the audio (iOS: interrupted, a phone call, the lock screen) the next tap, key press or return to the page starts it again
//  - every failure of resume() or play() is swallowed: the game never waits for the music

export const VOLUME = 0.3;
export const FADE_IN_SECONDS = 5;
export const FADE_OUT_SECONDS = 0.6;
export const TRACK_SECONDS = 195;   // length of the menu track, used until the browser knows it
export const TAIL_SECONDS = 25;     // never start in the last seconds

export interface MusicAudio {
  paused: boolean;
  readyState: number;
  duration: number;
  currentTime: number;
  play(): Promise<void> | void;
  pause(): void;
}
export interface MusicContext {
  state: string;
  currentTime: number;
  resume(): Promise<void> | void;
  close(): Promise<void> | void;
}
export interface MusicGain {
  value: number;
  cancelScheduledValues(at: number): void;
  setValueAtTime(value: number, at: number): void;
  linearRampToValueAtTime(value: number, at: number): void;
}
export interface MusicEnv {
  audio: MusicAudio;
  /** Builds the audio graph (element → gain → speakers) when the music first starts */
  createGraph(): { context: MusicContext; gain: MusicGain };
  setTimer(run: () => void, ms: number): number;
  clearTimer(id: number): void;
  random(): number;
}

export function createMusicController(env: MusicEnv) {
  const { audio } = env;
  let context: MusicContext | null = null;
  let gain: MusicGain | null = null;
  let wanted = false;
  let hidden = false;
  let disposed = false;
  let seeked = false;
  let pending = 0;                     // play() calls that have not resolved yet
  let pauseTimer: number | null = null;
  let target = 0;                      // the volume the fade is heading for

  const clearPauseTimer = () => { if (pauseTimer !== null) { env.clearTimer(pauseTimer); pauseTimer = null; } };

  const seekRandomly = () => {
    if (seeked || audio.readyState < 1) return;
    const length = Number.isFinite(audio.duration) && audio.duration > 60 ? audio.duration : TRACK_SECONDS;
    audio.currentTime = env.random() * (length - TAIL_SECONDS);
    seeked = true;
  };

  const fadeTo = (to: number, seconds: number) => {
    if (!context || !gain) return;
    target = to;
    const now = context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(to, now + seconds);
  };

  const resume = () => {
    if (!context) return;
    try { void Promise.resolve(context.resume()).catch(() => {}); } catch { /* the context is gone */ }
  };

  /** Make the music play if it is wanted: start it, or bring a track that is still running (fading out, silent after an interruption) back to volume */
  const run = () => {
    if (!wanted || hidden || disposed) return;
    clearPauseTimer();
    try {
      if (!context) ({ context, gain } = env.createGraph());
      resume();
      if (!audio.paused) {
        if (pending) return;   // a play() is still on its way: it fades in when it resolves
        if (target !== VOLUME) fadeTo(VOLUME, FADE_IN_SECONDS);   // from the current volume, not from silence
        return;
      }
      fadeTo(0, 0);   // a new start always begins silent, whatever was left of an earlier fade
      pending++;
      const played = audio.play();
      void Promise.resolve(played).then(() => {
        pending--;
        // Whatever play() this is: the track is playing now. If the music is not wanted any more (switched off, left, hidden) it is stopped,
        // and if it is wanted it goes on, also when the music was switched off and on again in between (that is the same, current wish).
        if (!wanted || hidden || disposed) { if (!pending) audio.pause(); return; }
        seekRandomly();   // inaudible: the volume is still zero
        fadeTo(VOLUME, FADE_IN_SECONDS);
      }, () => { pending--; /* the browser wants a tap first; the next tap tries again */ });
    } catch { /* audio is not available: stay silent */ }
  };

  return {
    /** Music wanted (on a music page and not muted) or not */
    setWanted(on: boolean) {
      if (on === wanted) { if (on) run(); return; }
      wanted = on;
      if (on) { run(); return; }
      fadeTo(0, FADE_OUT_SECONDS);
      clearPauseTimer();
      pauseTimer = env.setTimer(() => { pauseTimer = null; if (!wanted) audio.pause(); }, FADE_OUT_SECONDS * 1000 + 100);
    },
    /** A tap, click or key press: the moment a browser lets music start or resume */
    gesture() { run(); },
    /** The page went to the background or came back */
    visibility(isHidden: boolean) {
      hidden = isHidden;
      if (isHidden) { clearPauseTimer(); audio.pause(); } else run();
    },
    /** The audio element's metadata is known */
    metadata() { seekRandomly(); },
    dispose() {
      disposed = true;
      clearPauseTimer();
      audio.pause();
      try { void Promise.resolve(context?.close()).catch(() => {}); } catch { /* already closed */ }
    },
  };
}

// ── The music on/off setting ──────────────────────────────────────────────────────────────────────────────
// Kept in localStorage ('musicMuted'). Storage can be blocked (private mode, a policy): reading must not throw (it runs while rendering) and a setting that
// cannot be saved still works for this visit, held in memory.

export const MUSIC_KEY = 'musicMuted';
export const MUSIC_CHANGE_EVENT = 'music-muted-change';

let memoryMuted: boolean | null = null;

export function readMusicMuted(): boolean {
  if (memoryMuted !== null) return memoryMuted;
  try { return localStorage.getItem(MUSIC_KEY) === '1'; } catch { return false; }
}

export function writeMusicMuted(value: boolean): void {
  memoryMuted = value;
  try { localStorage.setItem(MUSIC_KEY, value ? '1' : '0'); } catch { /* the setting lasts for this visit */ }
  try { window.dispatchEvent(new Event(MUSIC_CHANGE_EVENT)); } catch { /* nobody is listening */ }
}

/** For useSyncExternalStore: a change in this page, or in another tab (then the storage is read again) */
export function subscribeMusicMuted(notify: () => void): () => void {
  const onStorage = (e: StorageEvent) => { if (e.key === MUSIC_KEY || e.key === null) { memoryMuted = null; notify(); } };
  window.addEventListener('storage', onStorage);
  window.addEventListener(MUSIC_CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(MUSIC_CHANGE_EVENT, notify);
  };
}
