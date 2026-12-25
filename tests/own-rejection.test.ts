import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judgeState, snapshotOf, PENDING_MAX_MS, type PendingInput, type RejectionSnapshot } from '../src/lib/ownRejection';

// AUDIO-01: the gong for a refused word of our own in an online game. The refusal arrives in the table state (lastMoveError), which every clock tick repeats.

const base = { turnId: 7, status: 'playing', timeRemaining: 20, lastMoveError: null as string | null, chain: [1, 2, 3], players: [{ id: 'a', connected: true }, { id: 'b', connected: true }] };
const state = (over: Partial<typeof base> = {}) => snapshotOf({ ...base, ...over });

/** Runs a client over a list of events and returns how many times the gong played */
function run(events: ({ submit: number | undefined } | { state: RejectionSnapshot } | { forget: true })[], start = 1000) {
  let pending: PendingInput | null = null;
  let prev: RejectionSnapshot | null = null;
  let gongs = 0;
  let now = start;
  const log: number[] = [];
  for (const event of events) {
    now += 100;
    if ('submit' in event) pending = { turnId: event.submit, at: now };
    else if ('forget' in event) { pending = null; prev = null; }
    else {
      const verdict = judgeState(pending, prev, event.state, now);
      pending = verdict.pending;
      prev = event.state;
      if (verdict.play) { gongs++; log.push(now); }
    }
  }
  return gongs;
}

test('our own refused word plays the gong once', () => {
  assert.equal(run([{ state: state() }, { submit: 7 }, { state: state({ lastMoveError: 'Word not found in dictionary' }) }]), 1);
});

test('the clock ticks that repeat the refusal are silent', () => {
  assert.equal(run([
    { state: state() }, { submit: 7 }, { state: state({ lastMoveError: 'Invalid connection' }) },
    { state: state({ lastMoveError: 'Invalid connection', timeRemaining: 19 }) },
    { state: state({ lastMoveError: 'Invalid connection', timeRemaining: 18 }) },
  ]), 1);
});

test('the same refusal twice in a row: each of our words gets its gong, a tick in between does not take it', () => {
  const err = 'Invalid connection';
  assert.equal(run([
    { state: state() }, { submit: 7 }, { state: state({ lastMoveError: err }) },
    { state: state({ lastMoveError: err, timeRemaining: 19 }) },
    { submit: 7 }, { state: state({ lastMoveError: err, timeRemaining: 18 }) },        // a tick arrives before the verdict: not the answer
    { state: state({ lastMoveError: err, timeRemaining: 18 }) },                         // the answer: no clock tick
  ]), 2);
  // the answer comes in the same second as the last tick
  assert.equal(run([
    { state: state({ lastMoveError: err }) }, { submit: 7 }, { state: state({ lastMoveError: err }) },
  ]), 1);
});

test('a refusal of another player\'s word, or one we did not wait for, is silent', () => {
  assert.equal(run([{ state: state() }, { state: state({ lastMoveError: 'Word already used' }) }]), 0);
  assert.equal(run([{ state: state({ lastMoveError: 'Word already used' }) }, { state: state({ lastMoveError: 'Word already used', timeRemaining: 19 }) }]), 0);
});

test('joining, leaving and reconnecting are silent, also while a word of ours waits', () => {
  const err = 'Word already used';
  assert.equal(run([{ state: state({ lastMoveError: err }) }, { submit: 7 }, { state: state({ lastMoveError: err, players: [...base.players, { id: 'c', connected: true }] }) }]), 0);
  assert.equal(run([{ state: state({ lastMoveError: err }) }, { submit: 7 }, { state: state({ lastMoveError: err, players: [{ id: 'a', connected: true }, { id: 'b', connected: false }] }) }]), 0);
  // a reconnect forgets the waiting word and the old state: the first state afterwards, with the old refusal in it, is silent
  assert.equal(run([{ state: state() }, { submit: 7 }, { forget: true }, { state: state({ lastMoveError: err }) }]), 0);
});

test('an accepted word, a new turn or another status is no refusal and ends the waiting', () => {
  const err = 'Word already used';
  assert.equal(run([{ state: state() }, { submit: 7 }, { state: state({ chain: [1, 2, 3, 4], turnId: 8 }) }, { state: state({ chain: [1, 2, 3, 4], turnId: 8, lastMoveError: err }) }]), 0);
  assert.equal(run([{ state: state({ lastMoveError: err }) }, { submit: 7 }, { state: state({ turnId: 8, lastMoveError: err }) }]), 0);      // the turn is over
  assert.equal(run([{ state: state() }, { submit: 7 }, { state: state({ status: 'game-over', lastMoveError: err }) }]), 0);
  // a word for an old turn that is answered in the new one never plays
  assert.equal(run([{ state: state() }, { submit: 6 }, { state: state({ lastMoveError: err }) }]), 0);
});

test('a verdict that never came does not make a sound later', () => {
  const pending = { turnId: 7, at: 0 };
  const verdict = judgeState(pending, state(), state({ lastMoveError: 'Word already used' }), PENDING_MAX_MS + 1);
  assert.deepEqual(verdict, { play: false, pending: null });
  assert.equal(judgeState(pending, state(), state({ lastMoveError: 'Word already used' }), PENDING_MAX_MS).play, true);
});

test('the gong plays once even if two states carry the answer', () => {
  const err = 'Copied character';
  assert.equal(run([{ state: state() }, { submit: 7 }, { state: state({ lastMoveError: err }) }, { state: state({ lastMoveError: err }) }]), 1);
});

test('the hook wires it up: a word is registered when it is sent, the state is judged, reconnects forget, and nothing else changed', () => {
  const hook = readFileSync('src/hooks/useMultiplayerGame.ts', 'utf-8');
  assert.match(hook, /if \(ws\) pendingRef\.current = \{ turnId, at: Date\.now\(\) \};/);
  assert.match(hook, /judgeState\(msg\.you !== null \? pendingRef\.current : null, prevSnapshotRef\.current, snapshot, Date\.now\(\)\)/);
  assert.match(hook, /if \(verdict\.play\) playSound\('wrong'\);/);
  assert.equal(hook.match(/pendingRef\.current = null; prevSnapshotRef\.current = null;/g)?.length, 2);     // onOpen (join, reconnect) and onClose
  assert.equal(hook.match(/playSound\('wrong'\)/g)?.length, 2);                                              // the old one for server errors, and this one
  assert.match(hook, /ws\?\.send\(JSON\.stringify\(\{ type: 'play', word, turnId \}\)\);/);                  // the protocol is as before
  assert.equal(readFileSync('party/src/game.ts', 'utf-8').includes('ownRejection'), false);                    // nothing on the server
});
