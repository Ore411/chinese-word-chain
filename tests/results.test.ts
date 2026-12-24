import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  rankPlayers, onlineTone, offlineWinner, offlineTone, offlineReasonText, onlineReasonText,
  deriveResultStats, reviewWords, savableWords, saveNotice, connectionCaption, shortMeaning,
  type ResultChainEntry,
} from '../src/lib/results';

const p = (id: string, score: number, name = id) => ({ id, name, score });
const word = (simplified: string, extra: Partial<ResultChainEntry['word']> = {}) => ({ simplified, pinyin: 'zhong1 guo2', english: 'China; Middle Kingdom; third', wordLength: [...simplified].length, isChengyu: false, hskLevel: 1, ...extra });
const entry = (simplified: string, playedBy: string | number, score: number, connectionType = 'sameCharacter', extra: Partial<ResultChainEntry['word']> = {}): ResultChainEntry =>
  ({ word: word(simplified, extra), playedBy, score, connectionType });

// ── ranking ────────────────────────────────────────────────────────────────
test('players are ranked by score, highest first, ties keep seat order', () => {
  const { ranked } = rankPlayers([p('a', 5), p('b', 12), p('c', 5)]);
  assert.deepEqual(ranked.map(r => r.player.id), ['b', 'a', 'c']);
});

test('the top scorer is the winner; places are 1, 2, 2 when two share second', () => {
  const { ranked, winnerId } = rankPlayers([p('a', 5), p('b', 12), p('c', 5)]);
  assert.equal(winnerId, 'b');
  assert.deepEqual(ranked.map(r => r.position), [1, 2, 2]);
  assert.deepEqual(ranked.map(r => r.isWinner), [true, false, false]);
});

test('a tie at the top is a draw: nobody is the winner and both share first place', () => {
  const { ranked, winnerId } = rankPlayers([p('a', 7), p('b', 7)]);
  assert.equal(winnerId, null);
  assert.deepEqual(ranked.map(r => r.position), [1, 1]);
  assert.ok(ranked.every(r => !r.isWinner));
});

test('negative scores rank correctly (timeouts cost points)', () => {
  const { ranked, winnerId } = rankPlayers([p('a', -15), p('b', 36), p('c', -10)]);
  assert.deepEqual(ranked.map(r => r.player.id), ['b', 'c', 'a']);
  assert.equal(winnerId, 'b');
});

test('a winner decided by the rules goes first even with fewer points, and nobody shares a place', () => {
  const { ranked, winnerId } = rankPlayers([p('a', 40), p('b', 12)], 'b');
  assert.equal(winnerId, 'b');
  assert.deepEqual(ranked.map(r => [r.player.id, r.position, r.isWinner]), [['b', 1, true], ['a', 2, false]]);
});

test('ten players are all ranked', () => {
  const players = Array.from({ length: 10 }, (_, i) => p(`p${i}`, i * 3));
  const { ranked } = rankPlayers(players);
  assert.equal(ranked.length, 10);
  assert.equal(ranked[0].player.id, 'p9');
  assert.deepEqual(ranked.map(r => r.position), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('a single player with a positive score wins; with no score there is no winner', () => {
  assert.equal(rankPlayers([p('a', 3)]).winnerId, 'a');
  assert.equal(rankPlayers([p('a', 0)]).winnerId, null);
  assert.equal(rankPlayers([]).winnerId, null);
});

test('the ranking does not change the list it is given', () => {
  const list = [p('a', 1), p('b', 2)];
  rankPlayers(list);
  assert.deepEqual(list.map(x => x.id), ['a', 'b']);
});

// ── outcome ────────────────────────────────────────────────────────────────
test('online tone: victory, defeat and draw', () => {
  assert.equal(onlineTone('me', 'me'), 'victory');
  assert.equal(onlineTone('other', 'me'), 'defeat');
  assert.equal(onlineTone(null, 'me'), 'draw');
});

test('offline winner: the player whose turn ran out loses', () => {
  assert.equal(offlineWinner('vs-computer', 0, 'timeout', [10, 20]), 1);   // you timed out: the computer wins even with fewer points
  assert.equal(offlineWinner('vs-computer', 1, 'timeout', [10, 20]), 0);
  assert.equal(offlineWinner('pass-and-play', 1, 'timeout', [0, 0]), 0);
});

test('offline winner: target and round games are decided on score, equal scores are a draw', () => {
  assert.equal(offlineWinner('vs-computer', 0, 'target-reached', [50, 30]), 0);
  assert.equal(offlineWinner('vs-computer', 1, 'rounds-complete', [20, 31]), 1);
  assert.equal(offlineWinner('vs-computer', 0, 'rounds-complete', [25, 25]), null);
});

test('solo practice has no winner', () => {
  assert.equal(offlineWinner('solo', 0, null, [73, 0]), null);
  assert.equal(offlineTone('solo', null), 'practice');
});

test('offline tone: against the computer you win or lose, in pass and play somebody wins', () => {
  assert.equal(offlineTone('vs-computer', 0), 'victory');
  assert.equal(offlineTone('vs-computer', 1), 'defeat');
  assert.equal(offlineTone('vs-computer', null), 'draw');
  assert.equal(offlineTone('pass-and-play', 1), 'victory');
  assert.equal(offlineTone('pass-and-play', null), 'draw');
});

test('reason texts', () => {
  assert.equal(offlineReasonText('vs-computer', 'lives', 'timeout'), 'Out of lives');
  assert.equal(offlineReasonText('pass-and-play', null, 'timeout'), 'Out of lives');
  assert.equal(offlineReasonText('vs-computer', 'first-to-x', 'timeout'), 'Time ran out');
  assert.equal(offlineReasonText('vs-computer', 'first-to-x', 'target-reached'), 'Target reached');
  assert.equal(offlineReasonText('solo', null, null), 'Practice session complete');
  assert.equal(onlineReasonText('timeout'), 'Time ran out');
  assert.equal(onlineReasonText('Lin is the last player standing!'), 'Lin is the last player standing!');
  assert.equal(onlineReasonText(null), 'Game ended');
});

// ── statistics ─────────────────────────────────────────────────────────────
test('statistics ignore the starting word', () => {
  const chain = [entry('共同同同同', 'start', 0, ''), entry('同学', 0, 15), entry('学生', 1, 6), entry('生气勃勃', 0, 9)];
  const stats = deriveResultStats(chain);
  assert.equal(stats.wordsPlayed, 3);
  assert.deepEqual(stats.longestWord, { hanzi: '生气勃勃', length: 4 });
  assert.deepEqual(stats.bestWord, { hanzi: '同学', score: 15 });
  assert.equal(stats.chainScore, 30);
});

test('on a tie the first word wins for longest and best', () => {
  const stats = deriveResultStats([entry('start', 'start', 0, ''), entry('同学', 0, 9), entry('学生', 1, 9)]);
  assert.equal(stats.longestWord?.hanzi, '同学');
  assert.equal(stats.bestWord?.hanzi, '同学');
});

test('statistics of a chain without played words are empty, never invented', () => {
  const stats = deriveResultStats([entry('否则', 'start', 0, '')]);
  assert.deepEqual(stats, { wordsPlayed: 0, longestWord: null, bestWord: null, chengyuCount: 0, chainScore: 0 });
  assert.equal(deriveResultStats([]).wordsPlayed, 0);
});

test('chengyu are counted', () => {
  const stats = deriveResultStats([entry('x', 'start', 0, ''), entry('一心一意', 0, 5, 'sameCharacter', { isChengyu: true }), entry('意思', 1, 3)]);
  assert.equal(stats.chengyuCount, 1);
});

// ── vocabulary review ──────────────────────────────────────────────────────
test('review words carry tone-marked pinyin, a short meaning, the HSK level and the starting flag', () => {
  const words = reviewWords([entry('中国', 'start', 0, ''), entry('国家', 1, 12)]);
  assert.equal(words.length, 2);
  assert.equal(words[0].isStart, true);
  assert.equal(words[0].connection, null);
  assert.equal(words[1].pinyin, 'zhōng guó');
  assert.equal(words[1].meaning, 'China; Middle Kingdom');
  assert.equal(words[1].hskLevel, 1);
  assert.equal(words[1].connection, 'Same character +4');
});

test('the starting word is not offered for saving', () => {
  const words = reviewWords([entry('中国', 'start', 0, ''), entry('国家', 1, 12), entry('家人', 0, 8)]);
  assert.deepEqual(savableWords(words).map(w => w.hanzi), ['国家', '家人']);
});

test('an empty chain gives an empty review', () => {
  assert.deepEqual(reviewWords([]), []);
  assert.deepEqual(savableWords([]), []);
});

test('review captions name the link only, in both modes: no length bonus for a long word or an idiom', () => {
  const long = entry('一心一意', 0, 12, 'sameCharacter', { isChengyu: true });
  assert.equal(connectionCaption(long, 'learner'), 'Same character +4');
  assert.equal(connectionCaption(long, 'advanced'), 'Same character +4');
  assert.equal(connectionCaption(entry('x', 'start', 0, ''), 'learner'), null);
});

test('shortMeaning keeps the first two meanings', () => {
  assert.equal(shortMeaning('a; b; c'), 'a; b');
  assert.equal(shortMeaning('only'), 'only');
});

test('the save notice reports the real number of saved words and mentions duplicates', () => {
  assert.deepEqual(saveNotice(6, 6), { tone: 'success', title: 'Saved 6 words', detail: 'Added to My Vocabulary.' });
  assert.deepEqual(saveNotice(1, 1), { tone: 'success', title: 'Saved 1 word', detail: 'Added to My Vocabulary.' });
  assert.deepEqual(saveNotice(4, 6), { tone: 'success', title: 'Saved 4 words', detail: '2 were already in My Vocabulary.' });
  assert.deepEqual(saveNotice(5, 6), { tone: 'success', title: 'Saved 5 words', detail: '1 was already in My Vocabulary.' });
  assert.equal(saveNotice(0, 3).tone, 'info');
  assert.equal(saveNotice(0, 1).detail, 'That word is already saved.');
});
