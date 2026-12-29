import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findValidMoves, isPlayableWord, scoreConnection, type WordEntry } from '../src/lib/gameRules';
import {
  NEW_CHAIN_DETAIL, NEW_CHAIN_TITLE, countFollowers, followerCounts, isDeadEnd, nextActivePlayer,
  pickNewChainWord, pickOpeningWord, registerFailure, type FlowPlayer,
} from '../src/lib/newChain';

// New Chain (GAME-09): the chain is replaced when it is a real dead end (at once, nobody loses anything) or when every active player failed on the same
// word, one after the other. The pure parts live in src/lib/newChain.ts and are shared by the browser and the Worker.

const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
const real = new Map(dict.map(w => [w.simplified, w]));
const get = (w: string) => { const e = real.get(w); assert.ok(e, w); return e; };

let counter = 0;
/** A made-up word: unique characters, the pinyin given, two syllables unless more are written. */
function made(pinyin: string, hskLevel: number | null = null): WordEntry {
  const n = pinyin.split(' ').length;
  const chars = Array.from({ length: n }, () => String.fromCodePoint(0x5000 + counter++));
  return { simplified: chars.join(''), pinyin, english: '', firstChar: chars[0], lastChar: chars[n - 1], wordLength: n, isChengyu: false, hskLevel };
}
const names = (list: WordEntry[]) => new Set(list.map(w => w.simplified));

// ── Counting the follow-ups ───────────────────────────────────────────────────

test('the follow-up count equals the brute-force list of legal moves (all and HSK 1–4), the word itself and the used words never counted', () => {
  const sample = dict.filter((_, i) => i % 1700 === 0).slice(0, 60);
  assert.ok(sample.length >= 50);
  let seed = 7;
  const rnd = (n: number) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  for (const word of sample) {
    const used = new Set([word.simplified, ...Array.from({ length: 40 }, () => dict[rnd(dict.length)].simplified)]);
    const moves = findValidMoves(word, dict, used);
    const f = followerCounts(dict, word, used);
    assert.equal(f.all, moves.length, `${word.simplified} ${word.pinyin}`);
    assert.equal(f.known, moves.filter(m => m.hskLevel !== null && m.hskLevel <= 4).length, word.simplified);
    // the same answer when the word has not been added to the used words yet: it never follows itself
    const usedWithout = new Set([...used].filter(u => u !== word.simplified));
    assert.equal(countFollowers(dict, word, usedWithout), moves.length, word.simplified);
  }
});

test('a dead end is a word with no unused follow-up: dictionary, whitelist, engine and used words decide', () => {
  const a = made('lin2 shi2'), b = made('shi2 jian1'), c = made('shi4 chang3');
  const small = [a, b, c];
  assert.equal(isDeadEnd(small, a, new Set([a.simplified])), false);                              // b follows a (shi → shi)
  assert.equal(isDeadEnd(small, a, new Set([a.simplified, b.simplified, c.simplified])), true);   // everything that connects is used
  assert.equal(isDeadEnd(small, b, new Set([b.simplified])), true);                              // nothing starts with jian, qian, xian …
  assert.equal(countFollowers(small, a, new Set([a.simplified])), 2);                            // b (same syllable) and c (Similar Sound: both Tongue Tip, the same final)
});

test('the blocked yo words are a dead end for the chain: nothing connects after them', () => {
  for (const w of ['哎唷', '哎哟', '啊哟']) {
    assert.equal(isPlayableWord(w), false);
    assert.equal(countFollowers(dict, get(w), new Set([w])), 0, w);
  }
});

// ── The new starting word ─────────────────────────────────────────────────────

test('the word itself never counts as its own follow-up: with only 妈妈 left there is no start', () => {
  const mama = get('妈妈');
  const mashang = get('马上');
  assert.ok(scoreConnection(mama, mama).type !== 'invalid', 'the sound alone would let 妈妈 follow itself');
  assert.equal(countFollowers([mama, mashang], mama, new Set()), 1);                                   // 马上 only
  assert.equal(countFollowers([mama], mama, new Set()), 0);
  assert.equal(pickNewChainWord([mama], new Set()), null);
  assert.equal(pickNewChainWord([mama, mashang], new Set([mashang.simplified])), null);              // 马上 is used, 妈妈 would have to follow itself
  assert.equal(pickNewChainWord([mama, mashang], new Set())?.simplified, '妈妈');                     // 马上 has no follow-up, 妈妈 has one
  assert.equal(pickOpeningWord([mama]), null);
  assert.equal(pickOpeningWord([mama, mashang], new Set(), () => 0)?.simplified, '妈妈');
});

test('the shortlist never hides a start: 80 words with many follow-ups that are all used up come first, the one live start is still found', () => {
  for (const hsk of [1, null]) {
    const followers = Array.from({ length: 50 }, () => made('ba1 lüe4', hsk));
    const dead = Array.from({ length: 80 }, () => made('zu1 ba4', hsk));      // each looks like 50 follow-ups (ba …), all of them used
    const live = made('nü3 ga4', hsk);
    const partner = made('ga1 lüe4', hsk);                                      // the one follow-up of `live`
    const all = [...followers, ...dead, live, partner];
    const used = names(followers);
    const picked = pickNewChainWord(all, used, () => 0.5);
    assert.equal(picked?.simplified, live.simplified, `hsk ${hsk}`);
    for (let i = 0; i < 20; i++) assert.equal(pickNewChainWord(all, used, Math.random)?.simplified, live.simplified);
  }
});

test('when no longer word is left, a whitelisted one-character word can still start the chain', () => {
  const hao = get('好'), hao4 = get('号');
  const deadEnds = [made('zu1 ba4'), made('zu1 ba4')];
  const picked = pickNewChainWord([...deadEnds, hao, hao4], new Set(), () => 0);
  assert.ok(picked && [hao.simplified, hao4.simplified].includes(picked.simplified));
  assert.equal(isPlayableWord(picked!.simplified), true);
  assert.equal(pickNewChainWord([hao], new Set()), null);                      // nothing left that follows it
  assert.equal(pickNewChainWord([made('wo3'), made('ni3')], new Set()), null);   // made-up single characters are not on the whitelist
});

test('the answers a learner knows weigh first: 3 follow-ups of HSK 1–4 beat 5 others', () => {
  const rare = Array.from({ length: 5 }, () => made('ba1 lüe4', null));
  const known = Array.from({ length: 3 }, () => made('ga1 lüe4', 1));
  const moreAnswers = made('zu1 ba4', 1);          // 5 answers, none of them in HSK 1–4
  const knownAnswers = made('zu1 ga4', 1);         // 3 answers, all in HSK 1–4
  const all = [...rare, ...known, moreAnswers, knownAnswers];
  assert.deepEqual(followerCounts(all, moreAnswers, new Set()), { all: 5, known: 0 });
  assert.deepEqual(followerCounts(all, knownAnswers, new Set()), { all: 3, known: 3 });
  assert.equal(pickNewChainWord(all, new Set(), () => 0)?.simplified, knownAnswers.simplified);
});

test('real dictionary: new starting words are unused, playable, in HSK 1–4, have answers, and never repeat as the used words grow', () => {
  const used = new Set<string>();
  let rolled = 0;
  for (let i = 0; i < 120; i++) {
    const word = pickNewChainWord(dict, used, () => (rolled = (rolled * 1103515245 + 12345) >>> 0) / 4294967296);
    assert.ok(word, `pick ${i}`);
    assert.ok(!used.has(word.simplified), `${word.simplified} was used`);
    assert.ok(isPlayableWord(word.simplified));
    assert.equal(word.wordLength, 2);
    assert.ok(word.hskLevel !== null && word.hskLevel <= 4, word.simplified);
    const f = followerCounts(dict, word, used);
    assert.ok(f.all > 0 && f.known > 0, `${word.simplified} ${JSON.stringify(f)}`);
    assert.equal(f.all, findValidMoves(word, dict, new Set([...used, word.simplified])).length);
    used.add(word.simplified);
  }
});

test('real dictionary: a new start offers more answers than a typical word (it is chosen for its follow-ups)', () => {
  const used = new Set<string>();
  const picked = Array.from({ length: 12 }, () => { const w = pickNewChainWord(dict, used)!; used.add(w.simplified); return countFollowers(dict, w, used); });
  const typical = dict.filter((_, i) => i % 211 === 0).map(w => countFollowers(dict, w, used)).sort((a, b) => a - b);
  const median = typical[Math.floor(typical.length / 2)];
  for (const n of picked) assert.ok(n > median, `${n} vs median ${median}`);
});

test('the opening word of a game has follow-ups too, and a game without any word does not invent one', () => {
  for (let i = 0; i < 30; i++) {
    const w = pickOpeningWord(dict)!;
    assert.ok(w && w.wordLength === 2 && w.hskLevel !== null && w.hskLevel <= 4);
    assert.ok(countFollowers(dict, w, new Set([w.simplified])) > 0, w.simplified);
  }
  assert.equal(pickOpeningWord([]), null);
  assert.equal(pickNewChainWord([], new Set()), null);
  for (const file of ['src/hooks/useGameState.ts', 'party/src/game.ts']) assert.ok(!/dict\[0\]|dictionary\[0\]/.test(readFileSync(file, 'utf-8')), file);
});

// ── Failures, turn order, elimination ─────────────────────────────────────────

const seats = (n: number, out: number[] = []): FlowPlayer[] => Array.from({ length: n }, (_, index) => ({ index, eliminated: out.includes(index) }));

test('the turn order continues after the last actor and skips players who are out', () => {
  assert.equal(nextActivePlayer(0, seats(3)), 1);
  assert.equal(nextActivePlayer(2, seats(3)), 0);
  assert.equal(nextActivePlayer(0, seats(3, [1])), 2);
  assert.equal(nextActivePlayer(1, seats(3, [1])), 2);        // the one who is out was the last actor
  assert.equal(nextActivePlayer(0, seats(1)), 0);              // practice: always you
  assert.equal(nextActivePlayer(0, seats(2)), 1);              // against the computer: you, then the computer
});

test('all active players fail one after the other on the same word: the chain is replaced, in every table size', () => {
  for (const n of [1, 2, 3, 6, 10]) {
    let series: number[] = [];
    for (let who = 0; who < n; who++) {
      const r = registerFailure(series, who, seats(n));
      series = r.series;
      assert.equal(r.allFailed, who === n - 1, `${n} players, failure ${who + 1}`);
    }
  }
});

test('one player fails, the next succeeds: the series is cleared (the caller clears it on every word in time), so one more failure is again only the first', () => {
  let r = registerFailure([], 0, seats(2));
  assert.deepEqual([r.series, r.allFailed], [[0], false]);
  // the word of player 1 comes in time: nothing is carried over
  r = registerFailure([], 1, seats(2));
  assert.deepEqual([r.series, r.allFailed], [[1], false]);
  assert.equal(registerFailure(r.series, 0, seats(2)).allFailed, true);   // both failed on the same word, one after the other
});

test('a player who is put out during the series: only the players still in the game must have failed', () => {
  // A, B, C. A fails, then B fails and is put out: C has not failed yet
  let r = registerFailure([], 0, seats(3));
  r = registerFailure(r.series, 1, seats(3, [1]));
  assert.deepEqual([r.series, r.allFailed], [[0], false]);
  // C fails: A and C are the active players, both have failed
  r = registerFailure(r.series, 2, seats(3, [1]));
  assert.deepEqual([r.series, r.allFailed], [[0, 2], true]);
  // the last failing player is put out and everybody else already failed
  r = registerFailure([0, 1], 2, seats(3, [2]));
  assert.equal(r.allFailed, true);
  // a player who was out before does not need to fail
  assert.equal(registerFailure([0], 2, seats(3, [1])).allFailed, true);
  assert.equal(registerFailure([], 0, seats(3, [1, 2])).allFailed, true);   // the last one left
  assert.equal(registerFailure([0], 0, seats(2)).allFailed, false);          // a repeated failure of the same player is not a series of everyone
});

test('the message of a New Chain', () => {
  assert.equal(NEW_CHAIN_TITLE, 'New Chain – 新的接龙');
  assert.deepEqual(Object.keys(NEW_CHAIN_DETAIL).sort(), ['all-failed', 'dead-end']);
});

// ── The game flows use these functions, in every mode ─────────────────────────

const read = (p: string) => readFileSync(p, 'utf-8');

test('browser: all modes go through one flow; a dead end is a New Chain at once, a failure goes on to the next player, only all failures replace the chain', () => {
  const hook = read('src/hooks/useGameState.ts');
  assert.match(hook, /from '@\/lib\/newChain'/);
  assert.equal(hook.match(/isDeadEnd\(/g)?.length, 2);                              // after a move of yours and after a move of the computer
  assert.match(hook, /newChain\('dead-end'/);
  assert.match(hook, /registerFailure\(failedRef\.current, who, seats\)/);
  assert.match(hook, /if \(allFailed\) \{\s+flow\.newChain\('all-failed', next/);
  assert.match(hook, /failedRef\.current = \[\];/);
  // a refused word is only shown: it never ends the turn, costs a life or touches the series
  const reject = hook.slice(hook.indexOf('const reject ='), hook.indexOf('lookupSubmission(simplified'));
  assert.ok(reject.includes('setLastMoveResult'));
  assert.ok(!/handleTimeout|failedRef|setLives|newChain/.test(reject));
  const submit = hook.slice(hook.indexOf('const submitWord'), hook.indexOf('const finishGame'));
  assert.ok(!/isLivesMode/.test(submit));
  assert.equal(submit.match(/handleTimeoutRef/g), null);
  // no life is lost for a dead end: lives change only in the time-out handler
  const lifeWrites = hook.match(/setLives\(/g) ?? [];
  assert.equal(lifeWrites.length, 3);   // the start of a game, the time-out handler, and the reset on leaving
});

test('browser: a New Chain keeps scores, lives, the history and the used words, and only adds a starting word', () => {
  const hook = read('src/hooks/useGameState.ts');
  const body = hook.slice(hook.indexOf('newChain(reason: NewChainReason'), hook.indexOf('computerMove(afterWord: WordEntry'));
  assert.match(body, /usedSet\(chainNow\)/);                                        // the words of the whole history are used
  assert.match(body, /const withStart = \[\.\.\.chainNow, entry\]/);                  // history kept, the start joins it
  assert.match(body, /playedBy: 'start', score: 0, connectionType: '', timeBonus: 0, newChain: reason/);
  assert.ok(!/setScores|setLives|setPlayerTurnsLeft/.test(body));
  assert.match(body, /flow\.handOver\(next, word, withStart/);                       // a new clock for the next player
  assert.match(body, /setGameOverReason\('exhausted'\)/);                             // every chain used up: a controlled end
});

test('Worker: authoritative New Chain, one write for state and used words, a clock that resumes, a turn id for every turn', () => {
  const server = read('party/src/game.ts');
  assert.match(server, /from '\.\.\/\.\.\/src\/lib\/newChain'/);
  assert.match(server, /isDeadEnd\(this\.dict, entry, this\.usedWords\)/);
  assert.match(server, /registerFailure\(this\.state\.failedPlayers, player\.index, this\.state\.players\)/);
  assert.match(server, /beginNewChain\('dead-end', player\.index\)/);
  assert.match(server, /beginNewChain\('all-failed', player\.index\)/);
  // a New Chain leaves scores, lives, strikes and the chain history alone
  const begin = server.slice(server.indexOf('private beginNewChain'), server.indexOf('private advanceToNextPlayer'));
  assert.ok(!/\.score|\.lives|\.timeouts|\.eliminated|chain = /.test(begin));
  assert.match(begin, /this\.usedWords\.add\(word\.simplified\)/);
  assert.match(begin, /this\.state\.chain\.push\(/);
  assert.match(begin, /this\.startTimer\(\)/);
  // atomic save and restore
  assert.match(server, /this\.ctx\.storage\.put\(\{ state: this\.state, usedWords: \[\.\.\.this\.usedWords\] \}\)/);
  assert.match(server, /this\.ctx\.storage\.get<RoomState \| string\[\]>\(\['state', 'usedWords', 'reserved'\]\)/);
  assert.match(server, /await this\.resumeTurn\(\)/);
  assert.match(server, /this\.startTimer\(left, deadline\)/);
  // turn ids: the timer, the time-out and a word each check the turn they belong to
  assert.match(server, /serial !== this\.state\.turnId/);
  assert.match(server, /turnId !== this\.state\.turnId/);
  assert.match(server, /if \(seconds === undefined\) this\.state\.turnId \+= 1;/);
  // no blind starting word
  assert.match(server, /No starting word available/);
});

test('client sends the turn id with every word', () => {
  assert.match(read('src/hooks/useMultiplayerGame.ts'), /JSON\.stringify\(\{ type: 'play', word, turnId \}\)/);
});
