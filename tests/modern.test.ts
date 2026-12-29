import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modern, parseModern } from '../scripts/modern';
import { evaluateMove, type WordEntry } from '../src/lib/gameRules';
import { lookupSubmission } from '../src/lib/lexicon';
import { toToneMarks } from '../src/lib/pinyin';
import { checkSentence } from '../scripts/lexicon/core-check';

const words: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json','utf8'));
const byWord = new Map(words.map(w=>[w.simplified,w]));
const get = (s:string) => byWord.get(s)!;

test('modern collection is playable, has register, topic and matching learning examples',()=>{
  const index = JSON.parse(readFileSync('public/learning-v1.json','utf8'));
  assert.ok(modern.some(m=>m.usage==='slang'));
  for (const {addition:{word,pinyin,english},usage,example} of modern) {
    const entry = lookupSubmission(word,get).entry;
    assert.equal(entry?.pinyin,pinyin,word);
    assert.equal(entry?.english,english,word);
    assert.equal(checkSentence(word,toToneMarks(pinyin)),null,word);
    assert.equal(index['mm:'+word].usage,usage);
    assert.deepEqual(index['mm:'+word].example,example);
    assert.equal(checkSentence(example.sentence,example.pinyin),null,word);
  }
});

test('yoga mat connects both ways under normal phonetic rules and repetition checks',()=>{
  const mat=get('瑜伽垫');
  assert.equal(toToneMarks(mat.pinyin),'yú jiā diàn');
  const move=evaluateMove(get('金鱼'),mat,new Set());
  assert.equal(move.baseScore,5);
  assert.equal(move.bonusScore,1);
  assert.equal(evaluateMove(mat,get('垫子'),new Set()).baseScore,6);
  assert.equal(evaluateMove(get('电脑'),mat,new Set()).reason,'no-connection');
  assert.equal(evaluateMove(get('金鱼'),mat,new Set(['瑜伽垫'])).reason,'already-used');
  assert.equal(lookupSubmission('喝茶',get).reason,'multiple-words');
  assert.equal(lookupSubmission('我的瑜伽垫',get).reason,'not-found');
});

test('modern vocabulary is curated per entry',()=>{
  const line=readFileSync('lexicon/modern.psv','utf8').split('\n')[0];
  assert.throws(()=>parseModern(line+'\n'+line));
  assert.throws(()=>parseModern(line.replace(/\|(modern|slang)\|/,'|automatic|')));
});
