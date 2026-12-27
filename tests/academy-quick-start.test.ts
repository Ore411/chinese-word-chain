import * as nodeModule from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// The four parts of Quick Start, rendered without a browser (CSS modules become the class names themselves)
type Load = (url: string, context: unknown) => unknown;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { load: (url: string, context: unknown, next: Load) => unknown }) => void };
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', shortCircuit: true, source: 'export default new Proxy({}, { get: (_, k) => typeof k === "string" && k !== "then" ? k : undefined });' };
    return next(url, context);
  },
});

test('build, find, stuck, enter: each part shows its lesson', async () => {
  const { PARTS } = await import('../src/components/academy/QuickStart');
  const [build, find, stuck, enter] = PARTS.map(Part => renderToStaticMarkup(h(Part)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  assert.match(build, /last character .*first character .*Which word can follow 中国/);
  assert.match(find, /飞 机 fēi j ī airplane .*Same character.*Which new word starts with 机\?.*机会 jī huì opportunity/);
  assert.match(stuck, /do not know the word.*Two moves never work.*same word again.*Only the last character/);
  assert.match(enter, /guojia .*国家 \(guó jiā, country\).*Press Play.*Online:/);
  for (const html of [build, find, stuck, enter]) assert.doesNotMatch(html, /undefined|NaN|\[object/);
});
