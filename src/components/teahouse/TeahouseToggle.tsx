import type { ReactNode } from 'react';
import styles from './teahouseControls.module.css';

export interface TeahouseToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The setting's name, shown on the left. The whole row is the touch target. */
  children: ReactNode;
  disabled?: boolean;
  /** Also write "On" or "Off" next to the switch, so the state does not depend on its colour */
  showState?: boolean;
  className?: string;
}

/** An on/off switch for settings (music, sound effects). A gold knob on carved wood; jade when on. */
export default function TeahouseToggle({ checked, onChange, children, disabled, showState = false, className }: TeahouseToggleProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} className={[styles.toggle, className ?? ''].filter(Boolean).join(' ')} onClick={() => onChange(!checked)}>
      <span>{children}</span>
      {showState ? (
        <span className={styles.stateGroup} aria-hidden="true">
          <span className={styles.stateText}>{checked ? 'On' : 'Off'}</span>
          <span className={styles.switch} />
        </span>
      ) : <span className={styles.switch} aria-hidden="true" />}
    </button>
  );
}
