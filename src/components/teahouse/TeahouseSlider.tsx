import { useId } from 'react';
import styles from './teahouseSlider.module.css';

export interface TeahouseSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** The value in words, shown beside the label and spoken by screen readers: “25 seconds” */
  valueText: string;
  className?: string;
}

/** A value on a carved groove with a golden knob. A native range input: touch, mouse and arrow keys work as usual. Works on wood and parchment. */
export default function TeahouseSlider({ label, value, min, max, onChange, valueText, className }: TeahouseSliderProps) {
  const id = useId();
  return (
    <div className={[styles.slider, className ?? ''].filter(Boolean).join(' ')}>
      <span className={styles.line}>
        <label htmlFor={id}>{label}</label>
        <b aria-hidden="true">{valueText}</b>
      </span>
      <input id={id} className={styles.range} type="range" min={min} max={max} step={1} value={value} aria-valuetext={valueText} onChange={e => onChange(Number(e.target.value))} />
    </div>
  );
}
