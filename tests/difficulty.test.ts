import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { json, sources } from '../scripts/lexicon/difficulty-sources';
import { difficulty, difficultyLabel, encodeDifficulty, groups, levelGroup, levels, matchesSelection,
  parseSelection, shardCount, shardFor } from '../src/lib/difficulty';
import { suggestPractice } from '../src/lib/practiceVocabulary';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { evaluateMove, isPlayableWord, type WordEntry } from '../src/lib/gameRules';
import { countFollowers } from '../src/lib/newChain';
import { filterWords } from '../src/lib/vocabularyView';
import progress from '../lexicon/difficulty/progress.json';

const dict = json<WordEntry[]>('public/dictionary.json');
const byWord=new Map(dict.map(w=>[w.simplified,w]));
const index:Record<string,number>=Object.create(null);
for(let i=0;i<shardCount;i++) {
  const body=readFileSync('public/difficulty/v1/'+i+'.json','utf8');
  assert.equal(createHash('sha256').update(body).digest('hex'), progress.shards[i]);
  for(const [word,code] of Object.entries(JSON.parse(body) as Record<string,number>)) {
    assert.equal(shardFor(word),i,word);
    assert(!Object.hasOwn(index,word),word);
    index[word]=code;
  }
}
test('every distinct source spelling is covered once, prior levels and combined bands preserved',()=>{
  const {rows,counts}=sources();
  assert.deepEqual(counts,progress.counts);
  assert.equal(progress.remaining,0);
  assert.equal(Object.keys(index).length,rows.length);
  const totals={beginner:0,intermediate:0,advanced:0};
  const bands:Record<string,number>={};
  for (const row of rows) {
    const d=difficulty(index[row.word]);
    assert(d,row.word);
    if(row.level) assert.equal(d.level,row.level,row.word);
    if(d.level) assert.equal(levelGroup(d.level),d.group);
    const k=String(d.level??'groupOnly');
    bands[k]=(bands[k]??0)+1;
    totals[d.group]++;
  }
  assert.deepEqual(totals,progress.groups);
  assert.deepEqual(bands,progress.levels);
  assert.equal(progress.classified,rows.length);
  assert.equal(progress.reviewQueue,progress.status.provisional);
});
test('combined 7–9, exact 7, 8, 9 and group only are distinct',()=>{
  assert.throws(()=>encodeDifficulty('beginner',9,true));
  assert.equal(difficultyLabel(-13),'Advanced');
  assert.equal(difficultyLabel(10),'Advanced · ≈ HSK 7–9');
  assert(!matchesSelection(10,7) && !matchesSelection(7,'7-9'));
  assert(!matchesSelection(13,9) && matchesSelection(-13,'advanced'));
  for(const k of [...groups,...levels]) assert.equal(parseSelection(String(k)),k);
  for(const k of ['all','0','7x','10','__proto__',null]) assert.equal(parseSelection(k),null);
  const data=['七','八','九','合','无'].map(hanzi=>({hanzi,pinyin:'',meaning:''}));
  const lookup=(w:string)=>difficulty([7,8,9,10,13][data.findIndex(x=>x.hanzi===w)])!.level;
  for(const [i,f] of ([7,8,9,'7-9','other'] as const).entries())
    assert.deepEqual(filterWords(data,'',f,lookup),[data[i]]);
});
test('usage, metaphysics, idiomatic influence and everyday expressions',()=>{
  for(const [i,list] of ['我 朋友 学习 吃饭 今天 手机 学校 老师 水果 运动 看病 红茶',
    '坚持 矛盾 承诺 责任 经验 适应 舍不得 来不及 竞争 好不容易','辩证法 潜移默化 形而上学 量子力学'].entries()) {
    for(const word of list.split(' ')) assert(matchesSelection(index[word],groups[i]),word);
  }
  assert.equal(Math.abs(index['影响']),3); // existing estimate retained, the illustrative list is not an official source
  assert(!isPlayableWord('喝水') && matchesSelection(index['喝水'],'beginner'));
});
test('all selections open and restart with unused words and legal continuations',()=>{
  for(const selection of [...groups,...levels]) {
    const used=new Set<string>();
    for(let n=0;n<2;n++) {
      const word=suggestPractice(dict,dict,used,{selection,index},true,()=>0.32)!;
      assert(word && !used.has(word.simplified) && isPlayableWord(word.simplified));
      assert(matchesSelection(index[word.simplified],selection),selection+' '+word.simplified);
      assert(countFollowers(dict,word,used)>0);
      used.add(word.simplified);
    }
  }
});
test('computer prefers selected Mandarin, user outside the selected level still scores',()=>{
  const start=byWord.get('朋友')!, used=new Set(['朋友']);
  for(const selection of groups) {
    const reply=pickComputerMove(start,dict,used,null,{selection,index})!;
    assert(reply && evaluateMove(start,reply,used).valid);
    assert(matchesSelection(index[reply.simplified],selection),selection+' '+reply.simplified);
    assert(index[reply.simplified]>0);
  }
  const hard=dict.find(w=>matchesSelection(index[w.simplified],'advanced') && evaluateMove(start,w,used).valid)!;
  const before=evaluateMove(start,hard,used,20,30);
  assert(pickComputerMove(start,[hard],used,null,{selection:'beginner',index}));
  assert(before.valid && before.totalScore>0);
  assert.deepEqual(evaluateMove(start,hard,used,20,30),before);
  assert.deepEqual([...used],['朋友']);
});

test('a missing training pool cannot suppress a move or invent a legal opening',()=>{
  const prev=byWord.get('朋友')!, used=new Set(['朋友']);
  const practice={selection:'advanced' as const,index:{}};
  assert.equal(suggestPractice(dict,dict,used,practice,true),null);
  const move=pickComputerMove(prev,dict,used,null,practice);
  assert(move && evaluateMove(prev,move,used).valid);
  assert.equal(pickComputerMove(prev,[prev],used,null,practice),null);
});
test('concrete review corrections retain the original word IDs and alternatives',()=>{
  const learning=json<Record<string,{reading?:string;example:{pinyin:string;english:string}}>>('public/learning-v1.json');
  assert.equal(learning['mm:大桥'].reading,'dà qiáo');
  assert.equal(learning['mm:上环'].reading,'Shànghuán');
  assert.match(learning['mm:属灵'].example.pinyin,/Mùshī/);
  assert.match(learning['mm:弗兰克'].example.pinyin,/Ānnī/);
  assert.match(learning['mm:数百万'].example.pinyin,/Jīhuāng/);
  assert.match(learning['mm:横渡'].example.english,/crossed/);
  assert.match(learning['mm:五险一金'].example.english,/employer contributes/);
});
