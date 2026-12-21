'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

export const MUSIC_KEY = 'musicMuted';
const CHANGE_EVENT = 'music-muted-change';
const VOLUME = 0.3;
const FADE_IN_SECONDS = 5;
const FADE_OUT_SECONDS = 0.6;
const TRACK_SECONDS = 195; // length of the menu track, used until the browser knows it
const TAIL_SECONDS = 25; // never start in the last seconds
const gestureEvents = ['touchend', 'click', 'pointerup', 'keydown'] as const;

/** Pages where the menu music plays: the main menu and My Vocabulary. Not in games. */
const MUSIC_PAGES = ['/', '/vocabulary', '/vocabulary/study'];

export const MUSIC_URL = process.env.NEXT_PUBLIC_MUSIC_URL ?? '/music/a-peaceful-morning.mp3';

const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify);
  window.addEventListener(CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(CHANGE_EVENT, notify);
  };
};
const readMuted = () => localStorage.getItem(MUSIC_KEY) === '1';

/** Music on/off, shared by the music button and the settings sheet. */
export function useMusicMuted(): boolean {
  return useSyncExternalStore(subscribe, readMuted, () => false);
}
export function setMusicMuted(value: boolean): void {
  localStorage.setItem(MUSIC_KEY, value ? '1' : '0');
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

interface Player {
  audio: HTMLAudioElement;
  context: AudioContext | null;
  gain: GainNode | null;
  pauseTimer: number | null;
  seeked: boolean;
}

/**
 * Soft guzheng music on a loop, living once in the root layout so it keeps playing
 * (without restarting) when you move between the main menu and My Vocabulary.
 *
 * Volume goes through Web Audio, because iPhone Safari ignores audio.volume.
 * Browsers only allow sound after a tap, so it keeps trying on every tap or key press.
 * The first start picks a random position in the track.
 */
export function MusicPlayer() {
  const muted = useMusicMuted();
  const pathname = usePathname();
  const active = MUSIC_PAGES.includes(pathname);
  const wantedRef = useRef(false);
  const controlsRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    const audio = new Audio(MUSIC_URL);
    audio.loop = true;
    audio.preload = 'auto';
    const player: Player = { audio, context: null, gain: null, pauseTimer: null, seeked: false };

    const seekRandomly = () => {
      if (player.seeked || audio.readyState < 1) return;
      const length = Number.isFinite(audio.duration) && audio.duration > 60 ? audio.duration : TRACK_SECONDS;
      audio.currentTime = Math.random() * (length - TAIL_SECONDS);
      player.seeked = true;
    };

    const ensureGraph = () => {
      if (player.context) return player.context;
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const context = new Ctx();
      const gain = context.createGain();
      gain.gain.value = 0;
      context.createMediaElementSource(audio).connect(gain).connect(context.destination);
      player.context = context;
      player.gain = gain;
      return context;
    };

    const fadeTo = (target: number, seconds: number) => {
      const { context, gain } = player;
      if (!context || !gain) return;
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(target, now + seconds);
    };

    const start = () => {
      if (!wantedRef.current || !audio.paused) return;
      if (player.pauseTimer) { window.clearTimeout(player.pauseTimer); player.pauseTimer = null; }
      try {
        const context = ensureGraph();
        void context.resume();
        fadeTo(0, 0); // always begin silent, whatever was left of an earlier fade
        audio.play().then(() => {
          seekRandomly(); // inaudible: the volume is still zero
          fadeTo(VOLUME, FADE_IN_SECONDS);
        }).catch(() => { /* the browser wants a tap first; the listeners try again */ });
      } catch { /* audio is not available: stay silent */ }
    };

    const stop = () => {
      fadeTo(0, FADE_OUT_SECONDS);
      if (player.pauseTimer) window.clearTimeout(player.pauseTimer);
      player.pauseTimer = window.setTimeout(() => { if (!wantedRef.current) audio.pause(); }, FADE_OUT_SECONDS * 1000 + 100);
    };

    // Taps on the music button belong to the button, not to "start the music"
    const onGesture = (event: Event) => {
      if ((event.target as Element | null)?.closest?.('[data-music-toggle]')) return;
      start();
    };
    const onVisibility = () => (document.hidden ? audio.pause() : start());

    controlsRef.current = { start, stop };
    audio.addEventListener('loadedmetadata', seekRandomly);
    gestureEvents.forEach(name => window.addEventListener(name, onGesture));
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      controlsRef.current = null;
      gestureEvents.forEach(name => window.removeEventListener(name, onGesture));
      document.removeEventListener('visibilitychange', onVisibility);
      audio.removeEventListener('loadedmetadata', seekRandomly);
      if (player.pauseTimer) window.clearTimeout(player.pauseTimer);
      audio.pause();
      void player.context?.close();
    };
  }, []);

  useEffect(() => {
    wantedRef.current = active && !muted;
    if (wantedRef.current) controlsRef.current?.start(); else controlsRef.current?.stop();
  }, [active, muted]);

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
