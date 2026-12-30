import type { InvalidReason } from '../gameRules';
import type { LinkCategoryId } from '../linkCategory';

// The words the Academy teaches with. Plain data: only which words, and what each example is meant to show.
// Whether a move is valid, why, and what it earns is never written down here; `judge.ts` asks the real rules.
// tests/academy.test.ts plays every example against public/dictionary.json, so a changed rule or entry shows up there.

/** A move used as an example: `next` is played on `prev`. */
export interface ExampleMove {
  prev: string;
  next: string;
}

/** What a beginner meets first, and what stays one tap away for those who want to know more */
export type Level = 'beginner' | 'detailed';

/** The word all four examples start from, so that the four kinds of link can be compared directly (ACA-10) */
export const LINK_START = '今天';

/** The four examples that stand for the four kinds of link, everywhere: the welcome, Matching Rules, Scoring, All rules. 电脑 and 电 show the same sound as a longer word and alone. */
export const LINK_EXAMPLES: Readonly<Record<LinkCategoryId, ExampleMove>> = {
  character: { prev: LINK_START, next: '天气' },
  pinyin: { prev: LINK_START, next: '甜点' },
  similar: { prev: LINK_START, next: '电脑' },
  single: { prev: LINK_START, next: '电' },
};

/** One tap for each kind of link; exactly one word fits */
export const LINK_DRILLS: readonly { category: LinkCategoryId; ask: string; prev: string; choices: readonly string[] }[] = [
  { category: 'character', ask: 'Which word starts with 生?', prev: '学生', choices: ['你好', '生日', '朋友'] },
  { category: 'pinyin', ask: 'Which word starts with the sound ji?', prev: '飞机', choices: ['鸡蛋', '国家', '你好'] },
  { category: 'similar', ask: 'Which word starts with a sound like tiān?', prev: '今天', choices: ['朋友', '国家', '电影'] },
  { category: 'single', ask: 'Which single character sounds like shi?', prev: '老师', choices: ['我', '是', '你'] },
];

export type MatchKind = LinkCategoryId | 'none';

/** The Detailed Explanation of a kind of link. Its name and points come from lib/linkCategory. */
export interface MatchLesson {
  kind: MatchKind;
  /** One or two sentences: the exact rule */
  idea: string;
  moves: readonly ExampleMove[];
}

/** The first word of the Quick Start */
export const QUICK_START = '中国';
/** The Quick Start is over when the chain has this many words */
export const QUICK_LENGTH = 3;

/** What a player may tap in the Quick Start, by the word on the table. Two words fit on 中国, and the chain really goes on from the one that was chosen. */
export const QUICK_STEPS: readonly { prev: string; choices: readonly string[] }[] = [
  { prev: '中国', choices: ['国家', '朋友', '国王'] },
  { prev: '国家', choices: ['学生', '家人', '你好'] },
  { prev: '国王', choices: ['你好', '学生', '王子'] },
];

export const MATCH_LESSONS: readonly MatchLesson[] = [
  {
    kind: 'character',
    idea: 'Start a new word with the last character. Its sound can change. In 快乐 (happy), 乐 is lè. In 乐队 (band), it is yuè.',
    moves: [{ prev: '学生', next: '生日' }, { prev: '快乐', next: '乐队' }],
  },
  {
    kind: 'pinyin',
    idea: 'Use a different character with the same pinyin. For example, shī and shí match even though the tone changes.',
    moves: [{ prev: '老师', next: '时间' }, { prev: '天气', next: '汽车' }],
  },
  {
    kind: 'similar',
    idea: 'Match the first sounds within a group. The endings must match or form a close pair. After the neutral 么 (me), bo, po, mo, fo and wo fit too.',
    moves: [{ prev: '飞机', next: '汽车' }, { prev: '周末', next: '我们' }, { prev: '什么', next: '模型' }],
  },
  {
    kind: 'single',
    idea: 'Play a single character that is a word on its own. Match the sound, but use a different character.',
    moves: [{ prev: '朋友', next: '有' }, { prev: '森林', next: '您' }],
  },
  {
    kind: 'none',
    idea: 'These look or sound tempting, but the game refuses them.',
    moves: [{ prev: '老师', next: '四季' }, { prev: '广播', next: '国家' }, { prev: '女儿', next: '医院' }, { prev: '地图', next: '绿色' }],
  },
];

/** One word a player might type, and what the game answers */
export interface WordCase {
  level: Level;
  prev: string;
  /** Exactly what is typed */
  typed: string;
  /** Words already on the table besides `prev` */
  used?: readonly string[];
  /** 'valid', or the reason the game must give */
  expects: 'valid' | InvalidReason;
  title: string;
  /** Why, for a learner */
  why: string;
}

export const WORD_CASES: readonly WordCase[] = [
  { level: 'beginner', prev: '学生', typed: '生日', expects: 'valid', title: 'A word of two characters', why: '学生 ends with 生. 生日 starts with 生.' },
  { level: 'beginner', prev: '中国', typed: '朋友', expects: 'no-connection', title: 'It does not connect', why: '中国 ends in guó. 朋友 starts with péng. These sounds do not match.' },
  { level: 'beginner', prev: '朋友', typed: '有', expects: 'valid', title: 'A one-character word', why: '友 (yǒu) and 有 (yǒu) sound the same. 有 means “to have” and works on its own.' },
  { level: 'beginner', prev: '中国', typed: '国', expects: 'copied-character', title: 'Copying the last character', why: 'Add 家 to 国 to make 国家 (guójiā, country).' },
  { level: 'beginner', prev: '爱好', typed: '很好', expects: 'multiple-words', title: 'Two words, not one', why: '很 (very) and 好 (good) are separate words.' },
  { level: 'beginner', prev: '国家', typed: '家人', used: ['家人'], expects: 'already-used', title: 'Already played', why: 'Someone already played 家人. Choose a new word.' },
  { level: 'detailed', prev: '时间', typed: '见面', expects: 'valid', title: 'A separable verb', why: '见面 can be split in a sentence (见了面), but the dictionary lists it as one word, so you can play it.' },
  { level: 'detailed', prev: '森林', typed: '林', expects: 'single-not-allowed', title: 'A character that is not a word by itself', why: '林 lives inside words like 森林. In modern Mandarin you would not normally use it alone.' },
  { level: 'detailed', prev: '第一', typed: '一举两得', expects: 'valid', title: 'A Chengyu', why: 'Four-character idioms are single words with their own meaning. Those on our checked list earn a bonus.' },
  { level: 'detailed', prev: '国家', typed: '家国人', expects: 'not-found', title: 'Not in the dictionary', why: 'The characters are real, but together they are not an entry of our dictionary.' },
  { level: 'detailed', prev: '中国', typed: '国家图书馆', expects: 'valid', title: 'A longer compound', why: '“National library” is a fixed name with its own dictionary entry.' },
  { level: 'detailed', prev: '广播', typed: '国家', expects: 'no-connection', title: 'Close, but in another sound group', why: 'bo and guo have close endings, but b and g are in different sound groups.' },
  { level: 'detailed', prev: '可爱', typed: '哎哟', expects: 'blocked', title: 'A word nobody could follow', why: 'It ends in yo, and no word starts with that sound. Three such words are kept out of the game.' },
  { level: 'detailed', prev: '中国', typed: 'guojia', expects: 'invalid-characters', title: 'Letters instead of characters', why: 'Pinyin has to become characters first. In local games tap Find and choose the word. Online, use a Chinese keyboard.' },
  { level: 'detailed', prev: '中国', typed: '国家图书馆在哪里呢', expects: 'too-long', title: 'Too long', why: 'A whole sentence is not a word. Eight characters is the limit.' },
];

/** Moves for the scoring table: the four kinds of link */
export const SCORING_MOVES: readonly ExampleMove[] = Object.values(LINK_EXAMPLES);

/** Keep the link constant so the effects of length and difficulty are easy to compare. */
export const BONUS_MOVES: readonly ExampleMove[] = [
  { prev: '今天', next: '天衣无缝' },
  { prev: '今天', next: '天长地久' },
  { prev: '今天', next: '天气预报' },
  { prev: '今天', next: '天才' },
];
