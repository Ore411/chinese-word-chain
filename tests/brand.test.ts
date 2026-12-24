import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_NAME, GAME_TAGLINE, GAME_LOGO, GAME_DESCRIPTION } from '../src/lib/brand';

const read = (p: string) => readFileSync(p, 'utf-8');
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else out.push(p); }
  return out;
}

test('the game is called MandoMino, in one place', () => {
  assert.equal(GAME_NAME, 'MandoMino');
  assert.equal(GAME_TAGLINE, 'Chinese Word Chain');
  assert.match(GAME_DESCRIPTION, /MandoMino/);
});

test('every sign and the browser title use the name, and the old name 茶馆接龙 is gone from the code', () => {
  const layout = read('src/app/layout.tsx');
  assert.match(layout, /GAME_NAME/);
  assert.doesNotMatch(layout, /茶馆接龙/);
  for (const f of ['src/app/not-found.tsx', 'src/components/TeahouseTable.tsx', 'src/components/DictionaryLoading.tsx', 'src/components/lobby/Lobby.tsx', 'src/components/lobby/RoomEntry.tsx', 'src/components/lobby/RoomFull.tsx', 'src/components/lobby/RoomConnecting.tsx']) {
    assert.match(read(f), /title=\{GAME_NAME\}/, f);
  }
  const left = walk('src').filter(f => /\.(tsx?|css)$/.test(f) && f !== 'src/lib/brand.ts').filter(f => read(f).includes('茶馆接龙'));
  assert.deepEqual(left, []);
});

test('the logo medallion hangs on the main menu sign, next to the name and the tagline', () => {
  const page = read('src/app/page.tsx');
  assert.match(page, /src=\{GAME_LOGO\}[^>]*className=\{styles\.signEmblem\}/);
  assert.match(page, /<h1 className=\{styles\.signTitle\}>\{GAME_NAME\}<\/h1>/);
  assert.match(page, /<p className=\{styles\.signSub\}>\{GAME_TAGLINE\}<\/p>/);
  assert.ok(page.indexOf('styles.signEmblem') < page.indexOf('styles.signText'), 'the seal is drawn under the text');
  const css = read('src/app/menu.module.css');
  assert.match(css, /\.signEmblem \{[^}]*position: absolute;[^}]*pointer-events: none;/);
  assert.match(css, /\.signText \{[\s\S]*?inset: 52\.5% 5% 14\.5% 29\.5%;/);
  assert.ok(existsSync(`public${GAME_LOGO}`));
});

test('icons and the social card are the MandoMino logo in the sizes the browsers ask for', () => {
  const png = (f: string) => { const b = readFileSync(f); assert.equal(b.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
  assert.deepEqual(png('src/app/icon.png'), { w: 512, h: 512 });
  assert.deepEqual(png('src/app/apple-icon.png'), { w: 180, h: 180 });
  assert.deepEqual(png('src/app/opengraph-image.png'), { w: 1200, h: 630 });
  const ico = readFileSync('src/app/favicon.ico');
  assert.equal(ico.readUInt16LE(2), 1, 'an icon file');
  assert.equal(ico.readUInt16LE(4), 3, 'three sizes');
  assert.deepEqual([0, 1, 2].map(i => ico[6 + i * 16]), [16, 32, 48]);
  const webp = readFileSync(`public${GAME_LOGO}`);
  assert.equal(webp.subarray(0, 4).toString(), 'RIFF');
  assert.equal(webp.subarray(8, 12).toString(), 'WEBP');
});
