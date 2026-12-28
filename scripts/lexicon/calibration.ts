import type { SourceEntry } from './difficulty-sources';
import type { DifficultyGroup } from '../../src/lib/difficulty';

// Independent sense and usage checks. Productive compounds need both a recognizable
// pattern and a compatible gloss. Common characters alone do not qualify.
const everyday = /(?:衣服|袜子|帽子|手套|外套|毛衣|裤子|衬衣|口袋|裙子|鞋子|眼镜|杯子|餐厅|饭店|面包|蛋糕|牛奶|咖啡|奶茶|果汁|茶叶|面条|饼干|薯条|冰箱|冰水|小吃|蔬菜|水果|鸡肉|鸡蛋|面馆|商店|超市|学校|学生|老师|大学|小学|教室|同学|考试|作业|上班|下班|公交车|火车|车票|出租车|地铁|车站|机场|飞机|宾馆|房间|公园|卫生间|洗手间|厨房|客厅|周末|星期|早上|上午|中午|晚上|下午|爸爸|妈妈|爷爷|奶奶|姐姐|哥哥|弟弟|妹妹|孩子|小孩|朋友|感冒|医院|医生|头疼|手机|电脑|电视|电话|天气|下雨|下雪|运动|足球|篮球|游泳|看书|听歌|唱歌|跳舞|睡觉|买菜|吃饭|洗澡|上课|下课|散步)$/u;
const plain = /\b(?:shirt|socks?|hat|gloves?|coat|pants|trousers|dress|skirt|shoes?|glasses|cup|restaurant|food|meal|bread|cake|milk|coffee|tea|juice|noodles|biscuits?|ice|water|snacks?|fruit|rice|chicken|eggs?|shop|store|school|student|teacher|college|classroom|classmate|exam|homework|work|train|ticket|taxi|subway|station|airport|airplane|hotel|room|park|toilet|bathroom|kitchen|weekend|week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|morning|noon|evening|afternoon|father|mother|sister|brother|child|friend|cold|hospital|doctor|headache|phone|computer|television|weather|rain|snow|sport|football|basketball|swim|read|sing|dance|sleep|eat|walk|bus)\b/i;
const discipline = /\b(?:chem(?:ical|istry)?|biochem(?:istry)?|molecular|isotopes?|math(?:ematics)?|calculus|geometry|quantum|physics|physiol(?:ogy)?|philosophy|algebra|topology|astronomy|ecclesiastical|constitutional|metaphysics|theorem|economic theory|religious doctrine|linguistics|pharmacology|pathology|chromosomes?|bacterium|enzyme|amino acid|sodium|chloride|hydroxide|nitrate|carcinoma|surgery|neurological|electromagnetic|photosynthesis|thermodynamic|algorithm|taxonomy|dynastic|etymology|ideology|hepatitis|cancer|harmonic wave|sine wave|gravitational wave|cadet|silver money|deceased father|deceased mother|great aunt|great uncle|former times)\b/i;
const idiomatic = /\b(?:literary|archaic|classical|ancient|proverb|allusion|old saying|Buddhis[mt]|Confucian|Taois[mt]|euphemism|historical|imperial|feudal|mythology)\b/i;
const restricted = /\b(?:archaic|old(?:en)?|obscure|variant|dialect|surname|name of|county|prefecture|district|city in|township|province|mountain in|village in|given name|place name|genus|species|informal name|abbr|slang|vulgar|derogatory|fig|idiom|mythology|dynasty|literary|obsolete|chiefly|Taiwan pr|used in names|personification)\b/i;
const abstract = /\b(?:obligation|motive|potential|evidence|significance|consequence|relationship|opportunity|judgment|impression|requirement|system|analysis|society|tradition|opinion|competition|maintain|consider|depend|influence|adapt|policy|conflict|manage|persuade|interpret|authority|cooperation)\b/i;
type Evidence={group:DifficultyGroup;reason:string};
export function calibrate(row:SourceEntry,familiarity:number):Evidence | null {
  const {word,english}=row;
  const gloss=english.split(/; CL:|;\s*\(also/)[0];
  if(discipline.test(gloss) && !plain.test(gloss.split(';')[0])) return {group:'advanced',reason:'specialist-concept'};
  if(idiomatic.test(gloss) && (row.isChengyu || familiarity<0.64 || [...word].length>=4))
    return {group:'advanced',reason:'cultural-register'};
  if(!restricted.test(gloss) && !row.isChengyu && !/^[A-Z]/.test(row.pinyin)) {
    if(plain.test(gloss.split(';')[0]) && everyday.test(word) && [...word].length<=4 && familiarity>=0.65)
      return {group:'beginner',reason:'daily-compound'};
    if(abstract.test(gloss.split(';')[0]) && familiarity>0.54 && word.length<=3)
      return {group:'intermediate',reason:'abstract-use'};
  }
  return null;
}
