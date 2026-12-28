// Offline enrichment only. Checkpoints never contain copies of player data or the dictionary.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { lexicalId } from './identity';
import { sources, json, type SourceEntry } from './difficulty-sources';
import { calibrate } from './calibration';
import { semanticDifficulty } from './semantic-difficulty';
import { encodeDifficulty, levelGroup, shardFor, shardCount, type DifficultyGroup, type Level } from '../../src/lib/difficulty';

const version=1;
const dir='build/difficulty';
const publicDir='public/difficulty/v'+version;
const chunk=Number(process.env.BATCH_SIZE ?? 1000);
const limit=Number(process.env.MAX_BATCHES ?? Infinity);
assert(Number.isSafeInteger(chunk) && chunk>0 && limit>0);
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const read=(p:string)=>readFileSync(p,'utf8');
const save=(path:string,body:string)=>{
  if (existsSync(path) && read(path)===body) return;
  writeFileSync(path+'.tmp',body);
  renameSync(path+'.tmp',path);
};
const {rows,counts}=sources();
const model=digest(['scripts/lexicon/classify.ts','scripts/lexicon/semantic-difficulty.ts',
  'scripts/lexicon/difficulty-sources.ts','scripts/lexicon/calibration.ts','src/lib/difficulty.ts','scripts/lexicon/identity.ts'].map(read).join('\n'));
type Review = {status:'ai-reviewed'|'human-reviewed';reason:string;practice:boolean;level?:Level;group?:DifficultyGroup;words:string};
const edits=new Map<string,Review>();
for(const r of json<Review[]>('lexicon/difficulty/reviews.json')) {
  assert(['ai-reviewed','human-reviewed'].includes(r.status) && r.reason && typeof r.practice==='boolean');
  for(const w of r.words.split(' ')) {
    assert(!edits.has(w),'Duplicate review '+w);
    edits.set(w,r);
  }
}
const ids=new Set(rows.map(r=>r.word));
for(const key of edits.keys()) assert(ids.has(key),'Orphan review '+key);

// Exposure from existing learner bands, comparable glosses and a small corpus signal.
// Stroke-order cut points are broad visual complexity bins, not purported stroke counts.
const collator = new Intl.Collator('zh-u-co-stroke');
assert.equal(collator.resolvedOptions().collation,'stroke');
const familiarity=new Map<string,number>(), peers=new Map<string,number[]>();
function terms(s:string) {
  return new Set(s.split(/; CL:|\(|\[/)[0].toLowerCase().match(/[a-z]{4,}/g)?.filter(t=>! /^(with|from|that|this|into|one's|also|which|have|make|used|other|variant|name|chinese|china)$/.test(t)));
}
for (const row of rows) {
  if (!row.level) continue;
  const band=levelGroup(row.level);
  const exposure={beginner:1,intermediate:0.65,advanced:0.27}[band];
  for (const c of row.word) familiarity.set(c,Math.max(familiarity.get(c)??0,exposure));
  if (row.confidence==='low') continue;
  for (const term of terms(row.english)) {
    const levels=peers.get(term)??[];
    levels.push(exposure);
    peers.set(term,levels);
  }
}
const average=(a:number[])=>a.reduce((n,x)=>n+x,0)/a.length;
const complexity=new Map<string,number>();
function features(row:SourceEntry) {
  const chars=[...row.word];
  const depth=average(chars.map(c=>{
    if(!complexity.has(c)) complexity.set(c,['竹','高','鼻','霜'].filter(h=>collator.compare(c,h)>=0).length/4);
    return complexity.get(c)!;
  }));
  const exposure=chars.map(c=>familiarity.get(c)??0.05);
  const peersOfWord=[...terms(row.english)].flatMap(t=>{
    const matches=peers.get(t);
    return matches && matches.length>=3 && matches.length<=40 ? [average(matches)] : [];
  });
  const comparable=peersOfWord.length ? average(peersOfWord) : null;
  const familiar=0.77*average(exposure)+0.23*Math.min(...exposure);
  const adjusted=familiar + 0.09*(0.5-depth) + Math.min(0.08,Math.log1p(row.frequency)*0.02)
    + (comparable===null?0:(comparable-familiar)*0.15);
  return { familiarity:Math.round(Math.max(0,Math.min(adjusted,1))*1000)/1000, comparable };
}
function classify(row:SourceEntry, signals:ReturnType<typeof features>) {
  const {word,pinyin,english,rank,isChengyu}=row;
  const edit=edits.get(word);
  const decision=semanticDifficulty({word,pinyin,english,rank,isChengyu,familiarity:signals.familiarity});
  if (decision.reviewed && decision.level!==undefined) {
    assert(Number.isInteger(decision.level) && decision.level>=1 && decision.level<=9,word);
    assert.equal(levelGroup(decision.level as Level),decision.group,word);
  }
  // A second AI opinion is useful for triage. It must not overwrite an inherited
  // estimate or promote a combined band to an individual advanced exam level.
  const proposed=decision.reviewed ? decision.level as Level|undefined : undefined;
  const conflict=!!(edit?.status==='ai-reviewed' && edit.level && proposed && !row.level &&
    (decision.group!==levelGroup(edit.level) || Math.abs(Number(edit.level)-Number(proposed))>=2));
  const reviewed=edit?.status ?? (!row.level && decision.reviewed ? 'ai-reviewed' : undefined);
  const level=conflict ? null : edit ? edit.level??null : row.level ?? proposed ?? null;
  const control=reviewed || row.level ? null : calibrate(row,signals.familiarity);
  const group=edit?.group ?? (edit?.level ? levelGroup(edit.level) : level ? levelGroup(level) : control?.group ?? decision.group);
  assert(!row.level || row.level===level,'Review contradicts retained estimate '+word);
  const reason=conflict ? 'review-disagreement' : edit?.reason ?? (row.level ? row.origin : control?.reason ?? decision.reason);
  const confidence=conflict ? 'low' : reviewed ? 'medium' : row.level ? row.confidence : 'low';
  const status=confidence==='low' ? 'provisional' : reviewed ?? 'inherited';
  // Keep recommendations independent of lexical categories and gameplay eligibility.
  const unsuitable=/\b(?:surname|variant of|used in names|dialect|vulgar|derogatory|archaic|obsolete|old name|county|prefecture|township|dynasty|genus|species|literary|offensive|slur|euphemism|historical|family of|military|deceased|ethnic group)\b|^see |^abbr\.|^CL:/i.test(english);
  const specialist=/\b(?:cancer|tumou?r|hepatitis|anatomy|disease|pathology|chemistry|chemical|botany|zoology|electrical engineering|anatomical|physics|mathematics|genetics|mythology|classical|lit\.|dynasty|cadet)\b/i.test(english);
  const established=!!row.level && group!=='advanced' && /^[a-z]/.test(english) &&
    !/^[A-Z]/.test(pinyin) && row.confidence!=='low';
  const useful=edit?.practice ?? (control ? control.group!=='advanced' : decision.practice || established);
  const practice=row.game && !unsuitable && (group==='advanced' || !specialist) && !(row.alternateExample && row.confidence==='low') && useful &&
    (group==='advanced' || !!level || !!edit || !!control ||
      (!isChengyu && !/^[A-Z]/.test(pinyin) && word.length<=3 && signals.familiarity>=0.65 && !/[(]|['’]s |formerly|traditionally/.test(english)));
  const code=encodeDifficulty(group,level,practice);
  return {id:lexicalId(word),difficultyGroup:group,estimatedHskLevel:level,officialHskLevel:null,
    classificationType:level?'estimated':'estimated-group',confidence,reviewStatus:status,
    source:edit?'review':row.level?row.origin:control?'calibration':reviewed?'semantic-review':'semantic',reason,code};
}
type Result = ReturnType<typeof classify>;
function validate(result:Result, row:SourceEntry) {
  const {id,difficultyGroup,estimatedHskLevel:level,code}=result;
  assert.equal(id,lexicalId(row.word));
  assert.equal(code,encodeDifficulty(difficultyGroup,level,code>0),id);
  assert(result.reason && result.officialHskLevel===null && (!row.level || row.level===level),id);
  assert.equal(result.classificationType,level?'estimated':'estimated-group');
  assert.equal(result.reviewStatus==='provisional',result.confidence==='low');
}
const root=dir+'/v'+version+'-'+chunk;
mkdirSync(root,{recursive:true});
const results:Result[]=[];
const batches:string[]=[];
let computed=0;
for(let offset=0;offset<rows.length;offset+=chunk) {
  const part=rows.slice(offset,offset+chunk);
  const signals=part.map(features);
  const fingerprint=digest(model+JSON.stringify([part,signals,part.map(r=>edits.get(r.word))]));
  const file=root+'/'+offset+'.json';
  let data:Result[]|undefined;
  if(existsSync(file)) {
    try {
      const saved=json<{fingerprint:string;sum:string;data:Result[]}>(file);
      if(saved?.fingerprint===fingerprint && Array.isArray(saved.data) &&
        saved.sum===digest(JSON.stringify(saved.data))) data=saved.data;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      // Truncated checkpoint. Rebuild just this batch from authoritative sources and reviews.
    }
  }
  if(!data) {
    if(computed>=limit) {
      console.log('Paused after '+results.length+' validated entries');
      process.exit(0);
    }
    data=part.map((row,i)=>classify(row,signals[i]));
    computed++;
  }
  assert.equal(data.length,part.length);
  data.forEach((item,i)=>validate(item,part[i]));
  const sum=digest(JSON.stringify(data));
  save(file,JSON.stringify({fingerprint,sum,data}));
  results.push(...data);
  batches.push(sum);
  save(root+'/checkpoint.json',JSON.stringify({version,model,chunk,validated:results.length,total:rows.length,last:sum}));
}
assert.equal(results.length,counts.unique);
assert.equal(new Set(results.map(item=>item.id)).size,counts.unique);
const shards:Record<string,number>[]=Array.from({length:shardCount},()=>Object.create(null));
const queue:string[]=[];
for(const [i,r] of results.entries()) {
  const {word,senses}=rows[i];
  shards[shardFor(word)][word]=r.code;
  if (r.reviewStatus==='provisional') queue.push([r.id,r.difficultyGroup,r.reason,senses>1?'multi-sense':''].join('\t'));
}
const tally=(key:keyof Result,items:Result[]=results)=> {
  const counts:Record<string,number>={};
  for(const record of items) {
    const name=String(record[key]??'groupOnly');
    counts[name]=(counts[name]??0)+1;
  }
  return counts;
};
const games=results.filter((_,i)=>rows[i].game);
const progress={version,model,counts,classified:results.length,remaining:counts.unique-results.length,
  groups:tally('difficultyGroup'),gameGroups:tally('difficultyGroup',games),levels:tally('estimatedHskLevel'),
  status:tally('reviewStatus'),source:tally('source'),reviewQueue:queue.length,
  reviewDisagreements:results.filter(r=>r.reason==='review-disagreement').length,
  chunk,validatedBatches:batches.length,checksum:digest(batches.join('')),shards:shards.map(s=>digest(JSON.stringify(s)+'\n'))};
mkdirSync(publicDir,{recursive:true});
shards.forEach((data,i)=>save(publicDir+'/'+i+'.json',JSON.stringify(data)+'\n'));
save(dir+'/review.tsv','id\tgroup\treason\tambiguity\n'+queue.join('\n')+'\n');
save('lexicon/difficulty/progress.json',JSON.stringify(progress,null,2)+'\n');
console.log({...progress,shards:shards.length,computed});
