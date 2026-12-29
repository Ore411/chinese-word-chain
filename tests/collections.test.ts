import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectionLabels } from '../src/lib/collections';
import { evaluateMove, isPlayableWord, type WordEntry } from '../src/lib/gameRules';
import { lookupSubmission } from '../src/lib/lexicon';
import { MAX_WORD_LENGTH } from '../src/lib/wordLength';
import { modern } from '../scripts/modern';
import type { LearningIndex } from '../src/components/vocabulary/learning';

const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json','utf8'));
const byWord = new Map(dict.map(w=>[w.simplified,w]));
const get = (word:string) => byWord.get(word)!;
const index: LearningIndex = JSON.parse(readFileSync('public/learning-v1.json','utf8'));

test('seven and eight characters are accepted only for matching dictionary entries',()=>{
  assert.equal(MAX_WORD_LENGTH,8);
  assert.equal(Math.max(...dict.map(w=>w.wordLength)),8);
  for (const word of ['一寸光阴一寸金','一家人不说两家话']) {
    assert.equal(lookupSubmission(word,get).entry, get(word));
    const result=evaluateMove(get('第一'),get(word),new Set());
    assert.equal(result.baseScore,4);
    assert.equal(result.bonusScore,2);
    assert.equal(evaluateMove(get('第一'),get(word),new Set([word])).reason,'already-used');
    assert.equal(evaluateMove(get('电脑'),get(word),new Set()).reason,'no-connection');
  }
  assert.equal(lookupSubmission('八八八八八八八八', get).reason,'not-found');
  const nine='一二三四五六七八九';
  assert.equal(lookupSubmission(nine,()=>assert.fail()).reason,'too-long');
  assert.equal(isPlayableWord(nine),false);
  assert.equal(evaluateMove(get('第一'),{...get('一月'),simplified:nine},new Set()).reason,'too-long');
});

test('collections combine saved headwords with distinct new examples and preserve displaced learning records',()=>{
  for(const id of Object.keys(collectionLabels)) {
    const batch=modern.filter(x=>x.collection===id && x.addition.source.includes('LANG-12'));
    assert.ok(batch.length>=30,id);
    for(const {addition:{word}} of batch) assert.equal(index['mm:'+word].collection,id);
  }
  assert.equal(index['mm:瑜伽垫'].collection,'sport');
  assert.equal(index['mm:你好'].collection,'daily');
  for (const w of ['熟','熟悉','印第安纳波利斯','布宜诺斯艾利斯']) assert.ok(index['mm:'+w].example);
  assert.equal(new Set(modern.map(x=>x.example.sentence)).size,modern.length);
});
