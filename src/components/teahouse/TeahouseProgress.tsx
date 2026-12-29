'use client';

import { useLayoutEffect, useRef } from 'react';
import styles from './teahouseProgress.module.css';

export interface TeahouseProgressProps {
  /** 0 to 1. Leave it out for an endless loading bar. */
  value?: number;
  /** Timer displays the three stages of the time bonus: +2 (half of the turn), +1 (a third), +0 (a sixth). */
  tone?: 'gold' | 'jade' | 'timer';
  /** Only a running game timer interpolates between whole-second updates. */
  durationSeconds?: number;
  /** Turns the bar cinnabar, for the last seconds of a timer */
  low?: boolean;
  /** Spoken description, for example "Time left" or "Loading dictionary" */
  label: string;
  className?: string;
}

/** A themed inlay progress bar for loading and for game timers. */
export default function TeahouseProgress({ value, tone = 'gold', low = false, label, className, durationSeconds }: TeahouseProgressProps) {
  const indeterminate = value === undefined;
  const clamped = indeterminate ? 0 : Math.min(1, Math.max(0, value));
  const stages = useRef<HTMLDivElement>(null);
  const sweep = useRef<Animation | null>(null);
  const duration = tone === 'timer' && !indeterminate && durationSeconds ? durationSeconds * 1000 : 0;

  // One linear sweep per turn. Keep the static clip as a fallback, and leave the
  // clock and scoring to the game. Both timer positions run even when hidden.
  useLayoutEffect(() => {
    if (!stages.current?.animate || duration <= 0) return;
    const animation = stages.current.animate(
      [{ clipPath: 'inset(0 0 0 0%)' }, { clipPath: 'inset(0 0 0 100%)' }],
      { duration, easing: 'linear', fill: 'both' },
    );
    sweep.current = animation;
    return () => {
      animation.cancel();
      sweep.current = null;
    };
  }, [duration]);

  useLayoutEffect(() => {
    const animation = sweep.current;
    if (!animation) return;
    const elapsed = (1 - clamped) * duration;
    // Resync on resets, skipped ticks and reconnects, ignoring normal clock jitter.
    if (elapsed === 0 || Math.abs(Number(animation.currentTime) - elapsed) > 120) {
      animation.currentTime = elapsed;
      if (elapsed < duration && animation.playState === 'finished') animation.play();
    }
  }, [clamped, duration]);

  return (
    <div
      className={[styles.track, tone === 'jade' ? styles.jade : '', low ? styles.low : '', indeterminate ? styles.indeterminate : '', className ?? ''].filter(Boolean).join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : Math.round(clamped * 100)}
    >
      {tone === 'timer' && !indeterminate ? (
        <div ref={stages} className={styles.stages} style={{ clipPath: `inset(0 0 0 ${(1 - clamped) * 100}%)` }}>
          <span /><span /><span />
        </div>
      ) : (
        <div className={styles.fill} style={indeterminate ? undefined : { width: `${clamped * 100}%` }} />
      )}
    </div>
  );
}
