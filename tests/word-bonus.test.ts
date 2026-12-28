import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  evaluateMove, hanCount, moveBreakdown, scoreConnection, calcSpeedMultiplier, wordBonus, WORD_BONUS_LABELS, type WordEntry,
} from '../src/lib/gameRules';
import { isVerifiedChengyu } from '../src/lib/chengyu';
import { connectionCaption, deriveResultStats, reviewWords, type ResultChainEntry } from '../src/lib/results';
import { parseDictionary } from '../party/src/dictionary';

// GAME-11, the word bonus: 1–2 Han characters +0 · 3–4 +1 · verified Chengyu +2 · 5 or more +3; only the highest, once, before the time factor.

const read = (p: string) => readFileSync(p, 'utf-8');
const json = JSON.parse(read('public/dictionary.json')) as WordEntry[];
const dictionary = new Map(json.map(e => [e.simplified, e]));
const real = (w: string) => { const e = dictionary.get(w); assert.ok(e, `${w} is missing from the dictionary`); return e; };
test('Han characters are counted by Unicode, not by UTF-16 units, syllables or other letters', () => {
  assert.equal(hanCount('朋友'), 2);
  assert.equal(hanCount('不可再生资源'), 6);
  assert.equal(hanCount('𠀀𠀁𠀂'), 3);               // CJK Extension B: two UTF-16 units each
  assert.equal('𠀀𠀁𠀂'.length, 6);
  assert.equal(hanCount('A一b2二 三'), 3);           // letters, digits and spaces are not counted
  assert.equal(hanCount('々'), 0);                    // an iteration mark is not a Chinese ideograph
  assert.equal(hanCount(''), 0);
  assert.equal(wordBonus('𠀀𠀁𠀂𠀃𠀄').points, 3);     // five astral characters are a long word
});

test('the six examples: 朋友 0, 图书馆 1, 公共汽车 1, 一举两得 2, 电子计算机 3, 不可再生资源 3', () => {
  const expected: [string, string, number][] = [
    ['朋友', 'none', 0], ['图书馆', 'length', 1], ['公共汽车', 'length', 1], ['一举两得', 'chengyu', 2], ['电子计算机', 'long', 3], ['不可再生资源', 'long', 3],
  ];
  for (const [hanzi, type, points] of expected) assert.deepEqual(wordBonus(hanzi), { type, points }, hanzi);
  assert.equal(isVerifiedChengyu('一举两得'), true);
  assert.equal(isVerifiedChengyu('公共汽车'), false);
});

test('1–2 characters +0, 3–4 +1, a verified Chengyu +2, 5 or more +3 always: highest only, never a sum', () => {
  assert.equal(wordBonus('中').points, 0);
  assert.equal(wordBonus('中国').points, 0);
  assert.equal(wordBonus('国务院').points, 1);
  assert.equal(wordBonus('国务院办').points, 1);
  assert.equal(wordBonus('一举两得').points, 2);                  // not 1 + 2
  assert.equal(wordBonus('一举两得啊').points, 3);               // five characters: long, whatever else
  assert.equal(wordBonus('').points, 0);
  assert.deepEqual(Object.keys(WORD_BONUS_LABELS).sort(), ['chengyu', 'length', 'long']);
});

test('only the verified list decides: the dictionary flag isChengyu changes nothing, for the bonus and for the results', () => {
  const prev = real('统一');
  for (const flag of [true, false]) {
    const idiom = evaluateMove(prev, { ...real('一举两得'), isChengyu: flag }, new Set(), 30, 30);
    assert.deepEqual([idiom.bonusType, idiom.bonusScore, idiom.totalScore], ['chengyu', 2, 18]);
    const plain = evaluateMove(real('中国'), { ...real('国务院'), isChengyu: flag }, new Set(), 30, 30);
    assert.deepEqual([plain.bonusType, plain.bonusScore, plain.totalScore], ['length', 1, 15]);
  }
  const bonusBody = read('src/lib/gameRules.ts');
  const fn = bonusBody.slice(bonusBody.indexOf('export function wordBonus'), bonusBody.indexOf('export function moveBreakdown'));
  assert.doesNotMatch(fn, /isChengyu\b/);
  const evalBody = bonusBody.slice(bonusBody.indexOf('export function evaluateMove'), bonusBody.indexOf('export function findValidMoves'));
  assert.doesNotMatch(evalBody, /isChengyu/);
  const results = read('src/lib/results.ts');
  assert.doesNotMatch(results.slice(results.indexOf('export function deriveResultStats'), results.indexOf('export interface ReviewWord')), /\.isChengyu/);
});

test('the bonus is added to the link once and multiplied by the time factor: (link + bonus) × 3 / 2 / 1', () => {
  const prev = real('统一');            // ends in 一: same character 4
  for (const [left, factor] of [[30, 3], [21, 3], [20, 2], [11, 2], [10, 1], [1, 1]] as const) {
    const r = evaluateMove(prev, real('一举两得'), new Set(), left, 30);
    assert.equal(r.speedMultiplier, factor);
    assert.deepEqual([r.baseScore, r.bonusScore, r.totalScore], [4, 2, (4 + 2) * factor]);
  }
  // every kind of link and every example at the three speeds
  const cases: [string, string, number, number][] = [   // prev, next, link, bonus
    ['中国', '国家', 4, 0], ['中国', '国务院', 4, 1], ['中国', '国家图书馆', 4, 3],
    ['森林', '临时', 3, 0], ['森林', '您好', 2, 0], ['女儿', '耳机', 3, 0],
  ];
  for (const [a, b, link, bonus] of cases) for (const left of [30, 20, 10]) {
    const r = evaluateMove(real(a), real(b), new Set(), left, 30);
    assert.deepEqual([r.baseScore, r.bonusScore], [link, bonus], `${a} → ${b}`);
    assert.equal(r.totalScore, (link + bonus) * calcSpeedMultiplier(left, 30));
  }
});

test('the bonus applies to every move of the real dictionary: total = (link + bonus) × factor, between 1 and 21, a one-character word has none', () => {
  let checked = 0;
  for (const prev of [real('中国'), real('时间'), real('文化')]) for (const w of json) {
    const link = scoreConnection(prev, w);
    if (link.type === 'invalid') continue;
    const r = evaluateMove(prev, w, new Set(), 25, 30);
    if (!r.valid) continue;   // blocked, already used
    assert.equal(r.bonusScore, wordBonus(w.simplified).points);
    assert.equal(r.totalScore, (r.baseScore + r.bonusScore) * 3);
    assert.ok(r.totalScore >= 1 && r.totalScore <= 21 && Number.isInteger(r.totalScore));
    if (w.wordLength === 1) assert.deepEqual([r.bonusScore, r.bonusType], [0, 'none']);
    checked++;
  }
  assert.ok(checked > 5000);
});

test('an invalid move carries no bonus and no points', () => {
  const r = evaluateMove(real('中国'), real('一举两得'), new Set(), 30, 30);
  assert.deepEqual([r.valid, r.bonusScore, r.bonusType, r.totalScore], [false, 0, 'none', 0]);
  const used = evaluateMove(real('中国'), real('国务院'), new Set(['国务院']), 30, 30);
  assert.deepEqual([used.valid, used.reason, used.bonusScore, used.totalScore], [false, 'already-used', 0, 0]);
});

test('the Worker scores the same: the same function, the bonus saved with the move, and identical results from its own dictionary', () => {
  const game = read('party/src/game.ts');
  assert.match(game, /bonusScore: result\.bonusScore, bonusType: result\.bonusType,/);
  assert.match(game, /const result = evaluateMove\(prevWord, entry, this\.usedWords, timeLeft, this\.state\.turnSeconds\);/);
  const tsv = json.map(w => [w.simplified, String(w.pinyin), String(w.english), w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t')).join('\n');
  const server = parseDictionary(tsv);
  for (const [a, b] of [['统一', '一举两得'], ['中国', '国家图书馆'], ['中国', '国务院'], ['中国', '国家']]) {
    assert.deepEqual(evaluateMove(server.get(a)!, server.get(b)!, new Set(), 22, 30), evaluateMove(real(a), real(b), new Set(), 22, 30), `${a} → ${b}`);
  }
});

test('the computer scores with the same rule and its choice of word is untouched', () => {
  const hook = read('src/hooks/useGameState.ts');
  assert.match(hook, /const result = evaluateMove\(afterWord, move, afterUsed, computerTimeRemaining, ts\);/);
  assert.match(hook, /bonusScore: result\.bonusScore, bonusType: result\.bonusType,/);
  assert.match(hook, /newScores\[player\] \+= result\.totalScore;/);
  // the pick does not look at points at all
  const computer = read('src/lib/computerPlayer.ts');
  assert.doesNotMatch(computer, /evaluateMove|wordBonus|isVerifiedChengyu|bonus/);
  assert.doesNotMatch(read('src/lib/newChain.ts'), /wordBonus|isVerifiedChengyu|bonusScore/);
});

// ── Feedback ───────────────────────────────────────────────────────────────────

test('the points line names the bonus kind and amount, the speed and the total; without a bonus it reads as before', () => {
  assert.equal(moveBreakdown(4, 3, 18, 2, 'chengyu'), 'Chengyu bonus +2 · (4 + 2) ×3 = +18');
  assert.equal(moveBreakdown(4, 3, 15, 1, 'length'), 'Word length bonus +1 · (4 + 1) ×3 = +15');
  assert.equal(moveBreakdown(2, 2, 10, 3, 'long'), 'Word length bonus +3 · (2 + 3) ×2 = +10');
  assert.equal(moveBreakdown(4, 3, 12), '4 × 3 speed = +12 pts');
  assert.equal(moveBreakdown(4, 3, 12, 0, 'none'), '4 × 3 speed = +12 pts');
});

test('every board shows it, also inside the New Chain message, and an old online move without the fields shows no bonus', () => {
  const board = read('src/components/GameBoard.tsx');
  assert.equal(board.match(/result\.bonusScore, result\.bonusType\)/g)?.length, 1);
  assert.match(board, /moveBreakdown\(ownMove\.baseScore, ownMove\.speedMultiplier, ownMove\.totalScore, ownMove\.bonusScore, ownMove\.bonusType\)/);
  const online = read('src/components/MultiplayerBoard.tsx');
  assert.match(online, /const bonus = scored\?\.bonusScore \?\? 0;/);
  assert.match(online, /const bonusType = scored\?\.bonusType \?\? 'none';/);
  assert.equal(online.match(/moveBreakdown\(points, scored\.speedMultiplier, scored\.score, bonus, bonusType\)/g)?.length, 2);   // the notice and the banner
  for (const file of ['src/hooks/useMultiplayerGame.ts', 'src/hooks/useGameState.ts', 'party/src/game.ts']) assert.match(read(file), /bonusScore\?: number;/, file);
});

test('the review shows the bonus beside the link and the speed, and the Chengyu statistic counts verified ones only', () => {
  const entry = (hanzi: string, extra: Partial<ResultChainEntry>, flag = false): ResultChainEntry => {
    const w = real(hanzi);
    return { word: { simplified: w.simplified, pinyin: w.pinyin, english: w.english, wordLength: w.wordLength, isChengyu: flag, hskLevel: w.hskLevel }, playedBy: 0, score: 0, connectionType: 'sameCharacter', ...extra };
  };
  assert.equal(connectionCaption(entry('一举两得', { speedMultiplier: 3, bonusScore: 2, bonusType: 'chengyu' })), 'Same Character +4 · Chengyu +2 · ×3');
  assert.equal(connectionCaption(entry('国务院', { speedMultiplier: 1, bonusScore: 1, bonusType: 'length' })), 'Same Character +4 · Word length +1 · ×1');
  assert.equal(connectionCaption(entry('国家', { speedMultiplier: 2, bonusScore: 0, bonusType: 'none' })), 'Same Character +4 · ×2');
  assert.equal(connectionCaption(entry('国家', { speedMultiplier: 2 })), 'Same Character +4 · ×2');
  const chain: ResultChainEntry[] = [
    entry('中国', { playedBy: 'start' }),
    entry('国务院', { score: 15 }, true),                 // flagged by the dictionary, not verified
    entry('一举两得', { score: 18 }, false),              // verified, not flagged
  ];
  assert.equal(deriveResultStats(chain).chengyuCount, 1);
  assert.deepEqual(reviewWords([entry('一举两得', { speedMultiplier: 3, bonusScore: 2, bonusType: 'chengyu' })]).map(w => w.connection), ['Same Character +4 · Chengyu +2 · ×3']);
});

test('the help text and the rules doc state the bonus from the rules, and the best move is 21', async () => {
  const { MOST_POINTS, WORD_BONUS_TEXT } = await import('../src/lib/howToPlay');
  assert.equal(MOST_POINTS, 21);
  assert.deepEqual(WORD_BONUS_TEXT, { length: '3–4 characters +1', chengyu: 'a verified Chengyu +2', long: '5 or more characters +3' });
  const rules = read('PINYIN-RULES.md');
  assert.match(rules, /### Word bonus \(GAME-11\)/);
  assert.match(rules, /朋友 0, 图书馆 1, 公共汽车 1, 一举两得 2, 电子计算机 3, 不可再生资源 3/);
  assert.match(rules, /\*\*Total = \(link \+ word bonus\) × time factor\*\*/);
  assert.doesNotMatch(rules, /no length bonus|between 1 and 12/);
});

test('all acceptance totals, extended lengths and replay protection including result totals', () => {
  const examples: [string, number[]][] = [
    ['朋友', [4, 8, 12]], ['图书馆', [5, 10, 15]], ['公共汽车', [5, 10, 15]],
    ['一举两得', [6, 12, 18]], ['电子计算机', [7, 14, 21]], ['不可再生资源', [7, 14, 21]],
    ['百闻不如一见', [7, 14, 21]], ['醉翁之意不在酒', [7, 14, 21]], ['一家人不说两家话', [7, 14, 21]],
  ];
  for (const [hanzi, totals] of examples) {
    const word = real(hanzi);
    const prev = json.find(w => w.lastChar === word.firstChar && w.simplified !== hanzi)!;
    for (const [i, left] of [10, 20, 30].entries()) {
      const result = evaluateMove(prev, word, new Set(), left, 30);
      assert.equal(result.totalScore, totals[i]);
      const replay = evaluateMove(prev, word, new Set([hanzi]), left, 30);
      assert.deepEqual([replay.valid, replay.totalScore, replay.bonusScore], [false, 0, 0]);
      const stats = deriveResultStats([{ ...result, word, playedBy: 0, score: result.totalScore }]);
      assert.equal(stats.chainScore, totals[i]);
      assert.equal(stats.bestWord?.score, totals[i]);
    }
  }
  for (const phrase of ['一日不见如隔三秋', '一二三四五六七八九']) {
    assert.equal(wordBonus(phrase).points, 3);
    assert.equal(dictionary.has(phrase), false);
  }
});
