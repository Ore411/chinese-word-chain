import { readFileSync, readdirSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { checkSentence } from './core-check';
import { isPlayableWord, type WordEntry } from '../../src/lib/gameRules';
import { toToneMarks } from '../../src/lib/phonetics/display';
import senses from '../../lexicon/core/senses.json';
import review from '../../lexicon/core/review.json';
import { lexicalId } from './identity';
import type { LearningIndex } from '../../src/components/vocabulary/learning';

const read = (p: string) => readFileSync(p, 'utf8');
const source = 'lexicon/ud-counts.json';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const upos = new Set('ADJ ADP ADV AUX CCONJ DET INTJ NOUN NUM PART PRON PROPN PUNCT SCONJ SYM VERB X'.split(' '));
const compare = (a: string,b: string) => a < b ? -1 : a > b ? 1 : 0;
const batchRoot = 'lexicon/core/batches';
type Counts = [string, Record<string,number>];
export function rankCore(dict: WordEntry[], forms: Counts[]) {
  const dictionary = new Map(dict.map(x => [x.simplified, x]));
  const seen = new Set<string>();
  const ordered = forms.flatMap(([word, tags]) => {
    if (seen.has(word)) throw Error('Duplicate form ' + word);
    seen.add(word);
    const entry = dictionary.get(word);
    if (!entry || !isPlayableWord(word)) return [];
    const counts = Object.entries(tags).sort(([a,x],[b,y]) => y-x || compare(a,b));
    if (!counts.length || counts.some(([tag,n]) => !upos.has(tag) || !Number.isSafeInteger(n) || n < 1)) throw Error(word);
    const count = counts.reduce((sum,[,n]) => sum+n,0);
    return [{word,entry,count,pos:counts[0][0]}];
  }).sort((a,b) => b.count-a.count || compare(a.word,b.word));
  let rank = 0;
  return ordered.map((item,i) => {
    if (!i || ordered[i-1].count !== item.count) rank = i+1;
    return {...item,rank};
  });
}

export function parseCoreRow(line: string) {
  const fields = line.split('|');
  const [word,band,confidence,pos,topic,sense,sentence,pinyin,english] = fields;
  if (fields.length !== 9 || fields.some(v=>!v.trim() || v.trim()!==v) ||
    !/^[1-7]$/.test(band) || (confidence!=='low' && confidence!=='medium') ||
    !upos.has(pos) || !sentence.includes(word) || !/[。！？]$/u.test(sentence) ||
    !/[a-z]/i.test(sense) || !/[a-z]/i.test(english) || /[\p{Script=Han}]/u.test(english) ||
    !/[\u0300\u0301\u0304\u030c]/u.test(pinyin.normalize('NFD')) || /[\p{Script=Han}\d]/u.test(pinyin))
    throw Error('Invalid core row: '+line);
  return {word,level:Number(band),confidence:confidence as 'medium'|'low',pos,example:{topic,sense,sentence,pinyin,english}};
}

export function projectCore(learning: LearningIndex) {
  const corpus = JSON.parse(read(source));
  const ranked = rankCore(JSON.parse(read('public/dictionary.json')),corpus.forms);
  const selected = ranked.slice(0,10000);
  if (selected.length!==10000) throw Error('Insufficient eligible forms');
  const checked = new Set([...review.sample, ...review.reading, ...Object.keys(review.sentences), ...Object.keys(review.corrections)]);
  // Keep learning material for previously selected words when the cutoff moves.
  const allowed = new Map(ranked.map(x=>[x.word,x]));
  const used = new Set(Object.values(learning).flatMap(x => x.example ? [x.example.sentence] : []));
  const origins = new Map<string,string>();
  const batches = [];
  const conflicts = new Map<string,number>();
  const authorConfidence = new Map<string,string>();
  for (const name of readdirSync(batchRoot).filter(n=>n.endsWith('.psv')).sort()) {
    const body = read(batchRoot+'/'+name);
    const rows = body.trim().split(/\r?\n/);
    for (const line of rows) {
      const key = line.split('|',1)[0];
      const correction = (review.corrections as Record<string,string>)[key];
      const fields = (correction ?? line).split('|');
      if (fields[0] !== key) throw Error('Invalid correction: '+key);
      const revision = (review.sentences as Record<string,string[]>)[fields[0]];
      if (revision) fields.splice(6,3,...revision);
      const {word,level,confidence,pos,example} = parseCoreRow(fields.join('|'));
      const target = allowed.get(word);
      const item = learning[lexicalId(word)] ??= {};
      const old = target?.entry.hskLevel ?? item.estimate?.level;
      if (!target || item.example || used.has(example.sentence)) throw Error('Unknown, duplicate or conflicting: '+word);
      const proposal = (review.alternatives as Record<string, number>)[word] ?? level;
      if (old && old!==proposal) {
        conflicts.set(word,proposal);
        item.estimate = {...item.estimate,level:old,confidence:'low'};
      }
      if (checkSentence(example.sentence,example.pinyin)) throw Error('Check batch reading: '+word);
      used.add(example.sentence);
      origins.set(word,name);
      authorConfidence.set(word,confidence);
      if (!old) item.estimate = {level,confidence};
      item.example = example;
      target.pos = pos;
    }
    batches.push({name,rows:rows.length,sha256:sha(body)});
  }
  const index: Record<string,number> = {};
  const estimates: Record<string,number> = {};
  for (const [id,item] of Object.entries(learning)) if (item.estimate) estimates[id.slice(3)] = item.estimate.level;
  const records = selected.map(({entry,word,rank,count,pos},i) => {
    index[word] = rank;
    const id = lexicalId(word);
    const item = learning[id];
    const level = entry.hskLevel ?? item?.estimate?.level ?? null;
    const example = item?.example ?? null;
    const reading = (senses as Record<string,string>)[word];
    if (reading && item && example) item.reading = reading;
    const other = review.alternateSenses[word as keyof typeof review.alternateSenses];
    if (item && example && other && 'showInVocabulary' in other && other.showInVocabulary) {
      const alt = parseCoreRow(other.record);
      if (alt.word !== word || checkSentence(word, other.reading) ||
          checkSentence(alt.example.sentence, alt.example.pinyin))
        throw Error('Check alternative sense: ' + word);
      item.alternative = { reading: other.reading, example: alt.example };
    }
    const prior = (review.legacyConfidence as Record<string, 'medium' | 'low'>)[word];
    const confidence = item?.estimate?.confidence ?? authorConfidence.get(word) ?? prior ?? (level ? 'legacy-unverified' : null);
    // Surface uncertainty for legacy levels too, without changing their value.
    if (item && level && confidence === 'low' && !item.estimate) item.estimate = { level, confidence };
    if (example && !origins.has(word)) {
      const mismatch = checkSentence(example.sentence,example.pinyin);
      if (mismatch) throw Error('Check sentence reading at '+mismatch+' for '+word);
    }
    const pinyin = reading ?? toToneMarks(entry.pinyin);
    if (!pinyin || !entry.english.trim() || !pos) throw Error('Missing lexical fields: '+word);
    return {id,word,position:i+1,rank,count,pinyin,definition:example?.sense ?? entry.english,pos,topic:example?.topic ?? null,
      estimatedLevel:level,alternative:conflicts.get(word) ?? null,confidence,authorConfidence:authorConfidence.get(word) ?? null,example,source:origins.get(word) ?? (example?'LANG-08/09':null),
      review:!example || !level ? 'pending' : checked.has(word) ? 'sample-checked' : 'structural-check'};
  });
  const count = (fn:(row:typeof records[number])=>boolean) => records.filter(fn).length;
  const manifest = {version:1,selectionHash:sha(JSON.stringify(index)),
    dictionaryHash:sha(read('public/dictionary.json')),recordsHash:sha(JSON.stringify(records)),
    attribution:corpus.attribution,url:corpus.url,license:corpus.license,sourceHash:sha(read(source)),
    ranking:'Eligible exact forms by descending count. Equal counts share rank. UTF-16 order breaks selection ties only.',
    tokens:corpus.tokens,eligible:ranked.length,selected:records.length,assessed:count(x=>!!x.estimatedLevel),
    examples:count(x=>!!x.example),complete:count(x=>x.review!=='pending'),sampleChecked:count(x=>x.review==='sample-checked'),
    disagreements:conflicts.size,uncertain:count(x=>x.confidence==='low'),legacyUnverified:count(x=>x.confidence==='legacy-unverified'),remaining:count(x=>x.review==='pending'),batches};
  return {records,index,estimates,manifest};
}

export function writeCore(core:ReturnType<typeof projectCore>) {
  const {records,index,estimates,manifest} = core;
  mkdirSync('build/core',{recursive:true});
  const files: Record<string,string> = {
    'build/core/entries.jsonl':records.map(x=>JSON.stringify(x)).join('\n'),
    'build/core/pending.psv':records.filter(x=>!x.example).map(x=>[x.word,x.pinyin,x.definition.replaceAll('|','/'),x.estimatedLevel??'-'].join('|')).join('\n'),
    'public/core-ranks.json':JSON.stringify(index),
    'public/core-levels.json':JSON.stringify(estimates),
    'lexicon/core/manifest.json':JSON.stringify(manifest,null,2)
  };
  for (const [file,data] of Object.entries(files)) {
    writeFileSync(file+'.tmp',data+'\n');
    renameSync(file+'.tmp',file);
  }
}
