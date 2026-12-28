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
  const { default: QuickStart } = await import('../src/components/academy/QuickStart');
  const markup = renderToStaticMarkup(h(QuickStart));
  const page = markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(page, /last character .*first character .*Which word can follow 中国/);
  assert.match(page, /飞 机 fēi j ī airplane .*Same Character.*Which new word starts with 机\?.*机场 jī chǎng airport/);
  assert.match(page, /do not know the word.*Two moves never work.*same word again.*Only the last character/);
  assert.match(page, /guojia .*Find.*国家 \(guó jiā, country\).*Play.*Online:.*Chinese keyboard/);
  assert.match(page, /Typing ü|How to type ü/);
  assert.match(page, /lvyou.*lvse.*nver/);
  assert.match(markup, /data-deck="idea"/);
  assert.doesNotMatch(page, /undefined|NaN|\[object/);
});
