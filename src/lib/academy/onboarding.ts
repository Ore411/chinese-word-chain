import type { ConnectionType } from '../gameRules';
import { DEFAULT_TARGET_SCORE } from '../matchGoal';
import { QUICK_STEPS } from './examples';

// The welcome for new players: six short steps, about a minute in all. The text is counted by a test, so it stays short.

export interface OnboardingStep {
  id: 'welcome' | 'connect' | 'rules' | 'points' | 'keyboard' | 'start';
  title: string;
  /** Empty where the picture says it all */
  text: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  { id: 'welcome', title: 'Welcome to the teahouse', text: 'Build a chain of Chinese words. See how 国 ends 中国 and starts 国家?' },
  { id: 'connect', title: 'Connect a word', text: 'Look at the gold tile. Tap a word that starts with 国.' },
  { id: 'rules', title: 'Four ways to connect', text: '' },
  { id: 'points', title: 'How to win', text: `Be the first to reach ${DEFAULT_TARGET_SCORE} points or be the last player standing.` },
  { id: 'keyboard', title: 'Typing ü', text: 'No ü key? Type v instead.' },
  { id: 'start', title: 'Take a seat', text: 'Try a guided match, practise on your own or play online.' },
];

/** The word on the table in step 2, and what can be tapped */
export const ONBOARDING_CHOICE = QUICK_STEPS[0];

/** The move that is scored in step 4, with this many seconds left */
export const ONBOARDING_SCORE = { prev: '中国', next: '国家', seconds: 25 } as const;

// ── How to find a word (Quick Start) ──────────────────────────────────────────

export interface FindingStep {
  id: 'look' | 'listen' | 'stones';
  title: string;
  /** Where to look on the table, and what to do with it */
  text: string;
  ask: string;
  choices: readonly string[];
  /** The kinds of link this step is about */
  links: readonly ConnectionType[];
}

/** The word on the table while the player learns to read the help below it */
export const FINDING_WORD = '飞机';

/** The same three questions for every word, in this order. The words are all in the Academy extract; which choices are right is asked of the rules. */
export const FINDING_STEPS: readonly FindingStep[] = [
  {
    id: 'look', title: 'Look: Same Character', links: ['sameCharacter'],
    text: 'Look at the gold tile. Find 机 at the start of a different word.',
    ask: 'Which new word starts with 机?', choices: ['飞机', '机场', '朋友'],
  },
  {
    id: 'listen', title: 'Listen: Same Pinyin', links: ['samePronunciation', 'differentTone'],
    text: "机 sounds like jī. Look for a different character with the same pinyin. Any tone works.",
    ask: 'Which word starts with ji?', choices: ['国家', '鸡蛋', '你好'],
  },
  {
    id: 'stones', title: 'Read the stones: Similar Sound', links: ['relatedInitial'],
    text: 'Pick a letter and add i. For example, q + i gives you qi.',
    ask: 'Which word starts with qi, xi or yi?', choices: ['朋友', '老师', '汽车'],
  },
];
