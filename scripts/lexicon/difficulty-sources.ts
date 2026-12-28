import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import cedict from 'cedict-json';
import type { WordEntry } from '../../src/lib/gameRules';
import type { LearningIndex } from '../../src/components/vocabulary/learning';
import type { Level } from '../../src/lib/difficulty';
import { lexicalId } from './identity';

export function json<T>(path:string):T { return JSON.parse(readFileSync(path,'utf8')); }
type Gloss = {word:string; pinyin:string; english:string};
type Source = Gloss & {game:boolean; isChengyu:boolean; senses:number; rank:number|null;
  level:Level|null; confidence:'medium'|'low'; origin:string; frequency:number; alternateExample:boolean};
export function sources() {
  const game = json<WordEntry[]>('public/dictionary.json');
  const entries = new Map(game.map(x=>[x.simplified,x]));
  assert.equal(game.length,entries.size);
  const legacy = json<Record<string,number>>('scripts/hsk-vocab.json');
  const projected = json<Record<string,number>>('public/hsk-levels.json');
  const core = json<Record<string,number>>('public/core-levels.json');
  const ranks = json<Record<string,number>>('public/core-ranks.json');
  const learning = json<LearningIndex>('public/learning-v1.json');
  const ud = json<{forms:[string,Record<string,number>][]}>('lexicon/ud-counts.json');
  const frequency = new Map(ud.forms.map(([w,tags])=>[w,Object.values(tags).reduce((a,b)=>a+b,0)]));
  const raw = new Map<string,typeof cedict>();
  for(const row of cedict) {
    const list = raw.get(row.simplified) ?? [];
    list.push(row);
    raw.set(row.simplified,list);
  }
  const idioms = new Set(json<{entries:{hanzi:string}[]}>('data/chengyu-lexicon.json').entries.map(i=>i.hanzi));
  const pending = new Map(json<Gloss[]>('lexicon/pending-review.json').map(r=>[r.word,r]));
  for(const {word,parts} of json<{word:string;parts:string[][]}[]>('lexicon/exclusions.json')) {
    if(!pending.has(word)) pending.set(word,{word,pinyin:parts.map(p=>p[1]).join(' '),english:parts.map(p=>p[2]).join(' ')});
  }
  const keys = new Set([...raw.keys(),...entries.keys(),...pending.keys(),...idioms,...Object.keys(legacy),
    ...Object.keys(core),...Object.keys(learning).map(id=>id.slice(3))]);
  // Subsets are asserted, not presumed. A new unprojected source must be resolved explicitly.
  const subsets = [
    ...['approved','additions','learning-data','overrides'].flatMap(file=>json<{word:string}[]>('lexicon/'+file+'.json').map(i=>i.word)),
    ...Object.keys(json('scripts/single-words.json') as object),...json<string[]>('scripts/learner-senses.json'),
    ...Object.keys(json('src/lib/academy/words.json') as object),...Object.values(json<Record<string,string[]>>('lexicon/collection-tags.json')).flat(),
    ...Object.keys(projected),...Object.keys(ranks)
  ];
  for (const w of subsets) assert(keys.has(w),'Missing source '+w);
  const rows:Source[]=[];
  for (const word of keys) {
    const g=entries.get(word), senses=raw.get(word)??[], proposal=pending.get(word);
    const sense=senses.find(r=>!/^([A-Z]|variant of|old variant|surname)/.test(r.english[0])) ?? senses[0];
    const pinyin=g?.pinyin || proposal?.pinyin || sense?.pinyin;
    const english=g?.english || proposal?.english || sense?.english.join('; ');
    assert(pinyin && english,'Missing reading or definition '+word);
    const item=learning[lexicalId(word)];
    const values=[legacy[word],projected[word],core[word],item?.estimate?.level,g?.hskLevel].filter(Boolean);
    assert(new Set(values).size<=1,'Conflicting levels '+word);
    const value=values[0];
    assert(!value || (Number.isInteger(value) && value>=1 && value<=7));
    rows.push({word,pinyin,english,game:!!g,isChengyu:idioms.has(word)||!!g?.isChengyu,
      senses:senses.length,rank:ranks[word]??null,frequency:frequency.get(word)??0,alternateExample:!!item?.reading,
      level:value===7?'7-9':(value??null) as Level|null,confidence:item?.estimate?.confidence??(projected[word]?'medium':'low'),
      origin:legacy[word]?'legacy':core[word]?'core':item?.estimate?'learning':'semantic'});
  }
  rows.sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity) || b.frequency-a.frequency ||
    Number(!!b.level)-Number(!!a.level) || Number(b.game)-Number(a.game) || (a.word<b.word?-1:1));
  return {rows,counts:{cedictRows:cedict.length,cedict:raw.size,dictionary:game.length,idioms:idioms.size,
    oldGameLevels:rows.filter(r=>r.game&&r.level).length,unique:keys.size}};
}
export type SourceEntry = ReturnType<typeof sources>['rows'][number];
