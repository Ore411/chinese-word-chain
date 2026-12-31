// LANG-16 · 经济实力 (economic strength), approved by Horst on 2026-12-31 as Advanced: the sources, the shipped data and the real engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateMove, findValidMoves, isPlayableWord, levelBonus, wordBonus, type WordEntry } from '../src/lib/gameRules';
import { canStart, computerSuitable, lookupSubmission } from '../src/lib/lexicon';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { countFollowers, pickNewChainWord, pickOpeningWord } from '../src/lib/newChain';
import { difficulty, encodeDifficulty, shardFor, type DifficultyIndex } from '../src/lib/difficulty';
import { suggestPractice } from '../src/lib/practiceVocabulary';
import { isVerifiedChengyu } from '../src/lib/chengyu';
import { toToneMarks } from '../src/lib/pinyin';
import { conversions } from '../src/lib/pinyinInput';
import { reviewWords, savableWords } from '../src/lib/results';
import { parseDictionary } from '../party/src/dictionary';
import type { LearningIndex } from '../src/components/vocabulary/learning';
import { editorial } from '../scripts/editorial';
import { lexicalId } from '../scripts/lexicon/identity';
import { checkSentence } from '../scripts/lexicon/core-check';

const WORD = '经济实力';
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const words: WordEntry[] = read('public/dictionary.json');
const byWord = new Map(words.map(w => [w.simplified, w]));
const get = (word: string): WordEntry => {
  const entry = byWord.get(word);
  assert.ok(entry, `${word} is not in public/dictionary.json`);
  return entry;
};
const none = new Set<string>();
const link = (from: string, to: string) => {
  const move = evaluateMove(get(from), get(to), none);
  return [move.connectionType, move.baseScore];
};

test('经济实力 is in the dictionary once, exactly as the editorial source has it', () => {
  const sources = editorial.additions.filter(a => a.word === WORD);
  assert.equal(sources.length, 1);
  assert.match(sources[0].source, /Horst Rieder · LANG-16 · 2026-12-31/);
  assert.equal(words.filter(w => w.simplified === WORD).length, 1);
  assert.deepEqual(get(WORD), {
    simplified: WORD, pinyin: 'jing1 ji4 shi2 li4', english: 'economic strength',
    firstChar: '经', lastChar: '力', wordLength: 4, hskLevel: null, isChengyu: false,
  });
  assert.equal(sources[0].pinyin, get(WORD).pinyin);
  assert.equal(sources[0].english, get(WORD).english);
  assert.equal(lookupSubmission(WORD, w => byWord.get(w)).entry, get(WORD));
  assert.ok(isPlayableWord(WORD));
});

test('已经 → 经济实力 → 力量 connects both times by the same character', () => {
  assert.deepEqual(link('已经', WORD), ['sameCharacter', 4]);
  const next = evaluateMove(get(WORD), get('力量'), new Set(['已经', WORD]), 30, 30);
  assert.ok(next.valid, next.reason);
  assert.deepEqual([next.connectionType, next.baseScore], ['sameCharacter', 4]);
});

test('已经 → 经济实力 is worth 9, 8 or 7 points, depending only on the time', () => {
  for (const [left, timeBonus, total] of [[30, 2, 9], [16, 2, 9], [15, 1, 8], [6, 1, 8], [5, 0, 7], [1, 0, 7]]) {
    const move = evaluateMove(get('已经'), get(WORD), none, left, 30);
    assert.deepEqual([move.valid, move.baseScore, move.bonusScore, move.level, move.levelBonus, move.timeBonus, move.totalScore],
      [true, 4, 1, 'advanced', 2, timeBonus, total], `${left} s left`);
  }
});

test('the first and the last syllable decide every other connection', () => {
  assert.deepEqual(link('北京', WORD), ['samePronunciation', 3]);
  assert.deepEqual(link('安静', WORD), ['differentTone', 3]);
  assert.deepEqual(link('心情', WORD), ['relatedInitial', 2]);
  assert.deepEqual(link(WORD, '历史'), ['samePronunciation', 3]);
  assert.deepEqual(link(WORD, '离开'), ['differentTone', 3]);
  assert.deepEqual(link(WORD, '你好'), ['relatedInitial', 2]);
  // The characters in the middle connect nothing, and its own parts do not lead into it
  for (const [from, to] of [['朋友', WORD], ['事实', WORD], ['经济', WORD], ['实力', WORD], [WORD, '苹果'], [WORD, '实力'], [WORD, '经济']]) {
    const move = evaluateMove(get(from), get(to), none);
    assert.deepEqual([move.valid, move.reason, move.totalScore], [false, 'no-connection', 0], `${from} → ${to}`);
  }
});

test('经济实力 counts once in a chain; 经济 and 实力 stay separate words', () => {
  assert.equal(evaluateMove(get('已经'), get(WORD), new Set(['已经', WORD])).reason, 'already-used');
  assert.ok(evaluateMove(get('已经'), get(WORD), new Set(['已经', '经济', '实力'])).valid);
  assert.ok(evaluateMove(get('已经'), get('经济'), new Set(['已经', WORD])).valid);
  assert.deepEqual([get('经济').hskLevel, get('实力').hskLevel], [4, 5]);
  for (const word of ['经济', '实力']) assert.ok(canStart(word) && computerSuitable(word), word);
});

test('four characters earn the length bonus, not the Chengyu bonus', () => {
  assert.equal(isVerifiedChengyu(WORD), false);
  assert.deepEqual([wordBonus(WORD).type, wordBonus(WORD).points], ['length', 1]);
});

test('it is Advanced without an HSK number and is not suggested as practice', () => {
  assert.deepEqual(levelBonus(WORD), { level: 'advanced', points: 2 });
  assert.equal(get(WORD).hskLevel, null);
  const code = read(`public/difficulty/v1/${shardFor(WORD)}.json`)[WORD];
  assert.deepEqual(difficulty(code), { group: 'advanced', level: null, practice: false });
  const reviews = (read('lexicon/difficulty/reviews.json') as { words: string; status: string; group?: string; level?: number; practice: boolean }[])
    .filter(r => r.words.split(' ').includes(WORD));
  assert.equal(reviews.length, 1);
  assert.deepEqual([reviews[0].status, reviews[0].group, reviews[0].level, reviews[0].practice], ['human-reviewed', 'advanced', undefined, false]);
});

test('the online server reads the same entry and judges the chain alike', () => {
  const chain = ['已经', WORD, '力量'].map(get);
  const server = parseDictionary(chain.map(w => [w.simplified, w.pinyin, w.english, w.isChengyu ? 1 : '', w.hskLevel ?? ''].join('\t')).join('\n'));
  assert.deepEqual(server.get(WORD), get(WORD));
  for (const [a, b] of [['已经', WORD], [WORD, '力量']]) {
    assert.deepEqual(evaluateMove(server.get(a)!, server.get(b)!, none, 20, 30), evaluateMove(get(a), get(b), none, 20, 30), `${a} → ${b}`);
  }
});

test('Pinyin input finds it with and without tones, only as a whole word', () => {
  for (const input of ['jīngjì shílì', 'jing1 ji4 shi2 li4', 'jingjishili', 'Jingji Shili']) {
    assert.ok(conversions(input, words).includes(get(WORD)), input);
  }
  assert.equal(conversions('jingjishi', words).includes(get(WORD)), false);
});

test('people may play it, the computer does not choose it', () => {
  const own = get(WORD), prev = get('已经');
  assert.equal(computerSuitable(WORD), false);
  const moves = findValidMoves(prev, words, none);
  assert.ok(moves.includes(own));
  assert.equal(pickComputerMove(prev, [own], none), null);          // nothing else to play: no move rather than this one
  const other = get('经济');
  assert.ok(moves.includes(other));
  assert.equal(pickComputerMove(prev, [own, other], none), other);
  // Training asks for exactly this level and would welcome the word
  const index: DifficultyIndex = { [WORD]: encodeDifficulty('advanced', null, true) };
  assert.equal(pickComputerMove(prev, [own, other], none, null, { selection: 'advanced', index }), other);
});

test('no game, no new chain and no practice suggestion starts with it', () => {
  const own = get(WORD), pool = [own, get('力量')];
  assert.equal(canStart(WORD), false);
  assert.ok(countFollowers(pool, own, none) > 0);                   // it could start a chain, only the rule stops it
  for (const pick of [pickOpeningWord, pickNewChainWord]) assert.notEqual(pick(pool, none, () => 0)?.simplified, WORD);
  const index: DifficultyIndex = { [WORD]: encodeDifficulty('advanced', null, true) };
  assert.equal(suggestPractice(pool, [own], new Set(), { selection: 'advanced', index }, true, () => 0), null);
});

test('My Vocabulary teaches it with a correct example, and the results offer to save it', () => {
  const note = editorial.learning.find(l => l.word === WORD);
  assert.ok(note);
  assert.deepEqual([note.traditional, note.german, note.learningSuitable], ['經濟實力', 'Wirtschaftskraft.', true]);
  const item = (read('public/learning-v1.json') as LearningIndex)[lexicalId(WORD)];
  assert.ok(item?.example, 'not in public/learning-v1.json');
  assert.deepEqual([item.collection, item.category, item.displayPinyin], ['work', 'Economics · Business', 'jīngjì shílì']);
  assert.equal(item.displayPinyin!.replaceAll(' ', ''), toToneMarks(get(WORD).pinyin).replaceAll(' ', ''));
  const { sentence, pinyin, english, sense } = item.example;
  assert.deepEqual([sentence, pinyin, english, sense],
    ['这个国家的经济实力很强。', 'Zhège guójiā de jīngjì shílì hěn qiáng.', 'This country has great economic strength.', 'economic strength']);
  assert.ok(sentence.includes(WORD) && pinyin.includes(item.displayPinyin!));
  assert.equal(checkSentence(sentence, pinyin), null);
  const chain = ['已经', WORD].map((w, i) => ({ word: get(w), playedBy: i ? 0 : 'start', score: i ? 9 : 0, connectionType: 'sameCharacter' }));
  const offered = savableWords(reviewWords(chain)).find(w => w.hanzi === WORD);
  assert.ok(offered);
  assert.deepEqual([offered.pinyin, offered.meaning], ['jīng jì shí lì', 'economic strength']);
});
