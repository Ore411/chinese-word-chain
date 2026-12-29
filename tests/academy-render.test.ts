import * as nodeModule from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement as h, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { CHAPTERS, type AcademyView } from '../src/lib/academy/chapters';
import { ONBOARDING_STEPS } from '../src/lib/academy';

// The rooms of the Academy, rendered to HTML without a browser: they come up without an error and show what they are for.
// CSS modules become objects that return the class name itself.
type Load = (url: string, context: unknown) => unknown;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { load: (url: string, context: unknown, next: Load) => unknown }) => void };   // newer than the installed Node types
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', shortCircuit: true, source: 'export default new Proxy({}, { get: (_, k) => typeof k === "string" && k !== "then" ? k : undefined });' };
    return next(url, context);
  },
});

const load = async <P extends object>(file: string) => (await import(`../src/components/academy/${file}`)).default as ComponentType<P>;
const read = (p: string) => readFileSync(p, 'utf8');
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const EXPECT: Record<AcademyView, RegExp> = {
  'menu': /guided match.*Quick Start.*How characters work.*Matching Rules.*Valid Words.*Scoring.*Match Rules.*Practice.*Phonetics Lab.*Watch the film.*All rules.*welcome again/,
  'rules': /Only the best matching link counts.*Same Character.*Same Pinyin.*Similar Sound.*One-character Word.*How to win.*100 points.*Exact: Similar Sound/,
  'quick-start': /China.*Which word can follow 中国\?.*国家 guó jiā country.*朋友 péng you friend/,
  'characters': /Two lights.*明.*forest.*sound/i,
  'matching': /Beginner Detailed Explanation.*Same Character .*\+4.*Same Pinyin .*\+3 .*Tones don&#x27;t matter\..*Similar Sound .*\+2.*One-character Word .*\+1.*Your turn · 1 of 4/,
  'words': /Would the game accept it\?/,
  'scoring': /Points = link \+ word bonus \+ level bonus \+ time bonus.*Beginner \+0.*Intermediate \+1.*Advanced \+2.*First 15 seconds \(green\).*Next 10 seconds \(gold\).*Last 5 seconds \(red\).*Same Character 4 Word bonus \+ 0 Beginner \+ 0 Time bonus \+ 2 Total 6/,
  'match': /Solo.*Computer.*Pass &amp; Play.*Online/,
  'practice': /Beginner Detailed Explanation.*Question 1 of 7/,
  'phonetics': /Syllable.*Listening.*Tones.*Initials.*Finals.*Game groups.*Special rules/,
};

test('every room of the Academy renders and shows its lesson', async () => {
  const Academy = await load<{ view: AcademyView; onClose: () => void; onOpen: () => void; onReplayWelcome: () => void }>('Academy');
  for (const view of ['menu', 'rules', ...CHAPTERS.map(c => c.id)] as AcademyView[]) {
    const html = renderToStaticMarkup(h(Academy, { view, onOpen: () => {}, onClose: () => {}, onReplayWelcome: () => {} }));
    assert.match(html, /data-deck=/, view);
    assert.match(text(html), /Back .*1 of [0-9]+ Next/, view);
    assert.match(text(html), EXPECT[view], view);
    assert.doesNotMatch(html, /undefined|\[object Object\]|NaN/, view);
  }
});

test('the welcome renders with its first step, Skip and Next', async () => {
  const Onboarding = await load<{ onClose: () => void; onMenu: () => void }>('Onboarding');
  const html = text(renderToStaticMarkup(h(Onboarding, { onClose: () => {}, onMenu: () => {} })));
  assert.ok(html.includes(ONBOARDING_STEPS[0].title));
  assert.match(html, /Skip .*Back .*1 of 6 Next/);
  assert.match(html, /100 points.*lvyou.*lvse.*nver/);
  assert.match(html, /Zhōng g uó China.*→.*g uó jiā country/);
});

test('the guided match opens on the real table: first lesson, three words with pinyin and meaning, a hint, no running clock', async () => {
  const Match = await load('GuidedMatch');
  const router = { push: () => {} } as unknown as AppRouterInstance;
  const html = text(renderToStaticMarkup(h(AppRouterContext.Provider, { value: router }, h(Match))));
  assert.match(html, /Lesson 1 of 6 /);
  assert.match(html, /Same Character\. .*No time limit. Tap a word or type your own/);
  assert.match(read('src/components/academy/GuidedMatch.tsx'), /isRight=\{isRight\}/);   // jade is computed from the goal, not from the tap
  assert.match(html, /Continue from/);
  assert.match(html, /生日 shēng rì birthday/);
  assert.match(html, /Hint Skip lesson/);
  assert.doesNotMatch(html, /Start the clock/);
});

test('a mouth diagram for each of the six places, each with its own tongue', async () => {
  const Mouth = await load<{ place: string; label: string }>('MouthDiagram');
  const drawings = ['lips', 'ridge', 'back', 'palate', 'curled', 'teeth'].map(place => renderToStaticMarkup(h(Mouth, { place, label: place })));
  assert.equal(new Set(drawings).size, 6);
  for (const d of drawings) assert.match(d, /role="img" aria-label="Side view/);
});

test('every class the Academy uses exists in the stylesheet it comes from', () => {
  const classes = (sheet: string) => new Set([...read(`src/components/academy/${sheet}`).matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]));
  for (const f of readdirSync('src/components/academy').filter(x => x.endsWith('.tsx'))) {
    const source = read(`src/components/academy/${f}`);
    const sheet = source.match(/from '\.\/(\w+\.module\.css)'/)?.[1];
    if (!sheet) continue;
    const defined = classes(sheet);
    for (const [, name] of source.matchAll(/styles\.(\w+)/g)) assert.ok(defined.has(name), `${f}: ${name}`);
  }
});
