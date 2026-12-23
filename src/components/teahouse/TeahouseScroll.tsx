'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import styles from './teahouseScroll.module.css';

export interface TeahouseScrollProps {
  /** What is read on the scroll. Only this moves when the reader scrolls; the rollers, borders and mountains stay still. */
  children: ReactNode;
  /** Fixed content above the reading area, inside the parchment frame. */
  header?: ReactNode;
  /** Accessible name of the reading area, for example "Saved words" */
  label: string;
  /** The scrollable reading area (to scroll it to the top, restore a position …) */
  viewportRef?: Ref<HTMLDivElement>;
  /** Unroll from the upper roller when the scroll first appears (default true; never with reduced motion) */
  unroll?: boolean;
  /** The content is at least as tall as the paper (a column that can centre or space itself, like a flashcard). Lists leave it off. */
  stretch?: boolean;
  className?: string;
}

interface Thumb { visible: boolean; top: number; height: number }

/**
 * A Chinese hanging scroll for reading. The picture is a nine-slice: both rollers, the gold borders and the
 * mountains keep their proportions at every size, only the paper between them grows. The content scrolls
 * natively inside the paper (touch, wheel and keyboard all work); a small jade thumb on a gold track shows
 * where the reader is, and only appears when there is more to read.
 */
export default function TeahouseScroll({ children, header, label, viewportRef, unroll = true, stretch = false, className }: TeahouseScrollProps) {
  const viewport = useRef<HTMLDivElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const [thumb, setThumb] = useState<Thumb>({ visible: false, top: 0, height: 0 });

  useImperativeHandle(viewportRef, () => viewport.current as HTMLDivElement, []);

  const measure = useCallback(() => {
    const el = viewport.current;
    const bar = track.current;
    if (!el || !bar) return;
    const overflow = el.scrollHeight - el.clientHeight;
    if (overflow <= 1) { setThumb(t => (t.visible ? { visible: false, top: 0, height: 0 } : t)); return; }
    const room = bar.clientHeight;
    const height = Math.max(36, Math.round(room * el.clientHeight / el.scrollHeight));
    const top = Math.round((room - height) * (el.scrollTop / overflow));
    setThumb(t => (t.visible && t.top === top && t.height === height ? t : { visible: true, top, height }));
  }, []);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  // Dragging the thumb or clicking the track (mouse users); touch and keyboard use the native scrolling
  const dragFrom = useRef<{ y: number; scrollTop: number } | null>(null);
  const onThumbDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = viewport.current;
    if (!el) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragFrom.current = { y: e.clientY, scrollTop: el.scrollTop };
    e.stopPropagation();
  };
  const onThumbMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = viewport.current;
    const bar = track.current;
    if (!dragFrom.current || !el || !bar) return;
    const room = bar.clientHeight - thumb.height;
    if (room <= 0) return;
    el.scrollTop = dragFrom.current.scrollTop + (e.clientY - dragFrom.current.y) * ((el.scrollHeight - el.clientHeight) / room);
  };
  const onTrackDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = viewport.current;
    const bar = track.current;
    if (!el || !bar || e.target !== e.currentTarget) return;
    const rect = bar.getBoundingClientRect();
    const ratio = (e.clientY - rect.top - thumb.height / 2) / Math.max(1, rect.height - thumb.height);
    el.scrollTop = Math.min(1, Math.max(0, ratio)) * (el.scrollHeight - el.clientHeight);
  };

  return (
    <div className={[styles.scroll, unroll ? styles.unroll : '', stretch ? styles.stretch : '', className ?? ''].filter(Boolean).join(' ')}>
      <div className={styles.frame}>
        {header && <div className={styles.header}>{header}</div>}
        <div className={styles.reading}>
          <div ref={viewport} className={styles.viewport} role="region" aria-label={label} tabIndex={0} onScroll={measure}>
            <div className={styles.content}>{children}</div>
          </div>
          <div ref={track} className={styles.track} data-visible={thumb.visible} aria-hidden="true" onPointerDown={onTrackDown}>
            <div className={styles.thumb} style={{ top: thumb.top, height: thumb.height }} onPointerDown={onThumbDown} onPointerMove={onThumbMove} onPointerUp={() => { dragFrom.current = null; }} onPointerCancel={() => { dragFrom.current = null; }} />
          </div>
        </div>
      </div>
      <span className={styles.roller} aria-hidden="true" />
    </div>
  );
}
