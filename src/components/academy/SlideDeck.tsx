'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { TeahouseButton, TeahousePanel, TeahouseProgress } from '@/components/teahouse';
import { pageOf, pageStarts, type Page } from '@/lib/academy/slides';
import { stopSpeaking } from '@/lib/academy/speech';
import { playTileClick } from '@/lib/sound';
import styles from './slides.module.css';

export interface Slide {
  id: string;
  title: string;
  /** Each part stays whole. Parts that do not fit together are shown on the next page. */
  parts: readonly ReactNode[];
  /** stack = one below the other; grid = side by side where there is room (lists); top = one below the other, starting at the top, so an answer that appears moves nothing */
  layout?: 'stack' | 'grid' | 'top';
}

export interface SlideDeckProps {
  /** Accessible name of the navigation */
  name: string;
  slides: readonly Slide[];
  /** The slide to open with (its id) */
  start?: string;
  /** Told which slide is shown, so a chapter can be opened again where it was left */
  onPlace?: (id: string) => void;
  /** Back on the first page; without it Back rests there */
  onBack?: () => void;
  onFinish: () => void;
  /** Every time a page is turned */
  onTurn?: () => void;
  finishLabel?: string;
  /** The plain wood of the dialog instead of parchment (the menu) */
  wood?: boolean;
}

const samePages = (a: readonly Page[], b: readonly Page[]) => a.length === b.length && a.every((p, i) => p.slide === b[i].slide && p.from === b[i].from && p.to === b[i].to);
/** Keys and swipes that belong to a control are left to it */
const ownsGesture = (target: EventTarget | null) => target instanceof Element && target.closest('input, textarea, select, video, [contenteditable="true"]') !== null;
const MANY = 10;

/**
 * The pages of the Academy: one idea at a time on parchment, with Back, the progress and Next always in the same place below it. All slides stay mounted, so an
 * answer is still there after going back or turning the screen. The deck measures its parts and adds pages until everything fits (lib/academy/slides).
 */
export default function SlideDeck({ name, slides, start, onPlace, onBack, onFinish, onTurn, finishLabel = 'Finish', wood = false }: SlideDeckProps) {
  const stage = useRef<HTMLDivElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [measured, setPages] = useState<readonly Page[]>([]);
  const [place, setPlace] = useState(() => ({ slide: Math.max(slides.findIndex(s => s.id === start), 0), part: 0 }));
  const [scrolls, setScrolls] = useState(false);
  // Before the first measurement (and on the server) every slide is one page
  const pages = measured.length > 0 && measured[measured.length - 1].slide === slides.length - 1 ? measured : slides.map((s, slide) => ({ slide, from: 0, to: s.parts.length }));
  const at = pageOf(pages, place.slide, place.part);
  const page = pages[at];
  const last = at === pages.length - 1;

  const measure = useCallback(() => {
    const frame = stage.current;
    const sheet = book.current;
    if (!frame || !sheet || frame.clientHeight === 0) return;
    // Shows every slide and part at once, only until the numbers are read (nothing is painted in between). They are switched off with data-off, because the
    // base styles hide [hidden] with !important, which no measurement could undo.
    sheet.dataset.measuring = 'true';
    const next: Page[] = [];
    [...sheet.children].forEach((section, slide) => {
      const [heading, body] = section.children;
      const boxes = [...body.children].map(part => { const { top, bottom } = part.getBoundingClientRect(); return { top: Math.round(top), bottom: Math.round(bottom) }; });
      const headingRoom = body.getBoundingClientRect().top - heading.getBoundingClientRect().top;
      const starts = pageStarts(boxes, frame.clientHeight - headingRoom + 1);
      starts.forEach((from, i) => next.push({ slide, from, to: starts[i + 1] ?? boxes.length }));
    });
    delete sheet.dataset.measuring;
    setPages(old => (samePages(old, next) ? old : next));
  }, []);

  // Before the first paint and with every page the reader turns; the observer (also before the paint) does it when the screen is turned, a font arrives or an answer makes the page longer.
  // It must never depend on its own result (`measured`, `at`): a layout that answers differently each time would then measure in an endless circle.
  useLayoutEffect(measure, [measure, place, slides.length]);
  // Only a yes or no, read from the finished page
  useLayoutEffect(() => {
    const frame = stage.current;
    if (frame) setScrolls(frame.scrollHeight > frame.clientHeight + 1);
  }, [at, measured]);
  useEffect(() => {
    const watch = new ResizeObserver(measure);
    if (stage.current) watch.observe(stage.current);
    if (book.current) watch.observe(book.current);
    void document.fonts?.ready.then(measure);
    return () => watch.disconnect();
  }, [measure]);

  const shown = slides[page.slide].id;
  useEffect(() => { onPlace?.(shown); }, [shown, onPlace]);
  useEffect(() => stopSpeaking, []);

  const go = (to: number) => {
    playTileClick();
    stopSpeaking();
    onTurn?.();
    setPlace({ slide: pages[to].slide, part: pages[to].from });
    if (stage.current) stage.current.scrollTop = 0;
  };
  const back = () => { if (at > 0) go(at - 1); else onBack?.(); };
  const next = () => { if (last) onFinish(); else go(at + 1); };

  const turn = useRef({ back, forth: next });
  useEffect(() => { turn.current = { back, forth: () => { if (!last) next(); } }; });   // an arrow or a swipe turns pages, it never finishes a chapter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || ownsGesture(e.target)) return;
      const dialog = stage.current?.closest('[role="dialog"]');
      if (e.target !== document.body && dialog && !dialog.contains(e.target as Node)) return;
      e.preventDefault();
      if (e.key === 'ArrowLeft') turn.current.back(); else turn.current.forth();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const onTouchStart = (e: TouchEvent) => {
    const zoomed = (window.visualViewport?.scale ?? 1) > 1.05;   // a zoomed page is moved with the same gesture
    swipe.current = e.touches.length === 1 && !zoomed && !ownsGesture(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from || e.touches.length > 0) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) / 2) return;
    if (dx > 0) { if (at > 0) turn.current.back(); } else turn.current.forth();
  };

  const count = `${at + 1} of ${pages.length}`;
  const content = (
    <div ref={stage} className={styles.stage} data-deck={shown} tabIndex={scrolls ? 0 : undefined} role={scrolls ? 'region' : undefined} aria-label={scrolls ? slides[page.slide].title : undefined} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div ref={book} className={styles.book}>
        {slides.map((s, i) => (
          <section key={s.id} className={styles.slide} data-layout={s.layout ?? 'stack'} data-off={i !== page.slide || undefined} aria-label={s.title}>
            <h3 className={styles.heading}>{s.title}</h3>
            <div className={styles.parts}>
              {s.parts.map((part, k) => <div key={k} className={styles.part} data-off={(i === page.slide && (k < page.from || k >= page.to)) || undefined}>{part}</div>)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
  return (
    <>
      {wood ? <div className={`${styles.sheet} ${styles.wood}`}>{content}</div> : <TeahousePanel variant="parchment" padding="none" className={styles.sheet}>{content}</TeahousePanel>}
      <nav className={styles.nav} aria-label={name}>
        <TeahouseButton size="sm" variant="secondary" aria-disabled={at === 0 && !onBack} onClick={back}>Back</TeahouseButton>
        <div className={styles.progress}>
          {pages.length <= MANY
            ? <span className={styles.dots} aria-hidden="true">{pages.map((p, i) => <span key={i} data-on={i <= at || undefined} />)}</span>
            : <span className={styles.bar} aria-hidden="true"><TeahouseProgress value={(at + 1) / pages.length} label={count} /></span>}
          <span className={styles.count} aria-live="polite"><span className={styles.sr}>{slides[page.slide].title}, </span>{count}</span>
        </div>
        <TeahouseButton size="sm" onClick={next}>{last ? finishLabel : 'Next'}</TeahouseButton>
      </nav>
    </>
  );
}

/** Two halves of one part: side by side on a low, wide screen (a phone on its side), one below the other everywhere else */
export function Split({ children }: { children: [ReactNode, ReactNode] }) {
  return <div className={styles.split}><div>{children[0]}</div><div>{children[1]}</div></div>;
}
