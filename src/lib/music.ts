// The menu music as a small state machine with no React and no globals of its own, so its behaviour can be tested with mocks.
// `MusicPlayer` (components/MenuMusic.tsx) gives it the real audio element, audio context and timers.
//
// What it guarantees:
//  - switching the music off and on again (or leaving and re-entering a music page) within the fade-out time brings the sound back: a half-faded track is faded in again
//  - a play() that is still pending when the music is switched off, a page is left or the app goes to the background never starts the music afterwards
//  - after the system stopped the audio (iOS: interrupted, a phone call, the lock screen) the next tap, key press or return to the page starts it again
//  - every failure of resume() or play() is swallowed: the game never waits for the music

/** The three game tracks, one per kind of game, played as seamless loops (see GAME_TRACKS) */
export type GameTrackId = 'jade-garden' | 'bamboo-river' | 'teahouse-afternoon';
export type MusicTrack = 'menu' | GameTrackId;
export type GameMusicMode = 'solo' | 'vs-computer' | 'pass-and-play' | 'online';

/**
 * The files have a reserve before and after the loop (the encoder's lead-in and a tail that carries the last notes round): only the region from
 * GAME_LOOP_START for `loopSeconds` is looped, by an AudioBufferSourceNode (loop, loopStart, loopEnd). Looping the whole mp3 would not be seamless.
 */
export const GAME_LOOP_START = 0.5;
export const GAME_TRACKS: Record<GameTrackId, { url: string; loopSeconds: number }> = {
  'jade-garden': { url: '/music/jade-garden.mp3', loopSeconds: 35.2 },          // Solo Practice
  'bamboo-river': { url: '/music/bamboo-river.mp3', loopSeconds: 34.3 },         // Play vs Computer
  'teahouse-afternoon': { url: '/music/teahouse-afternoon.mp3', loopSeconds: 25.6 },   // Pass & Play and online
};
export const gameLoopRegion = (id: GameTrackId) => ({ start: GAME_LOOP_START, end: GAME_LOOP_START + GAME_TRACKS[id].loopSeconds });

/** Which game track plays in which kind of game */
export function gameTrackFor(mode: GameMusicMode): GameTrackId {
  return mode === 'solo' ? 'jade-garden' : mode === 'vs-computer' ? 'bamboo-river' : 'teahouse-afternoon';
}

export const isGameTrack = (track: MusicTrack | null): track is GameTrackId => track !== null && track !== 'menu';

/** How loud each track plays (through the gain node, because iPhone Safari ignores audio.volume) and how long it takes to fade in */
export const GAME_VOLUME = 0.12;
export const TRACK_VOLUME: Record<MusicTrack, number> = { menu: 0.3, 'jade-garden': GAME_VOLUME, 'bamboo-river': GAME_VOLUME, 'teahouse-afternoon': GAME_VOLUME };
export const TRACK_FADE_IN: Record<MusicTrack, number> = { menu: 5, 'jade-garden': 3, 'bamboo-river': 3, 'teahouse-afternoon': 3 };
export const VOLUME = TRACK_VOLUME.menu;
export const FADE_IN_SECONDS = TRACK_FADE_IN.menu;
export const FADE_OUT_SECONDS = 0.6;
/** Changing from one track to another: the old one fades out this long first (never two tracks at once, one gain, one context) */
export const SWITCH_FADE_SECONDS = 0.8;
export const TRACK_SECONDS = 195;   // length of the menu track, used until the browser knows it
export const TAIL_SECONDS = 25;     // never start in the last seconds

/** The track that is wanted: nothing while muted (one switch for all tracks), the game track while a game is playing, the menu track on the menu pages, else nothing */
export function chooseTrack(o: { muted: boolean; gameTrack: GameTrackId | null; menuPage: boolean }): MusicTrack | null {
  if (o.muted) return null;
  if (o.gameTrack) return o.gameTrack;
  return o.menuPage ? 'menu' : null;
}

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
  /** Builds the audio graph (element → gain → speakers) when the music first starts; the game tracks join the same gain */
  createGraph(): { context: MusicContext; gain: MusicGain };
  /** Points the one audio element at the menu track (a new source: nothing of it has been requested before this is called). The element starts out with no source at all. */
  selectTrack?(track: 'menu'): void;
  /** Requests and decodes a game track (only called when it is wanted, after the graph exists). Resolves to an opaque buffer. */
  loadGame?(id: GameTrackId): Promise<unknown>;
  /** Starts the decoded buffer as a loop over `region` (loop = true, loopStart, loopEnd) from `offset` inside it, on the shared gain */
  startGame?(buffer: unknown, region: { start: number; end: number }, offset: number): { stop(): void };
  setTimer(run: () => void, ms: number): number;
  clearTimer(id: number): void;
  random(): number;
}

export function createMusicController(env: MusicEnv) {
  const { audio } = env;
  let context: MusicContext | null = null;
  let gain: MusicGain | null = null;
  let track: MusicTrack | null = null;   // the track that is wanted now (null: no music)
  let loaded: 'menu' | null = null;      // the track the audio element holds (none until the menu music is really wanted: no file is requested before)
  let switching = false;                 // the old track is fading out before the other one starts
  let hidden = false;
  let disposed = false;
  let seeked = false;
  let pending = 0;                     // play() calls of the menu element that have not resolved yet
  let pauseTimer: number | null = null;
  let filmResumedAt = -Infinity;       // when the music last carried on after a film had paused it (context time)
  let target = 0;                      // the volume the fade is heading for
  // the game tracks: one decoded buffer is kept (the last one used, for a re-match), one load at a time, one running source
  let gameBuffer: { id: GameTrackId; buffer: unknown } | null = null;
  let gameLoad: { id: GameTrackId } | null = null;
  let gameSource: { id: GameTrackId; stop(): void } | null = null;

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

  const stopGameSource = () => {
    const source = gameSource;
    gameSource = null;
    try { source?.stop(); } catch { /* already stopped */ }
  };

  /**
   * Point the one audio element at the menu track (only now is its file requested). Returns whether it worked: if not, nothing changed and the
   * music stays silent until the next tap or key press tries again (never a retry from here: that would loop).
   */
  const selectMenu = (): boolean => {
    try { env.selectTrack?.('menu'); } catch { return false; }
    loaded = 'menu';
    seeked = false;
    target = 0;
    fadeTo(0, 0);
    return true;
  };

  /** Something other than the wanted track sounds (or is about to): the element, a game source, or another game track */
  const otherSounds = () => (isGameTrack(track)
    ? !audio.paused || pending > 0 || (gameSource !== null && gameSource.id !== track)
    : gameSource !== null);

  /** Carry on with the wanted track once nothing else sounds */
  const proceed = () => {
    if (!track || hidden || disposed) return;
    if (isGameTrack(track) || loaded === 'menu') { run(); return; }
    if (!env.selectTrack) { loaded = 'menu'; run(); return; }
    if (selectMenu()) run();
  };

  /** Fade out what sounds, then switch (at once if nothing sounds) */
  const startSwitch = () => {
    if (!otherSounds()) { proceed(); return; }
    switching = true;
    fadeTo(0, SWITCH_FADE_SECONDS);
    clearPauseTimer();
    pauseTimer = env.setTimer(() => {
      pauseTimer = null;
      switching = false;
      audio.pause();
      stopGameSource();
      proceed();
    }, SWITCH_FADE_SECONDS * 1000 + 100);
  };

  /** Start the decoded buffer of the wanted game track: a seamless loop over its region, from a random place inside it, on the shared gain */
  const startGameSource = (id: GameTrackId, buffer: unknown) => {
    if (!env.startGame) return;
    const region = gameLoopRegion(id);
    fadeTo(0, 0);   // a new start always begins silent
    try {
      const handle = env.startGame(buffer, region, region.start + env.random() * (region.end - region.start));
      gameSource = { id, stop: () => handle.stop() };
    } catch { gameSource = null; return; }   // stay silent; the next tap tries again
    fadeTo(TRACK_VOLUME[id], TRACK_FADE_IN[id]);
  };

  /** Start decoding the track if it is not there or on its way (also during the fade-out of the track before it, so it is ready when that is over). Only one buffer is kept. */
  const requestGame = (id: GameTrackId) => {
    if (gameBuffer?.id === id || gameLoad?.id === id || !env.loadGame) return;
    gameBuffer = null;   // another track's buffer is let go
    const mine = { id };
    gameLoad = mine;
    void Promise.resolve(env.loadGame(id)).then(buffer => {
      if (gameLoad !== mine) return;   // asked for something else meanwhile (or the player was disposed): this one is dropped
      gameLoad = null;
      if (disposed) return;
      gameBuffer = { id, buffer };
      if (track === id && !hidden) run();
    }, () => { if (gameLoad === mine) gameLoad = null; /* the next tap tries again */ });
  };

  const runGame = (id: GameTrackId) => {
    if (!env.loadGame || !env.startGame) return;
    try {
      if (!context) ({ context, gain } = env.createGraph());
      resume();
      requestGame(id);
      if (otherSounds()) { if (!switching) startSwitch(); return; }
      switching = false;
      clearPauseTimer();
      if (gameSource) {   // already playing (a move, a tap, a key press, coming back after an interruption): never restart, only bring it back to volume
        if (target !== TRACK_VOLUME[id]) fadeTo(TRACK_VOLUME[id], TRACK_FADE_IN[id]);
        return;
      }
      if (gameBuffer?.id === id) startGameSource(id, gameBuffer.buffer);   // else it starts when the load is done
    } catch { /* audio is not available: stay silent */ }
  };

  /** Make the music play if it is wanted: start it, or bring a track that is still running (fading out, silent after an interruption) back to volume */
  const run = () => {
    if (!track || hidden || disposed) return;
    if (isGameTrack(track)) { runGame(track); return; }
    if (gameSource) { if (!switching) startSwitch(); return; }
    if (loaded !== 'menu') { if (!switching) startSwitch(); return; }
    switching = false;
    clearPauseTimer();
    const volume = TRACK_VOLUME.menu;
    try {
      if (!context) ({ context, gain } = env.createGraph());
      resume();
      if (!audio.paused) {
        if (pending) return;   // a play() is still on its way: it fades in when it resolves
        if (target !== volume) fadeTo(volume, TRACK_FADE_IN.menu);   // from the current volume, not from silence
        return;
      }
      fadeTo(0, 0);   // a new start always begins silent, whatever was left of an earlier fade
      pending++;
      const played = audio.play();
      void Promise.resolve(played).then(() => {
        pending--;
        // Whatever play() this is: the track is playing now. If the music is not wanted any more (switched off, left, hidden) it is stopped,
        // and if it is wanted it goes on, also when the music was switched off and on again in between (that is the same, current wish).
        if (track !== 'menu' || hidden || disposed) { if (!pending) audio.pause(); return; }
        seekRandomly();   // inaudible: the volume is still zero
        fadeTo(TRACK_VOLUME.menu, TRACK_FADE_IN.menu);
      }, () => { pending--; /* the browser wants a tap first; the next tap tries again */ });
    } catch { /* audio is not available: stay silent */ }
  };

  const setMusic = (next: MusicTrack | null) => {
    if (next === track) { if (next) run(); return; }
    track = next;
    if (gameLoad && isGameTrack(next) && gameLoad.id !== next) gameLoad = null;   // another game track is wanted: the load of the first is dropped when it arrives (a load for the same track goes on)
    if (next) { run(); return; }
    switching = false;
    fadeTo(0, FADE_OUT_SECONDS);
    clearPauseTimer();
    pauseTimer = env.setTimer(() => { pauseTimer = null; if (!track) { audio.pause(); stopGameSource(); } }, FADE_OUT_SECONDS * 1000 + 100);
  };

  return {
    /** Which track is wanted: the menu music, a game track, or none. Switching fades softly; asking again for the same track changes nothing. */
    setMusic,
    /** Menu music wanted (on a music page and not muted) or not */
    setWanted(on: boolean) { setMusic(on ? 'menu' : null); },
    /** A tap, click or key press: the moment a browser lets music start or resume */
    gesture() { run(); },
    /** The page went to the background or came back */
    visibility(isHidden: boolean) {
      hidden = isHidden;
      if (isHidden) { switching = false; clearPauseTimer(); audio.pause(); stopGameSource(); } else run();
    },
    /**
     * The browser paused the menu music because a film started. It carries on at once from the same place and at the same volume (no new fade-in). Tried once a second
     * at most, so the two can never pause each other in a circle; if the browser refuses, the next tap starts the music as after any interruption.
     */
    pausedByFilm() {
      if (track !== 'menu' || loaded !== 'menu' || hidden || disposed || switching || pending || !audio.paused) return;
      if (!context || context.state !== 'running' || context.currentTime - filmResumedAt < 1) return;
      filmResumedAt = context.currentTime;
      pending++;
      try {
        void Promise.resolve(audio.play()).then(() => {
          pending--;
          if (track !== 'menu' || hidden || disposed) { if (!pending) audio.pause(); return; }
          if (target !== TRACK_VOLUME.menu) fadeTo(TRACK_VOLUME.menu, TRACK_FADE_IN.menu);
        }, () => { pending--; });
      } catch { pending--; }
    },
    /** The audio element's metadata is known */
    metadata() { seekRandomly(); },
    dispose() {
      disposed = true;
      clearPauseTimer();
      audio.pause();
      stopGameSource();
      gameBuffer = null;
      gameLoad = null;
      try { void Promise.resolve(context?.close()).catch(() => {}); } catch { /* already closed */ }
    },
  };
}

/** The minimal part of an AudioContext that a game loop needs (so the loop can be tested with a mock) */
export interface LoopContext {
  createBufferSource(): {
    buffer: unknown; loop: boolean; loopStart: number; loopEnd: number;
    connect(destination: unknown): unknown; disconnect(): void; start(when: number, offset: number): void; stop(): void;
  };
}

/**
 * Plays a decoded game track as a seamless loop: loop = true over the region from `loopStart` to `loopEnd` (never the whole file: it has a reserve before and
 * after the loop), starting at `offset` inside the region. `loopEnd` is held to the length of the buffer. Returns the handle that stops it.
 */
export function startLoop(ctx: LoopContext, destination: unknown, buffer: { duration: number }, region: { start: number; end: number }, offset: number): { stop(): void } {
  const source = ctx.createBufferSource();
  const end = Math.min(region.end, buffer.duration);
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = region.start;
  source.loopEnd = end;
  source.connect(destination);
  source.start(0, Math.min(Math.max(offset, region.start), end - 0.01));
  return { stop() { try { source.stop(); } catch { /* already stopped */ } try { source.disconnect(); } catch { /* already disconnected */ } } };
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
