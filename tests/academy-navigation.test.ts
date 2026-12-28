import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageOf, pageStarts, type Page } from '../src/lib/academy/slides';
import { CHAPTERS, nextChapter } from '../src/lib/academy/chapters';

test('chapters are unique, ordered and finish at the lab', () => {
  const ids = CHAPTERS.map(c => c.id);
  assert.deepEqual(ids, ['quick-start','characters','matching','words','scoring','match','practice','phonetics']);
  for (const [i, id] of ids.entries()) assert.equal(nextChapter(id)?.id, ids[i + 1]);
  assert.equal(nextChapter('menu'), null);
});

test('whole rows stay together when slides split, even for uneven pairs of tiles', () => {
  const boxes = [{top:0,bottom:64},{top:0,bottom:95},{top:103,bottom:160},{top:103,bottom:199},{top:208,bottom:263}];
  assert.deepEqual(pageStarts(boxes, 263), [0]);
  assert.deepEqual(pageStarts(boxes, 199), [0,2]);
  assert.deepEqual(pageStarts(boxes, 198), [0,2]);
  assert.deepEqual(pageStarts(boxes, 110), [0,2,4]);
  assert.deepEqual(pageStarts(boxes, 30), [0,2,4]); // large-text fallback
});

test('after resizing or rotating a page, restore the same part, including split slides', () => {
  for (const room of [40, 110, 194, 330, 500, 750]) {
    const pages: Page[] = [];
    for (let slide = 0; slide < 6; slide++) {
      const blocks = Array.from({length:slide + 1}, (_,i) => ({top:i*98,bottom:i*98+90}));
      const starts = pageStarts(blocks,room);
      starts.forEach((from,i)=>pages.push({slide,from,to:starts[i+1]??blocks.length}));
    }
    for (let slide = 0; slide < 6; slide++) {
      for (let part = 0; part <= slide; part++) {
        const page = pages[pageOf(pages,slide,part)];
        assert.equal(page.slide,slide);
        assert.ok(page.from <= part && part < page.to);
      }
    }
  }
});
