'use client';

import { useEffect, useState } from 'react';

/**
 * Mobile Safari can keep a stale layout height after the phone is rotated, until
 * the keyboard opens and closes. This measures the height again after every
 * change and publishes it as --app-height.
 *
 * While the on-screen keyboard is open it also shrinks the app to the space above
 * the keyboard (--app-height, --app-top) and sets data-typing on <html>.
 *
 * Add ?debug to a page address to see the measured values on the device.
 */
export default function ViewportHeight() {
  const [debug, setDebug] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    const showDebug = new URLSearchParams(window.location.search).has('debug');
    let timers: number[] = [];

    // Height without the keyboard, remembered per orientation
    const fullHeight: Record<string, number> = {};

    const measure = () => {
      const view = window.visualViewport;
      const focused = document.activeElement instanceof HTMLInputElement;
      const orientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
      if (!focused) fullHeight[orientation] = window.innerHeight;
      const full = fullHeight[orientation] ?? window.innerHeight;
      const typing = focused && !!view && view.height < full - 100;

      root.toggleAttribute('data-typing', typing);
      root.style.setProperty('--app-height', `${typing ? view.height : window.innerHeight}px`);
      root.style.setProperty('--app-top', `${typing ? view.offsetTop : 0}px`);
      // Reset a stale scroll offset only on pages that do not scroll (the game
      // screens). Never on a long page: Safari resizes while the user scrolls.
      const pageScrolls = root.scrollHeight > window.innerHeight + 2;
      if (!focused && !pageScrolls) window.scrollTo(0, 0);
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
    window.visualViewport?.addEventListener('scroll', measure);
    document.addEventListener('focusin', remeasure);
    document.addEventListener('focusout', remeasure);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('orientationchange', remeasure);
      window.visualViewport?.removeEventListener('resize', remeasure);
      window.visualViewport?.removeEventListener('scroll', measure);
      document.removeEventListener('focusin', remeasure);
      document.removeEventListener('focusout', remeasure);
      root.removeAttribute('data-typing');
      root.style.removeProperty('--app-height');
      root.style.removeProperty('--app-top');
    };
  }, []);

  if (!debug) return null;
  return (
    <div className="fixed top-[var(--app-top,0px)] left-1/2 -translate-x-1/2 z-50 whitespace-nowrap rounded bg-black/80 px-2 py-1 font-mono text-[10px] text-white pointer-events-none">
      {debug}
    </div>
  );
}
