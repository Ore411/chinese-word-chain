import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conversions } from '../src/lib/pinyinInput';
import { lookupSubmission } from '../src/lib/lexicon';
import { isPlayableWord, type WordEntry } from '../src/lib/gameRules';
import { lexicalId } from '../scripts/lexicon/identity';
import { checkSentence } from '../scripts/lexicon/core-check';
import { difficulty, shardFor } from '../src/lib/difficulty';
import { toToneMarks } from '../src/lib/pinyin';
import { reviewWords, savableWords } from '../src/lib/results';
import { wordsToOffer } from '../src/lib/keepWords';
import { getSavedWords, gradeWord, saveWords } from '../src/lib/vocabulary';
import type { LearningIndex } from '../src/components/vocabulary/learning';
import metadata from '../lexicon/learning-data.json';
import review from '../lexicon/radar/2026-12-30/review.json';

const approvals = new Map([[8,'夯爆了'],[33,'智能经济新形态'],[9,'夯'],[25,'奔县游'],[26,'谷子经济'],[32,'韬定律']]);
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const dictionary: WordEntry[] = read('public/dictionary.json');
const game = new Map(dictionary.map(w => [w.simplified, w]));
const learning: LearningIndex = read('public/learning-v1.json');
const key = (s: string) => s.toLowerCase().normalize('NFC').replaceAll(' ', '');

test('First six Radar decisions retain their sources and estimated groups', () => {
  assert.equal(review.items.length, 33);
  assert.equal(review.items.filter(row => row.status === 'open').length, 17);
  for (const [n, word] of approvals) {
    const row = review.items[n-1];
    assert.equal(row.id, lexicalId(word));
    assert.equal(row.radarNumber, n);
    assert.equal(row.status, 'owner-approved');
    assert.equal(row.approvedAt, '2026-12-30');
    assert.equal(row.approvedBy, 'Horst Rieder');
    assert.ok(row.approvedForGameplay && row.approvedForMyVocabulary);
    assert.ok(row.links.length && row.links.every(i => review.sources[i]?.url.startsWith('https://')));
    assert.equal(row.classificationType, 'estimated-group');
    const code = read('public/difficulty/v1/' + shardFor(word) + '.json')[word];
    assert.deepEqual(difficulty(code), { level:null, group:row.level.toLowerCase(), practice:false });
    assert.equal(game.get(word)?.hskLevel, null);
    const note = metadata.find(m => m.word === word)!;
    assert.equal(note.german, row.de);
    const traditional = new Map([[33,'智能經濟新形態'],[25,'奔縣遊'],[26,'谷子經濟'],[32,'韜定律']]);
    assert.equal(note.traditional, traditional.get(n) ?? word);
    const item = learning[row.id];
    assert.ok(item.category && item.collection && item.example);
    assert.equal(item.usage, n === 8 || n === 9 ? 'slang' : 'modern');
    assert.equal(item.category, note.category);
    assert.equal(item.displayPinyin, row.py);
    assert.equal(key(row.py), key(toToneMarks(game.get(word)!.pinyin)));
    const {sentence,pinyin,english} = item.example;
    assert.deepEqual([sentence,pinyin,english], [row.zh,row.pron,row.trans]);
    assert.ok(sentence.includes(word) && english && key(pinyin).includes(key(row.py)));
    assert.equal(checkSentence(sentence, pinyin), null);
  }
});

test('whole-word input recognizes marked and unmarked Radar readings without widening acceptance', () => {
  assert.equal(dictionary.filter(w => isPlayableWord(w.simplified)).length, 108190);
  for (const word of approvals.values()) {
    const entry = game.get(word)!;
    const spelling = entry.pinyin.replaceAll('u:', 'v').replace(/[1-5 ]/g, '');
    for (const input of [learning[lexicalId(word)].displayPinyin!, spelling]) {
      assert.ok(conversions(input, dictionary).includes(entry), input);
    }
  }
  assert.ok(conversions('taodinglü', dictionary).includes(game.get('韬定律')!));
  for (const near of ['夯爆啦', '赞爆了', '智能经济新形势', '夯爆了啊']) {
    assert.equal(lookupSubmission(near, k => game.get(k)).reason, 'not-found');
  }
});

test('results and Stop & Review offer all six once, preserving saved words and review history', () => {
  const data = new Map<string,string>();
  const root = globalThis as { window?: unknown };
  const previous = root.window;
  root.window = { localStorage:{ getItem:(k:string)=>data.get(k)??null, setItem:(k:string,v:string)=>data.set(k,v) } };
  try {
    const chain = ['今天', ...approvals.values()].map((w,i) => ({
      word: game.get(w)!, playedBy: i ? 0 : 'start', score:i ? 4 : 0, connectionType:'samePronunciation',
    }));
    const offered = wordsToOffer(chain,'learner',new Set());
    assert.deepEqual(offered,savableWords(reviewWords(chain)));
    assert.deepEqual(offered.map(w => w.hanzi), [...approvals.values()]);
    assert.match(offered.at(-1)!.pinyin,/lǜ$/);
    assert.equal(saveWords([{hanzi:'谷子',pinyin:'gǔ zi',meaning:'millet'}]),1);
    gradeWord('谷子','easy');
    const existing = getSavedWords()[0];
    assert.equal(saveWords(offered),6);
    assert.equal(saveWords(offered),0);
    const saved = getSavedWords();
    assert.equal(saved.length,7);
    assert.deepEqual(saved.find(w=>w.hanzi==='谷子'),existing);
    assert.equal(wordsToOffer(chain,'learner',new Set(saved.map(w=>w.hanzi))).length,0);
    for (const {hanzi,pinyin,meaning} of offered) {
      const row=saved.find(w=>w.hanzi===hanzi)!;
      assert.ok(row.srs && row.meaning===meaning && row.pinyin===pinyin);
    }
  } finally {
    if (previous === undefined) delete root.window;
    else root.window = previous;
  }
});

const second = new Map([[4,'短剧'],[1,'手搓'],[11,'微短剧'],[10,'吃谷'],[12,'漫剧'],[19,'一人公司'],[24,'反内卷'],[5,'词元']]);
const extra = new Map([[3,'谷子'],[6,'烧心']]);

test('LANG-15 adds only the eight selected entries and two additional senses to Radar', () => {
  assert.equal(review.items.filter(row => row.status === 'owner-approved').length, 16);
  for (const [n, word] of [...second, ...extra]) {
    const row = review.items[n-1];
    assert.equal(row.id, lexicalId(word));
    assert.equal(row.radarNumber, n);
    assert.equal(row.status, 'owner-approved');
    assert.equal(row.exists, extra.has(n));
    assert.ok(row.approvedForGameplay && row.approvedForMyVocabulary && row.links.length);
    assert.equal(row.approvedBy, 'Horst Rieder');
    const item = learning[row.id];
    const entry = game.get(word)!;
    const note = metadata.find(m=>m.word===word)!;
    assert.equal(row.de, note.german);
    assert.equal(row.en, entry.english);
    assert.ok(item.collection && item.category && item.example);
    assert.equal(item.usage, [3,6,10].includes(n) ? 'slang' : 'modern');
    assert.equal(item.displayPinyin, row.py);
    assert.equal(key(row.py),key(toToneMarks(entry.pinyin)));
    assert.equal(checkSentence(row.zh, row.pron), null);
    assert.deepEqual([item.example.sentence,item.example.pinyin,item.example.english],[row.zh,row.pron,row.trans]);
    assert.ok(key(row.pron).includes(key(n===19 ? 'yìrén gōngsī' : row.py)));
    const code = read('public/difficulty/v1/'+shardFor(word)+'.json')[word];
    assert.equal(difficulty(code)?.group,row.level.toLowerCase());
    for (const input of [row.py,entry.pinyin.replace(/[1-5 ]/g,'')])
      assert.ok(conversions(input,dictionary).includes(entry),word);
  }
  assert.equal(learning['mm:一人公司'].reading, 'yìrén gōngsī');
});

test('结果 teaches two distinct readings with an example for each', () => {
  const { example, alternative } = learning['mm:结果'];
  assert.ok(example && alternative);
  assert.equal(example.sense,'result; outcome');
  assert.equal(alternative.reading,'jiē guǒ');
  assert.equal(alternative.example.sense,'to bear fruit');
  for (const [item, reading] of [[example,'jiéguǒ'],[alternative.example,'jiēguǒ']] as const) {
    assert.ok(item.sentence.includes('结果') && item.pinyin.includes(reading));
    assert.equal(checkSentence(item.sentence,item.pinyin),null);
  }
});

test('legacy cards show the current game senses while preserving history and custom text', () => {
  const prior = [
    ['结果','jie1 guo3','to bear fruit'], ['谷子','gǔ zi','millet'], ['烧心','shāo xīn','to worry'],
  ].map(([hanzi,pinyin,meaning]) => ({hanzi,pinyin,meaning,savedAt:'2026-10-01T00:00:00Z',
    srs:{due:'2026-12-29T00:00:00Z',intervalDays:10,ease:2.5,reps:4,lapses:1,lastReviewed:'2026-12-19T00:00:00Z'}}));
  let raw = JSON.stringify(prior);
  const root = globalThis as { window?:unknown };
  const original = root.window;
  try {
    root.window = {localStorage:{getItem:()=>raw, setItem:(_:string,v:string)=>{raw=v;}}};
    assert.deepEqual(getSavedWords(),prior.map(card=>{
      const w=game.get(card.hanzi)!;
      return {...card,pinyin:toToneMarks(w.pinyin),meaning:w.english};
    }));
    assert.equal(raw,JSON.stringify(prior));
    const offered = reviewWords(['今天',...second.values()].map((w,i)=>({
      word:game.get(w)!,playedBy:i?0:'start',score:i?7:0,connectionType:'samePronunciation',
    })));
    assert.equal(saveWords(savableWords(offered)),8);
    assert.equal(saveWords(savableWords(offered)),0);
    assert.deepEqual(JSON.parse(raw).slice(-3),prior);
    const graded = gradeWord('结果','good');
    assert.equal(graded?.srs?.reps,5);
    assert.equal(graded?.pinyin,'jié guǒ');
    assert.deepEqual(JSON.parse(raw).slice(-2),prior.slice(1));
    raw=JSON.stringify([{...prior[0],pinyin:'jiē guǒ',meaning:'my own example'}]);
    assert.equal(getSavedWords()[0].meaning,'my own example');
    assert.equal(getSavedWords()[0].pinyin,'jiē guǒ');
  } finally {
    if (original === undefined) delete root.window;
    else root.window=original;
  }
});
