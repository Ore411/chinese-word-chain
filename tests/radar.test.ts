// LANG-14 · Lexicon Radar: the six words Horst approved on 2026-12-30, checked with the shipped dictionary and the real engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLOCKED_WORDS, evaluateMove, findValidMoves, isPlayableWord, levelBonus, wordBonus, type ConnectionType, type WordEntry } from '../src/lib/gameRules';
import { canStart, computerSuitable, lookupSubmission } from '../src/lib/lexicon';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { countFollowers, pickNewChainWord, pickOpeningWord } from '../src/lib/newChain';
import { encodeDifficulty, type DifficultyGroup, type DifficultyIndex } from '../src/lib/difficulty';
import { suggestPractice } from '../src/lib/practiceVocabulary';
import { isVerifiedChengyu } from '../src/lib/chengyu';
import { toToneMarks } from '../src/lib/pinyin';
import { SINGLE_WORDS } from '../src/lib/singleWords';
import { parseDictionary } from '../party/src/dictionary';

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
const byWord = new Map(words.map(w => [w.simplified, w]));
const get = (word: string): WordEntry => {
  const entry = byWord.get(word);
  assert.ok(entry, `${word} is not in public/dictionary.json`);
  return entry;
};
const none = new Set<string>();

type Link = [type: ConnectionType, points: number];
interface RadarWord {
  word: string; pinyin: string; shown: string; level: DifficultyGroup;
  before: string; into: Link; after: string; out: Link;
  /** Word bonus and level points; `total` is the move onto the word with the full time bonus, `slow` the one without any */
  bonus: number; levelPoints: number; total: number; slow: number;
  /** Ends in a syllable of the same sound group with the same final: the 2-point link (a one-character word always gets 1) */
  group: string;
}
const same: Link = ['sameCharacter', 4], tone: Link = ['differentTone', 3];
const radar: RadarWord[] = [
  { word: '夯爆了', pinyin: 'hang1 bao4 le5', shown: 'hāng bào le', level: 'intermediate', before: '内行', into: tone, after: '乐观', out: tone,
    bonus: 1, levelPoints: 1, total: 7, slow: 5, group: '健康' },
  { word: '智能经济新形态', pinyin: 'zhi4 neng2 jing1 ji4 xin1 xing2 tai4', shown: 'zhì néng jīng jì xīn xíng tài', level: 'advanced', before: '一直', into: tone, after: '态度', out: same,
    bonus: 2, levelPoints: 2, total: 9, slow: 7, group: '老师' },
  { word: '夯', pinyin: 'hang1', shown: 'hāng', level: 'intermediate', before: '银行', into: ['differentTone', 1], after: '航空', out: tone,
    bonus: 0, levelPoints: 1, total: 4, slow: 2, group: '健康' },
  { word: '奔县游', pinyin: 'ben4 xian4 you2', shown: 'bèn xiàn yóu', level: 'intermediate', before: '剧本', into: tone, after: '游戏', out: same,
    bonus: 1, levelPoints: 1, total: 7, slow: 5, group: '大门' },
  { word: '谷子经济', pinyin: 'gu3 zi5 jing1 ji4', shown: 'gǔ zi jīng jì', level: 'advanced', before: '五谷', into: same, after: '机会', out: tone,
    bonus: 1, levelPoints: 2, total: 9, slow: 7, group: '江湖' },
  { word: '韬定律', pinyin: 'tao1 ding4 lu:4', shown: 'tāo dìng lǜ', level: 'advanced', before: '葡萄', into: tone, after: '旅游', out: tone,
    bonus: 1, levelPoints: 2, total: 8, slow: 6, group: '报道' },
];
const names = radar.map(r => r.word);

test('the six words are in the dictionary once, with their approved reading', () => {
  for (const { word, pinyin, shown } of radar) {
    const { entry } = lookupSubmission(word, w => byWord.get(w));
    assert.ok(entry, word);
    assert.equal(words.filter(w => w.simplified === word).length, 1, word);
    assert.equal(entry.pinyin, pinyin);
    assert.equal(toToneMarks(entry.pinyin), shown);
    assert.equal(entry.wordLength, word.length);
    assert.equal(entry.firstChar, word[0]);
    assert.equal(entry.lastChar, word.at(-1));
    assert.ok(entry.english.trim(), word);
    assert.ok(isPlayableWord(word), word);
  }
});

test('the online server reads the same six entries and judges the chains alike', () => {
  const chain = [...new Set(radar.flatMap(r => [r.before, r.word, r.after]))].map(get);
  const server = parseDictionary(chain.map(w => [w.simplified, w.pinyin, w.english, w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t')).join('\n'));
  for (const { word, before, after } of radar) {
    assert.deepEqual(server.get(word), get(word));
    for (const [a, b] of [[before, word], [word, after]]) {
      assert.deepEqual(evaluateMove(server.get(a)!, server.get(b)!, none, 20, 30), evaluateMove(get(a), get(b), none, 20, 30), `${a} → ${b}`);
    }
  }
});

test('the six chains score as agreed, onto the word and on from it', () => {
  for (const r of radar) {
    const move = evaluateMove(get(r.before), get(r.word), none, 30, 30);
    assert.ok(move.valid, `${r.before} → ${r.word}: ${move.reason}`);
    assert.deepEqual([move.connectionType, move.baseScore], r.into, r.word);
    assert.deepEqual([move.bonusScore, move.level, move.levelBonus, move.timeBonus, move.totalScore], [r.bonus, r.level, r.levelPoints, 2, r.total], r.word);
    assert.equal(evaluateMove(get(r.before), get(r.word), none, 0, 30).totalScore, r.slow, r.word);
    const next = evaluateMove(get(r.word), get(r.after), new Set([r.before, r.word]), 30, 30);
    assert.ok(next.valid, `${r.word} → ${r.after}: ${next.reason}`);
    assert.deepEqual([next.connectionType, next.baseScore], r.out, r.after);
  }
});

test('the sound groups apply, words that do not fit are still refused', () => {
  for (const { word, group } of radar) {
    const related = evaluateMove(get(group), get(word), none);
    assert.equal(related.connectionType, 'relatedInitial', `${group} → ${word}`);
    assert.equal(related.baseScore, word.length === 1 ? 1 : 2, word);
    const wrong = evaluateMove(get('朋友'), get(word), none);
    assert.deepEqual([wrong.valid, wrong.reason, wrong.totalScore], [false, 'no-connection', 0], word);
    assert.equal(evaluateMove(get(word), get('苹果'), none).reason, 'no-connection', word);
  }
});

test('a radar word counts only once in a chain', () => {
  for (const { word, before } of radar) {
    assert.equal(evaluateMove(get(before), get(word), new Set([before, word])).reason, 'already-used', word);
  }
});

test('夯 is an approved one-character word, but never a copy of the last character', () => {
  assert.ok(SINGLE_WORDS.has('夯'));
  assert.equal(evaluateMove(get('打夯'), get('夯'), none).reason, 'copied-character');
  assert.equal(evaluateMove(get('夯'), get('夯'), none).valid, false);
  assert.deepEqual([evaluateMove(get('夯'), get('夯实'), none).connectionType, evaluateMove(get('夯'), get('夯爆了'), none).baseScore], ['sameCharacter', 4]);
  // 夯 opens nothing for other characters
  for (const single of ['韬', '林']) assert.equal(lookupSubmission(single, () => assert.fail()).reason, 'single-not-allowed', single);
});

test('夯爆了 ends in the neutral le, 韬定律 in lǜ', () => {
  assert.equal(evaluateMove(get('夯爆了'), get('了'), none).reason, 'copied-character');
  assert.equal(evaluateMove(get('夯爆了'), get('了解'), none).connectionType, 'sameCharacter');
  assert.equal(evaluateMove(get('夯爆了'), get('聊天'), none).valid, false);       // liáo is another reading of 了, not this one
  assert.equal(evaluateMove(get('韬定律'), get('绿色'), none).connectionType, 'samePronunciation');
  assert.equal(evaluateMove(get('韬定律'), get('路口'), none).connectionType === 'samePronunciation', false);   // lù is not lǜ
  for (const { word } of radar) assert.doesNotMatch(toToneMarks(get(word).pinyin), /[:\dv]/, word);
});

test('no radar word is a Chengyu, whatever its length', () => {
  for (const { word, bonus } of radar) {
    assert.equal(isVerifiedChengyu(word), false, word);
    assert.equal(get(word).isChengyu, false, word);
    assert.equal(wordBonus(word).points, bonus, word);
    assert.notEqual(wordBonus(word).type, 'chengyu', word);
  }
  assert.equal(wordBonus('谷子经济').type, 'length');
  assert.equal(wordBonus('智能经济新形态').type, 'long');
});

test('the levels are the approved estimates, not HSK levels', () => {
  for (const { word, level, levelPoints } of radar) {
    assert.deepEqual(levelBonus(word), { level, points: levelPoints }, word);
    assert.equal(get(word).hskLevel, null, word);
  }
});

test('the earlier entries and refusals stay as they were', () => {
  assert.equal(get('谷子').pinyin, 'gu3 zi5');
  assert.match(get('谷子').english, /millet/);
  assert.equal(get('夯实').pinyin, 'hang1 shi2');
  for (const word of ['很好', '不知道', '红苹果', '大房子', '喝水', '喝茶', '打球', '打网球', '看电影']) {
    assert.equal(byWord.has(word), false, word);
    assert.equal(lookupSubmission(word, () => assert.fail()).reason, 'multiple-words', word);
  }
  for (const word of BLOCKED_WORDS) assert.equal(isPlayableWord(word), false, word);
  // One decision per word: similar phrases stay unknown
  for (const word of ['爆了', '帅爆了', '经济新形态', '奔县']) {
    assert.equal(lookupSubmission(word, w => byWord.get(w)).reason, 'not-found', word);
  }
});

test('people may play the radar words, the computer does not choose them', () => {
  for (const { word, before } of radar) {
    const own = get(word), prev = get(before);
    assert.equal(computerSuitable(word), false, word);
    assert.ok(findValidMoves(prev, words, none).includes(own), word);
    assert.equal(pickComputerMove(prev, [own], none), null, word);   // nothing else to play: no move rather than this one
    const other = findValidMoves(prev, words, none).find(w => !names.includes(w.simplified))!;
    assert.equal(pickComputerMove(prev, [own, other], none), other, word);
    // Training asks for exactly this level and would welcome the word
    const index: DifficultyIndex = { [word]: encodeDifficulty(levelBonus(word).level, null, true) };
    assert.equal(pickComputerMove(prev, [own, other], none, null, { selection: levelBonus(word).level, index }), other, word);
  }
});

test('no game and no new chain starts with a radar word', () => {
  for (const { word, after } of radar) {
    const own = get(word), next = get(after), pool = [own, next];
    assert.equal(canStart(word), false, word);
    assert.ok(countFollowers(pool, own, none) > 0, word);            // it could start a chain, only the rule stops it
    for (const pick of [pickOpeningWord, pickNewChainWord]) assert.notEqual(pick(pool, none, () => 0)?.simplified, word);
    const index: DifficultyIndex = { [word]: encodeDifficulty(levelBonus(word).level, null, true) };
    assert.equal(suggestPractice(pool, [own], new Set(), { selection: levelBonus(word).level, index }, true, () => 0), null, word);
  }
});
