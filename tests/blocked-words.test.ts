import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLOCKED_WORDS, BLOCKED_WORD_MESSAGE, evaluateMove, findValidMoves, isPlayableWord, scoreConnection, type WordEntry } from '../src/lib/gameRules';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { pickNewChainWord, pickOpeningWord } from '../src/lib/newChain';
import { parseDictionary } from '../party/src/dictionary';

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
const lookup = new Map(words.map(w => [w.simplified, w]));
const get = (key: string) => lookup.get(key)!;
const BLOCKED = ['哎唷', '哎哟', '啊哟'];

test('exactly 哎唷, 哎哟 and 啊哟 are blocked, nothing else', () => {
  assert.deepEqual([...BLOCKED_WORDS].sort(), [...BLOCKED].sort());
  for (const w of BLOCKED) assert.equal(isPlayableWord(w), false);
  for (const w of ['哎呀', '啊', '你好', '中国', '建立']) assert.equal(isPlayableWord(w), true, w);
  // a one-character word that is not on the whitelist is not a game word either, but that is the whitelist, not this block
  for (const w of ['唷', '哟', '林']) assert.equal(isPlayableWord(w), false, w);
  assert.equal(words.filter(w => !isPlayableWord(w.simplified)).length, BLOCKED.length);
});

test('the dictionary data is unchanged: the blocked words are still there, in both formats', () => {
  assert.equal(words.length, 106918);
  for (const w of BLOCKED) {
    assert.ok(get(w), w);
    const row = [w, get(w).pinyin, get(w).english, '', get(w).hskLevel ?? ''].join('\t');
    assert.deepEqual(parseDictionary(row).get(w), get(w));
  }
});

test('they have no continuation anyway: nothing in the dictionary follows them', () => {
  for (const w of BLOCKED) {
    const followers = words.filter(e => !BLOCKED_WORDS.has(e.simplified) && scoreConnection(get(w), e).type !== 'invalid');
    assert.equal(followers.length, 0, w);
  }
});

test('a blocked word is refused as a move, whatever the previous word and the time', () => {
  const prevs = ['可爱', '中国', '建立'].map(get);
  // 可爱 (ke3 ai4) → 哎唷 (ai1 yo1) would link by sound (ai4 → ai1, same sound, other tone) without the block
  assert.equal(scoreConnection(get('可爱'), get('哎唷')).type, 'differentTone');
  for (const prev of prevs) {
    for (const w of BLOCKED) {
      for (const t of [30, 20, 10, 1]) {
        const r = evaluateMove(prev, get(w), new Set([prev.simplified]), t, 30);
        assert.equal(r.valid, false, `${prev.simplified} → ${w} at ${t}`);
        assert.equal(r.reason, 'blocked');
        assert.notEqual(r.reason, 'not-found');
        assert.equal(r.totalScore, 0);
      }
    }
  }
});

test('the same links to other words score as the rules say (the block changes nothing else)', () => {
  const r = evaluateMove(get('可爱'), get('爱'), new Set(['可爱']), 30, 30);
  assert.equal(r.reason, 'copied-character');
  // the same sound to an allowed word: 可爱 → 爱好 (same character) 4 × 3 = 12 at 30 s
  const same = evaluateMove(get('可爱'), get('爱好'), new Set(['可爱']), 30, 30);
  assert.deepEqual([same.valid, same.connectionType, same.totalScore], [true, 'sameCharacter', 12]);
  // and a blocked word is not "not found": a word that really is missing keeps its own reason
  assert.equal(evaluateMove(get('可爱'), { ...get('爱好'), simplified: '爱好好' }, new Set(), 30, 30).reason, undefined);
  const ok = evaluateMove(get('中国'), get('国家'), new Set(['中国']), 30, 30);
  assert.deepEqual([ok.valid, ok.connectionType, ok.baseScore, ok.speedMultiplier, ok.totalScore], [true, 'sameCharacter', 4, 3, 12]);
  const fin = evaluateMove(get('中国'), get('火车'), new Set(['中国']), 15, 30);
  assert.deepEqual([fin.valid, fin.connectionType, fin.totalScore], [true, 'relatedInitial', 4]);
});

test('findValidMoves never offers a blocked word, even where it would link', () => {
  const prev = get('可爱');
  const raw = words.filter(e => scoreConnection(prev, e).type !== 'invalid' && e.simplified !== prev.simplified);
  assert.ok(raw.some(e => e.simplified === '哎唷'), 'without the block 哎唷 follows 可爱');
  const moves = findValidMoves(prev, words, new Set([prev.simplified]));
  assert.ok(moves.length > 0);
  for (const m of moves) assert.ok(!BLOCKED_WORDS.has(m.simplified), m.simplified);
  assert.equal(moves.length, raw.filter(e => !BLOCKED_WORDS.has(e.simplified)).length);
});

test('the computer never plays a blocked word (small fixed pool: the three blocked words plus control words)', () => {
  // 可爱 (ai4) is followed by 爱好 (same character) and 哎呀 (ai1); 啊 (a5) by 阿姨 (a1) and, without the block, 啊哟 (a1)
  const pool = ['哎唷', '哎哟', '啊哟', '爱好', '哎呀', '阿姨', '好人'].map(get);
  const cases: [string, string[]][] = [['可爱', ['爱好', '哎呀']], ['啊', ['阿姨']]];
  for (const [prevWord, expected] of cases) {
    const prev = get(prevWord);
    const used = new Set([prevWord]);
    // the blocked words do link by sound, so the filter is what keeps them out
    assert.ok(BLOCKED.some(b => scoreConnection(prev, get(b)).type !== 'invalid'), prevWord);
    assert.deepEqual(findValidMoves(prev, pool, used).map(m => m.simplified), expected);
    // deterministic: walk every index of the random pick instead of sampling, for every HSK limit
    const realRandom = Math.random;
    try {
      for (const level of [undefined, null, 1, 3, 4, 6]) {
        const seen = new Set<string>();
        for (const r of [0, 0.25, 0.5, 0.75, 0.999999]) {
          Math.random = () => r;
          const move = pickComputerMove(prev, pool, used, level);
          assert.ok(move, `${prevWord} level ${level}`);
          assert.ok(isPlayableWord(move.simplified), `${prevWord} → ${move.simplified}`);
          seen.add(move.simplified);
        }
        for (const m of seen) assert.ok(expected.includes(m), `${prevWord} → ${m}`);
      }
    } finally {
      Math.random = realRandom;
    }
  }
  // a chain that can only continue into a blocked word is a dead end for the computer
  assert.equal(pickComputerMove(get('啊'), ['啊哟'].map(get), new Set(['啊'])), null);
  // with the blocked words removed from the pool the result is the same (the block changes nothing else)
  const clean = pool.filter(w => !BLOCKED_WORDS.has(w.simplified));
  assert.deepEqual(findValidMoves(get('可爱'), clean, new Set(['可爱'])), findValidMoves(get('可爱'), pool, new Set(['可爱'])));
});

test('start words: neither the opening word nor a New Chain ever picks a blocked word, even when it is the only choice left', () => {
  const blocked = BLOCKED.map(get);
  assert.equal(pickOpeningWord(blocked), null);
  assert.equal(pickNewChainWord(blocked, new Set()), null);
  const used = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const w = pickNewChainWord(words, used)!;
    assert.ok(w && isPlayableWord(w.simplified) && !BLOCKED_WORDS.has(w.simplified));
    used.add(w.simplified);
  }
  for (let i = 0; i < 60; i++) assert.ok(!BLOCKED_WORDS.has(pickOpeningWord(words)!.simplified));
  const chain = readFileSync('src/lib/newChain.ts', 'utf8');
  assert.ok(chain.includes('isPlayableWord(w.simplified)') && chain.match(/isPlayableWord/g)!.length >= 3);
  for (const file of ['src/hooks/useGameState.ts', 'party/src/game.ts']) assert.match(readFileSync(file, 'utf8'), /pickOpeningWord|pickNewChainWord/, file);
});

test('the Worker uses the shared rule and distinguishes blocked and unknown words', () => {
  const src = readFileSync('party/src/game.ts', 'utf8');
  assert.match(src, /from '\.\.\/\.\.\/src\/lib\/gameRules'/);
  assert.match(src, /MOVE_ERROR_TEXT\[result\.reason/);
  assert.doesNotMatch(src, /result\.reason === 'not-found'/);
});

test('the message says what is true: allowed in the dictionary, not allowed in the game; offline and online the same', () => {
  assert.equal(BLOCKED_WORD_MESSAGE, 'Word not allowed: no possible follow-up');
  assert.doesNotMatch(BLOCKED_WORD_MESSAGE, /not found/i);
  // MoveFeedback imports React components (CSS modules), so it is checked as source like the other UI tests
  const feedback = readFileSync('src/components/MoveFeedback.tsx', 'utf8');
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf8'), /'blocked': BLOCKED_WORD_MESSAGE,/);
  assert.match(feedback, /case BLOCKED_WORD_MESSAGE: return MOVE_ERROR_TEXT\['blocked'\];/);
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf8'), /'not-found': 'Word not found in our dictionary.'/);
  assert.match(feedback, /case 'Word not found in dictionary': return MOVE_ERROR_TEXT\['not-found'\];/);
  // the offline board and the online board both show MOVE_ERROR_TEXT, so one text for the reason 'blocked'
  assert.match(readFileSync('src/components/GameBoard.tsx', 'utf8'), /MOVE_ERROR_TEXT\[/);
  assert.match(readFileSync('src/components/MultiplayerBoard.tsx', 'utf8'), /onlineMoveErrorText\(error\)/);
});
