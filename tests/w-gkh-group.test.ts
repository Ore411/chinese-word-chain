import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSyllable, syllableGroup, initialKey, INITIAL_GROUPS } from '../src/lib/pinyin';
import { scoreConnection, findValidMoves, evaluateMove, type WordEntry } from '../src/lib/gameRules';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { continuationHint } from '../src/lib/continuation';

// w with the Labial group (b p m f w): written as an initial, kept apart from a real initial for the tier "same syllable"

const word = (simplified: string, pinyin: string): WordEntry => ({
  simplified, pinyin, english: '', firstChar: simplified[0], lastChar: simplified[simplified.length - 1],
  wordLength: [...simplified].length, isChengyu: false, hskLevel: null,
});
const link = (a: string, b: string) => scoreConnection(word('甲乙', `x ${a}`), word('丙丁', `${b} x`));
const dictionary = (): WordEntry[] => JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));

// the finals the labial syllables share with w, with the normalised final of each family
const FAMILIES: [string, string[]][] = [
  ['u', ['wu', 'bu', 'pu', 'mu', 'fu']], ['uo', ['wo']], ['uei', ['wei']], ['uen', ['wen']], ['uan', ['wan']],
  ['ai', ['bai', 'pai', 'mai']], ['an', ['ban', 'pan', 'man', 'fan']],
];

test('w is a Labial (b p m f w), y a Tongue Body; w is written first as the hint writes it for its own syllables', () => {
  assert.deepEqual(INITIAL_GROUPS[0], ['b', 'p', 'm', 'f', 'w']);
  for (const s of ['wu3', 'wai4', 'wei4', 'wen2', 'bu1', 'mo4', 'fen2']) assert.equal(syllableGroup(parseSyllable(s)!), 1, s);
  assert.equal(initialKey(parseSyllable('wai4')!), 'w');
  assert.equal(initialKey(parseSyllable('yue4')!), 'y');
  assert.equal(syllableGroup(parseSyllable('an1')!), 0);          // bare vowels stay in the zero group
  for (const s of ['gu1', 'kuo4', 'hun2']) assert.equal(syllableGroup(parseSyllable(s)!), 4, `${s}: g k h are Tongue Body`);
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

test('w links to the labials with the same final or a similar one: wu ↔ bu pu mu fu, wo ↔ bo po mo fo (o–uo), wen ↔ weng (uen–ueng)', () => {
  for (const b of ['bu', 'pu', 'mu', 'fu']) { assert.equal(link('wu1', `${b}4`).points, 2, b); assert.equal(link(`${b}4`, 'wu1').points, 2, b); }
  for (const b of ['bo', 'po', 'mo', 'fo']) { assert.equal(link('wo1', `${b}4`).points, 2, b); assert.equal(link(`${b}4`, 'wo1').points, 2, b); }
  assert.equal(link('wen1', 'weng4').points, 2);
  assert.equal(link('weng1', 'wen4').points, 2);
  // wei is uei, not ei: bei is another final
  assert.equal(link('wei1', 'bei4').points, 0);
  assert.equal(link('wai1', 'bai4').points, 0);
});

test('the same syllable keeps its tone scores (wu → wu): 3 points, and wu ↔ bu is only 2', () => {
  assert.equal(link('wu3', 'wu3').type, 'samePronunciation');
  assert.equal(link('wu3', 'wu4').type, 'differentTone');
  assert.equal(link('wu3', 'wu4').points, 3);
  assert.equal(link('gu3', 'gu1').type, 'differentTone');
  assert.equal(link('wu3', 'bu4').type, 'relatedInitial');
});

test('u and ü are never merged', () => {
  for (const [w, ü] of [['wu', 'yu'], ['wu', 'ju'], ['gu', 'ju'], ['hu', 'xu'], ['ku', 'qu'], ['wu', 'lü'], ['wu', 'nü']]) {
    assert.equal(link(`${w}3`, `${ü}3`).type, 'invalid', `${w} ↔ ${ü}`);
    assert.equal(link(`${ü}3`, `${w}3`).type, 'invalid', `${ü} ↔ ${w}`);
  }
  assert.equal(parseSyllable('lu4')!.final, 'u');
  assert.equal(parseSyllable('lü4')!.final, 'ü');
});

test('weng is not equated with ong: weng (ueng) is only similar to wen (uen), ong is similar to iong', () => {
  assert.equal(parseSyllable('weng1')!.final, 'ueng');
  assert.notEqual(parseSyllable('hong2')!.final, 'ueng');
  assert.equal(link('weng1', 'hong2').type, 'invalid');
  assert.equal(link('hong2', 'weng1').type, 'invalid');
  assert.equal(link('weng1', 'gong1').type, 'invalid');
  assert.equal(link('weng1', 'weng3').type, 'differentTone');
  const h = continuationHint('weng1')!;
  assert.deepEqual(h.initials, ['w']);
  assert.deepEqual(h.spellings, ['weng']);
  assert.deepEqual(h.additional, ['wen']);
  assert.equal(h.alsoFinal, 'un');
  assert.equal(link('hong2', 'yong4').type, 'relatedInitial');      // ong–iong inside Tongue Body
});

test('other zero-initial syllables and other groups are not affected', () => {
  assert.equal(link('an1', 'wan1').type, 'invalid');                  // an (an) vs wan (uan), no initial against w
  assert.equal(link('wu3', 'lu4').type, 'invalid');                   // l is Tongue Tip, the final is the same: no relation across groups
  assert.equal(link('wei4', 'dui4').type, 'invalid');
  assert.equal(link('guai4', 'shuai4').type, 'invalid');
  assert.equal(link('wei4', 'yue4').type, 'invalid');
  assert.equal(link('gu1', 'ku1').type, 'relatedInitial');
  assert.equal(link('yue4', 'jue2').type, 'relatedInitial');
});

test('意外 (yì wài): wài is uai; Labial words with uai connect, the g k h words do not any more', () => {
  const prev = word('意外', 'yi4 wai4');
  assert.equal(evaluateMove(prev, word('外面', 'wai4 mian4'), new Set(), 30, 30).valid, true);
  assert.equal(scoreConnection(prev, word('外面', 'wai4 mian4')).type, 'sameCharacter');
  assert.equal(scoreConnection(prev, word('歪曲', 'wai1 qu1')).type, 'differentTone');
  for (const [w, p] of [['快乐', 'kuai4 le4'], ['怪物', 'guai4 wu5'], ['怀疑', 'huai2 yi2']] as const) assert.equal(scoreConnection(prev, word(w, p)).type, 'invalid', w);
});

test('connections of the Labial group: 参观 → 玩具 is invalid (g against w), 学会 → 未来 invalid (h against w), 阳光 → 忘记 invalid', () => {
  const cases: [WordEntry, WordEntry][] = [
    [word('奇怪', 'qi2 guai4'), word('外面', 'wai4 mian4')], [word('学会', 'xue2 hui4'), word('未来', 'wei4 lai2')],
    [word('参观', 'can1 guan1'), word('玩具', 'wan2 ju4')], [word('阳光', 'yang2 guang1'), word('忘记', 'wang4 ji4')],
  ];
  for (const [a, b] of cases) assert.equal(scoreConnection(a, b).type, 'invalid', `${a.simplified} → ${b.simplified}`);
  assert.equal(scoreConnection(word('阳光', 'yang2 guang1'), word('忘记', 'wang4 ji4')).type, 'invalid');
  assert.equal(scoreConnection(word('父亲', 'fu4 qin1'), word('忘记', 'wang4 ji4')).type, 'invalid');
  assert.equal(scoreConnection(word('胡须', 'hu2 xu1'), word('歪曲', 'wai1 qu1')).type, 'invalid');
  assert.equal(scoreConnection(word('丈夫', 'zhang4 fu1'), word('忘记', 'wang4 ji4')).type, 'invalid');   // fu is Labial, wang is uang
  assert.equal(scoreConnection(word('不同', 'bu4 tong2'), word('玩具', 'wan2 ju4')).type, 'invalid');   // ong against uan
});

test('the dictionary entries behave the same as the hand-written ones', () => {
  const dict = dictionary();
  const get = (w: string) => dict.find(e => e.simplified === w)!;
  for (const w of ['意外', '外面', '怪物', '怀疑', '奇怪', '学会', '未来', '参观', '玩具', '阳光', '忘记']) assert.ok(get(w), w);
  assert.equal(scoreConnection(get('意外'), get('怀疑')).type, 'invalid');
  assert.equal(scoreConnection(get('意外'), get('外面')).type, 'sameCharacter');
  assert.equal(scoreConnection(get('奇怪'), get('外面')).type, 'invalid');
  assert.equal(scoreConnection(get('参观'), get('玩具')).type, 'invalid');
});

test('hint and validation agree for w: the hint names exactly the syllables the rules accept', () => {
  const h = continuationHint('yi4 wai4')!;
  assert.equal(h.syllable, 'wài');
  assert.equal(h.group, 'Labial / 唇音');
  assert.equal(h.final, 'uai');
  assert.deepEqual(h.initials, ['w']);                      // no other Labial initial makes a syllable with uai
  assert.deepEqual(h.spellings, ['wai']);
  for (const [, spellings] of FAMILIES) {
    for (const a of spellings) {
      const hint = continuationHint(`x ${a}1`)!;
      for (const sp of hint.spellings) {
        assert.notEqual(link(`${a}1`, `${sp}2`).type, 'invalid', `${a} → ${sp}`);
        assert.notEqual(link(`${sp}2`, `${a}1`).type, 'invalid', `${sp} → ${a}`);
      }
    }
  }
});

test('the hint never names a syllable that does not exist', () => {
  assert.deepEqual(continuationHint('x bu1')!.spellings, ['bu', 'pu', 'mu', 'fu', 'wu']);
  assert.deepEqual(continuationHint('x lü4')!.spellings, ['nü', 'lü']);          // no "dü", "tü"
  assert.deepEqual(continuationHint('x gu1')!.spellings, ['gu', 'ku', 'hu']);
});

test('computer move selection only returns moves the shared rules accept, including the w links', () => {
  const dict = dictionary();
  const prev = dict.find(e => e.simplified === '意外')!;
  const used = new Set(['意外']);
  const pool = findValidMoves(prev, dict, used);
  for (let i = 0; i < 200; i++) {
    const m = pickComputerMove(prev, dict, used)!;
    assert.notEqual(scoreConnection(prev, m).type, 'invalid');
  }
  assert.ok(pool.some(m => m.simplified === '外面'));
  assert.ok(!pool.some(m => m.simplified === '怀疑'));
});

test('client and server use the same rule code and the same hint source', () => {
  const server = readFileSync('party/src/game.ts', 'utf-8');
  assert.match(server, /from '\.\.\/\.\.\/src\/lib\/gameRules'/);
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf-8'), /compatible\(a, b, prev\.lastChar\)/);
  assert.match(readFileSync('src/lib/phonetics/groups.ts', 'utf-8'), /syllableGroup\(a\) !== syllableGroup\(b\)/);
  assert.match(readFileSync('src/components/TeahouseTable.tsx', 'utf-8'), /continuationHint\(current\.pinyin, current\.lastChar\)/);
});

test('mobile layout: the hint is built from small tiles, a plus and a final tile, and gives way as the mat gets lower', () => {
  const table = readFileSync('src/components/TeahouseTable.tsx', 'utf-8');
  assert.match(table, /<span className=\{styles\.continueSyllable\}[^>]*>\{hint\.syllable\}<\/span>/);
  assert.ok(table.indexOf('styles.continueSyllable') < table.indexOf('styles.continueTile'), 'the pinyin comes before the character tile');
  assert.match(table, /styles\.rulePlus/);
  assert.match(table, /styles\.ruleSlash/);
  const css = readFileSync('src/components/teahouse.module.css', 'utf-8');
  assert.match(css, /\.ruleTiles \{ --small-tile-width: 30px;/);
  assert.match(css, /@container \(max-height: 270px\) \{[\s\S]*?\.ruleTiles \{ --small-tile-width: 24px;/);
  assert.match(table, /className=\{styles.learning\} role="region" tabIndex=\{0\}/);
  assert.match(css, /\.learning \{[^}]*overflow-y: auto/);
  assert.match(readFileSync('src/components/mahjongTile.module.css', 'utf-8'), /\.letters \{ width: calc\(var\(--tw\) \* max\(1, 0\.45 \+ 0\.33 \* var\(--len\)\)\); \}/);
});
