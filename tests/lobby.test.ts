import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lobbySeats, roomCodeChars, MAX_PLAYERS } from '../src/lib/lobby';
import type { PlayerInfo } from '../src/hooks/useMultiplayerGame';

const player = (i: number): PlayerInfo => ({ id: `p${i}`, index: i, name: `Player ${i + 1}`, score: 0, connected: true, timeouts: 0, lives: 3, eliminated: false });
const players = (n: number) => Array.from({ length: n }, (_, i) => player(i));

test('a small table is padded with empty seats to four rows', () => {
  const seats = lobbySeats(players(1));
  assert.equal(seats.length, 4);
  assert.equal(seats[0].player?.name, 'Player 1');
  assert.deepEqual(seats.slice(1).map(s => s.player), [undefined, undefined, undefined]);
  assert.deepEqual(seats.map(s => s.number), [1, 2, 3, 4]);
});

test('four or more players show exactly their own seats, no empty ones', () => {
  assert.equal(lobbySeats(players(4)).length, 4);
  assert.equal(lobbySeats(players(7)).length, 7);
  assert.ok(lobbySeats(players(7)).every(s => s.player));
});

test('a full table of ten has ten seats; never more than the maximum', () => {
  const full = lobbySeats(players(MAX_PLAYERS));
  assert.equal(full.length, 10);
  assert.ok(full.every(s => s.player));
  assert.equal(lobbySeats(players(12)).length, MAX_PLAYERS);   // a defensive limit; the server allows 10
});

test('an empty room still shows four empty seats', () => {
  assert.deepEqual(lobbySeats([]).map(s => s.player), [undefined, undefined, undefined, undefined]);
});

test('the lobby keeps every digit or a complete legacy code', () => {
  assert.deepEqual(roomCodeChars('k7m2'), ['K', '7', 'M', '2']);
  assert.deepEqual(roomCodeChars('a-b c'), []);
  assert.equal(roomCodeChars('abcdefghij').length, 0);
  assert.equal(roomCodeChars('0042').join(''), '0042');
  assert.equal(roomCodeChars('0000').join(''), '0000');
});
