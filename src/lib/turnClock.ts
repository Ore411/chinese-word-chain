// The clock of an online turn. The deadline (milliseconds since 1970, saved with the room) is what counts; the seconds shown are only derived from it.
// A late tick, a word that arrives after the deadline and a room that is woken up again all read the same deadline, and a turn ends exactly once
// (the Worker also checks the turn id before it ends one).

/** Whole seconds left until the deadline, counted up (0.2 s left still shows 1), never below 0. */
export function secondsLeft(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** True when the turn is over: a word at this moment is too late, whatever the counter still shows. */
export function isPastDeadline(deadline: number | null, now: number): boolean {
  return deadline !== null && now >= deadline;
}

/**
 * The seconds shown after a tick. They are always read from the deadline: nothing is taken off before the time is really gone (an early tick shows
 * what is left, it never counts one second ahead), and a late tick catches up. At 0 the turn has ended.
 */
export function tickLeft(deadline: number, now: number): number {
  return secondsLeft(deadline, now);
}
