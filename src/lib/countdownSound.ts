// The sounds of the clock (AUDIO-07): a quiet wooden knock at exactly 3, 2 and 1 seconds left, and one soft gong when the time really runs out.
// Which second is which cue is decided here, as plain functions, so it can be tested without any audio or any clock.

/** The knocks start at this many seconds left (3, 2, 1: never earlier) */
export const COUNTDOWN_FROM = 3;

export type ClockCue = 'tick' | 'timeout';

/** The cue of a second of the clock: a knock at exactly 3, 2 and 1 left, the time-out at exactly 0, nothing at any other value */
export function clockCue(remaining: number): ClockCue | null {
  if (remaining === 0) return 'timeout';
  return remaining === 1 || remaining === 2 || remaining === COUNTDOWN_FROM ? 'tick' : null;
}

/** The part of the table state that the clock sounds need (online) */
export interface ClockSnapshot {
  turnId: number | undefined;
  status: string;
  timeRemaining: number;
  currentPlayerIndex: number;
  /** Per seat: the lives and the time-out strikes. A time-out is the only thing that takes a life or adds a strike. */
  lives: number[];
  timeouts: number[];
}

export const clockSnapshotOf = (state: {
  turnId?: number; status: string; timeRemaining: number; currentPlayerIndex: number; players: readonly { lives: number; timeouts: number }[];
}): ClockSnapshot => ({
  turnId: state.turnId, status: state.status, timeRemaining: state.timeRemaining, currentPlayerIndex: state.currentPlayerIndex,
  lives: state.players.map(p => p.lives), timeouts: state.players.map(p => p.timeouts),
});

/** The cue that was last played, so the same second of the same turn is never answered twice (a state that is sent again for another reason) */
export interface HeardCue { turnId: number | undefined; remaining: number }

/**
 * A table state arrived. The clock is the table's: every player at the table hears it, for every turn. Only a clock that really counted down between two states
 * of the same turn that this client has seen makes a sound (so never the first state after joining or reconnecting, never another turn, never a state sent for
 * another reason), and each second of a turn is answered only once. 3, 2, 1 left: a knock; 0 left: the time ran out.
 *
 * The server does not always send the 0: when a word arrives after the deadline it ends the turn at once, and the next state is already the next turn (or the end
 * of the game). That time-out is found by what only a time-out does: the player whose turn it was lost a life or got a strike. It is answered once, and not at all
 * if the 0 had already been heard.
 */
export function onlineClockCue(prev: ClockSnapshot | null, next: ClockSnapshot, you: number | null, heard: HeardCue | null): { cue: ClockCue | null; heard: HeardCue | null } {
  const silent = { cue: null, heard };
  if (!prev || you === null || prev.status !== 'playing') return silent;
  const timedOut = { cue: 'timeout' as const, heard: { turnId: prev.turnId, remaining: 0 } };
  const alreadyHeard = (turnId: number | undefined, remaining: number) => heard !== null && heard.turnId === turnId && heard.remaining <= remaining;

  if (next.status === 'playing' && next.turnId === prev.turnId) {
    if (!(next.timeRemaining < prev.timeRemaining)) return silent;            // the clock must have counted down
    const cue = clockCue(next.timeRemaining);
    if (!cue || alreadyHeard(next.turnId, next.timeRemaining)) return silent;
    return { cue, heard: { turnId: next.turnId, remaining: next.timeRemaining } };
  }

  // the turn is over (a new turn, or the end of the game): was it a time-out that nobody announced with a 0?
  const who = prev.currentPlayerIndex;
  const lostLife = (next.lives[who] ?? 0) < (prev.lives[who] ?? 0);
  const gotStrike = (next.timeouts[who] ?? 0) > (prev.timeouts[who] ?? 0);
  if ((lostLife || gotStrike) && !alreadyHeard(prev.turnId, 0)) return timedOut;
  return silent;
}
