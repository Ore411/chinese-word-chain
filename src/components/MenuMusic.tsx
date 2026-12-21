'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { setMuted } from '@/lib/sound';

const MUTE_KEY = 'soundMuted';
const CHANGE_EVENT = 'sound-muted-change';
const VOLUME = 0.3;
const FADE_IN_MS = 5000;
const TRACK_SECONDS = 195; // length of the menu track
const TAIL_SECONDS = 25; // never start in the last seconds
const gestureEvents = ['touchend', 'click', 'pointerup', 'keydown'] as const;
let removeGestureListeners: () => void = () => {};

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

/** Soft guzheng music on a loop for the main menu. Starts after the first tap or key press. */
export default function MenuMusic({ className }: { className?: string }) {
  const muted = useSyncExternalStore(subscribe, readMuted, () => false);
  const mutedRef = useRef(muted);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRef = useRef<number | null>(null);

  const fadeTo = (target: number, then?: () => void) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (fadeRef.current) window.clearInterval(fadeRef.current);
    const rising = target > audio.volume;
    fadeRef.current = window.setInterval(() => {
      const step = rising ? VOLUME / (FADE_IN_MS / 60) : -0.03;
      audio.volume = Math.min(1, Math.max(0, audio.volume + step));
      if (Math.abs(audio.volume - target) < 0.03) {
        audio.volume = target;
        if (fadeRef.current) window.clearInterval(fadeRef.current);
        then?.();
      }
    }, 60);
  };

  const start = () => {
    const audio = audioRef.current;
    if (!audio || mutedRef.current || !audio.paused) return;
    audio.play().then(() => {
      fadeTo(VOLUME);
      removeGestureListeners();
    }).catch(() => { /* the browser wants a tap first; the listeners try again */ });
  };
  const stop = () => fadeTo(0, () => audioRef.current?.pause());

  useEffect(() => {
    const audio = new Audio(MUSIC_URL);
    audio.loop = true;
    audio.preload = 'metadata';
    audio.volume = 0;
    // Start somewhere different every time (the browser applies it once the track is ready)
    audio.currentTime = Math.random() * (TRACK_SECONDS - TAIL_SECONDS);
    audioRef.current = audio;

    // Safari only allows sound after a tap (touchend, click) or key press: keep trying until it plays
    const onGesture = () => start();
    const onVisibility = () => (document.hidden ? audio.pause() : start());
    gestureEvents.forEach(name => window.addEventListener(name, onGesture));
    removeGestureListeners = () => gestureEvents.forEach(name => window.removeEventListener(name, onGesture));
    document.addEventListener('visibilitychange', onVisibility);
    start();
    return () => {
      removeGestureListeners();
      document.removeEventListener('visibilitychange', onVisibility);
      if (fadeRef.current) window.clearInterval(fadeRef.current);
      audio.pause();
      audio.removeAttribute('src');
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mutedRef.current = muted;
    setMuted(muted);
    if (muted) stop(); else start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted]);

  function toggle() {
    localStorage.setItem(MUTE_KEY, muted ? '0' : '1');
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <button type="button" onClick={toggle} aria-label="Music and sound" aria-pressed={!muted}
      className={`flex h-11 w-11 items-center justify-center rounded-full bg-[#2a130a]/70 text-slate-200 ${className ?? ''}`}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
        {muted ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12" />}
      </svg>
    </button>
  );
}
