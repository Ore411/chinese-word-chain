// The turn of the three menu tiles (UI-05 step 2), as a small state machine without React, so it can be tested.
//
// Menus with three tiles each (the main menu, Play Online and Training) share one shelf. Going from one to the other turns all three tiles
// by 180° at the same time: forward when going deeper, backward when going back. Halfway through, the sign swaps its two lines.
// Whatever is requested while a turn is running is remembered and shown right after it; the last request always wins.

/** How long one turn takes. */
export const TILE_TURN_MS = 480;

export interface TurnMenu {
  /** Which menu: 'main', 'online' */
  key: string;
  /** How deep it is: the main menu 0, Play Online and Training 1. A higher number than the one on screen turns forward, a lower one backward; the same depth (two menus next to each other) turns forward. */
  depth: number;
}

export type TurnPhase = 'idle' | 'prep' | 'run';

export interface TurnState<M extends TurnMenu> {
  /** The menu on the front of the tiles (what is on screen, or the menu that is turning away) */
  shown: M | null;
  /** The menu the sign shows: it changes at the midpoint of the turn */
  sign: M | null;
  /** The menu on the back of the tiles while a turn runs */
  incoming: M | null;
  /** idle: no turn · prep: the back is mounted at rest and its pictures are being decoded · run: the turn is on its way */
  phase: TurnPhase;
  /** Which of the two faces of a tile looks at the player. It changes with every turn: the face that arrived stays, with its pictures, and the other one takes the next menu (UI-26) */
  side: 0 | 1;
  /** 1 forward (+180°), -1 backward (-180°) */
  dir: 1 | -1;
  /** The newest request, still to be shown when it differs from `shown` */
  wanted: M | null;
  /** Reduced motion: switch at once */
  reduced: boolean;
}

export type TurnEvent<M extends TurnMenu> =
  | { type: 'target'; target: M | null; reduced: boolean }
  | { type: 'run' }
  | { type: 'mid' }
  | { type: 'end' };

export const initialTurnState = <M extends TurnMenu>(): TurnState<M> => ({ shown: null, sign: null, incoming: null, phase: 'idle', side: 0, dir: 1, wanted: null, reduced: false });

const otherSide = (side: 0 | 1): 0 | 1 => (side === 0 ? 1 : 0);

function begin<M extends TurnMenu>(state: TurnState<M>, target: M): TurnState<M> {
  const shown = state.shown!;
  if (state.reduced) return { ...state, shown: target, sign: target, incoming: null, phase: 'idle', side: otherSide(state.side), wanted: target };
  return { ...state, incoming: target, phase: 'prep', dir: target.depth >= shown.depth ? 1 : -1, wanted: target };
}

export function turnReducer<M extends TurnMenu>(state: TurnState<M>, event: TurnEvent<M>): TurnState<M> {
  switch (event.type) {
    case 'target': {
      const { target, reduced } = event;
      // No three-tile menu any more (Training, a setup page): everything is cleared
      if (!target) return { ...initialTurnState<M>(), reduced };
      // First appearance: no turn, just show it
      if (!state.shown) return { ...state, shown: target, sign: target, incoming: null, phase: 'idle', wanted: target, reduced };
      const next = { ...state, wanted: target, reduced };
      if (state.phase === 'run') return next;                        // a turn is running: the request waits for its end
      // Nothing moves yet (prep: the pictures of the back are being decoded): the newest request simply takes the place of the one before
      if (target.key === state.shown.key) return { ...next, incoming: null, phase: 'idle' };
      if (target.key === state.incoming?.key) return next;
      return begin(next, target);
    }
    case 'run':
      return state.phase === 'prep' ? { ...state, phase: 'run' } : state;
    case 'mid':
      return state.phase === 'run' && state.incoming ? { ...state, sign: state.incoming } : state;
    case 'end': {
      if (state.phase === 'idle' || !state.incoming) return state;
      const arrived = { ...state, shown: state.incoming, sign: state.incoming, incoming: null, phase: 'idle' as const, side: otherSide(state.side) };
      // Something else was asked for while turning: go on to it
      if (arrived.wanted && arrived.wanted.key !== arrived.shown!.key) return begin(arrived, arrived.wanted);
      return arrived;
    }
  }
}
