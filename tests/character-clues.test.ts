import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clues, mood, answers, tryLink} from '../src/lib/academy/characterClues';
import {evaluateMove, type WordEntry} from '../src/lib/gameRules';
import {toToneMarks} from '../src/lib/pinyin';

const entries:WordEntry[]=JSON.parse(readFileSync('public/dictionary.json','utf8'));
const dict=new Map(entries.map(w=>[w.simplified,w]));
test('Every displayed reading comes from its word and each puzzle has exactly one matching piece',()=>{
  for (const q of clues) {
    assert.equal(dict.get(q.word)?.pinyin,q.pinyin);
    assert.equal(q.choices.filter(c=>c[0]===q.answer).length,1);
    assert.equal(toToneMarks(q.pinyin.split(' ')[q.word.indexOf(q.target)]),q.reading);
  }
});
test('Three qing links and one wrong guess use the live score',()=>{
  for(const w of [mood,...answers]) assert.deepEqual(w,{...dict.get(w.simplified),english:w.english});
  assert.deepEqual(answers.map(w=>{
    const real=evaluateMove(dict.get(mood.simplified)!,dict.get(w.simplified)!,new Set(['心情']),8,30);
    assert.deepEqual(tryLink(w.simplified).move,real);
    return real.totalScore;
  }),[4,5,4,0]);   // the same link and time; one of the words is Intermediate (+1)
});
