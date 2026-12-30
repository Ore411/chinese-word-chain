import type { Level } from './examples';

// The practice questions. A question says what is asked and what can be tapped; which answers are right is computed by `answerQuiz` in judge.ts
// from the rules of the game, together with the explanation. So a changed rule changes the answers, and the tests notice a question that no longer works.

export type QuizQuestion = { id: string; level: Level; skill: string; ask: string } & (
  /** Tap a word that may follow `prev` (or, with `invalid`, one that may not) */
  | { kind: 'next' | 'invalid'; prev: string; options: readonly string[] }
  /** Tap the character of `prev` the next word has to connect with */
  | { kind: 'character'; prev: string }
  /** Tap a syllable whose final connects with the final of `syllable` */
  | { kind: 'final'; syllable: string; options: readonly string[] }
  /** Tap an initial of the same game group */
  | { kind: 'initial'; initial: string; options: readonly string[] }
  /** Tap the name of the link between two words */
  | { kind: 'rule'; prev: string; next: string }
  /** Predict what a move earns with `seconds` left on a 30-second clock */
  | { kind: 'score'; prev: string; next: string; seconds: number; options: readonly number[] }
);

export const QUIZ: readonly QuizQuestion[] = [
  { id: 'connect-from', level: 'beginner', skill: 'The golden tile', kind: 'character', ask: 'Which tile do you use to start the next word?', prev: '国家' },
  { id: 'next-character', level: 'beginner', skill: 'Same Character', kind: 'next', ask: 'Which word can follow?', prev: '明天', options: ['天气', '今年', '你好'] },
  { id: 'next-pinyin', level: 'beginner', skill: 'Same Pinyin', kind: 'next', ask: 'Which word starts with shi in any tone?', prev: '老师', options: ['朋友', '时间', '你好'] },
  { id: 'next-similar', level: 'beginner', skill: 'Similar Sound', kind: 'next', ask: 'Which word starts with a sound like tiān?', prev: '今天', options: ['国家', '朋友', '电话'] },
  { id: 'single', level: 'beginner', skill: 'One-character Word', kind: 'next', ask: 'Which single character can follow 朋友?', prev: '朋友', options: ['友', '有', '五'] },
  { id: 'rule', level: 'beginner', skill: 'Name the link', kind: 'rule', ask: 'How do these two words connect?', prev: '飞机', next: '汽车' },
  { id: 'score-simple', level: 'beginner', skill: 'Scoring', kind: 'score', ask: 'This Beginner word matches the last tile. How many points do you get?', prev: '中国', next: '国家', seconds: 25, options: [4, 6, 8] },
  { id: 'initials', level: 'detailed', skill: 'Game groups', kind: 'initial', ask: 'Which sound is in the same game group as l?', initial: 'l', options: ['n', 'r', 'h'] },
  { id: 'finals', level: 'detailed', skill: 'Close finals', kind: 'final', ask: 'Which ending counts as close to the one in fan?', syllable: 'fan', options: ['fen', 'fang', 'fei'] },
  { id: 'next-group', level: 'detailed', skill: 'Similar Sound', kind: 'next', ask: 'Which word can follow?', prev: '周末', options: ['我们', '国家', '饿'] },
  { id: 'spot-invalid', level: 'detailed', skill: 'Spot the mistake', kind: 'invalid', ask: 'Which word would the game refuse?', prev: '学生', options: ['生日', '人口', '学习'] },
  { id: 'score-chengyu', level: 'detailed', skill: 'Scoring with a bonus', kind: 'score', ask: 'An Advanced Chengyu matches the last tile. How many points do you get?', prev: '今天', next: '天衣无缝', seconds: 20, options: [8, 9, 10] },
];
