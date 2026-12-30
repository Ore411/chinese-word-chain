import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { projectCore, parseCoreRow } from '../scripts/lexicon/core';
import { checkSentence } from '../scripts/lexicon/core-check';
import { baseLearning } from '../scripts/lexicon/learning';
import { coreRank, weightedChoice, withinFrequency } from '../src/lib/coreVocabulary';
import { isPlayableWord, type WordEntry } from '../src/lib/gameRules';
import { bandText, playedBand } from '../src/components/vocabulary/band';

const json = (file:string) => JSON.parse(readFileSync(file,'utf8'));
const core = projectCore(baseLearning());

test('10K ranks reproduce exactly including ties, licensed attribution and pending counts',()=>{
  const {records,manifest,index,estimates} = core;
  assert.equal(new Set(records.map(x=>x.id)).size,10000);
  assert.deepEqual(index,json('public/core-ranks.json'));
  assert.deepEqual(estimates,json('public/core-levels.json'));
  assert.deepEqual(manifest,json('lexicon/core/manifest.json'));
  assert.match(manifest.license,/by-sa/);
  assert.equal(manifest.remaining+manifest.complete,10000);
  for (const [i,row] of records.entries()) {
    assert.ok(isPlayableWord(row.word) && row.pinyin && row.definition && row.pos && row.count>0);
    const prev = records[i-1];
    assert.ok(!prev || prev.count >= row.count);
    assert.equal(row.rank,prev && prev.count===row.count ? prev.rank : i+1);
    if (row.example) {
      assert.ok(row.example.sentence.includes(row.word) && row.topic && row.confidence && row.estimatedLevel);
      assert.ok(row.example.english && row.example.pinyin);
      assert.ok(playedBand(row.word));
    }
  }
});

test('reject bad pronunciation alignment, missing target, English and invalid bands',()=>{
  assert.equal(checkSentence('朋友来了。','Péngyou lái le.'),null);
  assert.ok(checkSentence('朋友来了。','Péngyou lái.'));
  const valid = '朋友|1|medium|NOUN|People|friend|朋友来了。|Péngyou lái le.|A friend arrived.';
  assert.equal(parseCoreRow(valid).word,'朋友');
  for (const bad of [valid.replace('朋友来','人来'),valid.replace('1','8'),valid.replace('A friend arrived.','来了')]) {
    assert.throws(()=>parseCoreRow(bad));
  }
});

test('rank and learning bands are independent and an outside move remains reachable',()=>{
  assert.equal(coreRank('的'),1);
  assert.equal(coreRank('喝水'),null);
  assert.equal(bandText(7),'≈ HSK 7–9');
  assert.ok(withinFrequency('的',1000));
  assert.ok(!withinFrequency('词典',10000));
  assert.ok(withinFrequency('词典',0));
  const pool = ['词典','喜欢'].map(simplified=>({simplified}) as WordEntry);
  assert.deepEqual([0,0.45,0.9].map(n=>weightedChoice(pool,()=>n).simplified),['词典','喜欢','喜欢']);
});

test('结果 uses the learning example’s reading in the game and keeps its identity', () => {
  const result = core.records.find(w => w.word === '结果')!;
  assert.equal(result.pinyin,'jié guǒ');
  assert.match(result.definition,/result/);
  assert.match(result.example!.pinyin,/jiéguǒ/);
  const original = (json('public/dictionary.json') as WordEntry[]).find(w => w.simplified === result.word)!;
  assert.equal(original.pinyin,'jie2 guo3');
  assert.equal(original.english,result.definition);
  assert.equal(result.id,'mm:结果');
});

test('low confidence conflicts are explicit and preserve the level already in use', () => {
  const levels = json('public/hsk-levels.json');
  for (const row of core.records.filter(r=>r.alternative!==null)) {
    assert.notEqual(row.alternative,row.estimatedLevel);
    assert.equal(row.confidence,'low');
    if (levels[row.word]) assert.equal(row.estimatedLevel,levels[row.word]);
  }
});

test('known levels, uncertain labels and example readiness are counted separately', () => {
  const {records,manifest}=core;
  assert.equal(manifest.complete,records.filter(x=>x.example && x.estimatedLevel && x.topic).length);
  assert.equal(manifest.assessed,records.filter(x=>x.estimatedLevel!==null).length);
  assert.equal(manifest.examples,new Set(records.flatMap(x=>x.example?[x.example.sentence]:[])).size);
  assert.equal(manifest.uncertain,records.filter(x=>x.confidence==='low').length);
});

test('Core 10K v1 has a reviewed confidence value and one unique example for every position',()=>{
  assert.equal(core.manifest.complete,10000);
  assert.equal(core.manifest.legacyUnverified,0);
  const learning = json('public/learning-v1.json');
  for (const {id,confidence,estimatedLevel,example} of core.records) {
    assert.ok(confidence==='medium' || confidence==='low', id);
    assert.deepEqual(learning[id].example,example,id);
    if (confidence==='low') {
      assert.equal(learning[id].estimate?.confidence,'low',id);
      assert.equal(learning[id].estimate?.level,estimatedLevel,id);
    }
  }
});
