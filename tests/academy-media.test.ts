import { toToneMarks } from '../src/lib/pinyin';
import { linkTitle } from '../src/lib/linkCategory';
import { listening } from '../src/lib/academy/listening';
import { gloss } from '../src/lib/academy/gloss';
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync, statSync } from 'node:fs';
import { recordingPath } from '../src/lib/academy/speech';
import { evaluateMove, type WordEntry } from '../src/lib/gameRules';
import { lookupSubmission } from '../src/lib/lexicon';

test('the examples voiced in the film still match the game', () => {
  const words:WordEntry[] = JSON.parse(readFileSync('public/dictionary.json','utf8'));
  const dict=new Map(words.map(w=>[w.simplified,w]));
  const labels = ['', 'One-character Word', 'Similar Sound', 'Same Pinyin', 'Same Character'];
  const captions = readFileSync('public/academy/teahouse.en.vtt', 'utf8').replace(/\s+/g, ' ');
  assert.ok(captions.includes("Tones don't matter."));
  for (const [word, reading, meaning] of [
    ['中国','Zhōng guó','China'], ['国家','guó jiā','country'], ['家人','jiā rén','family'],
    ['老师','lǎo shī','teacher'], ['时间','shí jiān','time'], ['飞机','fēi jī','airplane'],
    ['汽车','qì chē','car'], ['朋友','péng you','friend'], ['有','yǒu','to have'],
  ]) {
    const entry = lookupSubmission(word, w => dict.get(w)).entry;
    assert.ok(entry && recordingPath(word), word);
    assert.equal(toToneMarks(entry.pinyin), reading);
    assert.ok(entry.english.includes(meaning), word);
    assert.ok(captions.includes(word), word);
  }
  for (const [a,b,score] of [['中国','国家',4],['国家','家人',4],['老师','时间',3],['飞机','汽车',2],['朋友','有',1]] as const) {
    const next=lookupSubmission(b,w=>dict.get(w)).entry;
    assert.ok(next);
    const move=evaluateMove(dict.get(a)!,next,new Set([a]),26,30);
    assert.ok(move.valid);
    assert.equal(linkTitle(move.connectionType, move.baseScore), labels[score] + ' +' + score);
    assert.ok(captions.includes(labels[score]));
    assert.deepEqual([move.baseScore,move.totalScore],[score,score*3]);
  }
  for(const lang of ['en','zh']){
    const vtt=readFileSync('public/academy/teahouse.'+lang+'.vtt','utf8');
    assert.equal(vtt.split('-->').length,15);
    assert.match(vtt,/00:01:09.880/);
  }
  assert.ok(statSync('public/academy/teahouse.mp4').size>100000);
});

test('each recorded example has a local clip, other words use device pronunciation',()=>{
  for (const word of '时间 有 朋友 妈妈 飞机 天气 你好 老师 高兴 可爱 好吃 家人 汽车 学习 中国 车站 上海 人口 森林 学生 生日 银行 旅行 音乐 快乐 什么 模型 明天 心情 晴天 请问 马上 麻烦 图书馆 女儿 耳机 我们 医生 太阳 国家 乐队 您好 大家'.split(' ')) {
    const path=recordingPath(word);
    assert.ok(path);
    assert.ok(statSync('public'+path).size>3000);
  }
  assert.equal(recordingPath(''),null);
});

test('listening exercises have a unique target and complete audio for every comparison',()=>{
  for(const lesson of listening){
    assert.equal(lesson.options.filter(w=>w===lesson.target).length,1);
    for(const w of lesson.options){
      assert.ok(gloss(w)?.pinyin && gloss(w)?.meaning);
      assert.ok(recordingPath(w));
    }
  }
});
