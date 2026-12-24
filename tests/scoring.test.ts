import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  scoreConnection, evaluateMove, findValidMoves, calcSpeedMultiplier, wordLengthBonus,
  CONNECTION_POINTS, type WordEntry,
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

test('3 points: same character (中国 → 国家)', () => {
  assert.deepEqual(connect('中国', '国家'), { type: 'sameCharacter', points: 3 });
});

test('2 points: same pronunciation, different character (时间 → 坚强, jiān → jiān)', () => {
  assert.deepEqual(connect('时间', '坚强'), { type: 'samePronunciation', points: 2 });
});

test('2 points: different tone (中国 → 过年, guó → guò)', () => {
  assert.deepEqual(connect('中国', '过年'), { type: 'differentTone', points: 2 });
});

test('1 point: related initial, same final (中国 → 火车, guó → huǒ)', () => {
  assert.deepEqual(connect('中国', '火车'), { type: 'relatedInitial', points: 1 });
});

test('1 point: same final, unrelated initial (中国 → 多谢, guó → duō)', () => {
  assert.deepEqual(connect('中国', '多谢'), { type: 'sameFinal', points: 1 });
});

test('point values are 3, 2, 2, 1, 1', () => {
  assert.deepEqual(
    [CONNECTION_POINTS.sameCharacter, CONNECTION_POINTS.samePronunciation, CONNECTION_POINTS.differentTone, CONNECTION_POINTS.relatedInitial, CONNECTION_POINTS.sameFinal],
    [3, 2, 2, 1, 1],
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
  // 国 → 国: identical characters (3) even though the sound also matches
  assert.equal(scoreConnection(word('中国', 'zhong1 guo2'), word('国家', 'guo2 jia1')).points, 3);
  // same sound earns two points regardless of tone
  assert.equal(connect('时间', '坚强').points, 2);
});

test('same character scores 3 even when the two words read it differently', () => {
  assert.equal(scoreConnection(word('银行', 'yin2 hang2'), word('行走', 'xing2 zou3')).points, 3);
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

test('the bonus is one per syllable after two, including idioms', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(wordLengthBonus), [0, 0, 1, 2, 3, 4]);
  const idiom = word('国泰民安', 'guo2 tai4 min2 an1', { isChengyu: true });
  const r = evaluateMove(real('中国'), idiom, new Set(), 30, 30);
  assert.deepEqual([r.baseScore, r.lengthBonus, r.totalScore], [3, 2, 15]);
});

test('each timer spends exactly one third of its seconds in each tier', () => {
  for (const seconds of [15, 30, 60]) {
    const third = seconds / 3;
    for (let left = seconds; left > 0; left--) {
      assert.equal(calcSpeedMultiplier(left, seconds), left > 2 * third ? 3 : left > third ? 2 : 1);
    }
  }
  assert.equal(calcSpeedMultiplier(0, 30), 1);
  assert.equal(calcSpeedMultiplier(31, 30), 3);
});

test('the first syllable sets the link, then speed multiplies the entire sum', () => {
  const examples: [string, number][] = [
    ['国家', 3], ['过年', 2], ['火车', 1], ['多谢', 1], ['火车站', 2], ['国际化', 4],
  ];
  for (const [name, points] of examples) {
    const scores = [30, 21, 20, 11, 10, 1].map(t => evaluateMove(real('中国'), real(name), new Set(), t, 30).totalScore);
    assert.deepEqual(scores, [3, 3, 2, 2, 1, 1].map(m => m * points), name);
  }
});

test('a six-syllable exact link can score 21 points', () => {
  const next = word('国际货币基金', 'guo2 ji4 huo4 bi4 ji1 jin1');
  assert.equal(evaluateMove(real('中国'), next, new Set()).totalScore, 21);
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
