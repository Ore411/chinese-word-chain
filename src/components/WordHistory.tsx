'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { formatDefinition } from '@/lib/definition';
import { toToneMarks } from '@/lib/pinyin';
import type { HistoryItem } from '@/lib/wordHistory';
import { playedBand } from './vocabulary/band';
import MahjongMat from '@/components/MahjongMat';
import styles from './wordHistory.module.css';

const START_LABEL = { start: 'Chain start', 'new-chain': 'New chain' } as const;

/**
 * "Word history": a jade mat with every earlier word, newest first, without the word on the table: the characters, the pinyin, the translation, and who played
 * it for how many points (a chain start shows a tag instead). The list scrolls inside the mat. In the three-column layout and on a wide portrait screen the mat is
 * always open; on a phone, and when the screen is too narrow for three columns, a bar opens and closes it (aria-expanded). `className` places it on the table.
 * `finish` (Solo only: Stop & Review Vocabulary) is an optional control fixed at the bottom of the panel, after the list or the empty text.
 */
export default function WordHistory({ items, className, finish }: { items: HistoryItem[]; className?: string; finish?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const root = useRef<HTMLElement>(null);
  // Opened on a phone the list may lie below the fold of the table: bring it into view (nothing else moves)
  useEffect(() => {
    if (open) root.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [open]);
  return (
    <section ref={root} className={`${styles.root} ${className ?? ''}`} data-open={open} aria-label="Word history">
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(v => !v)}>
        <span className={styles.toggleTitle}>Word history</span>
        <span className={styles.count} aria-label={`${items.length} earlier ${items.length === 1 ? 'word' : 'words'}`}>{items.length}</span>
        <span className={styles.chevron} aria-hidden="true" />
      </button>
      <MahjongMat className={styles.mat}>
        <div className={styles.panel} id={bodyId}>
          <h2 className={styles.title}>Word history</h2>
          {items.length === 0 ? (
            <p className={styles.empty}>No earlier words yet. The words of this game appear here, newest first.</p>
          ) : (
            <ol className={styles.list} aria-label="Earlier words, newest first" tabIndex={0}>
              {items.map(item => (
                <li key={item.key} className={styles.row} data-start={item.start ?? undefined}>
                  <span className={styles.hanzi} lang="zh-CN">{item.hanzi}</span>
                  <span className={styles.text}>
                    <span className={styles.pinyin} lang="zh-Latn-pinyin">{toToneMarks(item.pinyin)}</span>
                    <span className={styles.meaning}>{formatDefinition(item.english, 2)}</span>
                  </span>
                  <span className={styles.meta}>
                    {playedBand(item.hanzi) && <span>{playedBand(item.hanzi)}</span>}
                    {item.start
                      ? <span className={styles.tag}>{START_LABEL[item.start]}</span>
                      : <><span className={styles.by}>{item.by}</span><span className={styles.score}>+{item.score}</span></>}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {finish && <div className={styles.finish}>{finish}</div>}
        </div>
      </MahjongMat>
    </section>
  );
}
