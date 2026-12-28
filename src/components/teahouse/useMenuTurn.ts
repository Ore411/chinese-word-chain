'use client';

import { useEffect, useLayoutEffect, useReducer, useRef, type RefObject } from 'react';
import { picturesReady } from '@/lib/pictures';
import { TILE_TURN_MS, initialTurnState, turnReducer, type TurnMenu, type TurnState } from '@/lib/menuTurn';

const prefersReducedMotion = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Drives the turn of the three menu tiles and the sign (see src/lib/menuTurn.ts). Pass the menu that should be on screen (or null when
 * the page shows something else); get back what to draw: the front menu, the back menu while turning, and the menu of the sign.
 * `turnRef` goes on the element that holds the three places: the pictures of the back faces are found in it, and it is used to force one layout between "mounted at rest" and "turning".
 */
export function useMenuTurn<M extends TurnMenu>(target: M | null, turnRef: RefObject<HTMLElement | null>): TurnState<M> & { turning: boolean } {
  const [state, dispatch] = useReducer(turnReducer<M>, undefined, initialTurnState<M>);
  const key = target?.key ?? null;
  const depth = target?.depth ?? 0;

  // Every request, also when only the handlers of the tiles changed: the newest target is always the one that wins
  useEffect(() => {
    dispatch({ type: 'target', target, reduced: prefersReducedMotion() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, depth]);

  // prep → run: the back is in the page at rest. The turn starts when the very pictures it will show are loaded and decoded, one forced layout later. A picture that failed does not count; a network that hangs is given up after some seconds.
  useLayoutEffect(() => {
    if (state.phase !== 'prep') return;
    let current = true;
    void picturesReady([...(turnRef.current?.querySelectorAll<HTMLImageElement>('[data-side="back"] img') ?? [])]).then(() => {
      if (!current) return;   // another menu was asked for, or the page is gone
      void turnRef.current?.getBoundingClientRect();
      dispatch({ type: 'run' });
    });
    return () => { current = false; };
  }, [state.phase, state.incoming, turnRef]);

  // run: the sign changes halfway, the turn ends after the full time (timers, not transition events: those do not fire in a hidden tab)
  const timers = useRef<number[]>([]);
  useEffect(() => {
    if (state.phase !== 'run') return;
    timers.current = [window.setTimeout(() => dispatch({ type: 'mid' }), TILE_TURN_MS / 2), window.setTimeout(() => dispatch({ type: 'end' }), TILE_TURN_MS + 30)];
    return () => { timers.current.forEach(window.clearTimeout); timers.current = []; };
  }, [state.phase, state.incoming]);

  return { ...state, turning: state.phase !== 'idle' };
}
