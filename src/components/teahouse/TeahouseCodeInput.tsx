'use client';

import { forwardRef, useState, type InputHTMLAttributes, type KeyboardEvent, type SyntheticEvent } from 'react';
import styles from './teahouseCodeInput.module.css';

export interface TeahouseCodeInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'maxLength'> {
  /** The characters entered so far (already cleaned by `onChange`'s receiver) */
  value: string;
  /** Receives the raw text of the field; clean it (see `normalizeRoomCode`) and store the result */
  onChange: (raw: string) => void;
  /** Number of tiles (default 4) */
  length?: number;
  /** Name of the field for screen readers (the tiles themselves are hidden from them) */
  label: string;
  /** Called on Enter, but not while an IME is composing */
  onEnter?: () => void;
}

/**
 * The room code as a row of Mahjong tiles (ivory face, jade base). One real text field lies invisibly over the row,
 * so typing, pasting, deleting, autofill, the on-screen keyboard and screen readers all work exactly as with a plain field;
 * the tiles only show what it holds. The tile at the cursor has a thin golden edge while the field has focus.
 */
const TeahouseCodeInput = forwardRef<HTMLInputElement, TeahouseCodeInputProps>(function TeahouseCodeInput(
  { value, onChange, length = 4, label, onEnter, onKeyDown, onFocus, onBlur, className, ...rest }, ref,
) {
  const [focused, setFocused] = useState(false);
  const active = focused ? Math.min(value.length, length - 1) : -1;

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.key !== 'Enter' || !onEnter) return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    onEnter();
  };
  // The cursor always belongs at the end: the tiles are filled from the left and only the last one is deleted
  const cursorToEnd = (e: SyntheticEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end) input.setSelectionRange(end, end);
  };

  return (
    <div className={`${styles.row} ${className ?? ''}`}>
      <div className={styles.slots} aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <span key={i} className={`${styles.tile} ${i < value.length ? styles.filled : styles.empty} ${i === active ? styles.active : ''}`}>
            <span className={styles.face}>{value[i]?.toUpperCase() ?? ''}</span>
          </span>
        ))}
      </div>
      <input
        ref={ref}
        className={styles.input}
        value={value}
        onChange={e => onChange(e.target.value)}
        maxLength={length}
        inputMode="text"
        enterKeyHint="go"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-label={label}
        onKeyDown={handleKeyDown}
        onFocus={e => { setFocused(true); onFocus?.(e); }}
        onBlur={e => { setFocused(false); onBlur?.(e); }}
        onSelect={cursorToEnd}
        {...rest}
      />
    </div>
  );
});

export default TeahouseCodeInput;
