'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { chooseTrack, createMusicController, GAME_TRACKS, MUSIC_KEY, startLoop, type LoopContext, readMusicMuted, subscribeMusicMuted, writeMusicMuted, type MusicTrack } from '@/lib/music';
import { readGameMusic, subscribeGameMusic } from '@/lib/gameMusic';

export { MUSIC_KEY };
const gestureEvents = ['touchend', 'click', 'pointerup', 'keydown'] as const;

/** Pages where the menu music plays, without a break between them: the main menu (with How to Play, the Academy, its film and the welcome), My Vocabulary, and the two practice tables of the Academy (AUDIO-08). Not in games. */
export const MUSIC_PAGES = ['/', '/vocabulary', '/vocabulary/study', '/academy/match', '/academy/challenge'];

export const MUSIC_URL = process.env.NEXT_PUBLIC_MUSIC_URL ?? '/music/a-peaceful-morning.mp3';

/** Music on/off, shared by the music button and the settings sheet (storage-safe, see lib/music.ts). */
export function useMusicMuted(): boolean {
  return useSyncExternalStore(subscribeMusicMuted, readMusicMuted, () => false);
}
export function setMusicMuted(value: boolean): void {
  writeMusicMuted(value);
}

/**
 * Soft guzheng music on a loop, living once in the root layout so it keeps playing
 * (without restarting) when you move between the main menu, the Academy and My Vocabulary. While a game is being played (status "playing") it changes, softly, to the track of
 * that kind of game (Solo, vs Computer, Pass & Play and online each have one), on the same gain and the same audio context, and back when the game ends.
 * A game track is a decoded buffer played as a seamless loop over the region of the file that is meant to loop (loopStart, loopEnd); it is only requested when
 * the game is playing, never in the menu or while muted.
 *
 * Volume goes through Web Audio, because iPhone Safari ignores audio.volume.
 * Browsers only allow sound after a tap, so it keeps trying on every tap or key press.
 * The first start picks a random position in the track. How it starts, stops and recovers is in lib/music.ts.
 */
export function MusicPlayer() {
  const muted = useMusicMuted();
  const pathname = usePathname();
  const active = MUSIC_PAGES.includes(pathname);
  const gameTrack = useSyncExternalStore(subscribeGameMusic, readGameMusic, () => null);
  // one mute switch for all tracks
  const wantedTrack: MusicTrack | null = chooseTrack({ muted, gameTrack, menuPage: active });
  const controlRef = useRef<ReturnType<typeof createMusicController> | null>(null);

  useEffect(() => {
    const audio = new Audio();   // no source yet: the menu track is requested when menu music is really wanted, the game track when a game is playing; never when muted
    audio.loop = true;
    audio.preload = 'auto';
    // the one context and the one gain node, shared by the menu element and the game loops
    let ctx: AudioContext | null = null;
    let gainNode: GainNode | null = null;
    const control = createMusicController({
      audio,
      createGraph: () => {
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const context = new Ctx();
        const gain = context.createGain();
        gain.gain.value = 0;
        context.createMediaElementSource(audio).connect(gain).connect(context.destination);
        ctx = context; gainNode = gain;
        return { context, gain: gain.gain };
      },
      selectTrack: () => { audio.src = MUSIC_URL; audio.load(); },
      loadGame: async id => {
        const response = await fetch(GAME_TRACKS[id].url);
        if (!response.ok) throw new Error(`cannot load ${GAME_TRACKS[id].url}`);
        return ctx!.decodeAudioData(await response.arrayBuffer());
      },
      // only the region that is meant to loop is looped (loopStart, loopEnd), never the whole file
      startGame: (buffer, region, offset) => startLoop(ctx as unknown as LoopContext, gainNode, buffer as AudioBuffer, region, offset),
      setTimer: (run, ms) => window.setTimeout(run, ms),
      clearTimer: id => window.clearTimeout(id),
      random: Math.random,
    });

    // Taps on the music button belong to the button, not to "start the music"
    const onGesture = (event: Event) => {
      if ((event.target as Element | null)?.closest?.('[data-music-toggle]')) return;
      control.gesture();
    };
    const onVisibility = () => control.visibility(document.hidden);
    const onMetadata = () => control.metadata();
    // A precaution: iPhone Safari may pause the music when a film with sound starts. Only then: a pause from the media keys or the lock screen is the player's own.
    const onPause = () => { if ([...document.querySelectorAll('video')].some(film => !film.paused)) control.pausedByFilm(); };
    // The system may stop the audio itself (a call, the lock screen): the next tap or the return to the page starts it again
    const onPageShow = () => control.gesture();

    control.visibility(document.hidden);   // a page that opens in the background does not start playing
    controlRef.current = control;
    audio.addEventListener('loadedmetadata', onMetadata);
    audio.addEventListener('pause', onPause);
    gestureEvents.forEach(name => window.addEventListener(name, onGesture));
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      controlRef.current = null;
      gestureEvents.forEach(name => window.removeEventListener(name, onGesture));
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      audio.removeEventListener('loadedmetadata', onMetadata);
      audio.removeEventListener('pause', onPause);
      control.dispose();
    };
  }, []);

  useEffect(() => {
    // `muted` comes from a store whose server snapshot is "not muted": before hydration it can be wrong. The stored setting is read directly here,
    // so a visitor who muted the music never makes the first effect request a file.
    controlRef.current?.setMusic(readMusicMuted() ? null : wantedTrack);
  }, [wantedTrack]);

  return null;
}

/** The round music button for the main menu and My Vocabulary. */
export default function MenuMusic({ className }: { className?: string }) {
  const muted = useMusicMuted();
  return (
    <button type="button" data-music-toggle onClick={() => setMusicMuted(!muted)} aria-label="Music" aria-pressed={!muted}
      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#b98a43] bg-[#1d3a2b] text-[#f0e4cc] shadow-[0_3px_8px_rgba(0,0,0,0.5)] ${className ?? ''}`}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 18V6l10-2v12" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
        {muted && <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
}
