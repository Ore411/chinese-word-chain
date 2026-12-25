'use client';

import { useEffect } from 'react';
import { gameTrackFor, type GameMusicMode, type GameTrackId } from './music';

// Which game track is wanted right now: the one thing the music player in the root layout needs to know to switch from the menu music to a game track.
// The game pages report it (status "playing" in Solo, vs Computer, Pass & Play and online); the lobby, the results and every other page leave it off (null).

let active: GameTrackId | null = null;
const listeners = new Set<() => void>();

export function setGameMusic(track: GameTrackId | null): void {
  if (track === active) return;
  active = track;
  listeners.forEach(notify => notify());
}

export const readGameMusic = () => active;

export function subscribeGameMusic(notify: () => void): () => void {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

/** Called by a game page with "the game is running" and the kind of game. Leaving the page, or the game ending, switches it off again. */
export function useGameMusic(playing: boolean, mode: GameMusicMode): void {
  useEffect(() => {
    setGameMusic(playing ? gameTrackFor(mode) : null);
    return () => setGameMusic(null);
  }, [playing, mode]);
}
