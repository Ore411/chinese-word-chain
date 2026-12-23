import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

// Teahouse Kai: LXGW WenKai (SIL OFL 1.1), subset to the simplified vocabulary characters, self-hosted in chunks.
const url = (p: string) => new URL(`../${p}`, import.meta.url);
const read = (p: string) => readFileSync(url(p), 'utf8');

const hanzi = [...read('scripts/fonts/hanzi.txt').trim()].map(c => c.codePointAt(0)!);
const coverage = JSON.parse(read('public/fonts/teahouse-kai/coverage.json')) as Record<'regular' | 'medium', Record<string, number[]>>;
const css = read('src/design/fonts.css');
const CHUNKS = ['core', '1', '2', '3', '4'];

test('every chunk file exists and is a WOFF2 font', () => {
  for (const weight of ['regular', 'medium']) for (const chunk of CHUNKS) {
    const file = url(`public/fonts/teahouse-kai/teahouse-kai-${weight}-${chunk}.woff2`);
    assert.ok(existsSync(file), `${weight} ${chunk} is missing`);
    assert.equal(readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2');
  }
});

test('together the chunks of each weight cover exactly the 6273 vocabulary characters, with no overlap and nothing invented', () => {
  assert.equal(hanzi.length, 6273);
  for (const weight of ['regular', 'medium'] as const) {
    const all = CHUNKS.flatMap(c => coverage[weight][c]);
    assert.equal(all.length, new Set(all).size, `${weight}: a character is in two chunks`);
    assert.deepEqual([...all].sort((a, b) => a - b), [...hanzi].sort((a, b) => a - b), `${weight}: coverage differs from hanzi.txt`);
  }
});

test('hanzi.txt holds every character of every dictionary word, so no vocabulary character is missing from the font', () => {
  const dictionary = JSON.parse(readFileSync(url('public/dictionary.json'), 'utf8')) as { simplified: string }[];
  const used = new Set<number>();
  for (const e of dictionary) for (const c of e.simplified) used.add(c.codePointAt(0)!);
  const covered = new Set(hanzi);
  const missing = [...used].filter(c => !covered.has(c));
  assert.deepEqual(missing, [], `characters without a glyph: ${missing.map(c => String.fromCodePoint(c)).join('')}`);
});

function parseRange(text: string): number[] {
  return text.split(',').map(s => s.trim()).flatMap(part => {
    const [a, b] = part.replace('U+', '').split('-').map(h => parseInt(h, 16));
    return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

test('fonts.css declares 400 and 500 only, font-display: swap, and each unicode-range matches its chunk', () => {
  const faces = css.split('@font-face').slice(1);
  assert.equal(faces.length, 10);
  for (const face of faces) {
    assert.match(face, /font-family: 'Teahouse Kai'/);
    assert.match(face, /font-display: swap/);
    const weight = Number(face.match(/font-weight: (\d+)/)![1]);
    assert.ok(weight === 400 || weight === 500, `weight ${weight}`);
    const file = face.match(/teahouse-kai-(regular|medium)-(core|\d)\.woff2/)!;
    assert.equal(weight, file[1] === 'regular' ? 400 : 500);
    const range = parseRange(face.match(/unicode-range: ([^;]+);/)![1]);
    assert.deepEqual(range.sort((a, b) => a - b), [...coverage[file[1] as 'regular' | 'medium'][file[2]]].sort((a, b) => a - b));
  }
});

test('licence and provenance are kept next to the fonts', () => {
  assert.match(read('public/fonts/teahouse-kai/OFL.txt').toUpperCase(), /SIL OPEN FONT LICENSE/);
  const sources = read('public/fonts/teahouse-kai/sources.txt');
  assert.match(sources, /github\.com\/lxgw\/LxgwWenKai\/releases/);
  assert.match(sources, /sha256:[0-9a-f]{64}/);
  assert.ok(existsSync(url('scripts/fonts/prepare-fonts.py')) && existsSync(url('scripts/fonts/split-font-chunks.py')));
});

test('the font is only used for the large vocabulary Hanzi and always has the serif fallback', () => {
  const tokens = read('src/design/tokens.css');
  assert.match(tokens, /--tea-font-hanzi:\s*'Teahouse Kai',\s*var\(--tea-font-serif\)/);
  const users = ['src/components/teahouse/teahouseVocabularyRow.module.css', 'src/components/vocabulary/vocabularyScreen.module.css', 'src/components/study/studyScreen.module.css', 'src/components/results/keepWordsDialog.module.css'];
  for (const file of users) assert.match(read(file), /var\(--tea-font-hanzi\)/);
  const review = read('src/components/teahouse/teahouseWordReview.module.css');
  assert.match(review, /\.scrollReview \.hanzi \{[^}]*var\(--tea-font-hanzi\)/);
  assert.equal((review.match(/var\(--tea-font-hanzi\)/g) ?? []).length, 1);
  // nothing else names the font or uses the token
  for (const file of ['src/components/teahouse/teahouseButton.module.css', 'src/components/teahouse/teahousePlayerRow.module.css', 'src/components/teahouse/teahouseDialog.module.css', 'src/components/teahouse/teahousePanel.module.css', 'src/app/globals.css']) {
    assert.doesNotMatch(read(file), /Teahouse Kai|--tea-font-hanzi/, file);
  }
});
