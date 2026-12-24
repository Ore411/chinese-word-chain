'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
import { popupPoints, popupLabel, sparkCount, sparkLayout, POPUP_TOTAL_MS } from '@/lib/scorePopup';
import type { GameMode, ChainEntry } from '@/hooks/useGameState';
import type { ChainEntry as OnlineEntry } from '@/hooks/useMultiplayerGame';
import styles from './scorePopup.module.css';

type Props =
  | { mode: GameMode; chain: ChainEntry[]; myIndex?: never }
  | { mode: 'online'; chain: OnlineEntry[]; myIndex: number | null };

/**
 * Where the number appears: on the score panel (seats), or, while the keyboard is open and the panel is hidden, on the
 * strip above the input (the message line). Never on the tiles of the new word or on the input itself. If neither is on
 * screen (the results page) it floats in the upper third.
 */
function place(popup: HTMLElement) {
  const shell = popup.offsetParent as HTMLElement | null;
  if (!shell) return;
  const box = shell.getBoundingClientRect();
  const visible = (name: string) => {
    const el = document.querySelector<HTMLElement>(`[data-score-anchor="${name}"]`);
    const r = el?.getBoundingClientRect();
    return r && r.width > 0 && r.height > 0 ? r : null;
  };
  const panel = visible('panel');
  const entry = panel ? null : visible('entry');
  const rect = panel ?? entry;
  const x = rect ? rect.left + rect.width / 2 - box.left : box.width / 2;
  const y = panel ? panel.top + Math.min(panel.height, 72) / 2 - box.top
    : entry ? entry.top + 8 - box.top
    : box.height * 0.3;
  popup.style.setProperty('--score-x', `${Math.round(x)}px`);
  popup.style.setProperty('--score-y', `${Math.round(y)}px`);
}

/** The number and its sparks, without any positioning or timing. ScorePopup uses it in the game, the design-system preview shows it. */
export function ScorePopupView({ points, ref }: { points: number; ref?: Ref<HTMLSpanElement> }) {
  const sparks = sparkLayout(sparkCount(points));
  return (
    <span ref={ref} className={styles.popup} aria-hidden="true" data-score-popup>
      <span className={styles.number}>{popupLabel(points)}</span>
      {sparks.map((s, i) => (
        <span key={i} className={styles.spark} style={{ '--dx': `${s.dx}em`, '--dy': `${s.dy}em`, '--size': `${s.size}em`, '--delay': `${s.delay}ms` } as CSSProperties} />
      ))}
    </span>
  );
}

// Mounted alongside the board so a winning move can still pop over the results.
export default function ScorePopup({ mode, chain, myIndex }: Props) {
  const [last, setLast] = useState<{ length: number; points: number | null }>({ length: chain.length, points: null });
  if (chain.length !== last.length) {
    const points = popupPoints(last.length, chain, mode, myIndex);
    setLast({ length: chain.length, points });
  }

  // The popup leaves on a timer of its own. The sparks are children with animations of their own: nothing they finish
  // (animationend bubbles up from them) may take the number away early. A new hit restarts the timer; a repeated
  // render without a new word (clock tick, state update) does not.
  useEffect(() => {
    if (last.points === null) return;
    const timer = setTimeout(() => setLast(l => (l.length === last.length ? { ...l, points: null } : l)), POPUP_TOTAL_MS);
    return () => clearTimeout(timer);
  }, [last.length, last.points]);

  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { if (ref.current) place(ref.current); }, [last.length, last.points]);

  if (last.points === null) return null;
  return <ScorePopupView key={last.length} ref={ref} points={last.points} />;
}
