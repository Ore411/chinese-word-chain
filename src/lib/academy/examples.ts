import type { ConnectionType, InvalidReason } from '../gameRules';

// The words the Academy teaches with. Plain data: only which words, and what each example is meant to show.
// Whether a move is valid, why, and what it earns is never written down here; `judge.ts` asks the real rules.
// tests/academy.test.ts plays every example against public/dictionary.json, so a changed rule or entry shows up there.

/** A move used as an example: `next` is played on `prev`. */
export interface ExampleMove {
  prev: string;
  next: string;
}

export type MatchKind = 'character' | 'syllable' | 'tone' | 'group' | 'single' | 'none';

export interface MatchLesson {
  kind: MatchKind;
  title: string;
  /** One sentence: the idea, in plain English */
  idea: string;
  /** The link the examples must have (checked by the tests); null for the invalid ones */
  expects: ConnectionType | null;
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
    kind: 'character', title: 'Same character', expects: 'sameCharacter',
    idea: 'The new word starts with the character the last word ended with. Its reading may even change.',
    moves: [{ prev: '学生', next: '生日' }, { prev: '快乐', next: '乐队' }],
  },
  {
    kind: 'syllable', title: 'Same pronunciation', expects: 'samePronunciation',
    idea: 'Another character, but it sounds the same, tone included.',
    moves: [{ prev: '天气', next: '汽车' }, { prev: '森林', next: '临时' }],
  },
  {
    kind: 'tone', title: 'Different tone', expects: 'differentTone',
    idea: 'The same syllable in another tone counts just as much. Tones change meaning, but not the link.',
    moves: [{ prev: '老师', next: '时间' }, { prev: '女儿', next: '耳机' }],
  },
  {
    kind: 'group', title: 'Same group + final', expects: 'relatedInitial',
    idea: 'The first sounds belong to the same game group, and the endings are the same or a close pair.',
    moves: [{ prev: '旅行', next: '银行' }, { prev: '周末', next: '我们' }, { prev: '什么', next: '模型' }],
  },
  {
    kind: 'single', title: 'One-character word', expects: null,
    idea: 'An everyday word of one character may follow by sound. It may not copy the last character.',
    moves: [{ prev: '朋友', next: '有' }, { prev: '森林', next: '您' }],
  },
  {
    kind: 'none', title: 'No connection', expects: null,
    idea: 'These look or sound tempting, but the game refuses them.',
    moves: [{ prev: '老师', next: '四季' }, { prev: '广播', next: '国家' }, { prev: '女儿', next: '医院' }, { prev: '地图', next: '绿色' }],
  },
];

/** One word a player might type, and what the game answers */
export interface WordCase {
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
  { prev: '森林', typed: '您', expects: 'valid', title: 'A one-character word', why: 'Everyday words of one character are on a checked list. They connect by sound and are worth 1 point before speed.' },
  { prev: '学生', typed: '生日', expects: 'valid', title: 'A word of two or more characters', why: 'Most dictionary words have two characters. Up to eight are allowed.' },
  { prev: '第一', typed: '一举两得', expects: 'valid', title: 'A Chengyu', why: 'Four-character idioms are single words with their own meaning. Those on our checked list earn a bonus.' },
  { prev: '时间', typed: '见面', expects: 'valid', title: 'A separable verb', why: '见面 can be split in a sentence (见了面), but the dictionary lists it as one word, so you can play it.' },
  { prev: '中国', typed: '国家图书馆', expects: 'valid', title: 'A longer compound', why: '“National library” is a fixed name with its own dictionary entry.' },
  { prev: '爱好', typed: '很好', expects: 'multiple-words', title: 'Two words, not one', why: '很 (very) and 好 (good) are separate words. A phrase is not an entry, however common it is.' },
  { prev: '森林', typed: '林', expects: 'single-not-allowed', title: 'A character that is not a word by itself', why: '林 lives inside words like 森林. In modern Mandarin you would not normally use it alone.' },
  { prev: '文化', typed: '化', expects: 'copied-character', title: 'Copying the last character', why: 'Repeating just the last character would be too easy. 话 (huà) is fine: it only sounds like 化.' },
  { prev: '国家', typed: '家国人', expects: 'not-found', title: 'Not in the dictionary', why: 'The characters are real, but together they are not an entry of our dictionary.' },
  { prev: '国家', typed: '家人', used: ['家人'], expects: 'already-used', title: 'Already played', why: 'Every word can be used once per game, whoever played it.' },
  { prev: '广播', typed: '国家', expects: 'no-connection', title: 'A real word that does not connect', why: 'Being in the dictionary is not enough. b and g are in different sound groups.' },
  { prev: '可爱', typed: '哎哟', expects: 'blocked', title: 'A word nobody could follow', why: 'It ends in yo, and no word starts with that sound. Three such words are kept out of the game.' },
  { prev: '中国', typed: 'guojia', expects: 'invalid-characters', title: 'Letters instead of characters', why: 'Type pinyin on a Chinese keyboard and pick the characters it offers.' },
  { prev: '中国', typed: '国家图书馆在哪里呢', expects: 'too-long', title: 'Too long', why: 'A whole sentence is not a word. Eight characters is the limit.' },
];

/** Moves for the scoring table: every kind of link and every word bonus */
export const SCORING_MOVES: readonly ExampleMove[] = [
  { prev: '中国', next: '国家' },
  { prev: '老师', next: '时间' },
  { prev: '旅行', next: '银行' },
  { prev: '朋友', next: '有' },
  { prev: '第一', next: '一方面' },
  { prev: '第一', next: '一举两得' },
  { prev: '中国', next: '国家图书馆' },
];
