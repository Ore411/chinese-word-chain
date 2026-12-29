import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  evaluateMove, hanCount, moveBreakdown, scoreConnection, calcTimeBonus, wordBonus, WORD_BONUS_LABELS, type WordEntry,
} from '../src/lib/gameRules';
import { isVerifiedChengyu } from '../src/lib/chengyu';
import { connectionCaption, deriveResultStats, reviewWords, type ResultChainEntry } from '../src/lib/results';
import { parseDictionary } from '../party/src/dictionary';

// GAME-11, the word bonus: 1–2 Han characters +0 · 3–4 +1 · verified Chengyu +2 · 5 or more +2 (GAME-18); only the highest, once, next to the link, the level bonus (GAME-22) and the time bonus.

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
  assert.equal(wordBonus('𠀀𠀁𠀂𠀃𠀄').points, 2);     // five astral characters are a long word
});

test('the six examples: 朋友 0, 图书馆 1, 公共汽车 1, 一举两得 2, 电子计算机 2, 不可再生资源 2', () => {
  const expected: [string, string, number][] = [
    ['朋友', 'none', 0], ['图书馆', 'length', 1], ['公共汽车', 'length', 1], ['一举两得', 'chengyu', 2], ['电子计算机', 'long', 2], ['不可再生资源', 'long', 2],
  ];
  for (const [hanzi, type, points] of expected) assert.deepEqual(wordBonus(hanzi), { type, points }, hanzi);
  assert.equal(isVerifiedChengyu('一举两得'), true);
  assert.equal(isVerifiedChengyu('公共汽车'), false);
});

test('1–2 characters +0, 3–4 +1, a verified Chengyu +2, 5 or more +2 always: highest only, never a sum', () => {
  assert.equal(wordBonus('中').points, 0);
  assert.equal(wordBonus('中国').points, 0);
  assert.equal(wordBonus('国务院').points, 1);
  assert.equal(wordBonus('国务院办').points, 1);
  assert.equal(wordBonus('一举两得').points, 2);                  // not 1 + 2
  assert.equal(wordBonus('一举两得啊').points, 2);               // five characters: long, whatever else
  assert.equal(wordBonus('').points, 0);
  assert.deepEqual(Object.keys(WORD_BONUS_LABELS).sort(), ['chengyu', 'length', 'long']);
});

test('only the verified list decides: the dictionary flag isChengyu changes nothing, for the bonus and for the results', () => {
  const prev = real('统一');
  for (const flag of [true, false]) {
    const idiom = evaluateMove(prev, { ...real('一举两得'), isChengyu: flag }, new Set(), 30, 30);
    assert.deepEqual([idiom.bonusType, idiom.bonusScore, idiom.totalScore], ['chengyu', 2, 9]);
    const plain = evaluateMove(real('中国'), { ...real('国务院'), isChengyu: flag }, new Set(), 30, 30);
    assert.deepEqual([plain.bonusType, plain.bonusScore, plain.totalScore], ['length', 1, 8]);
  }
  const bonusBody = read('src/lib/gameRules.ts');
  const fn = bonusBody.slice(bonusBody.indexOf('export function wordBonus'), bonusBody.indexOf('export function moveBreakdown'));
  assert.doesNotMatch(fn, /isChengyu\b/);
  const evalBody = bonusBody.slice(bonusBody.indexOf('export function evaluateMove'), bonusBody.indexOf('export function findValidMoves'));
  assert.doesNotMatch(evalBody, /isChengyu/);
  const results = read('src/lib/results.ts');
  assert.doesNotMatch(results.slice(results.indexOf('export function deriveResultStats'), results.indexOf('export interface ReviewWord')), /\.isChengyu/);
});

test('the bonus is added once and never multiplied: link + bonus + level + time bonus 2 / 1 / 0', () => {
  const prev = real('统一');            // ends in 一: same character 4; 一举两得 is Intermediate
  for (const [left, time] of [[30, 2], [16, 2], [15, 1], [6, 1], [5, 0], [1, 0]] as const) {
    const r = evaluateMove(prev, real('一举两得'), new Set(), left, 30);
    assert.equal(r.timeBonus, time);
    assert.deepEqual([r.baseScore, r.bonusScore, r.levelBonus, r.totalScore], [4, 2, 1, 4 + 2 + 1 + time]);
  }
  // every kind of link and every example at the three time bonuses
  const cases: [string, string, number, number, number][] = [   // prev, next, link, bonus, level
    ['中国', '国家', 4, 0, 0], ['中国', '国务院', 4, 1, 1], ['中国', '国家图书馆', 4, 2, 1],
    ['森林', '临时', 3, 0, 1], ['森林', '您好', 2, 0, 0], ['女儿', '耳机', 3, 0, 0],
  ];
  for (const [a, b, link, bonus, level] of cases) for (const left of [30, 15, 5]) {
    const r = evaluateMove(real(a), real(b), new Set(), left, 30);
    assert.deepEqual([r.baseScore, r.bonusScore, r.levelBonus], [link, bonus, level], `${a} → ${b}`);
    assert.equal(r.totalScore, link + bonus + level + calcTimeBonus(left, 30));
  }
});

test('the bonus applies to every move of the real dictionary: total = link + bonus + level + time bonus, between 1 and 10, a one-character word has none', () => {
  let checked = 0;
  for (const prev of [real('中国'), real('时间'), real('文化')]) for (const w of json) {
    const link = scoreConnection(prev, w);
    if (link.type === 'invalid') continue;
    const r = evaluateMove(prev, w, new Set(), 25, 30);
    if (!r.valid) continue;   // blocked, already used
    assert.equal(r.bonusScore, wordBonus(w.simplified).points);
    assert.equal(r.totalScore, r.baseScore + r.bonusScore + r.levelBonus + 2);
    assert.ok(r.totalScore >= 1 && r.totalScore <= 10 && Number.isInteger(r.totalScore));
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

test('the points line names the link, the bonus kind and amount, the time bonus and the total', () => {
  assert.equal(moveBreakdown(4, 2, 10, 2, 'chengyu', 2), '4 link + 2 Chengyu + 2 Advanced + 2 time = +10 pts');
  assert.equal(moveBreakdown(4, 2, 8, 1, 'length', 1), '4 link + 1 word length + 1 Intermediate + 2 time = +8 pts');
  assert.equal(moveBreakdown(2, 1, 5, 2, 'long'), '2 link + 2 word length + 1 time = +5 pts');
  assert.equal(moveBreakdown(4, 2, 6), '4 link + 2 time = +6 pts');
  assert.equal(moveBreakdown(4, 0, 4, 0, 'none', 0), '4 link + 0 time = +4 pts');
});

test('every board shows it, also inside the New Chain message, and an old online move without the fields shows no bonus', () => {
  const board = read('src/components/GameBoard.tsx');
  assert.equal(board.match(/result\.bonusScore, result\.bonusType, result\.levelBonus\)/g)?.length, 1);
  assert.match(board, /moveBreakdown\(ownMove\.baseScore, ownMove\.timeBonus, ownMove\.totalScore, ownMove\.bonusScore, ownMove\.bonusType, ownMove\.levelBonus\)/);
  const online = read('src/components/MultiplayerBoard.tsx');
  assert.match(online, /const bonus = scored\?\.bonusScore \?\? 0;/);
  assert.match(online, /const bonusType = scored\?\.bonusType \?\? 'none';/);
  assert.equal(online.match(/moveBreakdown\(points, scored\.timeBonus, scored\.score, bonus, bonusType, scored\.levelBonus\)/g)?.length, 2);   // the notice and the banner
  for (const file of ['src/hooks/useMultiplayerGame.ts', 'src/hooks/useGameState.ts', 'party/src/game.ts']) assert.match(read(file), /bonusScore\?: number;/, file);
});

test('the review shows the bonus beside the link and the time bonus, and the Chengyu statistic counts verified ones only', () => {
  const entry = (hanzi: string, extra: Partial<ResultChainEntry>, flag = false): ResultChainEntry => {
    const w = real(hanzi);
    return { word: { simplified: w.simplified, pinyin: w.pinyin, english: w.english, wordLength: w.wordLength, isChengyu: flag, hskLevel: w.hskLevel }, playedBy: 0, score: 0, connectionType: 'sameCharacter', ...extra };
  };
  assert.equal(connectionCaption(entry('一举两得', { timeBonus: 2, bonusScore: 2, bonusType: 'chengyu' })), 'Same Character +4 · Chengyu +2 · Time +2');
  assert.equal(connectionCaption(entry('国务院', { timeBonus: 0, bonusScore: 1, bonusType: 'length' })), 'Same Character +4 · Word length +1');
  assert.equal(connectionCaption(entry('国家', { timeBonus: 1, bonusScore: 0, bonusType: 'none' })), 'Same Character +4 · Time +1');
  assert.equal(connectionCaption(entry('国家', { timeBonus: 1 })), 'Same Character +4 · Time +1');
  const chain: ResultChainEntry[] = [
    entry('中国', { playedBy: 'start' }),
    entry('国务院', { score: 8 }, true),                 // flagged by the dictionary, not verified
    entry('一举两得', { score: 9 }, false),              // verified, not flagged
  ];
  assert.equal(deriveResultStats(chain).chengyuCount, 1);
  assert.deepEqual(reviewWords([entry('一举两得', { timeBonus: 2, bonusScore: 2, bonusType: 'chengyu' })]).map(w => w.connection), ['Same Character +4 · Chengyu +2 · Time +2']);
});

test('the help text and the rules doc state the bonus from the rules, and the best move is 10', async () => {
  const { MOST_POINTS, WORD_BONUS_TEXT } = await import('../src/lib/howToPlay');
  assert.equal(MOST_POINTS, 10);
  assert.deepEqual(WORD_BONUS_TEXT, { length: '3–4 characters +1', chengyu: 'a verified Chengyu +2', long: '5 or more characters +2' });
  const rules = read('PINYIN-RULES.md');
  assert.match(rules, /### Word bonus \(GAME-11\)/);
  assert.match(rules, /朋友 0, 图书馆 1, 公共汽车 1, 一举两得 2, 电子计算机 2, 不可再生资源 2/);
  assert.match(rules, /\*\*Total = link \+ word bonus \+ level bonus \+ time bonus\*\*/);
  assert.doesNotMatch(rules, /no length bonus|between (?:1|2) and (?:12|21)|count twice|LINK_FACTOR/);
});

test('all acceptance totals, extended lengths and replay protection including result totals', () => {
  const examples: [string, number[]][] = [
    ['朋友', [4, 5, 6]], ['图书馆', [5, 6, 7]], ['公共汽车', [5, 6, 7]],                                      // Beginner
    ['一举两得', [7, 8, 9]], ['电子计算机', [7, 8, 9]], ['不可再生资源', [7, 8, 9]],                          // Intermediate +1
    ['百闻不如一见', [7, 8, 9]], ['醉翁之意不在酒', [7, 8, 9]], ['一家人不说两家话', [7, 8, 9]],
    ['国色天香', [8, 9, 10]], ['国内生产总值', [8, 9, 10]],                                                   // Advanced +2
  ];
  for (const [hanzi, totals] of examples) {
    const word = real(hanzi);
    const prev = json.find(w => w.lastChar === word.firstChar && w.simplified !== hanzi)!;
    for (const [i, left] of [5, 15, 30].entries()) {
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
    assert.equal(wordBonus(phrase).points, 2);
    assert.equal(dictionary.has(phrase), false);
  }
});
