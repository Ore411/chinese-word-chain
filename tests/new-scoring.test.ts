import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  evaluateMove, scoreConnection, calcTimeBonus, moveBreakdown, findValidMoves, pointsText,
  CONNECTION_POINTS, SINGLE_WORD_POINTS, wordBonus, type WordEntry,
} from '../src/lib/gameRules';
import { parseDictionary } from '../party/src/dictionary';
import { connectionCaption, type ResultChainEntry } from '../src/lib/results';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { popupLabel, popupPoints } from '../src/lib/scorePopup';

// The scoring (GAME-21, Model T10), checked against the real dictionary with real Chinese words:
//   link: same character 6 · same syllable (tone ignored) 5 · same group with the same or a similar final 4 · whitelisted one-character word 1 (best hit only)
//   word bonus (GAME-11), once, only the highest: 1–2 Han characters +0 · 3–4 +1 · verified Chengyu +2 · 5 or more +2
//   link + word bonus + time bonus, nothing multiplied or capped, 1 to 10 in all: a 30 s turn gives +2 before second 15, +1 before second 25, then +0 (other lengths in proportion), one-character words included

const read = (p: string) => readFileSync(p, 'utf-8');
const json = JSON.parse(read('public/dictionary.json')) as WordEntry[];
const dictionary = new Map(json.map(e => [e.simplified, e]));
const real = (w: string) => { const e = dictionary.get(w); assert.ok(e, `${w} is missing from the dictionary`); return e; };
const play = (prev: string, next: string, left = 30, turn = 30, used: string[] = []) => evaluateMove(real(prev), real(next), new Set(used), left, turn);

// ── Time bonus: every second of a 30 s turn ──────────────────────────────────

test('30 s turn: before second 15 → +2, from 15 and before 25 → +1, then +0, second by second', () => {
  for (let used = 0; used < 30; used++) assert.equal(calcTimeBonus(30 - used, 30), used < 15 ? 2 : used < 25 ? 1 : 0, `second ${used}`);
});

test('the boundaries: 16 → 15 and 6 → 5 each drop one point, nothing is in between', () => {
  assert.deepEqual([30, 16, 15, 6, 5, 1, 0].map(t => calcTimeBonus(t, 30)), [2, 2, 1, 1, 0, 0, 0]);
  assert.equal(calcTimeBonus(15.5, 30), 2);   // a fraction belongs to the second still being shown
  assert.equal(calcTimeBonus(5.5, 30), 1);
});

test('only 0, 1 or 2 ever come out, a late or odd clock never breaks it, and a game without a clock has no time bonus', () => {
  for (const turn of [15, 30, 60]) for (let left = -3; left <= turn + 3; left++) {
    assert.ok([0, 1, 2].includes(calcTimeBonus(left, turn)), `${left}/${turn}`);
  }
  for (const turn of [0, -1, Number.NaN, Infinity]) assert.equal(calcTimeBonus(5, turn), 0, String(turn));
  assert.equal(calcTimeBonus(Number.NaN, 30), 0);
  const untimed = play('中国', '国家', 30, 0);
  assert.deepEqual([untimed.valid, untimed.timeBonus, untimed.totalScore], [true, 0, 6]);
});

test('15 s and 60 s turns are split in the same proportion: 15–8 / 7–3 / 2–0 and 60–31 / 30–11 / 10–0', () => {
  assert.deepEqual([15, 8, 7, 3, 2, 0].map(t => calcTimeBonus(t, 15)), [2, 2, 1, 1, 0, 0]);
  assert.deepEqual([60, 31, 30, 11, 10, 0].map(t => calcTimeBonus(t, 60)), [2, 2, 1, 1, 0, 0]);
  for (const turn of [15, 30, 60]) {
    const stages = Array.from({ length: turn }, (_, i) => calcTimeBonus(turn - i, turn));
    assert.deepEqual(stages, [...stages].sort((a, b) => b - a));   // never rises while time runs out
  }
});

test('the stages of the clock bar are exactly the time windows: 1/2, 1/3 and 1/6 of the turn, full time on the left', () => {
  const css = read('src/components/teahouse/teahouseProgress.module.css');
  const widths = [/span:first-child \{ flex: (\d);/, /\.stages > span \{ flex: (\d);/, /span:last-child \{ flex: (\d);/].map(r => Number(css.match(r)![1]));
  assert.deepEqual(widths, [3, 2, 1]);
  const seconds = [2, 1, 0].map(bonus => Array.from({ length: 30 }, (_, i) => 30 - i).filter(left => calcTimeBonus(left, 30) === bonus).length);
  assert.deepEqual(seconds, widths.map(w => (w / 6) * 30));
});

// ── Concrete Chinese examples ─────────────────────────────────────────────────

test('same character (6): 音乐 → 乐器 · 快乐 → 乐器 6 + 2 = 8; with the word bonus 国家 8, 国务院 9, 5 and 6 characters 10', () => {
  assert.deepEqual([play('音乐', '乐器').connectionType, play('音乐', '乐器').totalScore], ['sameCharacter', 8]);
  assert.deepEqual([play('快乐', '乐器').connectionType, play('快乐', '乐器').totalScore], ['sameCharacter', 8]);
  const totals = ['国家', '国务院', '国家图书馆', '国内生产总值'].map(w => play('中国', w).totalScore);
  assert.deepEqual(totals, [8, 9, 10, 10]);
});

test('same syllable, tone ignored (5): 森林 → 临时 · 女儿 → 耳机 at +2, +1, +0 → 7 / 6 / 5', () => {
  for (const [a, b, type] of [['森林', '临时', 'samePronunciation'], ['女儿', '耳机', 'differentTone']] as const) {
    assert.equal(play(a, b).connectionType, type);
    assert.deepEqual([25, 15, 5].map(t => play(a, b, t).totalScore), [7, 6, 5], `${a}→${b}`);
  }
  assert.equal(CONNECTION_POINTS.samePronunciation, CONNECTION_POINTS.differentTone);
});

test('same group + final (4): 森林 → 您好 · 灵活 · 周末 → 我们 · 使用 → 工作 · 什么 → 模型 → 6 / 5 / 4', () => {
  for (const [a, b] of [['森林', '您好'], ['森林', '灵活'], ['周末', '我们'], ['使用', '工作'], ['什么', '模型'], ['怎么', '播放'], ['为什么', '破坏'], ['那么', '我们']] as const) {
    assert.equal(play(a, b).connectionType, 'relatedInitial', `${a}→${b}`);
    assert.deepEqual([25, 15, 5].map(t => play(a, b, t).totalScore), [6, 5, 4], `${a}→${b}`);
  }
});

test('the word bonus and the time bonus are each added once, never multiplied, and the dictionary flag isChengyu never decides it', () => {
  const r = play('中国', '国务院');
  assert.deepEqual([r.baseScore, r.bonusScore, r.bonusType, r.timeBonus, r.totalScore], [6, 1, 'length', 2, 9]);
  assert.equal(play('中国', '国务院', 10).totalScore, 8);
  // the same word with the guess flag turned around scores the same: only the verified list counts
  const word = real('国务院');
  assert.equal(evaluateMove(real('中国'), { ...word, isChengyu: true }, new Set(), 30, 30).totalScore, 9);
  assert.equal(evaluateMove(real('中国'), { ...word, isChengyu: false }, new Set(), 30, 30).totalScore, 9);
});

test('the best a move can earn is 10: the best link (6), the best word bonus (2) and the full time bonus (2)', () => {
  let best = 0;
  for (const w of json) {
    if (scoreConnection(real('中国'), w).type === 'invalid') continue;
    best = Math.max(best, evaluateMove(real('中国'), w, new Set(), 30, 30).totalScore);
  }
  assert.equal(best, 10);
});

// ── One-character words ───────────────────────────────────────────────────────

test('a valid one-character word is worth 1 plus the normal time bonus in every second, for every link type', () => {
  for (const [prev, next, type] of [['文化', '话', 'samePronunciation'], ['中国', '过', 'differentTone'], ['森林', '您', 'relatedInitial'], ['什么', '我', 'relatedInitial']] as const) {
    for (const turn of [15, 30, 60]) for (let left = 0; left <= turn; left++) {
      const r = play(prev, next, left, turn);
      const time = calcTimeBonus(left, turn);
      assert.deepEqual([r.valid, r.connectionType, r.baseScore, r.timeBonus, r.totalScore], [true, type, 1, time, 1 + time], `${prev}→${next} ${left}/${turn}`);
    }
  }
  assert.equal(SINGLE_WORD_POINTS, 1);
});

test('one-character word, 30 s turn, second by second: 30–16 → 3, 15–6 → 2, 5–1 → 1', () => {
  const at = (left: number) => play('文化', '话', left).totalScore;
  for (let left = 30; left >= 1; left--) assert.equal(at(left), left >= 16 ? 3 : left >= 6 ? 2 : 1, `${left} s`);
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
  assert.equal(play('文化', '话').totalScore, 1 + 2);
  assert.equal(play('话', '话题').totalScore, 6 + 2);
});

test('the computer never plays a copied one-character word', () => {
  const pool = ['国', '国家', '过', '锅'].map(real);
  for (let i = 0; i < 200; i++) assert.notEqual(pickComputerMove(real('中国'), pool, new Set())?.simplified, '国');
});

// ── Totals are whole numbers and the full table is consistent ───────────────────

test('every link × every second: total = link + word bonus + time bonus, a whole number between 1 and 10', () => {
  const prev = real('时间');
  for (const w of json) {
    const link = scoreConnection(prev, w);
    if (link.type === 'invalid') continue;
    assert.ok([1, 4, 5, 6].includes(link.points), w.simplified);
    for (const left of [30, 25, 16, 15, 10, 6, 5, 1]) {
      const r = evaluateMove(prev, w, new Set(), left, 30);
      assert.equal(r.totalScore, link.points + wordBonus(w.simplified).points + calcTimeBonus(left, 30));
      assert.ok(Number.isInteger(r.totalScore) && r.totalScore >= 1 && r.totalScore <= 10);
    }
  }
});

test('T10: the four links are 6, 5, 4 and 1, they are never multiplied, and with 0–2 for the word and 0–2 for the time every total from 1 to 10 comes out, nothing else', () => {
  assert.deepEqual([CONNECTION_POINTS.sameCharacter, CONNECTION_POINTS.samePronunciation, CONNECTION_POINTS.differentTone, CONNECTION_POINTS.relatedInitial, SINGLE_WORD_POINTS], [6, 5, 5, 4, 1]);
  const totals = new Set<number>();
  for (const prev of ['时间', '中国', '统一', '文化', '森林'].map(real)) for (const w of json) {
    if (scoreConnection(prev, w).type === 'invalid') continue;
    for (const left of [30, 15, 5]) {
      const r = evaluateMove(prev, w, new Set(), left, 30);
      if (r.valid) totals.add(r.totalScore);
    }
  }
  assert.deepEqual([...totals].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  // the plain sum: no factor and no cap in the one place that adds it up
  const rules = read('src/lib/gameRules.ts');
  assert.match(rules, /totalScore: baseScore \+ bonus\.points \+ timeBonus,/);
  for (const f of ['src/lib/gameRules.ts', 'src/lib/linkCategory.ts', 'src/lib/howToPlay.ts', 'src/lib/academy/judge.ts', 'src/components/academy/Scoring.tsx', 'party/src/game.ts', 'PINYIN-RULES.md']) assert.doesNotMatch(read(f), /LINK_FACTOR|2 × link|counts? twice/, f);
});

test('T10: the level of a word earns nothing', () => {
  const word = real('国家');
  for (const hskLevel of [null, 1, 3, 6]) assert.equal(evaluateMove(real('中国'), { ...word, hskLevel }, new Set(), 30, 30).totalScore, 8);
});

test('one point is written in the singular', () => {
  assert.deepEqual([1, 4, 6].map(pointsText), ['1 point', '4 points', '6 points']);
});

test('nothing in the rules reads the Learner / Advanced mode any more', () => {
  const rules = read('src/lib/gameRules.ts');
  assert.ok(!/ADVANCED_BONUSES|chengyuBonus|_chainMode/.test(rules));
  assert.ok(!/chainMode/i.test(rules.slice(rules.indexOf('export function evaluateMove'), rules.indexOf('export function findValidMoves'))));
});

// ── Display ───────────────────────────────────────────────────────────────────

test('the points line is built in one place and reads like the calculation', () => {
  assert.equal(moveBreakdown(6, 2, 8), '6 link + 2 time = +8 pts');
  assert.equal(moveBreakdown(4, 1, 5), '4 link + 1 time = +5 pts');
  assert.equal(moveBreakdown(1, 0, 1), '1 link + 0 time = +1 pt');
  assert.equal(moveBreakdown(5, 1, 8, 2, 'chengyu'), '5 link + 2 Chengyu + 1 time = +8 pts');
  assert.match(read('src/components/GameBoard.tsx'), /moveBreakdown\(result\.baseScore, result\.timeBonus, result\.totalScore, result\.bonusScore, result\.bonusType\)/);
  const online = read('src/components/MultiplayerBoard.tsx');
  assert.match(online, /linkPoints\(connection as ConnectionType, scored\.word\.wordLength\)/);
  assert.match(online, /moveBreakdown\(points, scored\.timeBonus, scored\.score, bonus, bonusType\)/);
});

test('the review caption names the link, the word bonus if there is one, and the time bonus if there is one', () => {
  const e = (word: string, extra: Partial<ResultChainEntry> = {}): ResultChainEntry => {
    const w = real(word);
    return { word: { simplified: w.simplified, pinyin: w.pinyin, english: w.english, wordLength: w.wordLength, isChengyu: w.isChengyu, hskLevel: w.hskLevel }, playedBy: 0, score: 0, connectionType: 'sameCharacter', ...extra };
  };
  assert.equal(connectionCaption(e('国家图书馆', { timeBonus: 1, bonusScore: 2, bonusType: 'long' })), 'Same Character +6 · Word length +2 · Time +1');
  assert.equal(connectionCaption(e('国家图书馆', { timeBonus: 1 })), 'Same Character +6 · Time +1');   // a chain saved before the bonus has none
  assert.equal(connectionCaption(e('国家', { timeBonus: 2 })), 'Same Character +6 · Time +2');
  assert.equal(connectionCaption(e('国家')), 'Same Character +6');
  assert.equal(connectionCaption(e('话', { connectionType: 'samePronunciation', score: 3 })), 'One-character Word +1');
  assert.equal(connectionCaption(e('您', { connectionType: 'relatedInitial', score: 3, timeBonus: 1 })), 'One-character Word +1 · Time +1');
  assert.equal(connectionCaption(e('耳机', { connectionType: 'differentTone', timeBonus: 0 })), 'Same Pinyin +5');
});

test('no old numbers are left in the player-facing text or the docs of the rules', () => {
  const files = [
    'src/components/menu/HowToPlayDialog.tsx', 'src/components/academy/RulesReference.tsx', 'src/components/ModeTiles.tsx', 'src/components/GameBoard.tsx', 'src/components/MultiplayerBoard.tsx',
    'src/components/academy/Scoring.tsx', 'src/components/academy/Practice.tsx', 'src/components/academy/Onboarding.tsx', 'src/components/academy/GuidedMatch.tsx', 'src/components/academy/IndependentPlay.tsx',
    'src/components/teahouse/TeahouseProgress.tsx', 'src/lib/academy/guidedMatch.ts', 'src/lib/academy/quiz.ts', 'src/lib/academy/judge.ts', 'src/lib/gameRules.ts', 'src/lib/moveReward.ts', 'src/app/dev/design-system/DesignSystemPreview.tsx',
    'src/components/TeahouseTable.tsx', 'src/lib/howToPlay.ts', 'src/lib/results.ts', 'src/lib/features.ts', 'PINYIN-RULES.md',
  ];
  for (const f of files) {
    const text = read(f);
    assert.ok(!/1–5 point|1-5 point|2\.9|toFixed\(1\)|ADVANCED_BONUSES|ADVANCED_TEXT|成语 \+|first two seconds|1\.5 \/ 1 \/ 0\.5|\(3 \+ 1 length\)|length \+[3-9]|× \*{0,2}time factor|Speed.{0,12} multipl|speed = \+|×[123]\b|calcSpeedMultiplier|six (initial )?groups/i.test(text), f);
  }
});

// ── Online = offline ──────────────────────────────────────────────────────────

/** The server dictionary exactly as scripts/build-server-dictionary.mjs writes it, read back by the Worker's own parser. */
function serverDictionary(): Map<string, WordEntry> {
  const clean = (s: unknown) => String(s).replace(/[\t\r\n]+/g, ' ');
  const tsv = json.map(w => [w.simplified, clean(w.pinyin), clean(w.english), w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t')).join('\n');
  return parseDictionary(tsv);
}

test('the Worker reads the same words as the browser: every score field that matters is identical for all dictionary entries', () => {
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
    ['第一', '一寸光阴一寸金'], ['第一', '一家人不说两家话'], ['金鱼', '瑜伽垫'], ['瑜伽垫', '垫子'], ['中国', '国家'], ['中国', '国家图书馆'], ['时间', '坚信'], ['时间', '见到'], ['时间', '前世'], ['时间', '年下'], ['时间', '年度股东大会'],
    ['文化', '话'], ['话', '话题'], ['中国', '国'], ['中国', '火车站'], ['中国', '干杯'], ['银行', '行走'], ['森林', '您'], ['什么', '模型'], ['女儿', '耳机'],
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
  // the Worker sets the full time and starts the clock before it tells the players, so the first message shows 30 s and +2
  assert.match(server, /this\.advanceToNextPlayer\(\);\n\s+this\.startTimer\(\);\n\s+\}\n\s+this\.broadcastState\(\);/);
  assert.match(server, /this\.state\.timeRemaining = seconds \?\? this\.state\.turnSeconds;/);
  assert.match(hook, /timeRemainingRef\.current = turnSecondsRef\.current;/);
  assert.match(server, /evaluateMove\(prevWord, entry, this\.usedWords, timeLeft, this\.state\.turnSeconds\)/);   // timeLeft: the counter, or less when a tick is late
  assert.match(hook, /evaluateMove\(prevWord, entry, used, timeRemainingRef\.current, turnSecondsRef\.current\)/);
});

test('the table shows the same time bonus the move will be scored with (one function for the clock and the score)', () => {
  assert.match(read('src/components/TeahouseTable.tsx'), /calcTimeBonus\(timeRemaining, turnSeconds\)/);
});

// ── One-character words: every place says the same thing ──────────────────────

test('help, rules doc and displays agree: 1 plus the time bonus for a one-character word', async () => {
  const { SINGLE_TIME_POINTS } = await import('../src/lib/howToPlay');
  assert.deepEqual(SINGLE_TIME_POINTS, [3, 2, 1]);
  assert.deepEqual([2, 1, 0].map(time => SINGLE_WORD_POINTS + time), SINGLE_TIME_POINTS);
  const board = read('src/components/GameBoard.tsx');
  assert.ok(!/SINGLE_WORD_POINTS|One-character word/.test(board));                 // the same line as every other word
  const rules = read('PINYIN-RULES.md');
  assert.match(rules, /one-character word/i);
  assert.ok(!/0\.5 base points|1\.5 \/ 1 \/ 0\.5/.test(rules));
});

test('the popup shows what a move earned: +1, +4, +10', () => {
  assert.deepEqual([1, 4, 10].map(popupLabel), ['+1', '+4', '+10']);
  for (const points of [1, 4, 10]) assert.equal(popupPoints(1, [{ playedBy: 'start', score: 0 }, { playedBy: 0, score: points }], 'solo'), points);
});

test('the computer plays by the same rule: after two seconds a one-character word is worth 3 on a 30 s turn', () => {
  assert.equal(evaluateMove(real('文化'), real('话'), new Set(), 30 - 2, 30).totalScore, 3);
});

test('evaluateMove takes the base once from the connection and the total is exactly base + time bonus, for every one-character word, every second, 15 / 30 / 60 s', () => {
  const rules = read('src/lib/gameRules.ts');
  const body = rules.slice(rules.indexOf('export function evaluateMove'), rules.indexOf('export function findValidMoves'));
  assert.equal(body.match(/connection\.points/g)?.length, 1);                      // one place only
  const singles = json.filter(w => w.wordLength === 1);
  assert.ok(singles.length >= 1120);
  let checked = 0;
  for (const prev of [real('文化'), real('中国'), real('时间')]) for (const w of singles) {
    if (scoreConnection(prev, w).type === 'invalid') continue;
    for (const turn of [15, 30, 60]) for (let left = 1; left <= turn; left++) {
      const r = evaluateMove(prev, w, new Set(), left, turn);
      assert.equal(r.baseScore, 1);
      assert.equal(r.totalScore, r.baseScore + r.timeBonus);
      assert.equal(r.timeBonus, calcTimeBonus(left, turn));
      assert.ok([1, 2, 3].includes(r.totalScore));
      checked++;
    }
  }
  assert.ok(checked > 5000);
});
