'use client';

import { useEffect, useState } from 'react';

/**
 * Mobile Safari can keep a stale layout height after the phone is rotated, until
 * the keyboard opens and closes. This measures the height again after every
 * change and publishes it as --app-height.
 *
 * Add ?debug to a page address to see the measured values on the device.
 */
export default function ViewportHeight() {
  const [debug, setDebug] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    const showDebug = new URLSearchParams(window.location.search).has('debug');
    let timers: number[] = [];

    const measure = () => {
      // innerHeight, unlike visualViewport.height, does not shrink for the keyboard
      root.style.setProperty('--app-height', `${window.innerHeight}px`);
      // Leave the scroll position alone while typing, so the field stays in view
      if (!(document.activeElement instanceof HTMLInputElement)) window.scrollTo(0, 0);
      if (showDebug) {
        setDebug(
          `inner ${window.innerWidth}x${window.innerHeight} · visual ${Math.round(window.visualViewport?.height ?? 0)}` +
          ` · screen ${window.screen.width}x${window.screen.height} · scroll ${Math.round(window.scrollY)}`,
        );
      }
    };

    // Safari reports the new size late, so measure several times
    const remeasure = () => {
      timers.forEach(clearTimeout);
      timers = [0, 100, 300, 700, 1200].map(ms => window.setTimeout(measure, ms));
    };

    remeasure();
    window.addEventListener('resize', remeasure);
    window.addEventListener('orientationchange', remeasure);
    window.visualViewport?.addEventListener('resize', remeasure);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('orientationchange', remeasure);
      window.visualViewport?.removeEventListener('resize', remeasure);
      root.style.removeProperty('--app-height');
    };
  }, []);

  if (!debug) return null;
  return (
    <div className="fixed bottom-1 left-1/2 -translate-x-1/2 z-50 whitespace-nowrap rounded bg-black/80 px-2 py-1 font-mono text-[10px] text-white pointer-events-none">
      {debug}
    </div>
  );
}
