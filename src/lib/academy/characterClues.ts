// The clues explain modern shapes. A pictorial memory aid is not a claim about the origin of a character.
export const clues = [
  { title: 'Two lights', part: '日', hint: 'sun', target: '明', reading: 'míng', meaning: 'bright',
    ask: 'Picture the sun beside the moon. Which piece completes 明?',
    choices: [['木','tree'],['月','moon'],['口','mouth']], answer: '月',
    why: 'Sun and moon together can help you remember “bright”. This is a memory trick. In 明天, the whole word means tomorrow.',
    word:'明天', pinyin:'ming2 tian1', gloss:'tomorrow' },
  { title: 'A little forest', part: '木', hint: 'tree', target: '林', reading:'lín', meaning:'woods',
    ask: 'How would you show more than one tree?',
    choices: [['木','tree'],['日','sun'],['女','woman']], answer:'木',
    why: 'Two 木 make 林. Spot three in 森! Each square is one character. 森林 uses two characters to make one word.',
    word:'森林', pinyin:'sen1 lin2', gloss:'forest' },
  { title:'A sound hiding in a shape', part:'女', hint:'woman', target:'妈', reading:'mā', meaning:'mum',
    ask:'Read the pinyin under each piece. Which one sounds like mā?',
    choices:[['日','rì'],['木','mù'],['马','mǎ']], answer:'马',
    why:'女 gives a clue to meaning. 马 means horse, but here it hints at sound. The tone can change. Say the second ma lightly.',
    word:'妈妈', pinyin:'ma1 ma5', gloss:'mum' },
  { title:'Turn a statement into a question', part:'口', hint:'mouth', target:'吗', reading:'ma', meaning:'question particle',
    ask:'Which piece gives you the sound ma in 吗?',
    choices:[['木','mù'],['马','mǎ'],['月','yuè']], answer:'马',
    why:'口 often points to speech. Add a light 吗 to 你好 to ask 你好吗？ (Nǐ hǎo ma? How are you?) That is a sentence. Play one word at a time.',
    word:'吗', pinyin:'ma5', gloss:'yes/no question marker' },
  { title:'Find the water', part:'青', hint:'qīng', target:'清', reading:'qīng', meaning:'clear', left:true,
    ask:'青 hints at the sound. Which part on the left suggests water?',
    choices:[['日','sun'],['讠','speech'],['氵','water']], answer:'氵',
    why:'氵 is a form of 水 (shuǐ, water). In 清水, both the shape of 清 and the word 水 point to water.',
    word:'清水', pinyin:'qing1 shui3', gloss:'clear water' },
  { title:'Change the weather', part:'青', hint:'qīng', target:'晴', reading:'qíng', meaning:'sunny', left:true,
    ask:'青 still hints at the sound. Which piece suggests sunshine?',
    choices:[['日','sun'],['氵','water'],['讠','speech']], answer:'日',
    why:'日 suggests sunlight. Compare 清 qīng and 晴 qíng. Different meanings, different tones, the same syllable in the game.',
    word:'晴天', pinyin:'qing2 tian1', gloss:'a sunny day' },
  { title:'From reading to playing', part:'青', hint:'qīng', target:'请', reading:'qǐng', meaning:'please', left:true,
    ask:'Which piece could mark a polite request?',
    choices:[['氵','water'],['讠','speech'],['日','sun']], answer:'讠',
    why:'讠 suggests speech. 青 gives a sound clue. These clues are useful guesses. Always check the whole word and its tone.',
    word:'请问', pinyin:'qing3 wen4', gloss:'excuse me, may I ask…' },
] as const;

// A small typed selection, checked against the production dictionary. Use the same judge for this mini-round as for the other Academy pages.
import type { WordEntry } from '../gameRules';
import { judge } from './judge';
const words = new Map<string, WordEntry>();
for (const [simplified,pinyin,english,hskLevel] of [
  ['心情','xin1 qing2','mood',4], ['晴天','qing2 tian1','sunny day',null],
  ['清水','qing1 shui3','clear water',null], ['请问','qing3 wen4','may I ask',null], ['明天','ming2 tian1','tomorrow',2],
] as const) {
  words.set(simplified,{simplified,pinyin,english,hskLevel,firstChar:simplified[0],lastChar:simplified[1],wordLength:2,isChengyu:false});
}
export const [mood, ...answers] = Array.from(words.values());
export const tryLink = (word: string) => judge(mood,word,{lookup:key=>words.get(key),seconds:8});
