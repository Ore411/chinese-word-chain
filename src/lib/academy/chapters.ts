import { DEFAULT_TARGET_SCORE } from '../matchGoal';
// The rooms of the Academy. Kept apart from the content, because the dialog on the main menu needs only these titles.

export type ChapterId = 'quick-start' | 'characters' | 'matching' | 'words' | 'scoring' | 'match' | 'practice' | 'phonetics';
export type AcademyView = 'menu' | 'rules' | ChapterId;

export interface Chapter {
  id: ChapterId;
  /** The character on its tile */
  tile: string;
  title: string;
  text: string;
}

export const CHAPTERS: readonly Chapter[] = [
  { id: 'quick-start', tile: '入', title: 'Quick Start', text: 'Build your first chain in a minute' },
  { id: 'characters', tile: '字', title: 'How characters work', text: 'Small puzzles about the shapes and their clues' },
  { id: 'matching', tile: '接', title: 'Matching Rules', text: 'Four ways to connect two words' },
  { id: 'words', tile: '词', title: 'Valid Words', text: 'Which words count and why' },
  { id: 'scoring', tile: '分', title: 'Scoring', text: 'Points, speed and bonuses' },
  { id: 'match', tile: '局', title: 'Match Rules', text: `First to ${DEFAULT_TARGET_SCORE}, lives and turns` },
  { id: 'practice', tile: '练', title: 'Practice', text: 'Short questions with answers' },
  { id: 'phonetics', tile: '音', title: 'Phonetics Lab', text: 'Detailed: how Mandarin sounds work' },
];

export const ACADEMY_TITLE = 'MandoMino Academy';

export function viewTitle(view: AcademyView): string {
  if (view === 'menu') return ACADEMY_TITLE;
  if (view === 'rules') return 'All rules';
  return CHAPTERS.find(c => c.id === view)!.title;
}

/** The chapter after this one, or null after the last */
export function nextChapter(view: AcademyView): Chapter | null {
  const at = CHAPTERS.findIndex(c => c.id === view);
  return at < 0 ? null : CHAPTERS[at + 1] ?? null;
}
