import { QUICK_STEPS, type ExampleMove } from './examples';

// The welcome for new players: five short steps, 45 to 60 seconds in all. The text is counted by a test, so it stays short.

export interface OnboardingStep {
  id: 'welcome' | 'connect' | 'rules' | 'points' | 'start';
  title: string;
  text: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  { id: 'welcome', title: 'Welcome to the teahouse', text: 'MandoMino is a word chain on Mahjong tiles. Each Chinese word picks up where the last one ended.' },
  { id: 'connect', title: 'Connect a word', text: 'The golden tile is where you connect. Which word can follow?' },
  { id: 'rules', title: 'Sound counts too', text: 'You can match the character or its sound. The closer the match, the more points.' },
  { id: 'points', title: 'Be quick, stay in', text: 'Fast answers earn up to three times the points. A wrong word costs nothing. Running out of time can cost a life.' },
  { id: 'start', title: 'Take a seat', text: 'Try a guided match without pressure, or go straight to the tables.' },
];

/** The word on the table in step 2, and what can be tapped */
export const ONBOARDING_CHOICE = QUICK_STEPS[0];

/** One move for each kind of link in step 3, best first */
export const ONBOARDING_MOVES: readonly ExampleMove[] = [
  { prev: '学生', next: '生日' },
  { prev: '老师', next: '时间' },
  { prev: '旅行', next: '银行' },
];

/** The move that is scored in step 4, with this many seconds left */
export const ONBOARDING_SCORE = { prev: '中国', next: '国家', seconds: 25 } as const;
