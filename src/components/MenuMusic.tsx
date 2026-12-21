'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { setMuted } from '@/lib/sound';

const MUTE_KEY = 'soundMuted';
const CHANGE_EVENT = 'sound-muted-change';
const VOLUME = 0.3;
const FADE_IN_SECONDS = 5;
const FADE_OUT_SECONDS = 0.6;
const TRACK_SECONDS = 195; // length of the menu track, used until the browser knows it
const TAIL_SECONDS = 25; // never start in the last seconds
const gestureEvents = ['touchend', 'click', 'pointerup', 'keydown'] as const;

export const MUSIC_URL = process.env.NEXT_PUBLIC_MUSIC_URL ?? '/music/a-peaceful-morning.mp3';

const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify);
  window.addEventListener(CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(CHANGE_EVENT, notify);
  };
};
const readMuted = () => localStorage.getItem(MUTE_KEY) === '1';

interface Player {
  audio: HTMLAudioElement;
  context: AudioContext | null;
  gain: GainNode | null;
  pauseTimer: number | null;
  seeked: boolean;
}

/**
 * Soft guzheng music on a loop for the main menu.
 *
 * Volume goes through Web Audio, because iPhone Safari ignores audio.volume.
 * Browsers only allow sound after a tap, so it keeps trying on every tap or key press.
 * Each start picks a random position in the track.
 */
export default function MenuMusic({ className }: { className?: string }) {
  const muted = useSyncExternalStore(subscribe, readMuted, () => false);
  const mutedRef = useRef(muted);
  const playerRef = useRef<Player | null>(null);

  useEffect(() => {
    const audio = new Audio(MUSIC_URL);
    audio.loop = true;
    audio.preload = 'auto';
    const player: Player = { audio, context: null, gain: null, pauseTimer: null, seeked: false };
    playerRef.current = player;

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
      if (mutedRef.current || !audio.paused) return;
      if (player.pauseTimer) { window.clearTimeout(player.pauseTimer); player.pauseTimer = null; }
      try {
        const context = ensureGraph();
        void context.resume();
        fadeTo(0, 0); // always begin silent, whatever was left of an earlier fade
        audio.play().then(() => {
          seekRandomly(); // inaudible: the volume is still zero
          fadeTo(VOLUME, FADE_IN_SECONDS);
          removeGestureListeners();
        }).catch(() => { /* the browser wants a tap first; the listeners try again */ });
      } catch { /* audio is not available: stay silent */ }
    };

    const stop = () => {
      fadeTo(0, FADE_OUT_SECONDS);
      if (player.pauseTimer) window.clearTimeout(player.pauseTimer);
      player.pauseTimer = window.setTimeout(() => { if (mutedRef.current) audio.pause(); }, FADE_OUT_SECONDS * 1000 + 100);
    };

    // Taps on the sound button belong to the button, not to "start the music"
    const onGesture = (event: Event) => {
      if ((event.target as Element | null)?.closest?.('[data-music-toggle]')) return;
      start();
    };
    const onVisibility = () => (document.hidden ? audio.pause() : start());
    const removeGestureListeners = () => gestureEvents.forEach(name => window.removeEventListener(name, onGesture));

    audio.addEventListener('loadedmetadata', seekRandomly);
    gestureEvents.forEach(name => window.addEventListener(name, onGesture));
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('music-start', start);
    window.addEventListener('music-stop', stop);
    start();

    return () => {
      removeGestureListeners();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('music-start', start);
      window.removeEventListener('music-stop', stop);
      audio.removeEventListener('loadedmetadata', seekRandomly);
      if (player.pauseTimer) window.clearTimeout(player.pauseTimer);
      audio.pause();
      void player.context?.close();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    mutedRef.current = muted;
    setMuted(muted);
    window.dispatchEvent(new Event(muted ? 'music-stop' : 'music-start'));
  }, [muted]);

  function toggle() {
    const next = !muted;
    mutedRef.current = next; // before any other tap handler runs
    localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <button type="button" data-music-toggle onClick={toggle} aria-label="Music and sound" aria-pressed={!muted}
      className={`flex h-11 w-11 items-center justify-center rounded-full bg-[#2a130a]/70 text-slate-200 ${className ?? ''}`}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
        {muted ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12" />}
      </svg>
    </button>
  );
}
