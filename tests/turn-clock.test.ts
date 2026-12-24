import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isPastDeadline, secondsLeft, tickLeft } from '../src/lib/turnClock';

// The online clock (GAME-09): the saved deadline decides. A late tick, a word after the deadline and a resumed room all read it.

const read = (p: string) => readFileSync(p, 'utf-8');
const START = 1_000_000;

test('the seconds shown come from the deadline: counted up, never below 0', () => {
  const deadline = START + 30_000;
  assert.equal(secondsLeft(deadline, START), 30);
  assert.equal(secondsLeft(deadline, START + 1), 30);
  assert.equal(secondsLeft(deadline, START + 1000), 29);
  assert.equal(secondsLeft(deadline, START + 29_800), 1);
  assert.equal(secondsLeft(deadline, deadline), 0);
  assert.equal(secondsLeft(deadline, deadline + 5000), 0);
});

test('a word is too late from the deadline on, whatever the counter still shows', () => {
  const deadline = START + 30_000;
  assert.equal(isPastDeadline(deadline, deadline - 1), false);
  assert.equal(isPastDeadline(deadline, deadline), true);
  assert.equal(isPastDeadline(deadline, deadline + 400), true);        // the tick that would end the turn has not come yet
  assert.equal(isPastDeadline(null, deadline + 400), false);            // a room without a deadline (never started)
});

test('a tick shows what the deadline leaves: nothing is taken off before the time is gone, a late tick catches up', () => {
  const deadline = START + 30_000;
  assert.equal(tickLeft(deadline, deadline - 1000), 1);              // one full second is still left: not 0
  assert.equal(tickLeft(deadline, deadline - 1), 1);
  assert.equal(tickLeft(deadline, deadline), 0);
  assert.equal(tickLeft(deadline, START + 1000), 29);
  assert.equal(tickLeft(deadline, START + 990), 30);                 // an early tick shows 30 again, it does not count ahead
  assert.equal(tickLeft(deadline, START + 24_800), 6);               // the Worker slept: 5.2 s are left, not 19
  assert.equal(tickLeft(deadline, START + 31_000), 0);               // past the deadline: the turn ends
  // a whole turn of regular (slightly late) ticks counts down 30 … 0 and reaches 0 exactly at the deadline
  const seen = [30];
  for (let t = 1; t <= 30; t++) seen.push(tickLeft(deadline, START + t * 1000 + 3));
  assert.deepEqual(seen, Array.from({ length: 31 }, (_, i) => 30 - i));
  // and it never reaches 0 before the deadline
  for (let ms = 0; ms < 30_000; ms += 7) assert.ok(tickLeft(deadline, START + ms) >= 1, `${ms} ms`);
});

test('a resumed room takes its time from the saved deadline, and an expired one ends at once', () => {
  const deadline = START + 30_000;
  assert.equal(secondsLeft(deadline, START + 12_300), 18);
  assert.equal(secondsLeft(deadline, START + 31_000), 0);
});

test('Worker: the deadline is authoritative for ticks, words and the speed, and a turn ends exactly once', () => {
  const server = read('party/src/game.ts');
  assert.match(server, /from '\.\.\/\.\.\/src\/lib\/turnClock'/);
  // a tick reads the deadline
  assert.match(server, /this\.state\.timeRemaining = tickLeft\(this\.state\.turnDeadline \?\? Date\.now\(\), Date\.now\(\)\)/);
  // a word reads it before anything is scored: expireIfDue ends the turn once and the word is refused
  const play = server.slice(server.indexOf('private async handlePlay'), server.indexOf('const entry = this.words.get'));
  assert.match(play, /const expired = this\.expireIfDue\(\)/);
  assert.match(play, /That turn is already over/);
  assert.match(server, /isPastDeadline\(this\.state\.turnDeadline, Date\.now\(\)\)/);
  // the speed comes from the time that is really left, not from a counter that a late tick has not updated
  assert.match(server, /Math\.min\(this\.state\.timeRemaining, secondsLeft\(this\.state\.turnDeadline, Date\.now\(\)\)\)/);
  assert.match(server, /evaluateMove\(prevWord, entry, this\.usedWords, timeLeft, this\.state\.turnSeconds\)/);
  // a resumed room reads it too
  assert.match(server, /const left = secondsLeft\(deadline, Date\.now\(\)\)/);
  assert.match(server, /this\.startTimer\(left, deadline\)/);
  // exactly once: every way into the time-out names its turn, and the time-out does nothing for another turn or after the game
  const calls = server.match(/(?:applyTurnTimeout|handleTurnTimeout)\(([^)]*)\)/g) ?? [];
  assert.deepEqual(calls.sort(), [
    'applyTurnTimeout(serial)', 'applyTurnTimeout(serial: number)', 'applyTurnTimeout(this.state.turnId)',
    'handleTurnTimeout(this.state.turnId)', 'handleTurnTimeout(serial)', 'handleTurnTimeout(serial: number)',
  ].sort());
  assert.match(server, /private applyTurnTimeout\(serial: number\): boolean \{\s+if \(serial !== this\.state\.turnId \|\| this\.state\.status !== 'playing'\) return false;/);
  // the time-out itself never waits: the change of turn and the guard cannot be separated by another message
  const timeout = server.slice(server.indexOf('private applyTurnTimeout'), server.indexOf('private beginNewChain'));
  assert.equal(timeout.match(/await /g), null);
  assert.ok(timeout.indexOf('this.advanceToNextPlayer();\n      this.startTimer();') > 0);
  assert.match(timeout, /this\.beginNewChain\('all-failed', player\.index\)/);
});

test('Worker: between checking a word and changing the state nothing waits, so a parallel word cannot be checked against the same turn', () => {
  const server = read('party/src/game.ts');
  const play = server.slice(server.indexOf('private async handlePlay'), server.indexOf('private async startGame') === -1 ? undefined : server.indexOf('// ── Game flow'));
  const check = play.indexOf('const stale =');
  const mutation = play.indexOf('this.state.chain.push(');
  assert.ok(check > 0 && mutation > check);
  const between = play.slice(check, mutation);
  // the only waits there leave the function (refusing a late word saves after the answer was sent)
  const awaits = between.match(/await [^;]*;/g) ?? [];
  assert.deepEqual(awaits, ['await this.saveState();']);
  assert.match(between, /if \(expired\) await this\.saveState\(\);\n\s+return;/);
  // and after the check the move is evaluated and applied in the same synchronous run: the first await after the mutation is the save
  const after = play.slice(mutation);
  assert.match(after.slice(0, after.indexOf('await')), /this\.state\.players\[player\.index\]\.score \+= score/);
});

test('the clock shown to the players is the one the Worker scores with: the full time at the start of a turn, the deadline set with it', () => {
  const server = read('party/src/game.ts');
  assert.match(server, /this\.state\.timeRemaining = seconds \?\? this\.state\.turnSeconds;\n\s+this\.state\.turnDeadline = deadline \?\? Date\.now\(\) \+ this\.state\.timeRemaining \* 1000;/);
});
