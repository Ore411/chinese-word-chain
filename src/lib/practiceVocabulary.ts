import { difficulty, matchesSelection, levelGroup, type Selection, type DifficultyIndex } from './difficulty';
import { isPlayableWord, type WordEntry } from './gameRules';
import { canStart } from './lexicon';
import { followerCounts } from './newChain';
import { coreRank, weightedChoice } from './coreVocabulary';

export type Practice = { selection:Selection; index:DifficultyIndex };

// Rank *suggestions* only. Legal replies and continuation counts always use the full dictionary.
export function suggestPractice(dictionary:WordEntry[], candidates:WordEntry[], used:Set<string>, practice:Practice,
  opening:boolean, random:()=>number=Math.random) {
  const {selection,index}=practice;
  const target=typeof selection==='number' || selection==='7-9' ? levelGroup(selection) : selection;
  const pools:WordEntry[][]=[[],[],[],[]];
  for(const word of candidates) {
    const key=word.simplified, code=index[key];
    if(!code || code<0 || used.has(key)) continue;
    if(opening && (!canStart(key) || !isPlayableWord(key))) continue;
    const d=difficulty(code);
    if (!d) continue;
    if (matchesSelection(code,selection)) pools[0].push(word);
    else if (d.group===target) pools[1].push(word);
    else if (d.group!=='advanced') pools[d.group==='beginner'?2:3].push(word);
  }
  for(const pool of pools) {
    if(!pool.length) continue;
    // Sample without replacement. Stop at an inviting shortlist, but scan on if none can continue.
    const familiar:WordEntry[]=[], inviting:WordEntry[]=[], other:WordEntry[]=[];
    for(let left=pool.length;left>0 && familiar.length<30 && inviting.length<120;left--) {
      const i=Math.min(left-1,Math.floor(random()*left));
      const word=pool[i];
      pool[i]=pool[left-1];
      const f=followerCounts(dictionary,word,used);
      if(!f.all) continue;
      const common = !!difficulty(index[word.simplified])?.level || coreRank(word.simplified) !== null;
      const accessible = target==='advanced' ? f.all>=5 : f.known>=2;
      if (accessible && common && (!opening || word.wordLength>=2)) familiar.push(word);
      else if (accessible) inviting.push(word);
      else other.push(word);
    }
    // Keep useful group-only vocabulary in circulation, with a bias to reviewed and core forms.
    const preferFamiliar = opening || !inviting.length || random() < (target==='advanced' ? 0.75 : 0.95);
    const choices = familiar.length && preferFamiliar ? familiar : inviting.length ? inviting : other;
    if(choices.length) return weightedChoice(choices,random);
  }
  return null;
}
