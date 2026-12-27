'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { STEAM_IDLE_MS, steamRuns } from '@/lib/menuSteam';
import styles from './menuTeaCup.module.css';

/** The jade tea cup on the table to the right of the three menus (UI-21): a transparent picture, 600 × 400, the tea at 20 % of its height */
export const TEA_CUP_SRC = '/art/teahouse/jade-cup.webp';

/** Three fine strands of steam; each has its own bend, so the three never look alike */
const STRANDS = [
  { d: 'M12 100 C 3 84, 21 68, 12 50 S 4 20, 13 0', className: 'one' },
  { d: 'M12 100 C 21 82, 4 64, 13 46 S 21 18, 11 0', className: 'two' },
  { d: 'M12 100 C 6 86, 18 70, 11 54 S 19 24, 12 0', className: 'three' },
] as const;

/**
 * A decoration, nothing to use: the cup stands on the table, a little steam rises from the tea. It takes no pointer, no focus and is hidden from screen readers.
 * The cup stays on the table across all three menus (main menu, Play Online, Training), and its steam goes on without a break when one turns into another (UI-24).
 * The steam only moves while `active` (one of the three menus, no dialog open), while the page is visible and while somebody is using it; after that it fades out and stops.
 * It is shown only where there is room beside the tiles (see the CSS); a picture that is not there leaves no gap and no broken image.
 */
export default function MenuTeaCup({ shown = true, active }: { shown?: boolean; active: boolean }) {
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(true);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), STEAM_IDLE_MS);
    };
    const onVisibility = () => setVisible(!document.hidden);
    const events = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel'] as const;
    onVisibility();
    wake();
    events.forEach(name => window.addEventListener(name, wake, { passive: true }));
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      events.forEach(name => window.removeEventListener(name, wake));
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (failed) return null;
  const steaming = steamRuns({ active, pageVisible: visible, idle });
  return (
    <div className={styles.cup} aria-hidden="true" inert data-steam={steaming ? 'on' : 'off'} data-shown={shown} data-tea-cup>
      <span className={styles.shadow} />
      <Image src={TEA_CUP_SRC} alt="" width={600} height={400} unoptimized className={styles.image} onError={() => setFailed(true)} />
      <span className={styles.steam}>
        {STRANDS.map(strand => (
          <svg key={strand.className} className={`${styles.thread} ${styles[strand.className]}`} viewBox="0 0 24 100" preserveAspectRatio="none" focusable="false">
            <path d={strand.d} />
          </svg>
        ))}
      </span>
    </div>
  );
}
