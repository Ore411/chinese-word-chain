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
    task: 'Play a word that starts with 生, the character on the golden tile.',
    hints: ['Look for 生 at the front of a word.', '生日 means “birthday”. It starts with 生.'],
    other: 'It connects by sound. In this lesson, start with 生 itself.',
  },
  {
    id: 'syllable', title: 'Same sound', start: '老师', choices: ['时间', '事情', '四季'],
    task: 'Now connect by sound. Play a word that starts with shi, in any tone, but with another character.',
    hints: ['shī, shí, shǐ and shì all work.', '时间 (shíjiān) means “time”.'],
    other: 'In this lesson, use the sound shi with another character.',
  },
  {
    id: 'group', title: 'Same group + final', start: '旅行', choices: ['银行', '今天', '名字'],
    task: 'xíng also connects with neighbours: j, q, x or y, plus ing or in. The stones on the table show them.',
    hints: ['Try a word that starts with yin, jin or qing.', '银行 (yínháng) means “bank”. y is in the same group as x, and in is close to ing.'],
    other: 'This time use a neighbour: another first sound, or the close ending in.',
  },
  {
    id: 'single', title: 'One-character word', start: '朋友', choices: ['有', '九', '友'],
    task: 'Short words count too. Play one character that sounds like yǒu or a close neighbour, but do not repeat 友.',
    hints: ['Think of “to have”.', '有 (yǒu) means “to have”. It sounds like 友 but is another character.'],
    other: 'In this lesson, play a word of just one character.',
  },
  {
    id: 'bonus', title: 'Word bonus', start: '第一', choices: ['一举两得', '一方面', '一起'],
    task: 'Longer words earn a bonus. Play a word of three or more characters. A Chengyu earns even more.',
    hints: ['Both 一方面 and 一举两得 start with 一. Count the characters.', '一举两得 is a Chengyu: “one move, two gains”.'],
    other: 'It has no word bonus. Try three or more characters.',
  },
  {
    id: 'clock', title: 'Against the clock', start: '飞机', choices: ['机会', '鸡蛋', '手机'], clock: true,
    task: 'Now the clock runs. Green earns ×3, gold ×2 and red ×1. Play any word that connects.',
    hints: ['Start with 机, or with a word that sounds like ji.', '机会 (jīhuì) means “opportunity”.'],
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
