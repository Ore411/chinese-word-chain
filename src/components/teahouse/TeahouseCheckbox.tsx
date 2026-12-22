import type { InputHTMLAttributes, ReactNode } from 'react';
import TeahouseIcon from './icons';
import styles from './teahouseControls.module.css';

export interface TeahouseCheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'children'> {
  /** The text next to the box. The whole row is the touch target. */
  children: ReactNode;
}

/** A carved wooden box with a gold tick. It is a real checkbox: keyboard, forms and screen readers work as usual. */
export default function TeahouseCheckbox({ children, className, ...rest }: TeahouseCheckboxProps) {
  return (
    <label className={[styles.check, className ?? ''].filter(Boolean).join(' ')}>
      <input type="checkbox" className={styles.native} {...rest} />
      <span className={styles.box} aria-hidden="true"><TeahouseIcon name="check" size={18} /></span>
      <span className={styles.text}>{children}</span>
    </label>
  );
}
