'use client';

import Image from 'next/image';
import { useRef, type KeyboardEvent } from 'react';
import type { ChainMode } from '@/lib/gameRules';
import { playTileClick } from '@/lib/sound';
import menu from '@/app/menu.module.css';
import styles from './modeTiles.module.css';

const OPTIONS: { value: ChainMode; label: string; src: string; description: string }[] = [
  { value: 'learner', label: 'Learner', src: '/art/tile-crane.webp', description: 'Sound matches count too: a word can also start with a similar-sounding syllable.' },
  { value: 'advanced', label: 'Advanced', src: '/art/tile-phoenix.webp', description: 'Exact character only: each word must start with the last character of the previous word.' },
];

export function chainModeDescription(mode: ChainMode): string {
  return OPTIONS.find(o => o.value === mode)!.description;
}

/**
 * The shared Learner / Advanced selector: a white crane and a red phoenix tile.
 * Each tile and its label are one radio button. Read-only (for guests) when onChange is missing.
 */
export default function ModeTiles({ value, onChange, tileHeight }: { value: ChainMode; onChange?: (mode: ChainMode) => void; tileHeight?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const readOnly = !onChange;

  function select(index: number) {
    if (readOnly) return;
    const next = OPTIONS[index].value;
    if (next !== value) { playTileClick(); onChange(next); }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (readOnly) return;
    const current = OPTIONS.findIndex(o => o.value === value);
    const move = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0;
    if (!move) return;
    event.preventDefault();
    const next = (current + move + OPTIONS.length) % OPTIONS.length;
    select(next);
    refs.current[next]?.focus();
  }

  return (
    <div className={styles.group} role="radiogroup" aria-label="Chain mode" onKeyDown={onKeyDown} style={tileHeight ? ({ '--tile-h': tileHeight } as React.CSSProperties) : undefined}>
      {OPTIONS.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={el => { refs.current[index] = el; }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-disabled={readOnly || undefined}
            tabIndex={readOnly ? -1 : checked ? 0 : -1}
            className={`${styles.option} ${checked ? styles.selected : ''}`}
            onClick={() => select(index)}
          >
            <Image src={option.src} alt="" width={700} height={840} unoptimized className={`${menu.tileImage} ${styles.image}`} />
            <span className={`${menu.plaque} ${styles.label}`}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
