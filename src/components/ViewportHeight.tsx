'use client';

import { useEffect, useState } from 'react';
import { computeViewportLayout, isSpacious, stableOrientation, type Orientation } from '@/lib/viewport';

/**
 * Mobile Safari can keep a stale layout height after the phone is rotated, until
 * the keyboard opens and closes. This measures the height again after every
 * change and publishes it as --app-height.
 *
 * While the on-screen keyboard is open it also shrinks the app to the space above
 * the keyboard (--app-height, --app-top) and sets data-typing on <html>.
 *
 * iPhones can pan the visible area without telling the page (no scroll event), and
 * the screen is then left above it. So while a field has the focus, and shortly after,
 * the values are also compared once per frame (two numbers; nothing is written unless
 * they changed).
 *
 * Add ?debug to a page address to see the measured values on the device.
 */
export default function ViewportHeight() {
  const [debug, setDebug] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    const showDebug = new URLSearchParams(window.location.search).has('debug');
    let timers: number[] = [];

    // A mouse or trackpad that hovers and nothing that touches: a desktop window, which counts as roomy however low it is
    const desktopPointer = window.matchMedia('(hover: hover) and (pointer: fine) and (not (any-pointer: coarse))');

    // Height without the keyboard, remembered per orientation
    const fullHeight: Record<string, number> = {};
    // The shape of the screen while no field had the focus: the keyboard must not turn an upright phone into a sideways one
    let idleShape: { width: number; orientation: Orientation } | null = null;

    const measure = () => {
      const view = window.visualViewport;
      const focused = document.activeElement instanceof HTMLInputElement;
      const orientation = stableOrientation({ focused, innerWidth: window.innerWidth, innerHeight: window.innerHeight, idle: idleShape });
      if (!focused) {
        idleShape = { width: window.innerWidth, orientation };
        fullHeight[orientation] = window.innerHeight;
      }
      const full = fullHeight[orientation] ?? window.innerHeight;
      const layout = computeViewportLayout({
        focused, innerHeight: window.innerHeight, fullHeight: full,
        view: view ? { height: view.height, offsetTop: view.offsetTop, scale: view.scale } : null,
      });

      root.toggleAttribute('data-typing', layout.typing);
      root.setAttribute('data-orientation', orientation);
      root.toggleAttribute('data-spacious', isSpacious({ idleHeight: full, desktopPointer: desktopPointer.matches }));
      root.style.setProperty('--app-height', `${layout.height}px`);
      root.style.setProperty('--app-top', `${layout.top}px`);
      // Reset a stale scroll offset only on pages that do not scroll (the game
      // screens). Never on a long page: Safari resizes while the user scrolls.
      const pageScrolls = root.scrollHeight > window.innerHeight + 2;
      if (!focused && !pageScrolls) window.scrollTo(0, 0);
      if (showDebug) {
        setDebug(
          `vh ${window.innerHeight}/${Math.round(view?.height ?? 0)} · offTop ${Math.round(view?.offsetTop ?? 0)}` +
          ` · pageTop ${Math.round(view?.pageTop ?? 0)} · scr ${Math.round(window.scrollY)}` +
          ` · top ${Math.round(layout.top)} h ${Math.round(layout.height)} · ${layout.typing ? 'typing' : 'idle'}`,
        );
      }
    };

    // The page is not told about every pan, so while a field has the focus (and for a
    // moment after the keyboard has gone) look at the visible area once per frame.
    let frame = 0;
    let watchUntil = 0;
    let seen = '';
    const watch = () => {
      frame = 0;
      const view = window.visualViewport;
      const focused = document.activeElement instanceof HTMLInputElement;
      if (focused) watchUntil = performance.now() + 1500;
      if (view) {
        const now = `${view.height}|${view.offsetTop}|${window.scrollY}|${focused}`;
        if (now !== seen) { seen = now; measure(); }
      }
      if (performance.now() < watchUntil) frame = requestAnimationFrame(watch);
    };
    const startWatching = () => {
      watchUntil = performance.now() + 1500;
      if (!frame) frame = requestAnimationFrame(watch);
    };

    // Safari reports the new size late, so measure several times
    const remeasure = () => {
      startWatching();
      timers.forEach(clearTimeout);
      timers = [0, 100, 300, 700, 1200].map(ms => window.setTimeout(measure, ms));
    };

    measure();   // the orientation is known before the first paint of the game
    remeasure();
    window.addEventListener('resize', remeasure);
    window.addEventListener('orientationchange', remeasure);
    window.visualViewport?.addEventListener('resize', remeasure);
    window.visualViewport?.addEventListener('scroll', measure);
    window.addEventListener('scroll', measure);
    document.addEventListener('focusin', remeasure);
    document.addEventListener('focusout', remeasure);
    return () => {
      timers.forEach(clearTimeout);
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('orientationchange', remeasure);
      window.visualViewport?.removeEventListener('resize', remeasure);
      window.visualViewport?.removeEventListener('scroll', measure);
      window.removeEventListener('scroll', measure);
      document.removeEventListener('focusin', remeasure);
      document.removeEventListener('focusout', remeasure);
      root.removeAttribute('data-typing');
      root.removeAttribute('data-orientation');
      root.removeAttribute('data-spacious');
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
