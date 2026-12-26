import { MAX_WORD_LENGTH } from '../src/lib/wordLength';
import { readFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import assert from 'node:assert/strict';
import cedict from 'cedict-json';
import hsk from './hsk-vocab.json';
import { generateBase } from './preprocess-dictionary';
import { editorial, resolveDictionary } from './editorial';
import { BLOCKED_WORDS, isPlayableWord, type WordEntry } from '../src/lib/gameRules';
import { buildFollowerIndex, indexedFollowers } from '../src/lib/newChain';
import { isVerifiedChengyu } from '../src/lib/chengyu';
import { toToneMarks } from '../src/lib/pinyin';
import { parseDictionary } from '../party/src/dictionary';

const skipped: Record<string, number> = {};
const start = performance.now();
const base = generateBase(skipped);
const {entries, policy} = resolveDictionary(base);
const generationMs = Math.round(performance.now() - start);
assert.equal(base.length + Object.values(skipped).reduce((a,b) => a+b, 0), cedict.length);
assert.equal(JSON.stringify(entries), readFileSync('public/dictionary.json','utf8'));
assert.deepEqual(policy, JSON.parse(readFileSync('public/lexicon-policy.json','utf8')));
const server = parseDictionary(readFileSync('party/public/dictionary.tsv','utf8'));
assert.equal(server.size, entries.length);
for (const w of entries) assert.deepEqual(server.get(w.simplified), w);

const readings = new Map<string,Set<string>>();
const definitions = new Set<string>();
let repeated = 0;
for (const row of cedict) {
  const set = readings.get(row.simplified) ?? new Set<string>();
  set.add(row.pinyin.toLowerCase().trim().replace(/\s+/g, ' '));
  readings.set(row.simplified, set);
  const key = JSON.stringify([row.simplified,row.english]);
  if (definitions.has(key)) repeated++;
  definitions.add(key);
}
const previous = base.filter(w => !BLOCKED_WORDS.has(w.simplified));
const current = entries.filter(w => isPlayableWord(w.simplified));
const used = new Set<string>();
function coverage(pool: WordEntry[]) {
  const index = buildFollowerIndex(pool);
  const dead: string[] = [], noKnown: string[] = [];
  let links = 0, min = Infinity;
  for (const w of pool) {
    const {all,known} = indexedFollowers(index,w,used);
    if (!all) dead.push(w.simplified);
    if (!known) noKnown.push(w.simplified);
    min = Math.min(min,all);
    links += all;
  }
  return {size:pool.length, min, links, dead, noKnown:noKnown.length};
}
const before = coverage(previous), after = coverage(current);
const flags = {
  rare: /\b(archaic|rare|obsolete|literary|ancient)\b/i,
  person: /\b(surname|personal name|given name|politician|poet)\b/i,
  place: /\b(city|county|prefecture|province|township)\b/i,
  loan: /\b(transliteration|loanword|phonetic transcription)\b/i,
  technical: /\b(chemistry|physics|math|computing|anatomy|botany)\b/i,
  reference: /^(variant of|see |abbr\. for)/i,
  expression: /\b(proverb|saying|phrase|expression)\b/i,
  clipped: /…$/,
};
const queue = Object.fromEntries(Object.entries(flags).map(([name,re]) => {
  const matches = current.filter(w=>re.test(w.english));
  return [name, {count:matches.length, examples:matches.slice(0,4).map(w=>w.simplified)}];
}));
const pinyin = current.filter(w=>{
  const display = toToneMarks(w.pinyin);
  return /[0-9:]/.test(display) || display.toLowerCase() !== toToneMarks(w.pinyin.toLowerCase());
});
const prior = new Set(previous.map(w=>w.simplified));
const alignmentMisses = cedict.filter(w => w.simplified.length <= MAX_WORD_LENGTH && /^[一-鿿]{2,}$/.test(w.simplified) && !prior.has(w.simplified)
  && w.pinyin.trim().split(/\s+/).length !== w.simplified.length);
const separators = alignmentMisses.filter(w => w.pinyin.trim().split(/\s+/).filter(t=>t!=='-').length === w.simplified.length);
const heap = process.memoryUsage().heapUsed;
const map = new Map(current.map(w=>[w.simplified,w]));
const heapDelta = process.memoryUsage().heapUsed-heap;
const lookupStart = performance.now();
let hits = 0;
for (let i=0;i<10;i++) for (const w of current) if (map.has(w.simplified)) hits++;
const lookupMs = performance.now()-lookupStart;
const levels = [...new Set(Object.values(hsk))].sort().map(level=>{
  const list = Object.entries(hsk).filter(([,l])=>l===level).map(([w])=>w);
  const missing = list.filter(k=>!map.has(k));
  return {level,total:list.length,found:list.length-missing.length,missing};
});
function size(words: WordEntry[]) {
  const buf = Buffer.from(JSON.stringify(words));
  return {raw:buf.length,gzip:gzipSync(buf).length,br5:brotliCompressSync(buf,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}).length};
}
console.log(JSON.stringify({
  raw:cedict.length, unique:readings.size, skipped, base:base.length, generated:entries.length,
  multiReadings:[...readings.values()].filter(s=>s.size>1).length,
  playableWithMultipleSourceReadings:current.filter(w=>(readings.get(w.simplified)?.size??0)>1).length,
  repeated, before, after, added:current.filter(w=>!prior.has(w.simplified)).map(w=>w.simplified),
  removed:previous.filter(w=>!map.has(w.simplified)).map(w=>w.simplified),
  byLength:Array.from({length: MAX_WORD_LENGTH}, (_,i)=>i+1).map(n=>current.filter(w=>w.wordLength===n).length),
  verified:current.filter(w=>isVerifiedChengyu(w.simplified)).length, candidates:current.filter(w=>w.isChengyu).length,
  alignmentMisses:alignmentMisses.length, separators:separators.length,
  separatorWords:[...new Set(separators.map(w=>w.simplified))],
  levels, queue, pinyinFlags:pinyin.length, samples:pinyin.slice(0,5).map(w=>w.pinyin),
  wall:{source:cedict.filter(w=>w.simplified==='墙上'||w.traditional==='牆上').length, base:prior.has('墙上'), game:map.has('墙上'),worker:server.has('墙上')},
  performance:{generationMs,heapDelta,hits,lookupMs, before:size(base), after:size(entries)},
  exclusions:editorial.exclusions.length
},null,2));
assert.deepEqual(after.dead.filter(w=>!before.dead.includes(w)), [], 'new dead ends');
