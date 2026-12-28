'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, type CSSProperties, type MouseEventHandler, type Ref } from 'react';
import { TILE_TURN_MS, type TurnPhase } from '@/lib/menuTurn';
import styles from './teahouseTileShelf.module.css';

export { TILE_TURN_MS };

/** What one tile does: it runs an action (`onSelect`) or links to a page (`href`). */
export interface TileShelfItem {
  label: string;
  src: string;
  width: number;
  height: number;
  /** Shown but not usable yet (Quick Match): dimmed, not focusable as an action, reads "Soon" */
  soon?: boolean;
  onSelect?: () => void;
  href?: string;
  onLink?: MouseEventHandler<HTMLAnchorElement>;
}

/** One tile: the picture and its jade label are one control (a button, a link, or a dimmed "Soon" button). */
function TileControl({ tile }: { tile: TileShelfItem }) {
  const body = (
    <>
      <span className={styles.art}>
        <Image src={tile.src} alt="" width={tile.width} height={tile.height} priority unoptimized decoding="sync" className={styles.image} />
      </span>
      <span className={styles.plate}>
        <span className={styles.plateText}>{tile.label}</span>
      </span>
      {tile.soon && <span className={styles.soon}>Soon</span>}
    </>
  );
  const cls = [styles.control, tile.soon ? styles.disabled : ''].filter(Boolean).join(' ');
  return tile.soon
    ? <button type="button" className={cls} aria-disabled="true">{body}</button>
    : tile.href !== undefined
      ? <Link href={tile.href} className={cls} onClick={tile.onLink}>{body}</Link>
      : <button type="button" className={cls} onClick={tile.onSelect}>{body}</button>;
}

/**
 * One fixed place. The turning piece inside it has the front face and, while a menu change runs, the back face with the new tile.
 * The two faces (0 and 1) keep their places in the page: after a turn the piece rests where it stopped, and the face that arrived is the front. Its picture is never
 * taken out or replaced while the player looks at it (a new picture may need a frame or more before it is painted, UI-26); only the face that looks away gets a new tile.
 * The back is turned away (rotated 180° and hidden when it faces away), so its writing is never mirrored; while a turn runs
 * everything is inert: no focus, no click, no screen reader on either face.
 */
function TileSlot({ front, back, index, phase, side, dir }: { front: TileShelfItem; back?: TileShelfItem; index: number; phase: TurnPhase; side: 0 | 1; dir: 1 | -1 }) {
  return (
    <div className={styles.slot} data-slot={index}>
      <div className={styles.turn} data-phase={phase} style={{ '--rest': `${side * 180}deg`, '--dir': dir, '--turn-ms': `${TILE_TURN_MS}ms` } as CSSProperties}>
        {([0, 1] as const).map(face => {
          const isFront = face === side;
          const tile = isFront ? front : back;
          return tile && <div key={face} className={styles.face} data-face={face} data-side={isFront ? 'front' : 'back'} aria-hidden={isFront ? undefined : true}><TileControl tile={tile} /></div>;
        })}
      </div>
    </div>
  );
}

type Three = [TileShelfItem, TileShelfItem, TileShelfItem];

/**
 * Three ivory Mahjong tiles side by side on one rosewood shelf with jade and gold. Each tile and its jade label are one
 * control. The places, the gaps and the visible height never change when the tiles change, and the row never wraps:
 * on a narrow phone the label may take two lines instead.
 *
 * `back`, `phase` and `side` (the face that is the front) come from `useMenuTurn`: when a menu change runs, all three tiles turn together around their own upright axis,
 * `dir` 1 forward and -1 backward. Keyboard focus stays on the same place across the turn.
 */
export default function TeahouseTileShelf({ label, tiles, back, phase = 'idle', side = 0, dir = 1, bare = false, slotsRef, className }: {
  label: string; tiles: Three; back?: Three | null; phase?: TurnPhase; side?: 0 | 1; dir?: 1 | -1;
  /** The tiles stand free on the table: no board, no rail, no rivets and no room for them; bigger tiles with more air between them (the main menu, UI-21) */
  bare?: boolean; slotsRef?: Ref<HTMLDivElement>; className?: string;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const focusSlot = useRef<number | null>(null);
  const before = useRef<TurnPhase>('idle');
  const turning = phase !== 'idle';

  // Remember which place had the focus; after the turn put it on the same place of the new menu (the old control is gone)
  useEffect(() => {
    if (before.current !== 'idle' && phase === 'idle' && focusSlot.current !== null) {
      const active = document.activeElement;
      if (!active || active === document.body) root.current?.querySelector<HTMLElement>(`[data-slot="${focusSlot.current}"] a, [data-slot="${focusSlot.current}"] button`)?.focus({ preventScroll: true });
    }
    before.current = phase;
  }, [phase]);

  return (
    <div className={[styles.measure, className ?? ''].filter(Boolean).join(' ')}>
      <div
        ref={root}
        className={bare ? `${styles.shelf} ${styles.bare}` : styles.shelf}
        role="group"
        aria-label={label}
        aria-busy={turning || undefined}
        onFocusCapture={e => { const slot = (e.target as HTMLElement).closest('[data-slot]'); focusSlot.current = slot ? Number(slot.getAttribute('data-slot')) : null; }}
        onBlurCapture={e => { const next = e.relatedTarget as Node | null; if (next && !root.current?.contains(next)) focusSlot.current = null; }}
      >
        {!bare && <div className={styles.rail} aria-hidden="true"><span className={styles.inlay} /></div>}
        <div ref={slotsRef} className={styles.slots} inert={turning || undefined}>
          {tiles.map((tile, index) => <TileSlot key={index} front={tile} back={back ? back[index] : undefined} index={index} phase={phase} side={side} dir={dir} />)}
        </div>
      </div>
    </div>
  );
}
