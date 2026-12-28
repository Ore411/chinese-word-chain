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
  { id: 'welcome', title: 'Welcome to the teahouse', text: 'MandoMino is a word chain on Mahjong tiles. Each Chinese word picks up where the last one ended.' },
  { id: 'connect', title: 'Connect a word', text: 'Find the golden tile: the last character. Start a new word with it. Which word fits?' },
  { id: 'rules', title: 'Four ways to connect', text: '' },
  { id: 'points', title: 'How to win', text: `Be the first to reach ${DEFAULT_TARGET_SCORE} points or be the last player standing.` },
  { id: 'keyboard', title: 'Typing ü', text: 'One letter is not on your keyboard.' },
  { id: 'start', title: 'Take a seat', text: 'Practise in a guided match first, or go straight to the tables.' },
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
    text: 'The golden tile is 机. A new word that starts with 机 earns the most points.',
    ask: 'Which new word starts with 机?', choices: ['飞机', '机场', '朋友'],
  },
  {
    id: 'listen', title: 'Listen: Same Pinyin', links: ['samePronunciation', 'differentTone'],
    text: "No word with 机? Say it: ji. Tones don't matter.",
    ask: 'Which word starts with ji?', choices: ['国家', '鸡蛋', '你好'],
  },
  {
    id: 'stones', title: 'Read the stones: Similar Sound', links: ['relatedInitial'],
    text: 'Take one stone from the left of the plus and add the golden ending.',
    ask: 'Which word starts with one of these sounds?', choices: ['朋友', '老师', '汽车'],
  },
];
