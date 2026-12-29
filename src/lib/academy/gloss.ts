import { formatDefinition } from '../definition';
import { toToneMarks } from '../pinyin';
import { academyLookup } from './dictionary';

// What stands under a word in the Academy: its pinyin and one short, plain meaning. Beginners see both from the start, before they answer.

/** Where the first sense of the dictionary is too long, too technical or not the one a beginner meets first */
const PLAIN: Readonly<Record<string, string>> = {
  爱好: 'hobby', 爸爸: 'dad', 妈妈: 'mum', 时间: 'time', 临时: 'temporary', 四季: 'the four seasons', 上海: 'Shanghai', 车站: 'station', 早上: 'morning',
  名字: 'name', 鸡蛋: 'egg', 米饭: 'rice', 三明治: 'sandwich', 春天: 'spring', 外国: 'foreign country', 一下儿: 'a moment', 本子: 'notebook', 轻松: 'relaxed',
  一起: 'together', 那么: 'then, so', 运动: 'sport', 牛奶: 'milk', 谢谢: 'thank you', 请问: 'may I ask', 一举两得: 'two gains in one move', 什么: 'what', 怎么: 'how',
  天衣无缝: 'seamless', 天长地久: 'everlasting', 天气预报: 'weather forecast', 天才: 'genius',
  心情: 'mood', 甜点: 'dessert', 电脑: 'computer', 电: 'electricity',
  哎哟: 'ouch', 马上: 'right away', 您: 'you (polite)', 骂: 'to scold', 广播: 'broadcast', 子女: 'sons and daughters', 事情: 'matter, thing', 口语: 'spoken language',
};

/** What a player might tap or type although the game has no such entry */
const NOT_ENTRIES: Readonly<Record<string, readonly [pinyin: string, english: string]>> = {
  友: ['yǒu', 'friend'],
  林: ['lín', 'woods'],
  很好: ['hěn hǎo', 'very good'],
  家国人: ['jiā guó rén', 'home + country + person'],
  国家图书馆在哪里呢: ['guójiā túshūguǎn zài nǎlǐ ne', 'where is the national library?'],
};

export interface Gloss {
  pinyin: string;
  meaning: string;
}

/** Pinyin with tone marks and a short meaning; null for something that is not Chinese */
export function gloss(word: string): Gloss | null {
  const entry = academyLookup(word);
  if (entry) return { pinyin: toToneMarks(entry.pinyin).replace(/ r5?$/, 'r'), meaning: PLAIN[word] ?? formatDefinition(entry.english, 1) };
  const other = NOT_ENTRIES[word];
  return other ? { pinyin: other[0], meaning: other[1] } : null;
}
