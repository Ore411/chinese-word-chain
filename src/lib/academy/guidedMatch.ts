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
    id: 'character', title: 'Same Character', start: '学生', choices: ['生日', '生气', '学习'],
    task: 'The golden tile is 生. Play a new word that starts with 生.',
    hints: ['Look for 生 at the front of a word.', '生日 (shēngrì) means “birthday”.'],
    other: 'It connects by sound. In this lesson, start with 生 itself.',
  },
  {
    id: 'syllable', title: 'Same Pinyin', start: '老师', choices: ['时间', '事情', '朋友'],
    task: "师 is shī. Play another character that sounds like shi. Tones don't matter.",
    hints: ['shī, shí, shǐ and shì all work.', '时间 (shíjiān) means “time”.'],
    other: 'In this lesson, use the sound shi with another character.',
  },
  {
    id: 'group', title: 'Similar Sound', start: '今天', choices: ['电影', '电视', '朋友'],
    task: '天 is tiān. The stones show similar sounds, such as d + ian. Play a word that starts with one of them.',
    hints: ['The stones allow dian, nian, lian, niang and liang.', '电影 (diànyǐng) means “movie”.'],
    other: 'This time use a similar sound, not tian: for example dian.',
  },
  {
    id: 'single', title: 'One-character Word', start: '朋友', choices: ['有', '九', '友'],
    task: 'Some words have one character. Play one that sounds like yǒu, but not 友 itself.',
    hints: ['The stones allow you, jiu, qiu and xiu.', '有 (yǒu) means “to have”.'],
    other: 'It connects, but in this lesson play a word of just one character.',
  },
  {
    id: 'bonus', title: 'Word bonus', start: '商店', choices: ['电影院', '电视机', '电话'],
    task: 'Longer words earn a bonus. Play a word of three or more characters that connects with 店 (diàn).',
    hints: ['Three or four characters earn 1 extra point, five or more earn 2.', '电影院 (diànyǐngyuàn) means “cinema”. It has three characters.'],
    other: 'It connects, but it has no word bonus. Try three or more characters.',
  },
  {
    id: 'clock', title: 'Against the clock', start: '飞机', choices: ['机场', '鸡蛋', '手机'], clock: true,
    task: 'Now the clock runs. Green adds 2 points, gold 1 and red none. Look for 机, then the sound ji, then the stones.',
    hints: ['Start with 机, with the sound ji, or with qi, xi or yi from the stones.', '机场 (jīchǎng) means “airport”. It starts with 机.'],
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
