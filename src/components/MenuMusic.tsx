'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { createMusicController, MUSIC_KEY, readMusicMuted, subscribeMusicMuted, writeMusicMuted } from '@/lib/music';

export { MUSIC_KEY };
const gestureEvents = ['touchend', 'click', 'pointerup', 'keydown'] as const;

/** Pages where the menu music plays: the main menu and My Vocabulary. Not in games. */
const MUSIC_PAGES = ['/', '/vocabulary', '/vocabulary/study'];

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
 * (without restarting) when you move between the main menu and My Vocabulary.
 *
 * Volume goes through Web Audio, because iPhone Safari ignores audio.volume.
 * Browsers only allow sound after a tap, so it keeps trying on every tap or key press.
 * The first start picks a random position in the track. How it starts, stops and recovers is in lib/music.ts.
 */
export function MusicPlayer() {
  const muted = useMusicMuted();
  const pathname = usePathname();
  const active = MUSIC_PAGES.includes(pathname);
  const controlRef = useRef<ReturnType<typeof createMusicController> | null>(null);

  useEffect(() => {
    const audio = new Audio(MUSIC_URL);
    audio.loop = true;
    audio.preload = 'auto';
    const control = createMusicController({
      audio,
      createGraph: () => {
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const context = new Ctx();
        const gain = context.createGain();
        gain.gain.value = 0;
        context.createMediaElementSource(audio).connect(gain).connect(context.destination);
        return { context, gain: gain.gain };
      },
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
    // The system may stop the audio itself (a call, the lock screen): the next tap or the return to the page starts it again
    const onPageShow = () => control.gesture();

    control.visibility(document.hidden);   // a page that opens in the background does not start playing
    controlRef.current = control;
    audio.addEventListener('loadedmetadata', onMetadata);
    gestureEvents.forEach(name => window.addEventListener(name, onGesture));
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      controlRef.current = null;
      gestureEvents.forEach(name => window.removeEventListener(name, onGesture));
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      audio.removeEventListener('loadedmetadata', onMetadata);
      control.dispose();
    };
  }, []);

  useEffect(() => {
    controlRef.current?.setWanted(active && !muted);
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
