import { SINGLE_WORDS } from '../src/lib/singleWords';
import * as nodeModule from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { evaluateMove, type ConnectionType, type WordEntry } from '../src/lib/gameRules';
import { LINK_CATEGORIES, linkCategory, linkTitle, playedLinkTitle } from '../src/lib/linkCategory';
import * as A from '../src/lib/academy';

// ACA-09: four kinds of link, named the same everywhere, and examples that are simple and right.
type Load = (url: string, context: unknown) => unknown;
const { registerHooks } = nodeModule as unknown as { registerHooks: (hooks: { load: (url: string, context: unknown, next: Load) => unknown }) => void };
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', shortCircuit: true, source: 'export default new Proxy({}, { get: (_, k) => typeof k === "string" && k !== "then" ? k : undefined });' };
    return next(url, context);
  },
});
const read = (p: string) => readFileSync(p, 'utf8');
const byWord = new Map((JSON.parse(read('public/dictionary.json')) as WordEntry[]).map(e => [e.simplified, e]));
const must = (w: string) => { const e = byWord.get(w); assert.ok(e, `${w} is not in the dictionary`); return e; };
const play = (prev: string, next: string) => evaluateMove(must(prev), must(next), new Set([prev]), 30, 30);
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });

test('exactly four names; the base points decide, whatever the engine calls the link inside', () => {
  assert.deepEqual(LINK_CATEGORIES.map(c => `${c.name} +${c.points}`), ['Same Character +4', 'Same Pinyin +3', 'Similar Sound +2', 'One-character Word +1']);
  assert.equal(LINK_CATEGORIES[1].note, "Tones don't matter.");
  assert.equal(linkTitle('sameCharacter', 4), 'Same Character +4');
  assert.equal(linkTitle('samePronunciation', 3), 'Same Pinyin +3');
  assert.equal(linkTitle('differentTone', 3), 'Same Pinyin +3');
  assert.equal(linkTitle('relatedInitial', 2), 'Similar Sound +2');
  for (const type of ['samePronunciation', 'differentTone', 'relatedInitial'] as ConnectionType[]) {
    assert.equal(linkTitle(type, 1), 'One-character Word +1', type);
    assert.equal(playedLinkTitle(type, 1), 'One-character Word +1', type);   // online and in the review only the type and the word are known
  }
  assert.equal(playedLinkTitle('differentTone', 2), 'Same Pinyin +3');
  for (const none of ['', 'invalid', 'sameFinal', 'toString', null, undefined]) { assert.equal(linkCategory(none, 5), null); assert.equal(playedLinkTitle(none, 2), ''); }
});

test('no screen has names of its own: the old labels are gone and the feedback asks the shared function', () => {
  for (const f of files('src').filter(x => x !== 'src/lib/gameRules.ts')) {
    // comments may still speak about the rule; what is shown may not
    const shown = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    assert.doesNotMatch(shown, /CONNECTION_LABELS|Same (pronunciation|character\b|group|sound(?! clue))|Different tone|Related sound|Sound link|One-character word\b/, f);
  }
  for (const f of ['GameBoard', 'SoloClue', 'academy/GuidedMatch', 'academy/IndependentPlay', 'academy/CharacterLab', 'academy/parts']) assert.match(read(`src/components/${f}.tsx`), /linkTitle\(/, f);
  for (const f of ['src/components/MultiplayerBoard.tsx', 'src/lib/results.ts']) assert.match(read(f), /playedLinkTitle\(/, f);
});

/** The words of the four cards, written out by hand: what a teacher would expect to read under them */
const CARDS: [prev: string, prevPinyin: string, prevMeaning: string, next: string, nextPinyin: string, nextMeaning: string, title: string][] = [
  ['今天', 'jīn tiān', 'today', '天气', 'tiān qì', 'weather', 'Same Character +4'],
  ['今天', 'jīn tiān', 'today', '甜点', 'tián diǎn', 'dessert', 'Same Pinyin +3'],
  ['今天', 'jīn tiān', 'today', '电脑', 'diàn nǎo', 'computer', 'Similar Sound +2'],
  ['今天', 'jīn tiān', 'today', '电', 'diàn', 'electricity', 'One-character Word +1'],
];

test('the four examples: in the dictionary, judged by the engine, read and translated as expected', () => {
  assert.ok(SINGLE_WORDS.has('电'));
  assert.deepEqual(Object.values(A.LINK_EXAMPLES).map(m => [m.prev, m.next]), CARDS.map(c => [c[0], c[3]]));
  for (const [prev, p1, m1, next, p2, m2, title] of CARDS) {
    const move = play(prev, next);
    assert.ok(move.valid);
    assert.equal(linkTitle(move.connectionType, move.baseScore), title);
    assert.equal(move.baseScore, Number(title.at(-1)));
    assert.deepEqual(A.gloss(prev), { pinyin: p1, meaning: m1 });
    assert.equal(A.gloss(next)!.pinyin, p2);
    assert.ok(A.gloss(next)!.meaning.startsWith(m2), next);
  }
});

test('the cards show names, points, pinyin, meanings and what connects', async () => {
  const { default: LinkCards } = await import('../src/components/academy/LinkCards');
  const html = renderToStaticMarkup(h(LinkCards));
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
  assert.equal((html.match(/<li[ >]/g) ?? []).length, 4);
  assert.match(text, /\+4 Same Character .*\+3 Same Pinyin Tones don't matter\. .*\+2 Similar Sound .*\+1 One-character Word/);
  assert.ok(html.includes('One-character Word, 1 point. One character, 1 point.'));   // never “1 points”
  assert.equal((html.match(/class="linkTile"/g) ?? []).length, 5); // one shared start and four answers
  assert.ok(html.includes('Hear 今天, jīn tiān, today'));
  for (const c of CARDS) assert.ok(html.includes(`Hear ${c[3]}, ${c[4]}, ${c[5]}`), c[3]);
  const css = read('src/components/academy/academy.module.css');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.linkTile \{ animation: none; \} \}/);
});

test('each drill has exactly one word that fits, and it is of the kind it stands for', () => {
  assert.deepEqual(A.LINK_DRILLS.map(d => d.category), LINK_CATEGORIES.map(c => c.id));
  for (const d of A.LINK_DRILLS) {
    const right = d.choices.map(w => play(d.prev, w)).filter(m => m.valid);
    assert.equal(right.length, 1, d.category);
    assert.equal(linkCategory(right[0].connectionType, right[0].baseScore)!.id, d.category);
  }
});

/** Every word a beginner meets before the Detailed Explanation, with its reading and meaning written out by hand */
const BEGINNER: Record<string, [pinyin: string, meaning: RegExp]> = {
  中国: ['Zhōng guó', /China/], 国家: ['guó jiā', /country/], 国王: ['guó wáng', /king/], 王子: ['wáng zǐ', /prince/], 家人: ['jiā rén', /family/], 朋友: ['péng you', /friend/], 学生: ['xué sheng', /student/], 你好: ['nǐ hǎo', /hello/i],
  生日: ['shēng rì', /birthday/], 生气: ['shēng qì', /angry/], 学习: ['xué xí', /learn|study/], 老师: ['lǎo shī', /teacher/], 时间: ['shí jiān', /time/], 事情: ['shì qing', /matter/], 今天: ['jīn tiān', /today/], 明天: ['míng tiān', /tomorrow/],
  甜点: ['tián diǎn', /dessert/], 电脑: ['diàn nǎo', /computer/], 电: ['diàn', /electricity/],
  天气: ['tiān qì', /weather/], 今年: ['jīn nián', /this year/], 电影: ['diàn yǐng', /movie|film/], 电视: ['diàn shì', /television|TV/], 电话: ['diàn huà', /telephone/], 电影院: ['diàn yǐng yuàn', /cinema/], 电视机: ['diàn shì jī', /television/], 商店: ['shāng diàn', /store|shop/],
  飞机: ['fēi jī', /airplane/], 机场: ['jī chǎng', /airport/], 鸡蛋: ['jī dàn', /egg/], 手机: ['shǒu jī', /phone/], 汽车: ['qì chē', /car/], 有: ['yǒu', /have/], 九: ['jiǔ', /nine/], 五: ['wǔ', /five/], 是: ['shì', /to be/], 我: ['wǒ', /\bI\b|me/], 你: ['nǐ', /you/], 爱好: ['ài hào', /hobby/],
};

test('what a beginner meets is short, everyday and right: reading, meaning, no Chengyu, no link through a character with several readings', () => {
  const beginnerQuiz = A.QUIZ.filter(q => q.level === 'beginner');
  const moves: A.ExampleMove[] = [
    ...Object.values(A.LINK_EXAMPLES), A.ONBOARDING_SCORE,
    ...A.LINK_DRILLS.flatMap(d => d.choices.map(next => ({ prev: d.prev, next }))),
    ...A.QUICK_STEPS.flatMap(s => s.choices.map(next => ({ prev: s.prev, next }))),
    ...A.FINDING_STEPS.flatMap(s => s.choices.map(next => ({ prev: A.FINDING_WORD, next }))),
    ...A.LESSONS.flatMap(l => l.choices.map(next => ({ prev: l.start, next }))),
    ...beginnerQuiz.flatMap(q => ('options' in q && 'prev' in q && q.kind === 'next' ? q.options.map(next => ({ prev: q.prev, next })) : 'next' in q ? [{ prev: q.prev, next: q.next }] : [])),
    ...A.WORD_CASES.filter(c => c.level === 'beginner').map(c => ({ prev: c.prev, next: c.typed })),
  ];
  const refusedOnPurpose = new Set(['友', '国', '很好']);
  const words = new Set(moves.flatMap(m => [m.prev, m.next]).filter(w => !refusedOnPurpose.has(w)));
  for (const w of words) {
    assert.ok(BEGINNER[w], `${w} is new: add its reading and meaning here`);
    const g = A.gloss(w)!;
    assert.equal(g.pinyin, BEGINNER[w][0], w);
    assert.match(g.meaning, BEGINNER[w][1], w);
    assert.ok(must(w).wordLength <= 3, w);
  }
  const several = new Set([...'乐行长重好还得地了着都和觉便会']);
  for (const m of moves) {
    const next = byWord.get(m.next);
    if (!next || !play(m.prev, m.next).valid) continue;
    assert.ok(!several.has(must(m.prev).lastChar) && !several.has(next.firstChar), `${m.prev} → ${m.next}`);
  }
});

test('beginners read no technical words; the explanation is built from the move', () => {
  const say = (prev: string, next: string) => A.explainSimply(must(prev), A.judge(must(prev), next, { lookup: w => byWord.get(w) }));
  assert.equal(say('学生', '生日'), '学生 ends with 生, and 生日 starts with it.');
  assert.equal(say('老师', '时间'), "师 and 时 are both shi. Tones don't matter.");
  assert.equal(say('飞机', '汽车'), 'ji and qi sound similar.');
  assert.equal(say('朋友', '有'), "友 and 有 are both you. Tones don't matter. A single character earns 1 base point.");
  assert.equal(say('中国', '朋友'), '中国 ends in guo. 朋友 starts with peng. Those sounds do not match.');
  assert.match(say('什么', '模型'), /special rule/);
  assert.match(say('一下儿', '下雨'), /last full syllable/);
  assert.match(A.explain(must('快乐'), A.judge(must('快乐'), '乐队')), /reading changes from lè to yuè/);
  assert.doesNotMatch(A.explain(must('学生'), A.judge(must('学生'), '生日')), /reading changes/);
  const technical = /\b(initials?|finals?|game groups?|syllables?|Chengyu|Labial|Retroflex|Tongue)\b/;
  const texts = [...A.LESSONS.flatMap(l => [l.title, l.task, l.other, ...l.hints]), ...A.ONBOARDING_STEPS.flatMap(s => [s.title, s.text]), ...A.FINDING_STEPS.flatMap(s => [s.title, s.text, s.ask]),
    ...A.QUIZ.filter(q => q.level === 'beginner').flatMap(q => [q.skill, q.ask, ...A.quizOptions(q).map(o => o.feedback)]), ...A.WORD_CASES.filter(c => c.level === 'beginner').flatMap(c => [c.title, c.why])];
  for (const t of texts) assert.doesNotMatch(t, technical, t);
});

test('the quiz asks for each of the four names at the beginner level and has a detailed round too', () => {
  const skills = A.QUIZ.filter(q => q.level === 'beginner').map(q => q.skill);
  for (const c of LINK_CATEGORIES) assert.ok(skills.includes(c.name), c.name);
  const rule = A.QUIZ.find(q => q.kind === 'rule')!;
  assert.deepEqual(A.quizOptions(rule).map(o => [o.label, o.right]), LINK_CATEGORIES.map(c => [c.name, c.id === 'similar']));
  assert.ok(A.QUIZ.filter(q => q.level === 'detailed').length >= 4);
});

test('the two Academy calculators cover 1–10 with the same starting word', () => {
  const examples = [...A.SCORING_MOVES, ...A.BONUS_MOVES];
  const options = new Set(examples.map(m => m.next));
  for (const { prev } of examples) assert.equal(prev, '今天');
  const cases = [
    // word, seconds left, link, word, level, time, total
    ['电', 5, 1, 0, 0, 0, 1],
    ['电', 6, 1, 0, 0, 1, 2],
    ['电', 16, 1, 0, 0, 2, 3],
    ['电脑', 30, 2, 0, 0, 2, 4],
    ['甜点', 30, 3, 0, 0, 2, 5],
    ['天气', 30, 4, 0, 0, 2, 6],
    ['天才', 30, 4, 0, 1, 2, 7],
    ['天长地久', 15, 4, 2, 1, 1, 8],
    ['天长地久', 16, 4, 2, 1, 2, 9],
    ['天衣无缝', 16, 4, 2, 2, 2, 10],
    ['天气预报', 16, 4, 1, 0, 2, 7],
  ] as const;
  for (const [word, seconds, ...expected] of cases) {
    assert.ok(options.has(word));
    const { move } = A.judge(A.academyWord('今天'), word, { seconds });
    assert.equal(move.valid, true, word);
    assert.deepEqual([move.baseScore, move.bonusScore, move.levelBonus, move.timeBonus, move.totalScore], expected, word);
  }
});
