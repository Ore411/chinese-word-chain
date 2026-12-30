'use client';

import { useId, useRef, useState } from 'react';
import { TeahouseDialog, TeahouseButton, TeahouseCodeInput } from '@/components/teahouse';
import { ROOM_CODE_LENGTH, isCompleteRoomCode, normalizeRoomCode, roomCodeProblem } from '@/lib/roomCode';
import { playTileClick } from '@/lib/sound';
import styles from './joinRoomDialog.module.css';

/** What is wrong with the text in the field. The tiles only have room for four characters, so a longer text is written out here. */
function problemText(code: string): string | undefined {
  const problem = roomCodeProblem(code);
  if (!problem) return undefined;
  const shown = `“${code.length > 12 ? `${code.slice(0, 12)}…` : code}”`;
  if (problem === 'length') return `${shown} is too long. Use exactly 4 digits.`;
  return code.length > ROOM_CODE_LENGTH ? `${shown} is not a room code. Use digits only.` : 'Use digits only. For an older code, open the invitation link.';
}

/**
 * Join Room: the four digits of a friend's table on four Mahjong tiles. It is the shared teahouse dialog (rosewood, gold edge and corner
 * brackets) around one real text field (`TeahouseCodeInput`). What is typed or pasted is never shortened or filtered: a wrong code stays
 * visible, one line says what is wrong, and Join (jade) is only active with exactly four digits. Enter joins too, but never while an IME is
 * composing; Escape and a tap outside close. `busy` holds Join while the room is looked up, `error` says why it failed (clear it in `onCode`).
 * With the keyboard open on a phone held sideways the tiles and the two buttons share a row, so Join stays in view.
 */
export default function JoinRoomDialog({ code, onCode, onSubmit, onClose, busy = false, error }: {
  code: string; onCode: (v: string) => void; onSubmit: () => void; onClose: () => void;
  /** The room is being looked up: Join and the field wait, Back still works */
  busy?: boolean;
  /** Why joining failed, in one short sentence */
  error?: string;
}) {
  const field = useRef<HTMLInputElement>(null);
  const messageId = useId();
  const [composing, setComposing] = useState(false);
  const complete = isCompleteRoomCode(code);
  const ready = complete && !composing && !busy;
  const failure = composing ? undefined : problemText(code) ?? (complete && !busy && error ? error : undefined);

  const submit = () => {
    if (!ready) return;
    // Join is disabled while busy and would lose the keyboard focus: give it back to the field, where a wrong code can be corrected at once
    if (document.activeElement instanceof HTMLButtonElement) field.current?.focus();
    onSubmit();
  };

  return (
    <TeahouseDialog
      open
      corners
      scrollContent
      onClose={onClose}
      title="Join Room"
    >
      <div className={styles.layout}>
        <p id={messageId} role="status" className={`${styles.message} ${failure ? styles.error : ''}`}>
          {failure ?? (busy ? 'Looking for the room…' : 'Enter the 4-digit code from a friend.')}
        </p>
        <TeahouseCodeInput
          data-autofocus
          ref={field}
          label="Room code, 4 digits"
          aria-describedby={messageId}
          invalid={!!failure}
          readOnly={busy}
          value={code}
          onChange={raw => onCode(normalizeRoomCode(raw))}
          onComposing={setComposing}
          onEnter={submit}
        />
        <div className={styles.actions}>
          {/* pointerdown keeps the field focused, so the on-screen keyboard does not jump away under the finger */}
          <TeahouseButton fullWidth disabled={!ready} onPointerDown={e => { if (ready) e.preventDefault(); }} onClick={submit}>{busy ? 'Joining…' : 'Join'}</TeahouseButton>
          <TeahouseButton variant="secondary" fullWidth onClick={() => { playTileClick(); onClose(); }}>Back</TeahouseButton>
        </div>
      </div>
    </TeahouseDialog>
  );
}
