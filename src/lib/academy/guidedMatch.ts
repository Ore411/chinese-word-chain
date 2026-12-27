import type { MoveResult, WordEntry } from '../gameRules';

// The guided match: six lessons at the real table. A lesson names a goal, not an answer: every word of the dictionary that reaches it is accepted.

export type LessonId = 'character' | 'syllable' | 'group' | 'single' | 'bonus' | 'clock';

export interface Lesson {
  id: LessonId;
  title: string;
  /** What to do, in one or two short sentences */
  task: string;
  /** The word on the table */
  start: string;
  /** Beginner words that can be tapped; at least two reach the goal and at least one does not */
  choices: readonly string[];
  hints: readonly string[];
  /** Said when a word is valid but shows something else */
  other: string;
  /** The clock really runs in this lesson only */
  clock?: true;
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 'character', title: 'Same character', start: '学生', choices: ['生日', '生气', '学习'],
    task: 'Look at the golden tile, the last character: 生. Play a new word that starts with 生.',
    hints: ['Only the end of 学生 counts, not 学. Look for 生 at the front of a word.', '生日 (shēngrì) means “birthday”. It starts with 生.'],
    other: 'It connects by sound. In this lesson, start with 生 itself.',
  },
  {
    id: 'syllable', title: 'Same sound', start: '老师', choices: ['时间', '事情', '四季'],
    task: 'No word with 师 in mind? Say it: shī. Play a word that starts with shi in any tone, written with another character.',
    hints: ['shī, shí, shǐ and shì all work. si does not: s and sh are different sounds.', '时间 (shíjiān) means “time”. shī and shí differ only in tone.'],
    other: 'In this lesson, use the sound shi with another character.',
  },
  {
    id: 'group', title: 'Related sound', start: '旅行', choices: ['银行', '今天', '名字'],
    task: 'Now read the stones. Take j, q, x or y and add ing or in. Play a word that starts with such a syllable, but not with xing.',
    hints: ['The stones allow jing, qing, ying, jin, qin, xin and yin.', '银行 (yínháng) means “bank”. The stones y + in make yin.'],
    other: 'This time use a related sound, not xing: for example yin, jin or qing.',
  },
  {
    id: 'single', title: 'One-character word', start: '朋友', choices: ['有', '九', '友'],
    task: 'Some words have just one character. Play one that sounds like yǒu or fits the stones. Copying 友 itself is not allowed.',
    hints: ['The tone does not matter. The stones allow you, jiu, qiu and xiu.', '有 (yǒu) means “to have”. It sounds like 友 but is another character.'],
    other: 'It connects, but in this lesson play a word of just one character.',
  },
  {
    id: 'bonus', title: 'Word bonus', start: '第一', choices: ['一举两得', '一方面', '一起'],
    task: 'Longer words earn a bonus. Play a word of three or more characters that connects with 一 (yī).',
    hints: ['Three or four characters earn 1 extra point, five or more earn 3. A Chengyu, a fixed four-character saying, earns 2.', '一举两得 (yījǔliǎngdé) is a Chengyu: “two gains in one move”. 一方面 has three characters.'],
    other: 'It connects, but it has no word bonus. Try three or more characters.',
  },
  {
    id: 'clock', title: 'Against the clock', start: '飞机', choices: ['机会', '鸡蛋', '手机'], clock: true,
    task: 'Now the clock runs. Green earns ×3, gold ×2 and red ×1. Look for 机, then the sound ji, then the stones.',
    hints: ['Start with 机, with the sound ji in any tone, or with qi, xi or yi from the stones.', '机会 (jīhuì) means “opportunity”. It starts with 机.'],
    other: '',
  },
];

/** Whether an accepted move shows what the lesson is about */
export function reachesGoal(id: LessonId, move: MoveResult, word: WordEntry): boolean {
  if (!move.valid) return false;
  switch (id) {
    case 'character': return move.connectionType === 'sameCharacter';
    case 'syllable': return word.wordLength > 1 && (move.connectionType === 'samePronunciation' || move.connectionType === 'differentTone');
    case 'group': return word.wordLength > 1 && move.connectionType === 'relatedInitial';
    case 'single': return word.wordLength === 1;
    case 'bonus': return move.bonusScore > 0;
    case 'clock': return true;
  }
}

/** Where an offline lives game takes a life the lesson only shows it: at zero the lives come back. */
export function lessonTimeout(lives: number, full: number): { lives: number; refilled: boolean } {
  return lives <= 1 ? { lives: full, refilled: true } : { lives: lives - 1, refilled: false };
}
