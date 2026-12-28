// How the Academy turns pages. A slide is one idea made of parts; a part always stays whole. If the parts of a slide do not fit on the screen they are
// dealt out over more pages, so nothing has to be scrolled, shrunk or cut off. The measuring is done in components/academy/SlideDeck.

/** The upper and lower edge of a part, in px */
export interface Box { top: number; bottom: number }

/** One page: the parts `from` to (not including) `to` of a slide */
export interface Page { slide: number; from: number; to: number }

/** Fills every page as far as it goes */
function deal(boxes: readonly Box[], room: number): number[] {
  const starts = [0];
  let start = 0;
  for (let i = 1; i < boxes.length; i++) {
    if (boxes[i].bottom - boxes[start].top <= room) continue;
    let row = i;
    while (row > start && boxes[row - 1].top === boxes[i].top) row--;
    if (row === start) continue;
    starts.push(row);
    start = row;
  }
  return starts;
}

/**
 * The first part of every page: as few pages as possible, and those filled evenly, so no page is left with a single line. Parts that stand side by side
 * (equal `top`) stay together. A part taller than the room gets a page of its own; that page then scrolls, which happens only with strongly enlarged text
 * or in a tiny window.
 */
export function pageStarts(boxes: readonly Box[], room: number): number[] {
  let best = deal(boxes, room);
  if (best.length === 1) return best;
  // the smallest height that still needs no more pages
  const heights = [...new Set(boxes.flatMap((from, i) => boxes.slice(i).map(to => to.bottom - from.top)))].filter(h => h < room).sort((x, y) => y - x);
  for (const height of heights) {
    const next = deal(boxes, height);
    if (next.length > best.length) break;
    best = next;
  }
  return best;
}

/** The page that shows this part of a slide. After the screen was turned the same part is still in view, on whichever page it is now. */
export function pageOf(pages: readonly Page[], slide: number, part: number): number {
  const at = pages.findLastIndex(p => p.slide < slide || (p.slide === slide && p.from <= part));
  return Math.max(at, 0);
}
