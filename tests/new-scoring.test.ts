import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  evaluateMove, scoreConnection, calcSpeedMultiplier, wordLengthBonus, moveBreakdown, findValidMoves,
  CONNECTION_POINTS, SINGLE_WORD_POINTS, type WordEntry,
} from '../src/lib/gameRules';
import { parseDictionary } from '../party/src/dictionary';
import { connectionCaption, type ResultChainEntry } from '../src/lib/results';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { popupLabel, popupPoints } from '../src/lib/scorePopup';

// The new scoring (24.12.2026), checked against the real dictionary with real Chinese words:
//   link: same character 3 · same sound (same or different tone) 2 · related initial + same final 1 · same final alone 1 (best hit only)
//   one-character word: 0.5 × the normal time factor (1.5 / 1 / 0.5), no length bonus; copying the last character is invalid
//   2/3/4/5/6 syllables: +0/+1/+2/+3/+4
//   (link + bonus) × time factor: a 30 s turn gives ×3 for 30–21, ×2 for 20–11, ×1 for 10–1 (thirds for other lengths)

const read = (p: string) => readFileSync(p, 'utf-8');
const json = JSON.parse(read('public/dictionary.json')) as WordEntry[];
const dictionary = new Map(json.map(e => [e.simplified, e]));
const real = (w: string) => { const e = dictionary.get(w); assert.ok(e, `${w} is missing from the dictionary`); return e; };
const play = (prev: string, next: string, left = 30, turn = 30, used: string[] = []) => evaluateMove(real(prev), real(next), new Set(used), left, turn);

// ── Time factor: every second of a 30 s turn ──────────────────────────────────

test('30 s turn: 30–21 → ×3, 20–11 → ×2, 10–1 → ×1, second by second', () => {
  for (let left = 30; left >= 21; left--) assert.equal(calcSpeedMultiplier(left, 30), 3, `${left} s`);
  for (let left = 20; left >= 11; left--) assert.equal(calcSpeedMultiplier(left, 30), 2, `${left} s`);
  for (let left = 10; left >= 1; left--) assert.equal(calcSpeedMultiplier(left, 30), 1, `${left} s`);
});

test('the boundaries: 21 → 20 and 11 → 10 each drop one step, nothing is in between', () => {
  assert.deepEqual([30, 21, 20, 11, 10, 1, 0].map(t => calcSpeedMultiplier(t, 30)), [3, 3, 2, 2, 1, 1, 1]);
  assert.equal(calcSpeedMultiplier(20.5, 30), 3);   // a fraction belongs to the second still being shown
  assert.equal(calcSpeedMultiplier(10.5, 30), 2);
});

test('only whole numbers 1, 2 or 3 ever come out, and a late or odd clock never breaks it', () => {
  for (const turn of [15, 30, 60]) for (let left = -3; left <= turn + 3; left++) {
    assert.ok([1, 2, 3].includes(calcSpeedMultiplier(left, turn)), `${left}/${turn}`);
  }
  assert.equal(calcSpeedMultiplier(5, 0), 1);
  assert.equal(calcSpeedMultiplier(Number.NaN, 30), 1);
});

test('15 s and 60 s turns use the same thirds (15–11 / 10–6 / 5–1 and 60–41 / 40–21 / 20–1)', () => {
  const tiers = (turn: number) => Array.from({ length: turn }, (_, i) => calcSpeedMultiplier(turn - i, turn));
  const count = (list: number[], n: number) => list.filter(x => x === n).length;
  for (const turn of [15, 30, 60]) {
    const t = tiers(turn);
    assert.deepEqual([count(t, 3), count(t, 2), count(t, 1)], [turn / 3, turn / 3, turn / 3], `${turn} s`);
    assert.deepEqual(t, [...t].sort((a, b) => b - a));   // never rises while time runs out
  }
  assert.deepEqual([15, 11, 10, 6, 5, 1].map(t => calcSpeedMultiplier(t, 15)), [3, 3, 2, 2, 1, 1]);
  assert.deepEqual([60, 41, 40, 21, 20, 1].map(t => calcSpeedMultiplier(t, 60)), [3, 3, 2, 2, 1, 1]);
});

// ── Length bonus ──────────────────────────────────────────────────────────────

test('length bonus: 2, 3, 4, 5, 6 syllables give +0, +1, +2, +3, +4 (never more)', () => {
  assert.deepEqual([2, 3, 4, 5, 6].map(wordLengthBonus), [0, 1, 2, 3, 4]);
  assert.equal(wordLengthBonus(1), 0);
  assert.equal(wordLengthBonus(9), 4);
});

test('the dictionary has words of every length from 1 to 6 and no longer ones (so the table covers everything)', () => {
  assert.deepEqual([...new Set(json.map(e => e.wordLength))].sort(), [1, 2, 3, 4, 5, 6]);
});

// ── Concrete Chinese examples (the worked examples of the report) ─────────────

// 3 points · same character: 中国 → 国…
test('same character (3): 国家 · 国务院 · 国泰民安 · 国家图书馆 · 国内生产总值 at ×3 → 9 · 12 · 15 · 18 · 21', () => {
  const totals = ['国家', '国务院', '国泰民安', '国家图书馆', '国内生产总值'].map(w => play('中国', w).totalScore);
  assert.deepEqual(totals, [9, 12, 15, 18, 21]);
  assert.equal(play('中国', '国家').connectionType, 'sameCharacter');
});

// 2 points · same sound, same tone: 时间 (jiān) → 坚 (jiān)
test('same sound, same tone (2): 时间 → 坚信 · 坚信礼 · 坚不可摧', () => {
  assert.equal(play('时间', '坚信').connectionType, 'samePronunciation');
  assert.deepEqual(['坚信', '坚信礼', '坚不可摧'].map(w => play('时间', w).totalScore), [6, 9, 12]);
});

// 2 points · same sound, other tone: 时间 (jiān) → 见 (jiàn)
test('same sound, different tone (2): 时间 → 见到 · 见世面 · 见怪不怪 · 见血封喉树', () => {
  assert.equal(play('时间', '见到').connectionType, 'differentTone');
  assert.deepEqual(['见到', '见世面', '见怪不怪', '见血封喉树'].map(w => play('时间', w).totalScore), [6, 9, 12, 15]);
});

test('same sound with the same tone and with another tone are worth exactly the same', () => {
  assert.equal(CONNECTION_POINTS.samePronunciation, CONNECTION_POINTS.differentTone);
  assert.equal(play('时间', '坚信').totalScore, play('时间', '见到').totalScore);
});

// 1 point · related initial, same final: 时间 (jiān) → 前 (qián), j and q share a group
test('related initial + same final (1): 时间 → 前世 · 前一向 · 前仰后合 · 前移式叉车 · 前怕狼后怕虎', () => {
  assert.equal(play('时间', '前世').connectionType, 'relatedInitial');
  assert.deepEqual(['前世', '前一向', '前仰后合', '前移式叉车', '前怕狼后怕虎'].map(w => play('时间', w).totalScore), [3, 6, 9, 12, 15]);
});

// 1 point · same final alone: 时间 (jiān) → 年 (nián), j and n are in different groups
test('same final alone (1): 时间 → 年下 · 年三十 · 年事已高 · 年均增长率 · 年度股东大会', () => {
  assert.equal(play('时间', '年下').connectionType, 'sameFinal');
  assert.deepEqual(['年下', '年三十', '年事已高', '年均增长率', '年度股东大会'].map(w => play('时间', w).totalScore), [3, 6, 9, 12, 15]);
});

test('idioms get the same length bonus and no extra chengyu bonus', () => {
  const idiom = real('国泰民安');
  assert.equal(idiom.isChengyu, true);
  const r = play('中国', '国泰民安');
  assert.deepEqual([r.baseScore, r.lengthBonus, r.speedMultiplier, r.totalScore], [3, 2, 3, 15]);
  assert.equal('chengyuBonus' in r, false);
  const plain = evaluateMove(real('中国'), { ...idiom, isChengyu: false }, new Set(), 30, 30);
  assert.equal(plain.totalScore, r.totalScore);
});

test('worked example: 中国 → 国家图书馆 (3 + 3) × time factor = 18 / 12 / 6', () => {
  assert.deepEqual([30, 21, 20, 11, 10, 1].map(t => play('中国', '国家图书馆', t).totalScore), [18, 18, 12, 12, 6, 6]);
});

test('worked example from the help: 中国 → 火车站 is (1 + 1) × 3 = 6 in the first third', () => {
  const r = play('中国', '火车站');
  assert.deepEqual([r.connectionType, r.baseScore, r.lengthBonus, r.speedMultiplier, r.totalScore], ['relatedInitial', 1, 1, 3, 6]);
});

test('only the best hit counts: an identical character is 3, never 3 + 2 for the sound as well', () => {
  const r = play('中国', '国家', 30);
  assert.equal(r.baseScore, 3);
  assert.equal(r.totalScore, 9);
  // 银行 (háng) → 行走 (xíng): the same character 行 wins over any sound comparison
  assert.equal(scoreConnection(real('银行'), real('行走')).points, 3);
});

// ── One-character words ───────────────────────────────────────────────────────

test('a valid one-character word is 0.5 × the normal time factor in every second: 1.5 / 1 / 0.5 on a 30 s turn, for every link type, with no length bonus', () => {
  for (const [prev, next, type] of [['文化', '话', 'samePronunciation'], ['中国', '过', 'differentTone'], ['中国', '火', 'relatedInitial'], ['中国', '多', 'sameFinal']] as const) {
    for (const turn of [15, 30, 60]) for (let left = 0; left <= turn; left++) {
      const r = play(prev, next, left, turn);
      const factor = calcSpeedMultiplier(left, turn);
      assert.deepEqual([r.valid, r.connectionType, r.baseScore, r.lengthBonus, r.speedMultiplier, r.totalScore], [true, type, 0.5, 0, factor, 0.5 * factor], `${prev}→${next} ${left}/${turn}`);
    }
  }
  assert.equal(SINGLE_WORD_POINTS, 0.5);
});

test('one-character word, 30 s turn, second by second: 30–21 → 1.5, 20–11 → 1, 10–1 → 0.5 (the same limits as every other word)', () => {
  const at = (left: number) => play('文化', '话', left).totalScore;
  for (let left = 30; left >= 21; left--) assert.equal(at(left), 1.5, `${left} s`);
  for (let left = 20; left >= 11; left--) assert.equal(at(left), 1, `${left} s`);
  for (let left = 10; left >= 1; left--) assert.equal(at(left), 0.5, `${left} s`);
  assert.deepEqual([30, 21, 20, 11, 10, 1].map(at), [1.5, 1.5, 1, 1, 0.5, 0.5]);
});

test('15 s and 60 s turns: the thirds of a one-character word are 1.5 / 1 / 0.5 as well', () => {
  assert.deepEqual([15, 11, 10, 6, 5, 1].map(t => play('文化', '话', t, 15).totalScore), [1.5, 1.5, 1, 1, 0.5, 0.5]);
  assert.deepEqual([60, 41, 40, 21, 20, 1].map(t => play('文化', '话', t, 60).totalScore), [1.5, 1.5, 1, 1, 0.5, 0.5]);
});

test('example moves: 文化 → 话 · 中国 → 过 · 中国 → 火 · 中国 → 多 earn 1.5 at 25 s, 1 at 15 s, 0.5 at 5 s', () => {
  for (const [a, b] of [['文化', '话'], ['中国', '过'], ['中国', '火'], ['中国', '多']] as const) {
    assert.deepEqual([25, 15, 5].map(t => play(a, b, t).totalScore), [1.5, 1, 0.5], `${a}→${b}`);
  }
});

test('a one-character word never gets a length bonus or a chengyu bonus, the longer word after it does: 话 → 话题', () => {
  assert.equal(wordLengthBonus(1), 0);
  assert.equal(play('文化', '话').lengthBonus, 0);
  assert.equal(play('话', '话题', 25).totalScore, 9);   // same character 3, two syllables, ×3
});

test('copying the last character as a one-character word is invalid (中国 → 国, 文化 → 化), a longer word with it is not', () => {
  for (const [prev, next] of [['中国', '国'], ['文化', '化'], ['火锅', '锅']] as const) {
    const r = play(prev, next);
    assert.deepEqual([r.valid, r.reason, r.totalScore], [false, 'copied-character', 0], `${prev}→${next}`);
  }
  assert.equal(play('中国', '国家').valid, true);
  assert.equal(findValidMoves(real('中国'), [real('国'), real('国家'), real('过')], new Set()).map(w => w.simplified).join(), '国家,过');
});

test('after a one-character word the next word links from that character (文化 → 话 → 话题)', () => {
  assert.equal(play('文化', '话').totalScore, 1.5);
  assert.equal(play('话', '话题').totalScore, 3 * 3 + 0);   // same character 话, 2 syllables, first third
});

test('the computer never plays a copied one-character word', () => {
  const pool = ['国', '国家', '过', '锅'].map(real);
  for (let i = 0; i < 200; i++) assert.notEqual(pickComputerMove(real('中国'), pool, new Set())?.simplified, '国');
});

// ── Totals are whole numbers (one-character words: multiples of 0.5) and the full table is consistent ─

test('every link × every length × every second: total = (link + bonus) × factor, a whole number, never negative', () => {
  const prev = real('时间');
  for (const w of json) {
    if (w.wordLength === 1) continue;
    const link = scoreConnection(prev, w);
    if (link.type === 'invalid') continue;
    for (const left of [30, 25, 21, 20, 15, 11, 10, 5, 1]) {
      const r = evaluateMove(prev, w, new Set(), left, 30);
      assert.equal(r.totalScore, (link.points + wordLengthBonus(w.wordLength)) * calcSpeedMultiplier(left, 30));
      assert.ok(Number.isInteger(r.totalScore) && r.totalScore >= 1);
    }
  }
});

test('nothing in the rules reads the Learner / Advanced mode any more', () => {
  const rules = read('src/lib/gameRules.ts');
  assert.ok(!/ADVANCED_BONUSES|chengyuBonus|_chainMode/.test(rules));
  assert.ok(!/chainMode/i.test(rules.slice(rules.indexOf('export function evaluateMove'), rules.indexOf('export function findValidMoves'))));
});

// ── Display ───────────────────────────────────────────────────────────────────

test('the points line is built in one place and reads like the calculation', () => {
  assert.equal(moveBreakdown(3, 0, 3, 9), '(3) × 3 speed = +9 pts');
  assert.equal(moveBreakdown(1, 1, 3, 6), '(1 + 1 length) × 3 speed = +6 pts');
  assert.equal(moveBreakdown(2, 4, 1, 6), '(2 + 4 length) × 1 speed = +6 pts');
  assert.equal(moveBreakdown(0.5, 0, 3, 1.5), '(0.5) × 3 speed = +1.5 pts');   // a one-character word reads the same way
  assert.equal(moveBreakdown(0.5, 0, 1, 0.5), '(0.5) × 1 speed = +0.5 pts');
  assert.match(read('src/components/GameBoard.tsx'), /moveBreakdown\(result\.baseScore, result\.lengthBonus, result\.speedMultiplier, result\.totalScore\)/);
  assert.match(read('src/components/MultiplayerBoard.tsx'), /moveBreakdown\(linkPoints\(connection as ConnectionType, current\.word\.wordLength\), bonus, current\.speedMultiplier, current\.score\)/);
});

test('the review caption names link, length bonus and time factor in the order of the rule', () => {
  const e = (word: string, extra: Partial<ResultChainEntry> = {}): ResultChainEntry => {
    const w = real(word);
    return { word: { simplified: w.simplified, pinyin: w.pinyin, english: w.english, wordLength: w.wordLength, isChengyu: w.isChengyu, hskLevel: w.hskLevel }, playedBy: 0, score: 0, connectionType: 'sameCharacter', ...extra };
  };
  assert.equal(connectionCaption(e('国家图书馆', { speedMultiplier: 2 })), 'Same character +3 · length +3 · ×2');
  assert.equal(connectionCaption(e('国家', { speedMultiplier: 3 })), 'Same character +3 · ×3');
  assert.equal(connectionCaption(e('国家')), 'Same character +3');
  assert.equal(connectionCaption(e('话', { connectionType: 'samePronunciation', score: 1.5 })), 'Same pronunciation +0.5');
  assert.equal(connectionCaption(e('话', { connectionType: 'samePronunciation', score: 1, speedMultiplier: 2 })), 'Same pronunciation +0.5 · ×2');
});

test('no old numbers are left in the player-facing text or the docs of the rules', () => {
  const files = [
    'src/components/menu/HowToPlayDialog.tsx', 'src/components/ModeTiles.tsx', 'src/components/GameBoard.tsx', 'src/components/MultiplayerBoard.tsx',
    'src/components/TeahouseTable.tsx', 'src/lib/howToPlay.ts', 'src/lib/results.ts', 'src/lib/features.ts', 'PINYIN-RULES.md',
  ];
  for (const f of files) {
    const text = read(f);
    assert.ok(!/1–5 point|1-5 point|2\.9|toFixed\(1\)|ADVANCED_BONUSES|ADVANCED_TEXT|成语 \+|first two seconds/.test(text), f);
  }
});

// ── Online = offline ──────────────────────────────────────────────────────────

/** The server dictionary exactly as scripts/build-server-dictionary.mjs writes it, read back by the Worker's own parser. */
function serverDictionary(): Map<string, WordEntry> {
  const clean = (s: unknown) => String(s).replace(/[\t\r\n]+/g, ' ');
  const tsv = json.map(w => [w.simplified, clean(w.pinyin), clean(w.english), w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t')).join('\n');
  return parseDictionary(tsv);
}

test('the Worker reads the same words as the browser: every score field that matters is identical for all 106,919 entries', () => {
  const server = serverDictionary();
  assert.equal(server.size, json.length);
  for (const w of json) {
    const s = server.get(w.simplified)!;
    assert.deepEqual([s.pinyin, s.firstChar, s.lastChar, s.wordLength], [w.pinyin, w.firstChar, w.lastChar, w.wordLength], w.simplified);
  }
});

test('offline and online give identical results for the same move at every second (browser dictionary vs Worker dictionary)', () => {
  const server = serverDictionary();
  const pairs: [string, string][] = [
    ['中国', '国家'], ['中国', '国家图书馆'], ['时间', '坚信'], ['时间', '见到'], ['时间', '前世'], ['时间', '年下'], ['时间', '年度股东大会'],
    ['文化', '话'], ['话', '话题'], ['中国', '国'], ['中国', '火车站'], ['中国', '干杯'], ['银行', '行走'],
  ];
  for (const turn of [15, 30, 60]) for (const [a, b] of pairs) for (let left = 0; left <= turn; left++) {
    const offline = evaluateMove(real(a), real(b), new Set(), left, turn);
    const online = evaluateMove(server.get(a)!, server.get(b)!, new Set(), left, turn);
    assert.deepEqual(online, offline, `${a}→${b} ${left}/${turn}`);
  }
});

test('offline and online agree on a sample of 20,000 random moves', () => {
  const server = serverDictionary();
  let seed = 20261224;
  const rnd = (n: number) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  for (let i = 0; i < 20000; i++) {
    const a = json[rnd(json.length)], b = json[rnd(json.length)];
    const left = rnd(31);
    assert.deepEqual(evaluateMove(server.get(a.simplified)!, server.get(b.simplified)!, new Set(), left, 30), evaluateMove(a, b, new Set(), left, 30));
  }
});

test('the Worker and the browser clock agree: the turn starts at the full time, one tick per second, no extra hold second', () => {
  const server = read('party/src/game.ts');
  const hook = read('src/hooks/useGameState.ts');
  assert.ok(!/holdFirstTick/.test(server) && !/holdFirstTick/.test(hook));
  // the Worker sets the full time and starts the clock before it tells the players, so the first message shows 30 s and ×3
  for (const fn of ['advanceToNextPlayer();\n    this.startTimer();\n    this.broadcastState();', 'this.startTimer();\n    this.broadcastState();\n    await this.saveState();']) assert.ok(server.includes(fn));
  assert.match(server, /this\.state\.timeRemaining = this\.state\.turnSeconds;\n\s+this\.timerInterval = setInterval/);
  assert.match(hook, /timeRemainingRef\.current = turnSecondsRef\.current;/);
  assert.match(server, /evaluateMove\(prevWord, entry, this\.usedWords, this\.state\.timeRemaining, this\.state\.turnSeconds\)/);
  assert.match(hook, /evaluateMove\(prevWord, entry, used, timeRemainingRef\.current, turnSecondsRef\.current\)/);
});

test('the table shows the same factor the move will be scored with (one function for the clock and the score)', () => {
  assert.match(read('src/components/TeahouseTable.tsx'), /calcSpeedMultiplier\(timeRemaining, turnSeconds\)/);
});

// ── One-character words: every place says the same thing ──────────────────────

test('help, rules doc and displays agree: 0.5 × time factor, no special case left for one-character words', async () => {
  const { SINGLE_SPEED_POINTS } = await import('../src/lib/howToPlay');
  assert.deepEqual(SINGLE_SPEED_POINTS, [1.5, 1, 0.5]);
  assert.deepEqual([3, 2, 1].map(f => SINGLE_WORD_POINTS * f), SINGLE_SPEED_POINTS);
  const board = read('src/components/GameBoard.tsx');
  assert.ok(!/SINGLE_WORD_POINTS|One-character word/.test(board));                 // the same line as every other word
  assert.ok(!/One-character word'/.test(read('src/components/MultiplayerBoard.tsx')));
  const rules = read('PINYIN-RULES.md');
  assert.match(rules, /0\.5 base points/);
  assert.match(rules, /1\.5 \/ 1 \/ 0\.5/);
  assert.ok(!/exactly 0\.5|no bonus and no factor|without the time factor/.test(rules));
  assert.ok(!/exactly \{SINGLE_WORD_POINTS\}/.test(read('src/components/menu/HowToPlayDialog.tsx')));
});

test('the popup shows what a one-character word earned: +1.5, +1, +0.5', () => {
  assert.deepEqual([1.5, 1, 0.5].map(popupLabel), ['+1.5', '+1', '+0.5']);
  for (const points of [1.5, 1, 0.5]) assert.equal(popupPoints(1, [{ playedBy: 'start', score: 0 }, { playedBy: 0, score: points }], 'solo'), points);
});

test('the computer plays by the same rule: after two seconds a one-character word is worth 1.5 on a 30 s turn', () => {
  assert.equal(evaluateMove(real('文化'), real('话'), new Set(), 30 - 2, 30).totalScore, 1.5);
});

test('evaluateMove computes the base once and the total is exactly (base + bonus) × factor, for every one-character word, every second, 15 / 30 / 60 s', () => {
  const rules = read('src/lib/gameRules.ts');
  const body = rules.slice(rules.indexOf('export function evaluateMove'), rules.indexOf('export function findValidMoves'));
  assert.equal(body.match(/linkPoints\(/g)?.length, 1);                      // one place only
  const singles = json.filter(w => w.wordLength === 1);
  assert.ok(singles.length >= 1120);
  let checked = 0;
  for (const prev of [real('文化'), real('中国'), real('时间')]) for (const w of singles) {
    if (scoreConnection(prev, w).type === 'invalid') continue;
    for (const turn of [15, 30, 60]) for (let left = 1; left <= turn; left++) {
      const r = evaluateMove(prev, w, new Set(), left, turn);
      assert.equal(r.baseScore, 0.5);
      assert.equal(r.totalScore, (r.baseScore + r.lengthBonus) * r.speedMultiplier);
      assert.equal(r.totalScore, 0.5 * calcSpeedMultiplier(left, turn));
      assert.ok([0.5, 1, 1.5].includes(r.totalScore));
      checked++;
    }
  }
  assert.ok(checked > 10000);
});
