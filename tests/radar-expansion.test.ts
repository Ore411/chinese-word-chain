// LANG-15 · Lexicon Radar, second round: eight new words and three corrected meanings, checked with the shipped dictionary and the real engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateMove, findValidMoves, isPlayableWord, levelBonus, wordBonus, type ConnectionType, type WordEntry } from '../src/lib/gameRules';
import { canStart, computerSuitable, lookupSubmission } from '../src/lib/lexicon';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { countFollowers, pickNewChainWord, pickOpeningWord } from '../src/lib/newChain';
import { difficulty, encodeDifficulty, shardFor, type DifficultyGroup, type DifficultyIndex } from '../src/lib/difficulty';
import { suggestPractice } from '../src/lib/practiceVocabulary';
import { isVerifiedChengyu } from '../src/lib/chengyu';
import { toToneMarks } from '../src/lib/pinyin';
import { parseDictionary } from '../party/src/dictionary';
import { editorial } from '../scripts/editorial';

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
  /** Two words joined only by the sound group and the same or a similar final: the 2-point link */
  group: [from: string, to: string];
}
const same: Link = ['sameCharacter', 4], sound: Link = ['samePronunciation', 3], tone: Link = ['differentTone', 3];
const radar: RadarWord[] = [
  { word: '短剧', pinyin: 'duan3 ju4', shown: 'duǎn jù', level: 'intermediate', before: '缩短', into: same, after: '具体', out: sound,
    bonus: 0, levelPoints: 1, total: 7, slow: 5, group: ['打算', '短剧'] },
  { word: '手搓', pinyin: 'shou3 cuo1', shown: 'shǒu cuō', level: 'intermediate', before: '选手', into: same, after: '错误', out: tone,
    bonus: 0, levelPoints: 1, total: 7, slow: 5, group: ['手搓', '作业'] },
  { word: '微短剧', pinyin: 'wei1 duan3 ju4', shown: 'wēi duǎn jù', level: 'intermediate', before: '因为', into: tone, after: '举行', out: tone,
    bonus: 1, levelPoints: 1, total: 7, slow: 5, group: ['微短剧', '语言'] },
  { word: '吃谷', pinyin: 'chi1 gu3', shown: 'chī gǔ', level: 'intermediate', before: '好吃', into: same, after: '故事', out: tone,
    bonus: 0, levelPoints: 1, total: 7, slow: 5, group: ['吃谷', '互相'] },
  { word: '漫剧', pinyin: 'man4 ju4', shown: 'màn jù', level: 'intermediate', before: '浪漫', into: same, after: '具体', out: sound,
    bonus: 0, levelPoints: 1, total: 7, slow: 5, group: ['米饭', '漫剧'] },
  { word: '一人公司', pinyin: 'yi1 ren2 gong1 si1', shown: 'yī rén gōng sī', level: 'intermediate', before: '第一', into: same, after: '司机', out: same,
    bonus: 1, levelPoints: 1, total: 8, slow: 6, group: ['一人公司', '词典'] },
  { word: '反内卷', pinyin: 'fan3 nei4 juan3', shown: 'fǎn nèi juǎn', level: 'advanced', before: '午饭', into: tone, after: '捐款', out: tone,
    bonus: 1, levelPoints: 2, total: 8, slow: 6, group: ['反内卷', '选择'] },
  { word: '词元', pinyin: 'ci2 yuan2', shown: 'cí yuán', level: 'advanced', before: '单词', into: same, after: '原来', out: sound,
    bonus: 0, levelPoints: 2, total: 8, slow: 6, group: ['公司', '词元'] },
];
const names = radar.map(r => r.word);

test('the eight new words are in the dictionary once, with their approved reading', () => {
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

test('the online server reads the same entries and judges the chains alike', () => {
  const chain = [...new Set([...radar.flatMap(r => [r.before, r.word, r.after]), '谷子', '烧心', '结果'])].map(get);
  const server = parseDictionary(chain.map(w => [w.simplified, w.pinyin, w.english, w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t')).join('\n'));
  for (const w of chain) assert.deepEqual(server.get(w.simplified), w);
  for (const { word, before, after } of radar) {
    for (const [a, b] of [[before, word], [word, after]]) {
      assert.deepEqual(evaluateMove(server.get(a)!, server.get(b)!, none, 20, 30), evaluateMove(get(a), get(b), none, 20, 30), `${a} → ${b}`);
    }
  }
});

test('the eight chains score as agreed, onto the word and on from it', () => {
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
  for (const { word, group: [from, to] } of radar) {
    const related = evaluateMove(get(from), get(to), none);
    assert.deepEqual([related.connectionType, related.baseScore], ['relatedInitial', 2], `${from} → ${to}`);
    const wrong = evaluateMove(get('朋友'), get(word), none);
    assert.deepEqual([wrong.valid, wrong.reason, wrong.totalScore], [false, 'no-connection', 0], word);
    assert.equal(evaluateMove(get(word), get('苹果'), none).reason, 'no-connection', word);
  }
  // Only the last and the first syllable count, not a character in the middle
  assert.equal(evaluateMove(get('一人公司'), get('人民'), none).valid, false);
  assert.equal(evaluateMove(get('内容'), get('反内卷'), none).valid, false);
});

test('the new words count only once in a chain and do not block each other', () => {
  for (const { word, before } of radar) {
    assert.equal(evaluateMove(get(before), get(word), new Set([before, word])).reason, 'already-used', word);
  }
  assert.ok(evaluateMove(get('缩短'), get('短剧'), new Set(['缩短', '微短剧', '漫剧'])).valid);
  assert.ok(evaluateMove(get('吃谷'), get('谷子'), new Set(['吃谷', '谷子经济'])).valid);
});

test('no new word is a Chengyu, not even the one with four characters', () => {
  for (const { word, bonus } of radar) {
    assert.equal(isVerifiedChengyu(word), false, word);
    assert.equal(get(word).isChengyu, false, word);
    assert.equal(wordBonus(word).points, bonus, word);
    assert.notEqual(wordBonus(word).type, 'chengyu', word);
  }
  assert.equal(wordBonus('一人公司').type, 'length');
});

test('the levels are estimated groups, not official HSK levels', () => {
  for (const { word, level, levelPoints } of radar) {
    assert.deepEqual(levelBonus(word), { level, points: levelPoints }, word);
    assert.equal(get(word).hskLevel, null, word);
    const code = JSON.parse(readFileSync(`public/difficulty/v1/${shardFor(word)}.json`, 'utf8'))[word];
    assert.deepEqual(difficulty(code), { level: null, group: level, practice: false }, word);
  }
});

test('people may play the new words, the computer does not choose them', () => {
  for (const { word, before } of radar) {
    const own = get(word), prev = get(before);
    assert.equal(computerSuitable(word), false, word);
    const moves = findValidMoves(prev, words, none);
    assert.ok(moves.includes(own), word);
    assert.equal(pickComputerMove(prev, [own], none), null, word);   // nothing else to play: no move rather than this one
    const other = moves.find(w => !names.includes(w.simplified) && computerSuitable(w.simplified))!;
    assert.equal(pickComputerMove(prev, [own, other], none), other, word);
    // Training asks for exactly this level and would welcome the word
    const index: DifficultyIndex = { [word]: encodeDifficulty(levelBonus(word).level, null, true) };
    assert.equal(pickComputerMove(prev, [own, other], none, null, { selection: levelBonus(word).level, index }), other, word);
  }
});

test('no game and no new chain starts with a new word', () => {
  for (const { word, after } of radar) {
    const own = get(word), next = get(after), pool = [own, next];
    assert.equal(canStart(word), false, word);
    assert.ok(countFollowers(pool, own, none) > 0, word);            // it could start a chain, only the rule stops it
    for (const pick of [pickOpeningWord, pickNewChainWord]) assert.notEqual(pick(pool, none, () => 0)?.simplified, word);
    const index: DifficultyIndex = { [word]: encodeDifficulty(levelBonus(word).level, null, true) };
    assert.equal(suggestPractice(pool, [own], new Set(), { selection: levelBonus(word).level, index }, true, () => 0), null, word);
  }
});

test('谷子 is millet and fan merchandise', () => {
  const { pinyin, english, hskLevel } = get('谷子');
  assert.deepEqual([pinyin, hskLevel], ['gu3 zi5', null]);
  assert.match(english, /millet/i);
  assert.match(english, /merch/i);
});

test('烧心 is heartburn, worry and the uneasy feeling after a bad deal', () => {
  const { pinyin, english, hskLevel } = get('烧心');
  assert.deepEqual([pinyin, hskLevel], ['shao1 xin1', null]);
  assert.match(english, /heartburn/i);
  assert.match(english, /worr/i);
  assert.match(english, /uneas|ripped off|cheated|overcharged/i);
});

test('结果 is jié guǒ, result; the reading jiē guǒ is kept as the alternative', () => {
  const entry = get('结果');
  assert.equal(entry.pinyin, 'jie2 guo3');
  assert.match(entry.english, /result/i);
  assert.equal(entry.hskLevel, 3);
  assert.ok(canStart('结果') && computerSuitable('结果'));           // an everyday word, unlike the radar words
  const alternatives = [...editorial.learning, ...editorial.overrides].filter(r => r.word === '结果').flatMap(r => r.alternativePinyin ?? []);
  assert.deepEqual(alternatives, ['jie1 guo3']);
  // The tone decides the kind of connection, never whether the word fits: both are worth 3 points
  const link = (word: string) => { const m = evaluateMove(get(word), entry, none); return [m.connectionType, m.baseScore]; };
  assert.deepEqual(link('季节'), sound);
  assert.deepEqual(link('大街'), tone);
  assert.deepEqual(link('团结'), same);
  assert.equal(evaluateMove(entry, get('水果'), none).valid, false);
  assert.deepEqual(evaluateMove(entry, get('果汁'), none).connectionType, 'sameCharacter');
});

test('the other sixteen finds stay out of the game', () => {
  const open = ['老己', '不烧心', '闪身步', '大结果', '爱你老己', '不吃压力', '纯过日子', '幸福者退让', '数字员工', '手搓经济', '奥德赛时期',
    '超级周末', '中国人能飞', '中国购物开箱', '新大众文艺', '六张网'];
  assert.equal(open.length, 16);
  for (const word of open) assert.equal(lookupSubmission(word, w => byWord.get(w)).reason, 'not-found', word);
});
