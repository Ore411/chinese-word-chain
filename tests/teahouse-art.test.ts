import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

// The Teahouse artwork (public/art/teahouse): every picture the tokens point to exists, has the agreed size,
// and the pictures that must have rounded, see-through corners really do.
const require = createRequire(import.meta.url);
const css = readFileSync(new URL('../src/design/tokens.css', import.meta.url), 'utf8');

const ASSETS: Record<string, { width: number; height: number; alpha: boolean }> = {
  'rosewood': { width: 1024, height: 1024, alpha: false },
  'jade': { width: 700, height: 150, alpha: true },
  'jade-pressed': { width: 700, height: 150, alpha: true },
  'jade-disabled': { width: 700, height: 150, alpha: true },
  'nameplate': { width: 1200, height: 160, alpha: true },
  'nameplate-jade': { width: 1200, height: 160, alpha: true },
  'nameplate-gold': { width: 1200, height: 160, alpha: true },
  'host-crown': { width: 128, height: 128, alpha: true },
  'vocabulary-scroll': { width: 1122, height: 1402, alpha: true },
  'parchment': { width: 1024, height: 1024, alpha: false },   // the seamless paper of the scroll
  'turtle-scroll': { width: 700, height: 1007, alpha: true },   // the My Vocabulary tile; not a token, used as an image
};

test('every art token points to a file that exists', () => {
  const urls = [...css.matchAll(/--tea-art-[a-z-]+:\s*url\('([^']+)'\)/g)].map(m => m[1]);
  assert.equal(urls.length, 9, 'rosewood, three jade states, three nameplates, the parchment and the vocabulary scroll');
  for (const url of urls) assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), `${url} is missing`);
});

test('the host crown file exists', () => {
  assert.ok(existsSync(new URL('../public/art/teahouse/host-crown.webp', import.meta.url)));
});

type SharpFn = typeof import('sharp').default;
let sharp: SharpFn | null = null;
try { sharp = require('sharp'); } catch { /* sharp is optional: the size checks below are skipped without it */ }

for (const [name, want] of Object.entries(ASSETS)) {
  test(`${name}.webp is ${want.width} × ${want.height}${want.alpha ? ' with transparent corners' : ' and opaque'}`, { skip: sharp === null }, async () => {
    const file = new URL(`../public/art/teahouse/${name}.webp`, import.meta.url).pathname;
    const meta = await sharp!(file).metadata();
    assert.equal(meta.width, want.width);
    assert.equal(meta.height, want.height);
    assert.equal(meta.hasAlpha ?? false, want.alpha);
    if (want.alpha) {
      const { data, info } = await sharp!(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const alphaAt = (x: number, y: number) => data[(y * info.width + x) * 4 + 3];
      assert.equal(alphaAt(0, 0), 0, 'top-left corner is see-through');
      assert.equal(alphaAt(info.width - 1, info.height - 1), 0, 'bottom-right corner is see-through');
      assert.ok(alphaAt(info.width >> 1, info.height >> 1) > 240, 'the middle is solid');
    }
  });
}
