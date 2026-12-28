import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { toToneMarks } from '../../src/lib/phonetics/display';
import { checkSentence } from './core-check';
import { baseLearning } from './learning';
import { projectCore } from './core';
import type { WordEntry } from '../../src/lib/gameRules';
import cedict from 'cedict-json';

const dictionary: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json','utf8'));
const words = new Map(dictionary.map(row => [row.simplified,row]));
const index = baseLearning();
const core = projectCore(index);
assert.equal(core.manifest.complete,10000);
assert.equal(JSON.stringify(index)+'\n',readFileSync('public/learning-v1.json','utf8'));
assert.deepEqual(core.index, JSON.parse(readFileSync('public/core-ranks.json','utf8')));
const clean = (s:string) => s.toLowerCase().normalize('NFC').replace(/[^\p{Letter}]/gu,'');
const readings = new Map<string,Set<string>>();
for (const {simplified,pinyin} of [...cedict,...dictionary]) {
  const chars = [...simplified], syllables = pinyin.split(' ');
  if (chars.length!==syllables.length) continue;
  chars.forEach((c,i)=>{
    if(!readings.has(c)) readings.set(c,new Set());
    readings.get(c)!.add(clean(toToneMarks(syllables[i])));
  });
}
for (const [c,extra] of Object.entries({一:['yí','yì','yi'],不:['bú','bu'],儿:['r'],了:['le'],着:['zhe']})) {
  for (const s of extra) readings.get(c)?.add(s);
}
function toneMismatch(text:string, pinyin:string) {
  const syllables = clean(pinyin);
  let offsets = new Set([0]);
  for (const c of text.match(/\p{Script=Han}/gu) ?? []) {
    const next = new Set<number>();
    for (const offset of offsets) for(const s of readings.get(c) ?? []) {
      if(s && syllables.startsWith(s,offset)) next.add(offset+s.length);
    }
    if(!next.size) return c+' '+syllables.slice([...offsets][0], [...offsets][0]+5);
    offsets = next;
  }
  return offsets.has(syllables.length) ? null : 'end';
}
const seen=new Set<string>(), templates=new Map<string,string[]>(), translations=new Map<string,string[]>();
const watch: string[]=[];
const semantic: string[]=[];
const audited = new Set<string>();
const stats = {complete:0,core:core.manifest.complete,letters:0,tones:0,target:0,translations:0,repeatedTemplates:0,maxTemplate:0};
for (const [id,item] of Object.entries(index)) {
  if(!item.example) continue;
  const w=id.slice(3), entry=words.get(w)!;
  const {sense,sentence,pinyin,english}=item.example;
  assert.ok(entry.english.trim() && sense.trim() && sentence.includes(w) && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(pinyin)
    && /[a-z]/i.test(english) && !/[\p{Script=Han}]/u.test(english) && !seen.has(sentence),id);
  seen.add(sentence);
  audited.add(w);
  // Look for gloss divergence or a possible proper-name sense. A mismatch flags a
  // contextual review, never an automatic replacement of the example or game definition.
  const terms=sense.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const mismatch=terms.length>0 && !terms.some(t=>entry.english.toLowerCase().includes(t.slice(0,4)));
  const grammar=/(\p{Script=Han})\1\1|的的|了了|他她|的了。|得得|地地|而且但是|，，|在在|把把|是是|的得|[ ][ ]/u.test(sentence);
  if (grammar || mismatch || item.reading)
    semantic.push([id,grammar?'grammar':item.reading?'context':'gloss',entry.english,sense,sentence,pinyin,english].join('\t'));
  const template=sentence.replaceAll(w,'_');
  templates.set(template,[...(templates.get(template)??[]),w]);
  translations.set(english,[...(translations.get(english)??[]),w]);
  const target = item.reading ?? toToneMarks(entry.pinyin);
  const letter=checkSentence(sentence,pinyin), tone=toneMismatch(sentence,pinyin);
  const reading=clean(pinyin).includes(clean(target));
  const translation = /^[a-z]/.test(english) || /(\b\w{2,}\b)\s+\1\b|\s+[,.!?]|\s{2,}|[^.!?…”"']$/iu.test(english);
  if (letter) stats.letters++;
  if (tone) stats.tones++;
  if (!reading) stats.target++;
  if (translation) stats.translations++;
  if (letter || tone || !reading || translation) watch.push([w,letter,tone,reading?'':target,translation?'en':'',sense,sentence,pinyin,english].join('|'));
  stats.complete++;
}
const repeated=[...templates].filter(([,a])=>a.length>1);
stats.repeatedTemplates=repeated.length;
stats.maxTemplate=Math.max(...[...templates.values()].map(a=>a.length));
assert(core.records.every(r=>audited.has(r.word)));
assert.equal(stats.letters,0,'Unaligned sentence');
mkdirSync('build/difficulty',{recursive:true});
writeFileSync('build/difficulty/context.tsv','id\tflag\tdefinition\tsense\tsentence\tpinyin\tenglish\n'+semantic.join('\n')+'\n');
writeFileSync('build/difficulty/examples.psv',watch.join('\n')+'\n');
writeFileSync('build/difficulty/repeated.json',JSON.stringify({templates:repeated,translations:[...translations].filter(([,a])=>a.length>1)},null,2));
console.log({...stats,context:semantic.length,grammar:semantic.filter(line=>line.includes('\tgrammar\t')).length});
