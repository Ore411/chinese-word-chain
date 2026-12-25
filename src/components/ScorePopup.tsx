'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
import { chengyuExtent, keepInside, placeRising, popupInfo, popupLabel, sparkCount, sparkLayout, CHENGYU_LABEL_SPARKS, POPUP_TOTAL_MS } from '@/lib/scorePopup';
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
  let x = rect ? rect.left + rect.width / 2 - box.left : box.width / 2;
  let y = panel ? panel.top + Math.min(panel.height, 72) / 2 - box.top
    : entry ? entry.top + 8 - box.top
    : box.height * 0.3;
  // The wider popup with the Chengyu label is kept inside the screen (small displays, the panel near an edge); a normal popup is placed as it always was
  if (popup.dataset.chengyu !== undefined) {
    x = keepInside(x, popup.offsetWidth, box.width);
    // the whole ride has to stay on screen: the drift upward and the pop (smaller and shorter with the keyboard open or on a low screen: see the CSS variables)
    const style = getComputedStyle(popup);
    const fontSize = parseFloat(style.fontSize) || 38;
    const num = (name: string, fallback: number) => { const v = parseFloat(style.getPropertyValue(name)); return Number.isFinite(v) ? v : fallback; };
    const extent = chengyuExtent({
      height: popup.offsetHeight, fontSize, riseEm: num('--rise-em', 0.85), liftEm: num('--lift-em', 0.3), popScale: num('--pop-scale', 1.15),
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    const freeAbove = !panel && entry ? Math.max(0, entry.top - box.top) : null;   // the band above the message line while the keyboard is open
    y = placeRising(y, extent, box.height, freeAbove);
  }
  popup.style.setProperty('--score-x', `${Math.round(x)}px`);
  popup.style.setProperty('--score-y', `${Math.round(y)}px`);
}

/** The number and its sparks, without any positioning or timing. ScorePopup uses it in the game, the design-system preview shows it. */
export function ScorePopupView({ points, chengyuMs = null, ref }: { points: number; chengyuMs?: number | null; ref?: Ref<HTMLSpanElement> }) {
  const sparks = sparkLayout(sparkCount(points));
  const labelSparks = sparkLayout(CHENGYU_LABEL_SPARKS);
  return (
    <span ref={ref} className={chengyuMs === null ? styles.popup : `${styles.popup} ${styles.withChengyu}`} aria-hidden="true" data-score-popup data-chengyu={chengyuMs === null ? undefined : ''}>
      <span className={styles.number}>{popupLabel(points)}</span>
      {sparks.map((s, i) => (
        <span key={i} className={styles.spark} style={{ '--dx': `${s.dx}em`, '--dy': `${s.dy}em`, '--size': `${s.size}em`, '--delay': `${s.delay}ms` } as CSSProperties} />
      ))}
      {/* A verified Chengyu: a smaller golden label beside the number. It pops, with its own sparks, at the last rising pipa tone (chengyuMs, from the sound plan)
          and fades out together with the number, because it is a child of the popup. */}
      {chengyuMs !== null && (
        <span className={styles.chengyu} style={{ '--chengyu-delay': `${chengyuMs}ms` } as CSSProperties}>
          <span className={styles.chengyuText}><span lang="zh-Hans">成语</span> Chengyu</span>
          {labelSparks.map((s, i) => (
            <span key={i} className={`${styles.spark} ${styles.chengyuSpark}`} style={{ '--dx': `${s.dx}em`, '--dy': `${s.dy}em`, '--size': `${s.size}em`, '--delay': `${s.delay}ms` } as CSSProperties} />
          ))}
        </span>
      )}
    </span>
  );
}

// Mounted alongside the board so a winning move can still pop over the results.
export default function ScorePopup({ mode, chain, myIndex }: Props) {
  const [last, setLast] = useState<{ length: number; points: number | null; chengyuMs: number | null }>({ length: chain.length, points: null, chengyuMs: null });
  if (chain.length !== last.length) {
    const info = popupInfo(last.length, chain, mode, myIndex);
    setLast({ length: chain.length, points: info?.points ?? null, chengyuMs: info?.chengyuMs ?? null });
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
  useLayoutEffect(() => { if (ref.current) place(ref.current); }, [last.length, last.points, last.chengyuMs]);

  if (last.points === null) return null;
  return <ScorePopupView key={last.length} ref={ref} points={last.points} chengyuMs={last.chengyuMs} />;
}
