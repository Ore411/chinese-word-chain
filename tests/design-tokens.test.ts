import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** Reads the hex colours from the design tokens, so the test can never drift from the real values. */
const css = readFileSync('src/design/tokens.css', 'utf-8');
const colour = (name: string): string => {
  const m = css.match(new RegExp(`--tea-${name}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(m, `token --tea-${name} is missing or not a 6-digit hex colour`);
  return m[1];
};

const channel = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [text colour, background colour, minimum ratio, what it is used for]
const TEXT_PAIRS: [string, string, number, string][] = [
  ['ivory', 'wood-900', 4.5, 'body text on wood'],
  ['ivory-bright', 'wood-800', 4.5, 'titles on wood'],
  ['muted', 'wood-900', 4.5, 'secondary text on wood'],
  ['gold-400', 'wood-900', 4.5, 'links and accents on wood'],
  ['gold-300', 'wood-700', 4.5, 'numbers on wood'],
  ['cinnabar-300', 'wood-900', 4.5, 'error text on wood'],
  ['ink', 'parchment-top', 4.5, 'text on parchment and inputs'],
  ['ink-soft', 'parchment-bottom', 4.5, 'secondary text on parchment'],
  ['ivory-bright', 'jade-500', 4.5, 'primary button label'],
  ['ivory-bright', 'cinnabar-700', 4.5, 'danger button label'],
  ['ink', 'gold-500', 4.5, 'reward button label'],
  ['ivory', 'jade-800', 4.5, 'text on the Mahjong mat'],
  ['ink-faint', 'parchment-bottom', 4.5, 'placeholders in inputs'],
  ['ivory-bright', 'jade-600', 4.5, 'selected jade labels'],
  ['gold-400', 'wood-800', 4.5, 'gold crown and accents on wooden nameplates'],
  ['gold-800', 'parchment-bottom', 4.5, 'score captions and the Chinese heading on the vocabulary page'],
  ['jade-700', 'parchment-bottom', 4.5, '"Saved" mark on the vocabulary page'],
  ['gold-300', 'wood-950', 4.5, 'the big final score on wood'],
  ['medal-silver', 'wood-950', 4.5, 'second place number'],
  ['medal-bronze', 'wood-950', 4.5, 'third place number'],
  ['ink', 'gold-400', 4.5, 'first place number on its gold disc'],
  ['cinnabar-300', 'wood-800', 4.5, '"out" tag on an eliminated player'],
  ['ivory', 'jade-700', 4.5, 'name and score on your own seat at the game table'],
  ['gold-300', 'jade-800', 4.5, 'pinyin on the mat'],
  ['muted', 'jade-800', 4.5, '"Continue from" on the mat'],
  ['cinnabar-300', 'cinnabar-900', 4.5, 'error message on its cinnabar plate'],
  ['gold-300', 'jade-900', 4.5, 'points on the success message'],
  ['sound-initial', 'parchment-bottom', 4.5, 'the initial of a syllable in the Academy'],
  ['sound-final', 'parchment-bottom', 4.5, 'the final of a syllable in the Academy'],
  ['sound-tone', 'parchment-bottom', 4.5, 'the tone of a syllable in the Academy'],
  ['ink-soft', 'parchment-top', 4.5, 'the second line of a choice'],
  ['muted', 'wood-800', 4.5, 'previous word and the waiting field at the game table'],
];
for (const [fg, bg, min, use] of TEXT_PAIRS) {
  test(`contrast ${fg} on ${bg} is at least ${min}:1 (${use})`, () => {
    const ratio = contrast(colour(fg), colour(bg));
    assert.ok(ratio >= min, `${fg} on ${bg} is only ${ratio.toFixed(2)}:1`);
  });
}

test('the gold border is visible against the wood (3:1 for graphical objects)', () => {
  assert.ok(contrast(colour('gold-600'), colour('wood-900')) >= 3);
});

test('the touch target token meets the 44 px guideline and the primary button is larger', () => {
  const px = (n: string) => Number(css.match(new RegExp(`--tea-${n}:\\s*(\\d+)px`))?.[1]);
  assert.ok(px('touch-min') >= 44);
  assert.ok(px('icon-button') >= 44);
  assert.ok(px('button-h') >= px('touch-min'));
  assert.ok(px('button-h-sm') >= px('touch-min'));
});

test('every component CSS module uses design tokens for colours it shares (no stray bright primaries)', () => {
  const files = ['TeahouseButton', 'TeahousePanel', 'TeahouseInput', 'TeahouseDialog', 'TeahouseNotification', 'TeahousePlayerRow', 'TeahouseStat', 'TeahouseProgress', 'TeahouseEmptyState', 'TeahouseControls', 'TeahouseScreen', 'TeahouseSeats', 'TeahouseCodeInput', 'TeahouseChoices', 'TeahouseSlider', 'TeahouseTileRow'];
  for (const f of files) {
    const name = f.charAt(0).toLowerCase() + f.slice(1);
    const text = readFileSync(`src/components/teahouse/${name}.module.css`, 'utf-8');
    assert.ok(/var\(--tea-/.test(text), `${name}.module.css does not use any --tea-* token`);
    assert.ok(!/#(?:ff0000|0000ff|00ff00|ffff00|ff00ff|00ffff|dc2626|2563eb|f59e0b)\b/i.test(text), `${name}.module.css contains a bright primary colour`);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(text), `${name}.module.css contains a hard-coded hex colour: use a --tea-* token`);
  }
});
