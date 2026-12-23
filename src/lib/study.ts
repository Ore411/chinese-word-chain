// The rules of one flashcard session, kept apart from the screen so they can be tested. They are the rules the
// screen always had: "Again" puts the card at the end of the queue, "Good" and "Easy" take it out and count it.

import type { Grade } from '@/lib/srs';

/** The queue after a card was graded. `updated` is the card as it was saved (or the card itself when it could not be saved). */
export function afterGrade<T>(queue: T[], grade: Grade, updated: T): { queue: T[]; counted: boolean; finished: boolean } {
  if (queue.length === 0) return { queue, counted: false, finished: false };
  if (grade === 'again') return { queue: [...queue.slice(1), updated], counted: false, finished: false };
  const rest = queue.slice(1);
  return { queue: rest, counted: true, finished: rest.length === 0 };
}

/** The size class of the big characters: short words big, a four-character idiom or a long expression smaller and wrapping */
export function hanziSizeClass(hanzi: string): 'xl' | 'lg' | 'md' | 'sm' | 'xs' {
  const n = [...hanzi].length;
  return n <= 2 ? 'xl' : n === 3 ? 'lg' : n === 4 ? 'md' : n <= 6 ? 'sm' : 'xs';
}
