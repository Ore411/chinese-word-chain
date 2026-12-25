// When does a client play the "wrong word" gong for a word it sent itself in an online game?
//
// The server tells everybody about a refused word through the table state (`lastMoveError`), not through a message only to the sender, and it keeps
// that text in every following clock tick until the next word is accepted. So the text alone cannot say "this is the answer to my word": the gong needs
// an own word that is waiting for its verdict (same turn), and a state that is really the answer (not a tick, not somebody joining or reconnecting).
// Pure functions, no React, so the cases can be tested.

/** A word this client sent and has no verdict for yet */
export interface PendingInput { turnId: number | undefined; at: number }

/** The part of a table state that matters here */
export interface RejectionSnapshot {
  turnId: number | undefined;
  status: string;
  timeRemaining: number;
  lastMoveError: string | null;
  chainLength: number;
  /** Who is at the table and connected: a change here means somebody joined or left, not an answer to a word */
  seats: string;
}

/** How long a word waits for its verdict; after that it is forgotten (nothing is heard for an answer that never came) */
export const PENDING_MAX_MS = 5000;

export function snapshotOf(state: { turnId?: number; status: string; timeRemaining: number; lastMoveError: string | null; chain: readonly unknown[]; players: readonly { id: string; connected: boolean }[] }): RejectionSnapshot {
  return {
    turnId: state.turnId,
    status: state.status,
    timeRemaining: state.timeRemaining,
    lastMoveError: state.lastMoveError,
    chainLength: state.chain.length,
    seats: state.players.map(p => `${p.id}:${p.connected ? 1 : 0}`).join(','),
  };
}

/**
 * The next table state arrived. Returns whether the gong plays, and what is still waiting afterwards.
 * It plays once, for the state that answers an own word of the current turn with a refusal. It does not play for
 *  - a state without an own waiting word (somebody else's word, a clock tick, a join or reconnect: after those the waiting word is forgotten, see `forget`),
 *  - a state of another turn, or one in which the chain grew (the word was accepted, or the turn is over),
 *  - the same text repeated by a clock tick (the clock changed) or by somebody (re)joining (the seats changed).
 * The same refusal twice in a row is told apart by the second word waiting again: only a state that came without a clock tick and without a change of seats answers it.
 */
export function judgeState(pending: PendingInput | null, prev: RejectionSnapshot | null, next: RejectionSnapshot, now: number): { play: boolean; pending: PendingInput | null } {
  if (!pending) return { play: false, pending: null };
  if (!prev || next.status !== 'playing' || next.turnId !== pending.turnId || next.chainLength !== prev.chainLength || now - pending.at > PENDING_MAX_MS) {
    return { play: false, pending: null };
  }
  if (next.lastMoveError === null) return { play: false, pending };            // no verdict yet
  const isNewText = next.lastMoveError !== prev.lastMoveError;
  const isAnswer = isNewText || (next.timeRemaining === prev.timeRemaining && next.seats === prev.seats);
  return isAnswer ? { play: true, pending: null } : { play: false, pending };
}
