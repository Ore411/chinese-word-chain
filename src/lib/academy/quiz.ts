// The practice questions. A question says what is asked and what can be tapped; which answers are right is computed by `answerQuiz` in judge.ts
// from the rules of the game, together with the explanation. So a changed rule changes the answers, and the tests notice a question that no longer works.

export type QuizQuestion = { id: string; skill: string; ask: string } & (
  /** Tap a word that may follow `prev` (or, with `invalid`, one that may not) */
  | { kind: 'next' | 'invalid'; prev: string; options: readonly string[] }
  /** Tap the character of `prev` the next word has to connect with */
  | { kind: 'character'; prev: string }
  /** Tap a syllable whose final connects with the final of `syllable` */
  | { kind: 'final'; syllable: string; options: readonly string[] }
  /** Tap an initial of the same game group */
  | { kind: 'initial'; initial: string; options: readonly string[] }
  /** Predict what a move earns with `seconds` left on a 30-second clock */
  | { kind: 'score'; prev: string; next: string; seconds: number; options: readonly number[] }
);

export const QUIZ: readonly QuizQuestion[] = [
  { id: 'connect-from', skill: 'The connection point', kind: 'character', ask: 'Which character does the next word connect with?', prev: '国家' },
  { id: 'next-character', skill: 'Same character', kind: 'next', ask: 'Which word can follow?', prev: '今天', options: ['天气', '今年', '你好'] },
  { id: 'next-sound', skill: 'Same syllable', kind: 'next', ask: 'No word here repeats the character. Which one connects by sound?', prev: '老师', options: ['时间', '四季', '自己'] },
  { id: 'initials', skill: 'Game groups', kind: 'initial', ask: 'Which sound is in the same game group as l?', initial: 'l', options: ['n', 'r', 'h'] },
  { id: 'finals', skill: 'Close finals', kind: 'final', ask: 'Which ending counts as close to the one in fan?', syllable: 'fan', options: ['fen', 'fang', 'fei'] },
  { id: 'next-group', skill: 'Same group + final', kind: 'next', ask: 'Which word can follow?', prev: '周末', options: ['我们', '国家', '饿'] },
  { id: 'spot-invalid', skill: 'Spot the mistake', kind: 'invalid', ask: 'Which word would the game refuse?', prev: '学生', options: ['生日', '人口', '学习'] },
  { id: 'single', skill: 'One-character words', kind: 'next', ask: 'Which one-character word can follow?', prev: '中国', options: ['国', '过', '五'] },
  { id: 'score-simple', skill: 'Scoring', kind: 'score', ask: 'What does this move earn?', prev: '中国', next: '国家', seconds: 25, options: [4, 8, 12] },
  { id: 'score-chengyu', skill: 'Scoring with a bonus', kind: 'score', ask: 'A Chengyu, a little later in the turn. What does it earn?', prev: '第一', next: '一举两得', seconds: 15, options: [8, 12, 18] },
];
