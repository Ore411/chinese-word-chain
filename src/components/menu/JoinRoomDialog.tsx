'use client';

import { TeahouseDialog, TeahouseButton, TeahouseCodeInput } from '@/components/teahouse';
import { isCompleteRoomCode, normalizeRoomCode } from '@/lib/roomCode';
import { playTileClick } from '@/lib/sound';
import styles from './joinRoomDialog.module.css';

/**
 * Join Room: the code of a friend's table on four Mahjong tiles. It is the shared teahouse dialog (rosewood, gold edge and corner
 * brackets) around one real text field (`TeahouseCodeInput`). What is typed or pasted is cleaned as before (lowercase letters and
 * digits, four at most); Join is jade and only active with four characters, Back is wood; Enter joins, Escape and a tap outside close.
 * With the keyboard open on a low screen the dialog sits in the area above it, scrolls inside itself, and the two buttons share a row when sideways.
 */
export default function JoinRoomDialog({ code, onCode, onSubmit, onClose }: {
  code: string; onCode: (v: string) => void; onSubmit: () => void; onClose: () => void;
}) {
  const complete = isCompleteRoomCode(code);
  return (
    <TeahouseDialog
      open
      corners
      scrollContent
      onClose={onClose}
      title="Join Room"
      description="Enter the code from a friend."
      actions={
        <div className={styles.actions}>
          <TeahouseButton fullWidth disabled={!complete} onClick={onSubmit}>Join</TeahouseButton>
          <TeahouseButton variant="secondary" fullWidth onClick={() => { playTileClick(); onClose(); }}>Back</TeahouseButton>
        </div>
      }
    >
      <TeahouseCodeInput
        data-autofocus
        label="Room code"
        value={code}
        onChange={raw => onCode(normalizeRoomCode(raw))}
        onEnter={() => { if (complete) onSubmit(); }}
      />
    </TeahouseDialog>
  );
}
