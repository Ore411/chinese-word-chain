import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSyllable, syllableGroup, initialKey, INITIAL_GROUPS, firstSyllableOf, lastSyllableOf } from '../src/lib/pinyin';
import { scoreConnection, findValidMoves, evaluateMove, type WordEntry } from '../src/lib/gameRules';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { continuationHint } from '../src/lib/continuation';

const word = (simplified: string, pinyin: string): WordEntry => ({
  simplified, pinyin, english: '', firstChar: simplified[0], lastChar: simplified[simplified.length - 1],
  wordLength: [...simplified].length, isChengyu: false, hskLevel: null,
});
const link = (a: string, b: string) => scoreConnection(word('甲', `x ${a}`), word('乙', `${b} x`));
const dictionary = (): WordEntry[] => JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));

// the specification table, with the normalised final of each family
const FAMILIES: [string, string[]][] = [
  ['u', ['wu', 'gu', 'ku', 'hu']], ['ua', ['wa', 'gua', 'kua', 'hua']], ['uo', ['wo', 'guo', 'kuo', 'huo']],
  ['uai', ['wai', 'guai', 'kuai', 'huai']], ['uei', ['wei', 'gui', 'kui', 'hui']], ['uan', ['wan', 'guan', 'kuan', 'huan']],
  ['uen', ['wen', 'gun', 'kun', 'hun']], ['uang', ['wang', 'guang', 'kuang', 'huang']],
];

test('w is grouped with g k h (w first, as the hint writes it); y keeps its own group with j q x', () => {
  assert.deepEqual(INITIAL_GROUPS[2], ['w', 'g', 'k', 'h']);
  assert.deepEqual(INITIAL_GROUPS[3], ['y', 'j', 'q', 'x']);
  for (const s of ['wu3', 'wai4', 'wei4', 'wen2', 'gu1', 'kuo4', 'hun2']) assert.equal(syllableGroup(parseSyllable(s)!), 3, s);
  assert.equal(initialKey(parseSyllable('wai4')!), 'w');
  assert.equal(initialKey(parseSyllable('yue4')!), 'y');
  assert.equal(syllableGroup(parseSyllable('an1')!), 0);          // bare vowels stay in the zero group
});

test('the w flag does not change how a w-syllable is split (initial stays empty, final is the full u-final)', () => {
  const s = parseSyllable('wai4')!;
  assert.equal(s.initial, '');
  assert.equal(s.final, 'uai');
  assert.equal(s.w, true);
  assert.equal(s.y, undefined);
});

test('the finals of the specification table normalise to the same final (ui = uei, un = uen)', () => {
  for (const [final, spellings] of FAMILIES) for (const sp of spellings) assert.equal(parseSyllable(sp + '1')!.final, final, `${sp} → ${final}`);
});

test('every family: all twelve ordered pairs are related initials worth 1 point, in both directions', () => {
  for (const [, spellings] of FAMILIES) for (const a of spellings) for (const b of spellings) {
    if (a === b) continue;
    const r = link(`${a}1`, `${b}4`);
    assert.equal(r.type, 'relatedInitial', `${a} → ${b}`);
    assert.equal(r.points, 1);
  }
});

test('the same syllable keeps its tone scores (wu → wu)', () => {
  assert.equal(link('wu3', 'wu3').type, 'samePronunciation');
  assert.equal(link('wu3', 'wu4').type, 'differentTone');
  assert.equal(link('gu3', 'gu1').type, 'differentTone');
});

test('u and ü are never merged', () => {
  for (const [w, ü] of [['wu', 'yu'], ['wu', 'ju'], ['gu', 'ju'], ['hu', 'xu'], ['ku', 'qu'], ['wu', 'lü'], ['wu', 'nü']]) {
    assert.equal(link(`${w}3`, `${ü}3`).type, 'invalid', `${w} ↔ ${ü}`);
    assert.equal(link(`${ü}3`, `${w}3`).type, 'invalid', `${ü} ↔ ${w}`);
  }
  assert.equal(parseSyllable('lu4')!.final, 'u');
  assert.equal(parseSyllable('lü4')!.final, 'ü');
});

test('weng is not equated with ong: it has no partner of its own group, only itself', () => {
  assert.equal(parseSyllable('weng1')!.final, 'ueng');
  assert.notEqual(parseSyllable('hong2')!.final, 'ueng');
  assert.equal(link('weng1', 'hong2').type, 'invalid');
  assert.equal(link('hong2', 'weng1').type, 'invalid');
  assert.equal(link('weng1', 'gong1').type, 'invalid');
  assert.equal(link('weng1', 'weng3').type, 'differentTone');
  const h = continuationHint('weng1')!;
  assert.deepEqual(h.initials, ['w']);
  assert.deepEqual(h.spellings, ['weng']);
});

test('other zero-initial syllables and other groups are not affected', () => {
  assert.equal(link('an1', 'wan1').type, 'invalid');                  // an (an) vs wan (uan)
  assert.equal(link('wu3', 'bu4').type, 'sameFinal');                 // b is in another group: valid, one point, as before
  assert.equal(link('wu3', 'lu4').type, 'sameFinal');
  assert.equal(link('wei4', 'dui4').type, 'sameFinal');
  assert.equal(link('guai4', 'shuai4').type, 'sameFinal');
  assert.equal(link('wei4', 'yue4').type, 'invalid');
  assert.equal(link('gu1', 'ku1').type, 'relatedInitial');           // the old g k h group is unchanged
  assert.equal(link('yue4', 'jue2').type, 'relatedInitial');         // and so is y j q x
});

test('意外 (yì wài): the four continuations of the specification are valid and score as related initials', () => {
  const prev = word('意外', 'yi4 wai4');
  const cases: [string, string][] = [['外面', 'wai4 mian4'], ['快乐', 'kuai4 le4'], ['怪物', 'guai4 wu5'], ['怀疑', 'huai2 yi2']];
  for (const [w, p] of cases) assert.equal(evaluateMove(prev, word(w, p), new Set(), 30, 30).valid, true, w);
  assert.equal(scoreConnection(prev, word('快乐', 'kuai4 le4')).type, 'relatedInitial');
  assert.equal(scoreConnection(prev, word('怪物', 'guai4 wu5')).type, 'relatedInitial');
  assert.equal(scoreConnection(prev, word('怀疑', 'huai2 yi2')).type, 'relatedInitial');
  assert.equal(scoreConnection(prev, word('外面', 'wai4 mian4')).type, 'sameCharacter');
});

test('reverse connections of the specification: 奇怪 → 外面, 学会 → 未来, 参观 → 玩具, 阳光 → 忘记', () => {
  const cases: [WordEntry, WordEntry][] = [
    [word('奇怪', 'qi2 guai4'), word('外面', 'wai4 mian4')], [word('学会', 'xue2 hui4'), word('未来', 'wei4 lai2')],
    [word('参观', 'can1 guan1'), word('玩具', 'wan2 ju4')], [word('阳光', 'yang2 guang1'), word('忘记', 'wang4 ji4')],
  ];
  for (const [a, b] of cases) assert.equal(scoreConnection(a, b).type, 'relatedInitial', `${a.simplified} → ${b.simplified}`);
});

test('the dictionary entries behave the same as the hand-written ones', () => {
  const dict = dictionary();
  const get = (w: string) => dict.find(e => e.simplified === w)!;
  for (const w of ['意外', '外面', '快乐', '怪物', '怀疑', '奇怪', '学会', '未来', '参观', '玩具', '阳光', '忘记']) assert.ok(get(w), w);
  assert.equal(scoreConnection(get('意外'), get('怀疑')).type, 'relatedInitial');
  assert.equal(scoreConnection(get('奇怪'), get('外面')).type, 'relatedInitial');
  assert.equal(scoreConnection(get('学会'), get('未来')).type, 'relatedInitial');
  assert.equal(scoreConnection(get('参观'), get('玩具')).type, 'relatedInitial');
  assert.equal(scoreConnection(get('阳光'), get('忘记')).type, 'relatedInitial');
});

test('matching characters connect longer words only, otherwise the final must match', () => {
  const dict = dictionary();
  const prevs = [...dict.filter(e => /\b(wu|wai|wei|wen|wan|wang|wa|wo|gu|ku|hu|gui|hui|kui)[0-5]$/.test(e.pinyin)).slice(0, 250), ...dict.slice(0, 100)];
  for (const prev of prevs) {
    const last = lastSyllableOf(prev.pinyin)!;
    for (const e of dict) {
      if (e === prev) continue;
      const first = firstSyllableOf(e.pinyin);
      const expected = prev.lastChar === e.firstChar ? e.wordLength > 1 : !!first && first.final === last.final;
      assert.equal(scoreConnection(prev, e).type !== 'invalid', expected, `${prev.simplified} → ${e.simplified}`);
    }
  }
});

test('hint and validation agree for w: every syllable the hint names connects as a related initial, both ways', () => {
  const h = continuationHint('yi4 wai4')!;
  assert.equal(h.syllable, 'wài');
  assert.equal(h.final, 'uai');
  assert.deepEqual(h.initials, ['w', 'g', 'k', 'h']);
  assert.deepEqual(h.spellings, ['wai', 'guai', 'kuai', 'huai']);
  for (const [final, spellings] of FAMILIES) {
    for (const a of spellings) {
      const hint = continuationHint(`x ${a}1`)!;
      assert.deepEqual(hint.spellings, spellings, a);
      assert.equal(hint.final, ({ uei: 'ui', uen: 'un' } as Record<string, string>)[final] ?? final);
      for (const sp of hint.spellings) {
        assert.ok(['relatedInitial', 'samePronunciation', 'differentTone'].includes(link(`${a}1`, `${sp}2`).type), `${a} → ${sp}`);
        assert.ok(['relatedInitial', 'samePronunciation', 'differentTone'].includes(link(`${sp}2`, `${a}1`).type), `${sp} → ${a}`);
      }
    }
  }
});

test('the hint never names a syllable that does not exist', () => {
  for (const [, spellings] of FAMILIES) for (const sp of spellings) for (const n of continuationHint(`x ${sp}1`)!.spellings) assert.ok(/^[wghk]/.test(n) && n.length >= 2, n);
  assert.deepEqual(continuationHint('x gu1')!.spellings, ['wu', 'gu', 'ku', 'hu']);
  assert.equal(continuationHint('x lü4')!.spellings.join(' '), 'nü lü');         // no "dü", "tü"
});

test('computer move selection only returns moves the shared rules accept, including the new w links', () => {
  const dict = dictionary();
  const prev = dict.find(e => e.simplified === '意外')!;
  const used = new Set(['意外']);
  const pool = findValidMoves(prev, dict, used);
  for (let i = 0; i < 200; i++) {
    const m = pickComputerMove(prev, dict, used)!;
    assert.notEqual(scoreConnection(prev, m).type, 'invalid');
  }
  for (const w of ['外面', '快乐', '怪物', '怀疑']) assert.ok(pool.some(m => m.simplified === w), w);
});

test('client and server use the same rule code and the same hint source', () => {
  const server = readFileSync('party/src/game.ts', 'utf-8');
  assert.match(server, /from '\.\.\/\.\.\/src\/lib\/gameRules'/);
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf-8'), /syllableGroup\(a\) === syllableGroup\(b\)/);
  assert.match(readFileSync('src/components/TeahouseTable.tsx', 'utf-8'), /continuationHint\(current\.pinyin\)/);
});

test('mobile layout: the hint is built from small tiles, a plus and a final tile, and gives way as the mat gets lower', () => {
  const table = readFileSync('src/components/TeahouseTable.tsx', 'utf-8');
  assert.match(table, /<span className=\{styles\.continueSyllable\}[^>]*>\{hint\.syllable\}<\/span>/);
  assert.ok(table.indexOf('styles.continueSyllable') < table.indexOf('styles.continueTile'), 'the pinyin comes before the character tile');
  assert.match(table, /styles\.rulePlus/);
  const css = readFileSync('src/components/teahouse.module.css', 'utf-8');
  assert.match(css, /\.ruleTiles \{ --small-tile-width: 30px;/);
  assert.match(css, /@container \(max-height: 270px\) \{[\s\S]*?\.ruleTiles \{ --small-tile-width: 24px;/);
  assert.match(table, /className=\{styles.learning\} role="region" tabIndex=\{0\}/);
  assert.match(css, /\.learning \{[^}]*overflow-y: auto/);
  assert.match(readFileSync('src/components/mahjongTile.module.css', 'utf-8'), /\.letters \{ width: calc\(var\(--tw\) \* max\(1, 0\.45 \+ 0\.33 \* var\(--len\)\)\); \}/);
});
