import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  scoreConnection, evaluateMove, findValidMoves, calcSpeedMultiplier, wordLengthBonus,
  CONNECTION_POINTS, ADVANCED_BONUSES, type WordEntry,
} from '../src/lib/gameRules';

/** Builds a dictionary-like entry; pinyin is numbered with one syllable per character. */
function word(simplified: string, pinyin: string, extra: Partial<WordEntry> = {}): WordEntry {
  const chars = [...simplified];
  return {
    simplified, pinyin, english: '', firstChar: chars[0], lastChar: chars[chars.length - 1],
    wordLength: chars.length, isChengyu: false, hskLevel: null, ...extra,
  };
}

const dictionary: Map<string, WordEntry> = new Map(
  (JSON.parse(readFileSync('public/dictionary.json', 'utf-8')) as WordEntry[]).map(e => [e.simplified, e]),
);
const real = (w: string) => { const e = dictionary.get(w); assert.ok(e, `${w} is missing from the dictionary`); return e; };
const connect = (a: string, b: string) => scoreConnection(real(a), real(b));

// ── The five connection categories (examples from the rules) ──────────────────

test('5 points: same character (中国 → 国家)', () => {
  assert.deepEqual(connect('中国', '国家'), { type: 'sameCharacter', points: 5 });
});

test('4 points: same pronunciation, different character (时间 → 坚强, jiān → jiān)', () => {
  assert.deepEqual(connect('时间', '坚强'), { type: 'samePronunciation', points: 4 });
});

test('3 points: different tone (中国 → 过年, guó → guò)', () => {
  assert.deepEqual(connect('中国', '过年'), { type: 'differentTone', points: 3 });
});

test('2 points: related initial, same final (中国 → 火车, guó → huǒ)', () => {
  assert.deepEqual(connect('中国', '火车'), { type: 'relatedInitial', points: 2 });
});

test('1 point: same final, unrelated initial (中国 → 多谢, guó → duō)', () => {
  assert.deepEqual(connect('中国', '多谢'), { type: 'sameFinal', points: 1 });
});

test('point values are 5, 4, 3, 2, 1', () => {
  assert.deepEqual(
    [CONNECTION_POINTS.sameCharacter, CONNECTION_POINTS.samePronunciation, CONNECTION_POINTS.differentTone, CONNECTION_POINTS.relatedInitial, CONNECTION_POINTS.sameFinal],
    [5, 4, 3, 2, 1],
  );
});

// ── Invalid connections and only the highest score ────────────────────────────

test('different finals are invalid, even when the initials match', () => {
  assert.deepEqual(scoreConnection(word('中国', 'zhong1 guo2'), word('干杯', 'gan1 bei1')), { type: 'invalid', points: 0 });
});

test('similar finals no longer connect (an ↔ ang, in ↔ ing, ui ↔ ei, e ↔ ei)', () => {
  const pairs: [string, string][] = [['an', 'ang'], ['in', 'ing'], ['en', 'eng'], ['ian', 'iang'], ['uan', 'uang']];
  for (const [x, y] of pairs) {
    assert.equal(scoreConnection(word('甲乙', `jia3 b${x}1`), word('丙丁', `b${y}1 ding1`)).type, 'invalid', `${x}/${y}`);
  }
  assert.equal(scoreConnection(word('甲乙', 'jia3 dui4'), word('丙丁', 'bei1 ding1')).type, 'invalid');   // musical rhyme ui / ei
});

test('only the highest applicable score is awarded, and same character beats a matching sound', () => {
  // 国 → 国: identical characters (5) even though the sound also matches
  assert.equal(scoreConnection(word('中国', 'zhong1 guo2'), word('国家', 'guo2 jia1')).points, 5);
  // identical initial+final+tone is 4, never 4 + 3 + ...
  assert.equal(connect('时间', '坚强').points, 4);
});

test('same character scores 5 even when the two words read it differently', () => {
  assert.equal(scoreConnection(word('银行', 'yin2 hang2'), word('行走', 'xing2 zou3')).points, 5);
});

test('related initials are only those within a group', () => {
  // same final -ao: b/p (group 1) = related, b/d = unrelated
  assert.equal(scoreConnection(word('甲乙', 'jia3 bao1'), word('丙丁', 'pao2 ding1')).type, 'relatedInitial');
  assert.equal(scoreConnection(word('甲乙', 'jia3 bao1'), word('丙丁', 'dao2 ding1')).type, 'sameFinal');
  // f belongs to the labial group with b p m, so f/b is a related initial
  assert.equal(scoreConnection(word('甲乙', 'jia3 bao1'), word('丙丁', 'fao2 ding1')).type, 'relatedInitial');
  assert.equal(scoreConnection(word('甲乙', 'jia3 fa1'), word('丙丁', 'ma2 ding1')).type, 'relatedInitial', 'and the other way round');
  // zh / sh share a group; z / zh do not
  assert.equal(scoreConnection(word('甲乙', 'jia3 zhao1'), word('丙丁', 'shao2 ding1')).type, 'relatedInitial');
  assert.equal(scoreConnection(word('甲乙', 'jia3 zhao1'), word('丙丁', 'zao2 ding1')).type, 'sameFinal');
});

// ── Pinyin normalisation inside scoring ───────────────────────────────────────

test('y and w are zero initials, so yi and wu do not count as the related initials y / w', () => {
  // both zero-initial with the same final → identical initial: same pronunciation / different tone
  assert.equal(scoreConnection(word('甲乙', 'jia3 yi1'), word('丙丁', 'yi1 ding1')).type, 'samePronunciation');
  assert.equal(scoreConnection(word('甲乙', 'jia3 yi1'), word('丙丁', 'yi4 ding1')).type, 'differentTone');
  assert.equal(scoreConnection(word('甲乙', 'jia3 wu1'), word('丙丁', 'wu3 ding1')).type, 'differentTone');
});

test('a zero-initial syllable is its own category and never "related" to a consonant, except y (with j q x) and w (with g k h)', () => {
  // yi (zero initial, final i) vs bi (b, final i): same final, different category → 1 point
  assert.equal(scoreConnection(word('甲乙', 'jia3 yi1'), word('丙丁', 'bi3 ding1')).type, 'sameFinal');
  // you (iou) vs jiu (iou after j): same final after normalisation, and y is in the j q x group → related initial (was: same final)
  assert.equal(scoreConnection(word('甲乙', 'jia3 you3'), word('丙丁', 'jiu3 ding1')).type, 'relatedInitial');
  // yu (ü) vs ju (ü): the same
  assert.equal(scoreConnection(word('甲乙', 'jia3 yu2'), word('丙丁', 'ju1 ding1')).type, 'relatedInitial');
  // wu joins g k h (hu, gu, ku): related initial; bu is in another group: same final, as before
  assert.equal(scoreConnection(word('甲乙', 'jia3 wu3'), word('丙丁', 'hu4 ding1')).type, 'relatedInitial');
  assert.equal(scoreConnection(word('甲乙', 'jia3 wu3'), word('丙丁', 'bu4 ding1')).type, 'sameFinal');
});

test('ü and u are different finals (lü ≠ lu)', () => {
  assert.equal(scoreConnection(word('甲乙', 'jia3 lu:4'), word('丙丁', 'lu4 ding1')).type, 'invalid');
  assert.equal(scoreConnection(word('甲乙', 'jia3 lu:4'), word('丙丁', 'nu:3 ding1')).type, 'relatedInitial');
});

test('neutral tone counts as its own tone', () => {
  assert.equal(scoreConnection(word('甲乙', 'jia3 zi5'), word('丙丁', 'zi4 ding1')).type, 'differentTone');
  assert.equal(scoreConnection(word('甲乙', 'jia3 zi5'), word('丙丁', 'zi5 ding1')).type, 'samePronunciation');
});

test('the apical vowel in shi is not the same final as i in bi', () => {
  assert.equal(scoreConnection(word('甲乙', 'jia3 shi4'), word('丙丁', 'bi3 ding1')).type, 'invalid');
  assert.equal(scoreConnection(word('甲乙', 'jia3 shi4'), word('丙丁', 'zi3 ding1')).type, 'sameFinal');
});

test('tone-marked pinyin scores the same as numbered pinyin', () => {
  assert.equal(scoreConnection(word('中国', 'zhōng guó'), word('过年', 'guò nián')).type, 'differentTone');
});

// ── Polyphonic characters use the reading inside their word ───────────────────

test('polyphonic 行 uses its reading in each word (银行 háng vs 步行 xíng)', () => {
  assert.deepEqual(real('银行').pinyin.split(' ').at(-1), 'hang2');
  assert.deepEqual(real('步行').pinyin.split(' ').at(-1), 'xing2');
  const hangkong = word('航空', 'hang2 kong1');
  assert.equal(scoreConnection(real('银行'), hangkong).type, 'samePronunciation');   // háng → háng
  assert.equal(scoreConnection(real('步行'), hangkong).type, 'invalid');             // xíng → háng: different final
  const xingcheng = word('形成', 'xing2 cheng2');
  assert.equal(scoreConnection(real('步行'), xingcheng).type, 'samePronunciation');  // xíng → xíng
  assert.equal(scoreConnection(real('银行'), xingcheng).type, 'invalid');            // háng → xíng
});

test('polyphonic 重 reads zhòng in 体重 and chóng in 重复', () => {
  assert.equal(real('体重').pinyin.split(' ').at(-1), 'zhong4');
  assert.equal(real('重复').pinyin.split(' ')[0], 'chong2');
  const zhongxin = word('中心', 'zhong1 xin1');
  assert.equal(scoreConnection(real('体重'), zhongxin).type, 'differentTone');       // zhòng → zhōng
  const chongdie = word('重叠', 'chong2 die2');
  assert.equal(scoreConnection(real('体重'), chongdie).type, 'sameCharacter');       // identical character 重
});

// ── Repeated words, move evaluation, rulesets ─────────────────────────────────

test('a repeated word is rejected', () => {
  const prev = real('中国');
  const next = real('国家');
  const result = evaluateMove(prev, next, new Set(['国家']));
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'already-used');
  assert.equal(result.totalScore, 0);
});

test('an invalid connection is rejected with no score', () => {
  const result = evaluateMove(real('中国'), word('干杯', 'gan1 bei1'), new Set());
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'no-connection');
  assert.equal(result.totalScore, 0);
});

test('Standard ruleset: connection points only, no word-length or chengyu bonus', () => {
  const next = word('国家大事', 'guo2 jia1 da4 shi4', { isChengyu: true });
  const r = evaluateMove(real('中国'), next, new Set(), 30, 30, 'learner');
  assert.equal(r.valid, true);
  assert.equal(r.baseScore, 5);
  assert.equal(r.lengthBonus, 0);
  assert.equal(r.chengyuBonus, 0);
  assert.equal(r.totalScore, 15);   // 5 × 3.0 speed
});

test('Advanced ruleset: same connection points plus length and chengyu bonuses', () => {
  const prev = real('中国');
  const three = word('国务院', 'guo2 wu4 yuan4');
  const four = word('国泰民安', 'guo2 tai4 min2 an1');
  const idiom = word('国泰民安', 'guo2 tai4 min2 an1', { isChengyu: true });
  const five = word('国家公务员', 'guo2 jia1 gong1 wu4 yuan2');
  const total = (n: WordEntry) => evaluateMove(prev, n, new Set(), 30, 30, 'advanced');
  assert.deepEqual([total(three).baseScore, total(three).lengthBonus, total(three).totalScore], [5, 2, 21]);
  assert.deepEqual([total(four).lengthBonus, total(four).totalScore], [4, 27]);
  assert.deepEqual([total(idiom).lengthBonus, total(idiom).chengyuBonus, total(idiom).totalScore], [0, 5, 30]);   // chengyu replaces length bonus
  assert.deepEqual([total(five).lengthBonus, total(five).totalScore], [6, 33]);
  assert.equal(total(real('国家')).lengthBonus, 0);
});

test('bonus values are configurable in one place', () => {
  assert.equal(wordLengthBonus(2), ADVANCED_BONUSES.wordLength[2]);
  assert.equal(wordLengthBonus(3), 2);
  assert.equal(wordLengthBonus(4), 4);
  assert.equal(wordLengthBonus(5), 6);
  assert.equal(wordLengthBonus(6), 6);
});

test('the speed multiplier still follows the clock and multiplies the whole score', () => {
  assert.equal(calcSpeedMultiplier(30, 30), 3);
  assert.equal(calcSpeedMultiplier(29, 30), 2.9);
  assert.equal(calcSpeedMultiplier(15, 30), 1.5);
  const r = evaluateMove(real('中国'), real('国家'), new Set(), 20, 30, 'learner');
  assert.equal(r.totalScore, Math.round(5 * 2.0));
});

test('findValidMoves returns exactly the unused words that connect (computer opponent)', () => {
  const prev = real('中国');
  const pool = [real('国家'), real('过年'), real('火车'), real('多谢'), word('干杯', 'gan1 bei1')];
  const used = new Set(['多谢']);
  const moves = findValidMoves(prev, pool, used).map(m => m.simplified);
  assert.deepEqual(moves, ['国家', '过年', '火车']);
});

test('every move findValidMoves offers from the real dictionary is accepted by evaluateMove', () => {
  const prev = real('中国');
  const all = [...dictionary.values()];
  const moves = findValidMoves(prev, all, new Set());
  assert.ok(moves.length > 1000);
  for (const move of moves.slice(0, 500)) assert.equal(evaluateMove(prev, move, new Set()).valid, true, move.simplified);
});
