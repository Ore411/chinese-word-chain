'use client';

import { useEffect, useState } from 'react';

/**
 * Counts a number up from 0 to `target` in about `ms` milliseconds (ease-out). Never blocks anything: the
 * final value is what screen readers get (see the components that use it), and with reduced motion, or for 0,
 * the target is returned at once.
 */
export function useCountUp(target: number, ms = 900): number {
  const instant = target === 0 || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (instant) return;
    let frame = 0;
    const start = performance.now();
    const step = Number.isInteger(target) ? 1 : 0.5;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3)) / step) * step);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms, instant]);

  return instant ? target : value;
}
