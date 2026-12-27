import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conversions, spelling } from '../src/lib/pinyinInput';
import { evaluateMove, type WordEntry } from '../src/lib/gameRules';
import { academyWord } from '../src/lib/academy/dictionary';

const dictionary: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json','utf8'));
test('ordinary keys, ü, accents, spaces and tone numbers give the same spelling',()=>{
  for (const s of ['Nǚ ér','nv3 er2','nu:3er2',"nü’er"]) assert.equal(spelling(s),'nver');
  assert.equal(conversions('nver',dictionary)[0].simplified,'女儿');
  assert.equal(conversions('zhongguo',dictionary)[0].simplified,'中国');
  assert.equal(conversions('guó jiā',dictionary)[0].simplified,'国家');
  assert.equal(conversions('jiaren',dictionary)[0].simplified,'家人');
});
test('conversion keeps homophones and cannot supply a prefix completion or check a link',()=>{
  const answers=conversions('jidan',dictionary);
  assert.ok(answers.some(w=>w.simplified==='鸡蛋'));
  assert.ok(conversions('jiaren',dictionary).length>1);
  assert.deepEqual(conversions('guoj',dictionary),[]);
  const word=answers.find(w=>w.simplified==='鸡蛋')!;
  assert.ok(evaluateMove(academyWord('飞机'),word,new Set()).valid);
  assert.ok(!evaluateMove(academyWord('中国'),word,new Set()).valid);
});
test('all independent starts have a playable two-move route using basic words',()=>{
  for (const path of [['中国','国家','家人'],['文明','明天','天气'],['医生','生日','日本'],['老师','时间','见面'],['今天','天气','汽车']]){
    const used=new Set<string>();
    let prev=academyWord(path[0]);
    for (const word of path.slice(1)){
      used.add(prev.simplified);
      const next=dictionary.find(w=>w.simplified===word)!;
      assert.ok(next && evaluateMove(prev,next,used).valid,word);
      prev=next;
    }
  }
});

import { practiceWord } from '../src/lib/academy/practiceWord';

test('optional solo help teaches a new legal word and never repeats a played one',()=>{
  const prev=academyWord('文明');
  const used=new Set(['文明','明天']);
  const hint=practiceWord(prev,dictionary,used)!;
  assert.ok(evaluateMove(prev,hint,used).valid);
  assert.ok(!used.has(hint.simplified));
  assert.ok(conversions(spelling(hint.pinyin),dictionary).includes(hint));
});

import { pickComputerMove } from '../src/lib/computerPlayer';

test('the beginner computer uses HSK 1 where possible and still moves when none is available',()=>{
  const country=academyWord('国家');
  const simple=academyWord('家人');
  const alternative=dictionary.find(w=>w.simplified==='家庭')!;
  const prev=academyWord('学生');
  const birthday=academyWord('生日');
  const words=[country,simple,alternative,birthday];
  const common=dictionary.find(w=>w.hskLevel===1 && evaluateMove(prev,w,new Set()).valid)!;
  assert.ok(common);
  assert.equal(pickComputerMove(prev,[...words,common],new Set(),1)?.hskLevel,1);
  assert.equal(pickComputerMove(country,[alternative],new Set(),1)?.simplified,'家庭');
});
