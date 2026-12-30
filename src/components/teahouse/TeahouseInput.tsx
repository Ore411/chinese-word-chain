'use client';

import { forwardRef, useId, type InputHTMLAttributes, type KeyboardEvent } from 'react';
import styles from './teahouseInput.module.css';

export interface TeahouseInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  /** Error text; also turns the field cinnabar and marks it invalid for screen readers */
  error?: string;
  /** text = normal field; code = spaced characters for codes */
  variant?: 'text' | 'code';
  /** Called on Enter, but never while an IME is composing (so picking a Chinese candidate does not submit) */
  onEnter?: () => void;
}

/**
 * Warm ivory text field with a gold focus ring. Safe for Chinese input: composition is never
 * interrupted, the value is not transformed while composing, and Enter used to confirm a candidate
 * is ignored by `onEnter`. Autocorrect, autocapitalise and spellcheck are off by default.
 */
const TeahouseInput = forwardRef<HTMLInputElement, TeahouseInputProps>(function TeahouseInput(
  { label, hint, error, variant = 'text', onEnter, onKeyDown, className, id, ...rest }, ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.key !== 'Enter' || !onEnter) return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;   // still choosing a character
    onEnter();
  };

  return (
    <div className={styles.field}>
      {label && <label htmlFor={inputId} className={styles.label}>{label}</label>}
      <input
        ref={ref}
        id={inputId}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize={variant === 'code' ? 'characters' : 'none'}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className={[styles.input, variant === 'code' ? styles.code : '', error ? styles.invalid : '', className ?? ''].filter(Boolean).join(' ')}
        onKeyDown={handleKeyDown}
        {...rest}
      />
      {(error || hint) && <p id={messageId} className={`${styles.message} ${error ? styles.error : styles.hint}`} role={error ? 'alert' : undefined}>{error ?? hint}</p>}
    </div>
  );
});

export default TeahouseInput;
