'use client';

import { forwardRef, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type SyntheticEvent } from 'react';
import { isSubmitEnter } from '@/lib/ime';
import styles from './teahouseCodeInput.module.css';

export interface TeahouseCodeInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'maxLength' | 'type' | 'pattern'> {
  /** The digits entered so far. It may be longer than the tiles or hold other characters: say so with `invalid` and a message, never cut it off. */
  value: string;
  /** Receives the whole raw text of the field, but never the unfinished text of an IME; clean it (see `normalizeRoomCode`) and store the result */
  onChange: (raw: string) => void;
  /** Number of tiles (default 4) */
  length?: number;
  /** Name of the field for screen readers (the tiles themselves are hidden from them) */
  label: string;
  /** Red edges on the tiles, and marks the field as invalid for screen readers. Point `aria-describedby` at the message that explains it. */
  invalid?: boolean;
  /** Tells when an IME starts and stops composing: nothing may be submitted in between */
  onComposing?: (composing: boolean) => void;
  /** Called on Enter, but not while an IME is composing */
  onEnter?: () => void;
}

/**
 * The room code as a row of Mahjong tiles (ivory face, jade base). One real text field lies invisibly over the row,
 * so typing, pasting, deleting, autofill, the on-screen number pad and screen readers all work exactly as with a plain field;
 * the tiles only show what it holds. The tile at the cursor has a thin golden edge while the field has focus.
 * There is no maxLength on purpose: the browser would cut off a pasted text without a word.
 */
const TeahouseCodeInput = forwardRef<HTMLInputElement, TeahouseCodeInputProps>(function TeahouseCodeInput(
  { value, onChange, length = 4, label, invalid = false, onComposing, onEnter, onKeyDown, onFocus, onBlur, className, ...rest }, ref,
) {
  const [focused, setFocused] = useState(false);
  // The text while an IME is composing. The field must show it untouched, or the composition breaks.
  const [draft, setDraft] = useState<string | null>(null);
  const [selection, setSelection] = useState<readonly [start: number, end: number]>([0, 0]);
  const composing = useRef(false);
  const composedAt = useRef(-1);

  const text = draft ?? value;
  const chars = [...text.slice(0, length * 2)];
  const active = focused ? Math.min(chars.length, length - 1) : -1;

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (composing.current) { e.stopPropagation(); return; }   // Escape and Enter belong to the IME now, not to the dialog around the field
    onKeyDown?.(e);
    if (e.defaultPrevented || !onEnter) return;
    const elapsed = composedAt.current < 0 ? -1 : performance.now() - composedAt.current;
    if (isSubmitEnter({ key: e.key, keyCode: e.keyCode, isComposing: e.nativeEvent.isComposing }, composing.current, elapsed)) onEnter();
  };
  // The cursor belongs at the end: the tiles are filled from the left and only the last one is deleted. A selection (select all) stays, to replace everything at once.
  const handleSelect = (e: SyntheticEvent<HTMLInputElement>) => {
    if (composing.current) return;
    const input = e.currentTarget;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    if (start === end && end !== input.value.length) input.setSelectionRange(input.value.length, input.value.length);
    setSelection([start, end]);
  };

  return (
    <div className={`${styles.row} ${className ?? ''}`}>
      <div className={styles.slots} aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <span key={i} className={[styles.tile, i < chars.length ? '' : styles.empty, invalid ? styles.invalid : '', i === active ? styles.active : '', focused && i >= selection[0] && i < selection[1] ? styles.selected : ''].filter(Boolean).join(' ')}>
            <span className={styles.face}>{chars[i] ?? ''}</span>
          </span>
        ))}
      </div>
      <input
        ref={ref}
        className={styles.input}
        type="text"
        inputMode="numeric"
        pattern={`[0-9]{${length}}`}
        enterKeyHint="go"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-label={label}
        aria-invalid={invalid || undefined}
        {...rest}
        value={text}
        onPaste={e => {
          // A single-line input silently strips line breaks, joining two
          // unrelated pieces of text. Preserve a visible invalid separator.
          const pasted = e.clipboardData.getData('text/plain');
          if (!/[\r\n]/.test(pasted)) return;
          e.preventDefault();
          if (rest.readOnly || composing.current) return;
          const input = e.currentTarget;
          const before = text.slice(0, input.selectionStart ?? text.length);
          const after = text.slice(input.selectionEnd ?? text.length);
          onChange(before + pasted.replace(/[\r\n]+/g, ' ') + after);
        }}
        onDrop={e => e.preventDefault()}
        onChange={e => { setSelection([0, 0]); if (composing.current) setDraft(e.target.value); else onChange(e.target.value); }}
        onCompositionStart={e => { composing.current = true; setDraft(e.currentTarget.value); onComposing?.(true); }}
        onCompositionEnd={e => { composing.current = false; composedAt.current = performance.now(); setDraft(null); onChange(e.currentTarget.value); onComposing?.(false); }}
        onKeyDown={handleKeyDown}
        onFocus={e => { setFocused(true); onFocus?.(e); }}
        onBlur={e => { setFocused(false); setSelection([0, 0]); onBlur?.(e); }}
        onSelect={handleSelect}
      />
    </div>
  );
});

export default TeahouseCodeInput;
