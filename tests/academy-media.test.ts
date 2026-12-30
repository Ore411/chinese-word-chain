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
  const labels = { 1: 'One-character Word', 2: 'Similar Sound', 3: 'Same Pinyin', 4: 'Same Character' } as const;
  const captions = readFileSync('public/academy/teahouse.en.vtt', 'utf8').replace(/\s+/g, ' ');
  assert.ok(captions.includes("Tones don't matter."));
  for (const [word, reading, meaning] of [
    ['今天','jīn tiān','today'], ['天气','tiān qì','weather'], ['甜点','tián diǎn','dessert'],
    ['电脑','diàn nǎo','computer'], ['电','diàn','electricity'],
  ]) {
    const entry = lookupSubmission(word, w => dict.get(w)).entry;
    assert.ok(entry && recordingPath(word), word);
    assert.equal(toToneMarks(entry.pinyin), reading);
    assert.ok(entry.english.includes(meaning), word);
    assert.ok(captions.includes(word), word);
  }
  assert.match(captions, /hundred points first, or be the last player standing/);
  for (const [a,b,score] of [['今天','天气',4],['今天','甜点',3],['今天','电脑',2],['今天','电',1]] as const) {
    const next=lookupSubmission(b,w=>dict.get(w)).entry;
    assert.ok(next);
    const move=evaluateMove(dict.get(a)!,next,new Set([a]),26,30);
    assert.ok(move.valid);
    assert.equal(linkTitle(move.connectionType, move.baseScore), labels[score] + ' +' + score);
    assert.ok(captions.includes(labels[score]));
    assert.deepEqual([move.baseScore,move.totalScore],[score,score+2]);
  }
  for(const lang of ['en','zh']){
    const vtt=readFileSync('public/academy/teahouse.'+lang+'.vtt','utf8');
    assert.equal(vtt.split('-->').length,20);
    assert.match(vtt,/00:01:34.880/);
  }
  assert.ok(statSync('public/academy/teahouse.mp4').size>100000);
});

test('the film teaches all four parts and both extremes of the actual score', () => {
  const captions = readFileSync('public/academy/teahouse.en.vtt', 'utf8').replace(/\s+/g, ' ');
  for (const phrase of [
    'Same Character. Four points.', 'Same Pinyin. Three points.', 'Similar Sound. Two points.',
    'One-character Word. One point.', 'five seconds left', 'Three or four characters earn one extra point.',
    'An idiom also earns two.', 'Intermediate words add one point. Advanced words add two.',
    '天衣无缝', 'Four plus two, plus two, plus two. Ten points!',
  ]) assert.ok(captions.includes(phrase), phrase);
  const chinese = readFileSync('public/academy/teahouse.zh.vtt', 'utf8').replace(/\s+/g, '');
  for (const phrase of ['同字相接，基础分为四分', '拼音相同，基础分为三分', '读音相近，基础分为两分', '单字词，基础分为一分', '中级词加一分，高级词加两分', '共十分']) {
    assert.ok(chinese.includes(phrase), phrase);
  }
  const dictionary = new Map((JSON.parse(readFileSync('public/dictionary.json','utf8')) as WordEntry[]).map(w => [w.simplified, w]));
  for (const [word, seconds, total] of [['电', 5, 1], ['天气预报', 16, 7], ['天衣无缝', 16, 10]] as const) {
    const next = lookupSubmission(word, w => dictionary.get(w)).entry;
    assert.ok(next);
    const move = evaluateMove(dictionary.get('今天')!, next, new Set(['今天']), seconds, 30);
    assert.equal(move.totalScore, total);
    if (total === 10) assert.deepEqual([move.level, move.bonusType], ['advanced', 'chengyu']);
  }
});

test('the film ends by asking for the next word, in both subtitles', () => {
  // the text of the last cue; line breaks do not matter
  const last = (lang: string, space: string) => readFileSync(`public/academy/teahouse.${lang}.vtt`, 'utf8').trim().split(/\r?\n\s*\n/).at(-1)!.replace(/^[\s\S]*-->.*\r?\n/, '').trim().replace(/\s+/g, space);
  assert.equal(last('en', ' '), 'Your tea is ready. Which word will you play next?');
  assert.equal(last('zh', ''), '茶泡好了。你接下来想出哪个词？');
});

test('each recorded example has a local clip, other words use device pronunciation',()=>{
  for (const word of '今天 甜点 电脑 电 时间 有 朋友 妈妈 飞机 天气 你好 老师 高兴 可爱 好吃 家人 汽车 学习 中国 车站 上海 人口 森林 学生 生日 银行 旅行 音乐 快乐 什么 模型 明天 心情 晴天 请问 马上 麻烦 图书馆 女儿 耳机 我们 医生 太阳 国家 乐队 您好 大家'.split(' ')) {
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
