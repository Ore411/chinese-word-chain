import { FINAL_PAIRS } from '../pinyin';
import type { ExampleMove } from './examples';

// The Phonetics Lab. Two things are kept strictly apart:
//   SOUND_FAMILIES  standard Mandarin phonetics: six families of initials by where the sound is made
//   the game groups (GROUP_NAMES, INITIAL_GROUPS in lib/phonetics/groups): four larger groups, a rule of MandoMino
// Example words are given as words only; the syllable, its parts and its tone are read from the dictionary by the real parser.

export type MouthPlace = 'lips' | 'ridge' | 'back' | 'palate' | 'curled' | 'teeth';

export interface SoundFamily {
  place: MouthPlace;
  name: string;
  zh: string;
  /** Where the sound is made */
  where: string;
  /** What to do with lips and tongue */
  how: string;
  /** One word for each initial; the word starts with it */
  words: Readonly<Record<string, string>>;
}

export const SOUND_FAMILIES: readonly SoundFamily[] = [
  { place: 'lips', name: 'Lips', zh: '唇音', where: 'At the lips', how: 'Close both lips for b, p and m. For f, the upper teeth touch the lower lip. p comes with a clear puff of air, b without one.', words: { b: '爸爸', p: '朋友', m: '妈妈', f: '飞机' } },
  { place: 'ridge', name: 'Tongue tip', zh: '舌尖中音', where: 'On the ridge behind the upper teeth', how: 'The tip of the tongue touches the ridge. t has a puff of air, d has none. n goes through the nose, l flows past the sides of the tongue.', words: { d: '大家', t: '天气', n: '你好', l: '老师' } },
  { place: 'back', name: 'Back of the tongue', zh: '舌根音', where: 'At the soft palate', how: 'The back of the tongue rises. g and k stop the air (k with a puff), h lets it rub through.', words: { g: '高兴', k: '可爱', h: '好吃' } },
  { place: 'palate', name: 'Front of the tongue', zh: '舌面音', where: 'At the hard palate', how: 'Keep the tip low behind the lower teeth and raise the front of the tongue. Spread the lips as in a smile. q has a puff of air, j has none.', words: { j: '家人', q: '汽车', x: '学习' } },
  { place: 'curled', name: 'Raised tip', zh: '舌尖后音', where: 'Just behind the ridge', how: 'Lift the tip of the tongue up and slightly back. ch has a puff of air, zh has none. sh is a hiss, and r is the same shape with voice.', words: { zh: '中国', ch: '车站', sh: '上海', r: '人口' } },
  { place: 'teeth', name: 'Flat tongue', zh: '舌尖前音', where: 'Behind the teeth', how: 'Keep the tongue flat with the tip right behind the teeth. z sounds like the end of “kids”, c like the end of “cats” with a puff of air.', words: { z: '早上', c: '菜单', s: '森林' } },
];

/** What y and w really are, for the game group they are placed in */
export const GLIDES: readonly { letter: 'y' | 'w'; words: readonly string[]; text: string }[] = [
  { letter: 'y', words: ['医生', '银行', '元旦'], text: 'In standard phonetics y is not an initial. It is how pinyin writes i or ü at the start of a syllable: yi, yin, yuan.' },
  { letter: 'w', words: ['我们', '外国', '五'], text: 'w does the same for u: wu, wo, wai. MandoMino places the written letter w with the lips and y with the tongue body.' },
];

/** Words that start without any consonant letter */
export const NO_INITIAL_WORDS: readonly string[] = ['爱好', '安静', '饿', '儿子', '二'];

/** The four tones on one syllable; each tone is another word */
export const TONE_WORDS: readonly { word: string; at: number }[] = [
  { word: '妈妈', at: 0 }, { word: '麻烦', at: 0 }, { word: '马上', at: 0 }, { word: '骂', at: 0 }, { word: '吗', at: 0 },
];

/** The syllable that is taken apart on the first page of the lab: guó, from 国家 */
export const ANATOMY_WORD = '国家';

export interface FinalFamily {
  name: string;
  zh: string;
  text: string;
  /** The final as the engine names it → a word whose first syllable has it */
  words: Readonly<Record<string, string>>;
}

export const FINAL_FAMILIES: readonly FinalFamily[] = [
  { name: 'Simple finals', zh: '单韵母', text: 'One steady vowel. For ü, say “ee” and round your lips.', words: { a: '妈妈', o: '播放', e: '哥哥', i: '你好', u: '图书馆', 'ü': '女儿' } },
  { name: 'Compound finals', zh: '复韵母', text: 'Two or three vowels that glide into each other in one beat.', words: { ai: '太阳', ei: '飞机', ao: '老师', ou: '手机', ia: '家人', ie: '谢谢', ua: '花', uo: '国家', 'üe': '学习', iao: '小心', iou: '牛奶', uai: '快乐', uei: '水果' } },
  { name: 'Nasal finals', zh: '鼻韵母', text: 'They end in n (tongue tip up) or ng (back of the tongue up, mouth open).', words: { an: '三明治', en: '人口', in: '您好', 'ün': '运动', ian: '天气', uan: '欢迎', 'üan': '元旦', uen: '春天', ang: '上海', eng: '朋友', ing: '请问', ong: '中国', iang: '香蕉', iong: '熊猫', uang: '床' } },
  { name: 'Special finals', zh: '特殊韵母', text: 'er curls the tongue and stands alone. The i after zh ch sh r z c s is a buzz, not the “ee” of nǐ, so the game treats it as a final of its own.', words: { er: '儿子', '-i': '时间' } },
];

/** A move for each close pair. uen–ueng has none: weng occurs in hardly any everyday word. */
export const CLOSE_FINAL_MOVES: Readonly<Partial<Record<`${(typeof FINAL_PAIRS)[number][0]}–${(typeof FINAL_PAIRS)[number][1]}`, ExampleMove>>> = {
  'an–ang': { prev: '米饭', next: '方便' },
  'en–eng': { prev: '日本', next: '朋友' },
  'in–ing': { prev: '森林', next: '灵活' },
  'ian–iang': { prev: '时间', next: '香蕉' },
  'uan–uang': { prev: '喜欢', next: '黄色' },
  'o–uo': { prev: '周末', next: '我们' },
  'iong–ong': { prev: '使用', next: '工作' },
};

/** Spellings that hide their sound. What the engine reads is computed, never written here. */
export const SPELLINGS: readonly { written: string; note: string }[] = [
  { written: 'ju', note: 'After j, q and x, a written u is always ü. The dots are left out.' },
  { written: 'lü', note: 'After n and l the dots stay, because lu and lü are different syllables.' },
  { written: 'lu', note: 'A real u. It does not connect with lü.' },
  { written: 'liu', note: 'iu is short for iou.' },
  { written: 'gui', note: 'ui is short for uei.' },
  { written: 'lun', note: 'un is short for uen.' },
  { written: 'you', note: 'y stands in for the i, so you has the same final as liu.' },
  { written: 'yuan', note: 'yu is how ü is written at the start of a syllable.' },
  { written: 'wei', note: 'w stands in for the u, so wei has the same final as gui.' },
  { written: 'wo', note: 'wo is uo, the close partner of the o in bo.' },
  { written: 'shi', note: 'Not the i of ni: the game keeps this buzz apart.' },
];

export interface SpecialRule {
  id: 'me' | 'er' | 'erhua' | 'yo';
  title: string;
  text: string;
  why: string;
  moves: readonly ExampleMove[];
}

/** The exceptions. All of them are rules of the game, not of Mandarin. */
export const SPECIAL_RULES: readonly SpecialRule[] = [
  {
    id: 'me', title: '么 (me) may continue with bo, po, mo, fo and wo',
    text: 'Only the neutral 么 at the end of a word has this extra link.',
    why: 'Many everyday words end in 么, but hardly any word starts with me. Without the exception, 什么 would almost end the chain.',
    moves: [{ prev: '什么', next: '模型' }, { prev: '怎么', next: '播放' }, { prev: '那么', next: '我们' }],
  },
  {
    id: 'er', title: 'er only connects with er',
    text: 'Syllables written without a consonant letter only link to each other, and er has no close partner.',
    why: 'er has no first consonant, so it belongs to none of the four groups.',
    moves: [{ prev: '女儿', next: '耳机' }],
  },
  {
    id: 'erhua', title: 'The -r of 一下儿 is not a syllable',
    text: 'In 一下儿 (yīxiàr) the r only colours xià. The next word connects with xià.',
    why: 'You hear two syllables, not three. As a character 儿 still counts, so 儿子 may follow too.',
    moves: [{ prev: '一下儿', next: '下雨' }, { prev: '一下儿', next: '儿子' }],
  },
];
