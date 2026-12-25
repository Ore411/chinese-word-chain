/**
 * Where the game screen must sit while the on-screen keyboard is open.
 *
 * iPhones keep the page at full height when the keyboard opens and instead pan the
 * *visual* viewport (the part you can see) down over it, to bring the focused field
 * into view. The game screen is `position: fixed`, so it has to follow that pan:
 * its top edge goes to visualViewport.offsetTop and its height becomes the visible
 * height. This function only does the arithmetic, so it can be tested without a phone.
 */

export interface ViewportInput {
  /** A text field has the focus */
  focused: boolean;
  /** window.innerHeight now */
  innerHeight: number;
  /** innerHeight remembered while no field was focused (no keyboard) in this orientation */
  fullHeight: number;
  /** window.visualViewport height and offsetTop, or null where the API does not exist */
  view: { height: number; offsetTop: number; scale?: number } | null;
}

export interface ViewportLayout {
  /** The keyboard is open: hide the header, shrink the controls (data-typing) */
  typing: boolean;
  /** Pixels from the top of the page to the top of the game screen */
  top: number;
  /** Height of the game screen in pixels */
  height: number;
}

/** A keyboard is at least this much smaller than the full height; browser bars are not */
export const KEYBOARD_MIN_HEIGHT = 100;

export function computeViewportLayout({ focused, innerHeight, fullHeight, view }: ViewportInput): ViewportLayout {
  // While the keyboard slides up, iOS pans the view a moment before the visible height
  // has shrunk. That pan is already proof of a keyboard: follow it from the first frame
  // (otherwise the screen is left above the visible area) and switch to the compact
  // layout at once, so the green table is the first thing seen and not the header.
  // A pinch-zoomed page pans too, but that is not the keyboard: leave it alone.
  const panned = focused && !!view && view.offsetTop > 1 && (view.scale ?? 1) < 1.01;
  const typing = focused && !!view && (view.height < fullHeight - KEYBOARD_MIN_HEIGHT || panned);
  if (view && typing) return { typing: true, top: Math.max(0, view.offsetTop), height: view.height };
  return { typing: false, top: 0, height: innerHeight };
}

export type Orientation = 'portrait' | 'landscape';

export interface OrientationInput {
  /** A text field has the focus (a keyboard may be open) */
  focused: boolean;
  innerWidth: number;
  innerHeight: number;
  /** The shape of the screen the last time no field had the focus (no keyboard): its width and its orientation, or null before that */
  idle: { width: number; orientation: Orientation } | null;
}

/**
 * Upright or sideways, as the player holds the device, not as the keyboard leaves the window: a phone upright (375 × 667) with the keyboard open has
 * 375 × 340 left, which is wider than high but still upright. While a field has the focus and the width has not changed, the orientation from before is
 * kept; a changed width (a rotation, a resized window) is a new shape and is read again. The table's layout uses it (`data-orientation` on <html>).
 */
export function stableOrientation({ focused, innerWidth, innerHeight, idle }: OrientationInput): Orientation {
  if (focused && idle && Math.abs(idle.width - innerWidth) < 2) return idle.orientation;
  return innerWidth > innerHeight ? 'landscape' : 'portrait';
}

/** A sideways phone has about 430 px of height or less; every tablet and desktop window that is used for a game has more */
export const SPACIOUS_MIN_HEIGHT = 500;

/**
 * Whether the screen is roomy enough for the tablet and desktop arrangement of the table (UI-16): the height of the window without a keyboard is at least
 * 500 px, or a mouse or trackpad that hovers is the only pointer (a desktop window, however low). A phone, held either way, is not: it keeps its compact layout.
 * `idleHeight` is the height while no field had the focus, so the keyboard never turns a tablet into a phone.
 */
export function isSpacious({ idleHeight, desktopPointer }: { idleHeight: number; desktopPointer: boolean }): boolean {
  return desktopPointer || idleHeight >= SPACIOUS_MIN_HEIGHT;
}
