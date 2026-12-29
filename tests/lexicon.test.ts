import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveDictionary, editorial } from '../scripts/editorial';
import { generateBase } from '../scripts/preprocess-dictionary';
import { lookupSubmission } from '../src/lib/lexicon';
import { evaluateMove, findValidMoves, isPlayableWord, type WordEntry } from '../src/lib/gameRules';
import { pickNewChainWord, pickOpeningWord } from '../src/lib/newChain';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { toToneMarks } from '../src/lib/pinyin';
import { parseDictionary } from '../party/src/dictionary';
import { isVerifiedChengyu } from '../src/lib/chengyu';

const accepted = '吃饭 看书 做饭 洗澡 睡觉 我的 电脑 手机 火车 火车站 图书馆 洗衣机 自行车 乒乓球 小汽车'.split(' ');
const rejected = '很好 不知道 红苹果 大房子 喝水 喝茶 打球 打网球 看电影'.split(' ');
const base = generateBase();
const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json','utf8'));
const byWord = new Map(words.map(w=>[w.simplified,w]));
const get = (key: string) => byWord.get(key)!;
const used = new Set<string>();

test('v1.0 owner decisions and compact Worker lookup agree, pending records are inert', () => {
  const result = resolveDictionary(base);
  assert.deepEqual(result.entries, words);
  assert.deepEqual(result.policy, JSON.parse(readFileSync('public/lexicon-policy.json','utf8')));
  assert.equal(byWord.size, words.length);
  const worker = parseDictionary(accepted.map(get).map(w =>
    [w.simplified,w.pinyin,w.english,w.isChengyu?1:'',w.hskLevel??''].join('\t')).join('\n'));
  for (const key of [...accepted,...rejected,'墙上']) {
    const local = lookupSubmission(key,get);
    assert.deepEqual(local,lookupSubmission(key,k=>worker.get(k)));
    if (accepted.includes(key)) {
      assert.ok(local.entry && isPlayableWord(key));
    } else {
      assert.equal(byWord.has(key),false);
      assert.equal(local.reason,key==='墙上'?'not-found':'multiple-words');
    }
  }
  for (const r of editorial.pending) assert.deepEqual(byWord.get(r.word),base.find(w=>w.simplified===r.word));
  assert.equal(toToneMarks(get('我的').pinyin),'wǒ de');
});

test('explicit rejection wins over stale hits, computer, openings and restarts', () => {
  for (const word of rejected) {
    assert.equal(lookupSubmission(word,()=>assert.fail()).reason,'multiple-words');
    const stale = {...get('我的'),simplified:word,firstChar:word[0],lastChar:word.slice(-1),wordLength:word.length,hskLevel:1};
    const prev = {...get('电脑'),lastChar:word[0]};
    assert.equal(evaluateMove(prev,stale,used).reason,'multiple-words');
    assert.deepEqual(findValidMoves(prev,[stale],used),[]);
    assert.equal(pickComputerMove(prev,[stale],used),null);
    const pool = [stale,{...get('手机'),firstChar:stale.lastChar}];
    for (const pick of [pickOpeningWord,pickNewChainWord]) assert.notEqual(pick(pool,used,()=>0)?.simplified,word);
  }
});

test('existing game restrictions, alternative readings, tones and bonuses still apply', () => {
  for (const [key,code] of [['拼1','invalid-characters'],['一二三四五六七八九','too-long'],['林','single-not-allowed']])
    assert.equal(lookupSubmission(key,get).reason,code);
  assert.equal(evaluateMove(get('我的'),get('的'),used).reason,'copied-character');
  assert.equal(evaluateMove(get('什么'),get('我'),used).baseScore,1);
  assert.equal(evaluateMove(get('什么'),get('我的'),used).baseScore,4);
  assert.equal(evaluateMove(get('音乐'),get('我的'),used).reason,'no-connection');
  assert.equal(evaluateMove(get('什么'),get('我的'),new Set(['我的'])).reason,'already-used');
  assert.equal(evaluateMove(get('快乐'),get('乐器'),used).baseScore,6);
  assert.equal(evaluateMove(get('森林'),get('临时'),used).baseScore,5);
  assert.equal(toToneMarks('nu:1 nu:2 nu:3 nu:4 nu:5'),'nǖ nǘ nǚ nǜ nü');
  assert.ok(isVerifiedChengyu('一举两得'));
  assert.equal(evaluateMove(get('第一'),get('一举两得'),used).totalScore,10);
});

test('generation checks provenance, uniqueness, conflicting metadata and verified idioms', () => {
  const source = 'test', word = '音乐', original = get(word);
  const empty = {additions:[],approved:[],exclusions:[],learning:[],overrides:[],pending:[]};
  const row = {word,source};
  const resolve = (input: Partial<typeof editorial>)=>resolveDictionary([original],{...empty,...input});
  const patch = {...row,english:'music',pinyin:'yin1 yue4',alternativePinyin:['yin1 le4'],computer:false,start:false,hskLevel:2};
  const r = resolve({overrides:[patch]});
  assert.equal(r.entries[0].pinyin,patch.pinyin);
  assert.equal(r.entries[0].hskLevel,2);
  assert.deepEqual(r.policy,{excluded:[],noComputer:[word],noStart:[word]});
  assert.throws(()=>resolveDictionary([original,original],empty));
  assert.throws(()=>resolve({approved:[row,row]}));
  assert.throws(()=>resolve({learning:[{...row,start:true}],overrides:[patch]}));
  assert.throws(()=>resolve({overrides:[{...row,pinyin:'yīn yuè'}]}));
  assert.throws(()=>resolve({additions:[{...row,pinyin:'yin1 yue4',english:'music'}]}));
  assert.throws(()=>resolve({exclusions:editorial.exclusions,additions:[{word:'喝水',source,pinyin:'he1 shui3',english:'drink'}]}));
  assert.throws(()=>resolveDictionary([get('一举两得')],{...empty,overrides:[{word:'一举两得',source,pinyin:'yi1 ju3 liang3 dei3'}]}));
});

test('capitalized vowels receive the same tone as lower-case vowels across all game readings', () => {
  assert.equal(toToneMarks('Ai4 Er4 E2 Ou1 U:3'),'Ài Èr É Ōu Ǚ');
  for (const w of words) assert.equal(toToneMarks(w.pinyin).toLowerCase(),toToneMarks(w.pinyin.toLowerCase()),w.simplified);
});
