import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reachedTarget, DEFAULT_TARGET_SCORE, activeWinner } from '../src/lib/matchGoal';
import { rankPlayers, offlineWinner } from '../src/lib/results';
import { needsCharacters, isSubmitEnter, hasUmlaut } from '../src/lib/ime';
import { conversions } from '../src/lib/pinyinInput';
import { toToneMarks } from '../src/lib/pinyin';
import { KEYBOARD_EXAMPLES } from '../src/components/KeyboardTip';

test('competitive goal is inclusive after multiplication, and a disabled saved limit stays disabled', () => {
  assert.equal(DEFAULT_TARGET_SCORE,100);
  for (const [score,earned] of [[98,4],[96,4],[99,3]]) {
    assert.equal(reachedTarget(score),false);
    assert.ok(reachedTarget(score+earned));
    assert.equal(offlineWinner('pass-and-play',1,'target-reached',[97,score+earned]),1);
  }
  assert.ok(!reachedTarget(300,null) && !reachedTarget(199,200) && reachedTarget(301,300));
  assert.equal(offlineWinner('solo',0,null,[101,0]),null);
  assert.equal(offlineWinner('vs-computer',0,'timeout',[92,60]),1);
});
test('the last player outranks higher eliminated scores, a tied active pair remains a draw',()=>{
  const players=[85,73,52].map((score,i)=>({id:String(i),name:String(i),score,eliminated:i<2}));
  assert.equal(activeWinner(players),'2');
  const ranked=rankPlayers(players,activeWinner(players));
  assert.equal(ranked.ranked[0].player.id,'2');
  assert.equal(ranked.ranked.filter(r=>r.isWinner).length,1);
  players.push({id:'3',name:'3',score:52,eliminated:false});
  assert.equal(rankPlayers(players,activeWinner(players)).winnerId,null);
});
test('unconverted input is cleared only on real submit, not while choosing characters',()=>{
  for(const word of ['hello','apple','nihao','zhongguo','tennis','jīntiān','123','!?'])assert.ok(needsCharacters(word));
  for(const word of ['','你好','中国','今天','今天a','生字'])assert.ok(!needsCharacters(word));
  assert.ok(!isSubmitEnter({key:'Enter'},true,-1));
  assert.ok(!isSubmitEnter({key:'Enter',isComposing:true},false,-1));
  assert.ok(!isSubmitEnter({key:'Enter',keyCode:229},false,-1));
  assert.ok(!isSubmitEnter({key:'Enter'},false,10));
  assert.ok(isSubmitEnter({key:'Enter'},false,150));
});
test('keyboard examples resolve to real words with normal visible pinyin',()=>{
  const words=JSON.parse(readFileSync('public/dictionary.json','utf8'));
  for(const [word,reading,keys] of KEYBOARD_EXAMPLES){
    const match=conversions(keys,words).find(x=>x.simplified===word);
    assert.ok(match,keys);
    assert.equal(toToneMarks(match.pinyin).replaceAll(' ',''),reading.replace("'",""));
    assert.ok(hasUmlaut(reading));
  }
  assert.equal(toToneMarks('nu:3 lu:4 lu:3 nu:e4 lu:e4 ju1 qu1 xu1 yu1'),'nǚ lǜ lǚ nüè lüè jū qū xū yū');
  assert.ok(!hasUmlaut('jū qū xū yū'));
});
