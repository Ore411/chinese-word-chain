'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';
import TeahouseIcon from './icons';
import styles from './teahouseSearchField.module.css';

export interface TeahouseSearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  /** Called by the clear button. The field keeps its focus afterwards. */
  onClear: () => void;
  /** Accessible name; the placeholder is only a hint */
  label: string;
  /** Called while a Chinese or Pinyin keyboard is composing, with true at the start and false at the end */
  onComposing?: (composing: boolean) => void;
}

/**
 * A compact ivory search field with a magnifying glass and, once there is text, a clear button.
 * Safe for Chinese input: the text is never changed while composing, and `onComposing` tells the page
 * when a candidate is still being chosen. Enter does nothing here.
 */
const TeahouseSearchField = forwardRef<HTMLInputElement, TeahouseSearchFieldProps>(function TeahouseSearchField(
  { value, onChange, onClear, label, onComposing, className, ...rest }, ref,
) {
  return (
    <div className={[styles.field, className ?? ''].filter(Boolean).join(' ')}>
      <span className={styles.icon}><TeahouseIcon name="search" size={20} /></span>
      <input
        ref={ref}
        type="search"
        role="searchbox"
        aria-label={label}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        className={styles.input}
        value={value}
        onChange={e => onChange(e.target.value)}
        onCompositionStart={() => onComposing?.(true)}
        onCompositionEnd={() => onComposing?.(false)}
        {...rest}
      />
      {value !== '' && (
        <button type="button" className={styles.clear} aria-label="Clear search" onClick={onClear}>
          <TeahouseIcon name="close" size={16} />
        </button>
      )}
    </div>
  );
});

export default TeahouseSearchField;
