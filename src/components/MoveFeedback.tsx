import type { ReactNode } from 'react';
import { TeahouseNotification } from '@/components/teahouse';
import { BLOCKED_WORD_MESSAGE, type InvalidReason } from '@/lib/gameRules';

export const MOVE_ERROR_TEXT: Record<InvalidReason, string> = {
  'copied-character': 'Choose a different character with a matching sound',
  'not-found': 'Not found in the dictionary',
  'blocked': BLOCKED_WORD_MESSAGE,
  'already-used': 'Already used in this chain',
  'no-connection': 'Doesn’t connect to the previous word',
};

export function onlineMoveErrorText(message: string) {
  switch (message) {
    case 'Word not found in dictionary': return MOVE_ERROR_TEXT['not-found'];
    case BLOCKED_WORD_MESSAGE: return MOVE_ERROR_TEXT['blocked'];
    case 'Word already used': return MOVE_ERROR_TEXT['already-used'];
    case 'Copied character': return MOVE_ERROR_TEXT['copied-character'];
    case 'Invalid connection': return MOVE_ERROR_TEXT['no-connection'];
    default: return message;
  }
}

interface Props {
  title: string;
  score?: number;
  children?: ReactNode;
}

export default function MoveFeedback({ title, score, children }: Props) {
  return (
    <>
      {score !== undefined && children && (
        <div role="status" className="hidden typing:block mb-1 rounded-[var(--tea-radius-sm)] bg-[var(--tea-jade-900)] px-1 text-center text-xs md:text-sm leading-tight text-[var(--tea-gold-300)]">
          {children}
        </div>
      )}
      <div className={score === undefined ? 'mb-2' : 'typing:hidden mb-2'}>
        <TeahouseNotification compact tone={score === undefined ? 'error' : 'success'} title={title} trailing={score === undefined ? undefined : `+${score}`}>
          {children}
        </TeahouseNotification>
      </div>
    </>
  );
}
