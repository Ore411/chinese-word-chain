import type { GameMode } from '../hooks/useGameState';
import { linkPoints, type ConnectionType } from './gameRules';
import { chengyuAccentMs } from './moveReward';

type Move = {
  playedBy: number | string; score: number; playerIndex?: number;
  /** What the move was scored with (optional: older chains have none); a verified Chengyu adds the “成语 Chengyu” label */
  bonusType?: string; timeBonus?: number; connectionType?: string; word?: { wordLength: number };
};

/** The timeline of the points popup (milliseconds). scorePopup.module.css uses the same numbers; tests/score-popup.test.ts checks that. */
export const POPUP_POP_MS = 200;      // the number pops up
export const POPUP_SPARKS_MS = 400;   // the golden sparks start
export const POPUP_TOTAL_MS = 1100;   // the number is gone

/** From this many points (12 is the most a move can earn) the burst gets a few more sparks. */
export const BIG_HIT_POINTS = 11;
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
function popupMove<M extends Move>(previousLength: number, chain: readonly M[], mode: GameMode | 'online', myIndex?: number | null): M | null {
  const last = chain.at(-1);
  const grown = chain.length - previousLength;
  const move = grown === 1 ? last : grown === 2 && last?.playedBy === 'start' ? chain.at(-2) : undefined;
  if (!move || move.playedBy === 'start' || move.score <= 0) return null;
  if (mode === 'online' && (myIndex == null || move.playerIndex !== myIndex)) return null;
  if (mode === 'vs-computer' && move.playedBy !== 0) return null;
  return move;
}

export function popupPoints(previousLength: number, chain: readonly Move[], mode: GameMode | 'online', myIndex?: number | null) {
  return popupMove(previousLength, chain, mode, myIndex)?.score ?? null;
}

/** The size of the label's pop and sparks relative to the number: smaller, but the same kind of pop */
export const CHENGYU_LABEL_SPARKS = SPARKS_NORMAL - 1;

/** Keeps a popup of `size` inside `total` around the centre `v` (room for the pop, which is a little bigger than the settled size); centred if it does not fit at all */
export function keepInside(v: number, size: number, total: number): number {
  const pad = 8 + size * 0.1;
  return size + 2 * pad >= total ? total / 2 : Math.min(Math.max(v, size / 2 + pad), total - size / 2 - pad);
}

/** How far a Chengyu popup reaches above and below the point it is placed at, over its whole animation (px) */
export interface PopupExtent { up: number; down: number }

/**
 * The room a popup with the Chengyu label needs: half its height (a little more at the top of the pop, which is bigger than the settled size), plus the way it
 * drifts up (`riseEm`) and the small start below the point (`liftEm`). With reduced motion nothing moves, but the popup stands 85 % of its height above the point.
 */
export function chengyuExtent(o: { height: number; fontSize: number; riseEm: number; liftEm: number; popScale: number; reduced: boolean }): PopupExtent {
  if (o.reduced) return { up: o.height * 0.85, down: o.height * 0.15 };
  const half = (o.height / 2) * o.popScale;
  return { up: half + o.riseEm * o.fontSize, down: half + o.liftEm * o.fontSize };
}

/**
 * The height at which a Chengyu popup is placed so that its whole ride (`extent`) stays on screen. `wanted` is where the popup would sit;
 * `freeAbove`, while the keyboard is open, is the free band above the message line (0 – freeAbove): the popup is placed so that its ride ends above the message,
 * and not on it. Too little room anywhere: the top of the ride is kept on screen.
 */
export function placeRising(wanted: number, extent: PopupExtent, total: number, freeAbove: number | null, pad = 2): number {
  const min = extent.up + pad;
  const max = total - extent.down - pad;
  const cap = freeAbove === null ? max : Math.min(max, freeAbove - extent.down - pad);   // the ride ends above the message line
  return cap < min ? min : Math.min(Math.max(wanted, min), cap);
}

export interface PopupInfo {
  points: number;
  /** For every verified Chengyu of ours, whatever it scored and at whatever speed: when the label pops (ms after the number), the time of the last rising pipa tone; else null */
  chengyuMs: number | null;
}

/** The popup of an accepted move of our own (same rules as popupPoints), with the Chengyu label's timing taken from the sound plan */
export function popupInfo(previousLength: number, chain: readonly Move[], mode: GameMode | 'online', myIndex?: number | null): PopupInfo | null {
  const move = popupMove(previousLength, chain, mode, myIndex);
  if (!move) return null;
  if (move.bonusType !== 'chengyu') return { points: move.score, chengyuMs: null };
  const baseScore = linkPoints((move.connectionType ?? 'invalid') as ConnectionType, move.word?.wordLength ?? 2) || 1;
  const chengyuMs = chengyuAccentMs({ baseScore, timeBonus: move.timeBonus ?? 0, bonusType: 'chengyu', totalScore: move.score });
  return { points: move.score, chengyuMs };
}
