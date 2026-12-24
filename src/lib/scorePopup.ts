import type { GameMode } from '../hooks/useGameState';

type Move = { playedBy: number | string; score: number; playerIndex?: number };

/** The timeline of the points popup (milliseconds). scorePopup.module.css uses the same numbers; tests/score-popup.test.ts checks that. */
export const POPUP_POP_MS = 200;      // the number pops up
export const POPUP_SPARKS_MS = 400;   // the golden sparks start
export const POPUP_TOTAL_MS = 1100;   // the number is gone

/** From this many points the burst gets a few more sparks. */
export const BIG_HIT_POINTS = 15;
export const SPARKS_NORMAL = 6;
export const SPARKS_BIG = 10;

export function sparkCount(points: number): number {
  return points >= BIG_HIT_POINTS ? SPARKS_BIG : SPARKS_NORMAL;
}

export interface Spark {
  /** Where the spark flies to, in em of the number's font size */
  dx: number;
  dy: number;
  /** Size in em, and a small extra delay in ms so the burst is not one flash */
  size: number;
  delay: number;
}

/** A fixed ring of sparks (no randomness: the same hit always looks the same, and tests can check it). */
export function sparkLayout(count: number): Spark[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + 0.5) / count) * Math.PI * 2 - Math.PI / 2;
    const ring = i % 2 === 0 ? 1 : 0.72;   // every other spark flies a little less far
    return {
      dx: Math.round(Math.cos(angle) * 1.9 * ring * 100) / 100,
      dy: Math.round(Math.sin(angle) * 1.0 * ring * 100) / 100,
      size: i % 3 === 0 ? 0.36 : 0.24,
      delay: (i % 4) * 25,
    };
  });
}

/** The label of the popup: "+9", "+0.5" */
export function popupLabel(points: number): string {
  return `+${points}`;
}

/**
 * Ignore snapshots on mount, repeated clock updates, other players' scores and a chain that did not grow by a move.
 * A move that ends the chain arrives together with the new starting word (two entries at once): the move still pops.
 */
export function popupPoints(previousLength: number, chain: readonly Move[], mode: GameMode | 'online', myIndex?: number | null) {
  const last = chain.at(-1);
  const grown = chain.length - previousLength;
  const move = grown === 1 ? last : grown === 2 && last?.playedBy === 'start' ? chain.at(-2) : undefined;
  if (!move || move.playedBy === 'start' || move.score <= 0) return null;
  if (mode === 'online' && (myIndex == null || move.playerIndex !== myIndex)) return null;
  if (mode === 'vs-computer' && move.playedBy !== 0) return null;
  return move.score;
}
