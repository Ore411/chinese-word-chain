import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  scoreConnection, evaluateMove, findValidMoves, calcSpeedMultiplier,
  CONNECTION_POINTS, SINGLE_WORD_POINTS, type WordEntry,
} from '../src/lib/gameRules';
import { FINAL_PAIRS, GROUP_NAMES, INITIAL_GROUPS, compatible, initialKey, parseSyllable } from '../src/lib/pinyin';
import { SYLLABLES } from '../src/lib/syllables';

// The final rules (GAME-09): last character → first character, only the highest tier counts, no length bonus.
//   4  the same character, new word with two or more syllables (any reading, any tone)
//   3  the same normalised syllable, tone ignored
//   2  the same group (Labial / Tongue Tip / Tongue Body) with the same or a directly similar final
//   1  a whitelisted one-character word whose sound connects by tier 3 or 2; copying the last character is never valid
//   0  invalid

/** Builds a dictionary-like entry; pinyin is numbered with one syllable per character. */
function word(simplified: string, pinyin: string, extra: Partial<WordEntry> = {}): WordEntry {
  const chars = [...simplified];
  return {
    simplified, pinyin, english: '', firstChar: chars[0], lastChar: chars[chars.length - 1],
    wordLength: chars.length, isChengyu: false, hskLevel: null, ...extra,
  };
}

const dictionary: Map<string, WordEntry> = new Map(
  (JSON.parse(readFileSync('public/dictionary.json', 'utf-8')) as WordEntry[]).map(e => [e.simplified, e]),
);
const real = (w: string) => { const e = dictionary.get(w); assert.ok(e, `${w} is missing from the dictionary`); return e; };
const connect = (a: string, b: string) => scoreConnection(real(a), real(b));

/** Two made-up words whose last / first syllables are the ones given (different characters, so the sound alone decides). */
const link = (last: string, first: string) => scoreConnection(word('甲乙', `x1 ${last}`), word('丙丁', `${first} x1`));

// ── The tiers with the examples of the rules ──────────────────────────────────

test('4 points: the same character, whatever its reading (音乐 → 乐器, 快乐 → 乐器)', () => {
  assert.deepEqual(connect('音乐', '乐器'), { type: 'sameCharacter', points: 4 });   // yuè → yuè
  assert.deepEqual(connect('快乐', '乐器'), { type: 'sameCharacter', points: 4 });   // lè → yuè: the character counts, not the reading
  assert.deepEqual(connect('女儿', '儿子'), { type: 'sameCharacter', points: 4 });
  assert.deepEqual(connect('荒谬', '谬论'), { type: 'sameCharacter', points: 4 });
  assert.deepEqual(connect('荒谬', '谬误'), { type: 'sameCharacter', points: 4 });
});

test('3 points: the same syllable without the tone (森林 → 临时, 女儿 → 耳机)', () => {
  assert.deepEqual(connect('森林', '临时'), { type: 'samePronunciation', points: 3 });   // lín → lín
  assert.deepEqual(connect('女儿', '耳机'), { type: 'differentTone', points: 3 });       // ér → ěr
  assert.equal(CONNECTION_POINTS.samePronunciation, CONNECTION_POINTS.differentTone);
});

test('2 points: the same group with the same or a directly similar final (森林 → 您好 · 灵活, 周末 → 我们, 使用 → 工作)', () => {
  assert.deepEqual(connect('森林', '您好'), { type: 'relatedInitial', points: 2 });   // l → n (Tongue Tip), in → in
  assert.deepEqual(connect('森林', '灵活'), { type: 'relatedInitial', points: 2 });   // in → ing
  assert.deepEqual(connect('周末', '我们'), { type: 'relatedInitial', points: 2 });   // m → w (Labial), o → uo
  assert.deepEqual(connect('使用', '工作'), { type: 'relatedInitial', points: 2 });   // y → g (Tongue Body), iong → ong
});

test('1 point: a whitelisted one-character word whose sound connects (森林 → 您); 林 is not on the list: 0', () => {
  assert.deepEqual(connect('森林', '您'), { type: 'relatedInitial', points: 1 });
  assert.equal(SINGLE_WORD_POINTS, 1);
  assert.equal(scoreConnection(real('森林'), word('林', 'lin2')).type, 'invalid');   // not on the whitelist, and a copy of the last character as well
  assert.equal(scoreConnection(real('森林'), word('麟', 'lin2')).type, 'invalid');   // not on the whitelist
});

test('0 points: the wrong group (森林 → 民族, 广播 → 国家) or a lone er against y (女儿 → 医院)', () => {
  assert.deepEqual(connect('森林', '民族'), { type: 'invalid', points: 0 });   // l is Tongue Tip, m is Labial
  assert.deepEqual(connect('广播', '国家'), { type: 'invalid', points: 0 });   // b is Labial, g is Tongue Body
  assert.deepEqual(connect('女儿', '医院'), { type: 'invalid', points: 0 });   // er has no initial, yi is written with y
});

test('neutral 么 me also links to bo po mo fo wo for 2 points: 什么 → 模型, 怎么 → 播放, 为什么 → 破坏, 那么 → 我们', () => {
  for (const [a, b] of [['什么', '模型'], ['怎么', '播放'], ['为什么', '破坏'], ['那么', '我们']]) {
    assert.deepEqual(connect(a, b), { type: 'relatedInitial', points: 2 }, `${a} → ${b}`);
  }
});

test('the base points of the rules sheet, with the dictionary: 4 4 3 2 2 0 1 0 · 2 2 0 · 2 2 2 2 · 4 3 0', () => {
  const sheet: [string, string, number][] = [
    ['音乐', '乐器', 4], ['快乐', '乐器', 4], ['森林', '临时', 3], ['森林', '您好', 2], ['森林', '灵活', 2], ['森林', '民族', 0], ['森林', '您', 1], ['森林', '林', 0],
    ['周末', '我们', 2], ['使用', '工作', 2], ['广播', '国家', 0], ['什么', '模型', 2], ['怎么', '播放', 2], ['为什么', '破坏', 2], ['那么', '我们', 2],
    ['女儿', '儿子', 4], ['女儿', '耳机', 3], ['女儿', '医院', 0],
  ];
  for (const [a, b, points] of sheet) {
    const next = dictionary.get(b) ?? word(b, 'lin2');   // 林 is not in the dictionary: a made-up one-character entry, which the rules refuse
    assert.equal(scoreConnection(real(a), next).points, points, `${a} → ${b}`);
  }
});

test('荒谬 → 谬论 and 谬误 are valid moves, 4 points', () => {
  for (const w of ['谬论', '谬误']) {
    const r = evaluateMove(real('荒谬'), real(w), new Set(['荒谬']), 30, 30);
    assert.deepEqual([r.valid, r.connectionType, r.baseScore, r.totalScore], [true, 'sameCharacter', 4, 12], w);
  }
});

// ── Only the highest tier, no length bonus ─────────────────────────────────────

test('only the highest tier counts: the same character is 4, never 4 + 3 for the sound as well', () => {
  assert.equal(scoreConnection(word('中国', 'zhong1 guo2'), word('国家', 'guo2 jia1')).points, 4);
  assert.equal(connect('时间', '坚强').points, 3);
});

test('the same character scores 4 even when the two words read it differently, and for words of every length', () => {
  assert.equal(scoreConnection(word('银行', 'yin2 hang2'), word('行走', 'xing2 zou3')).points, 4);
  for (const next of ['国家', '国务院', '国泰民安', '国家图书馆', '国内生产总值']) assert.equal(connect('中国', next).points, 4, next);
});

test('the length of the new word never changes the link points (2 to 6 syllables); the word bonus is a separate part of the result (GAME-11)', () => {
  for (const next of ['国家', '国务院', '国泰民安', '国家图书馆', '国内生产总值']) {
    const r = evaluateMove(real('中国'), real(next), new Set(), 30, 30);
    assert.deepEqual([r.baseScore, r.speedMultiplier], [4, 3], next);
    assert.equal(r.totalScore, (4 + r.bonusScore) * 3, next);
    assert.ok(!('lengthBonus' in r));
  }
  assert.deepEqual(['森林→临时', '森林→临时关系'].length, 2);
  assert.equal(scoreConnection(real('森林'), word('临时抱佛脚', 'lin2 shi2 bao4 fo2 jiao3')).points, 3);
  assert.equal(scoreConnection(real('森林'), word('您好吗朋友们', 'nin2 hao3 ma5 peng2 you3 men5')).points, 2);
});

test('a copy of the last character as a one-character word is invalid, as a longer word it is the best link', () => {
  const r = evaluateMove(real('森林'), real('您'), new Set(['森林']), 30, 30);
  assert.deepEqual([r.valid, r.baseScore, r.totalScore], [true, 1, 3]);
  const copy = evaluateMove(real('中国'), real('国'), new Set(['中国']), 30, 30);
  assert.deepEqual([copy.valid, copy.reason, copy.totalScore], [false, 'copied-character', 0]);
});

// ── Groups and finals ──────────────────────────────────────────────────────────

test('the four groups are exactly Labial b p m f w · Tongue Tip d t n l z c s · Retroflex zh ch sh r · Tongue Body j q x g k h y', () => {
  assert.deepEqual(INITIAL_GROUPS.map(g => [...g]), [['b', 'p', 'm', 'f', 'w'], ['d', 't', 'n', 'l', 'z', 'c', 's'], ['zh', 'ch', 'sh', 'r'], ['j', 'q', 'x', 'g', 'k', 'h', 'y']]);
  assert.deepEqual([...GROUP_NAMES], ['Labial / 唇音', 'Tongue Tip / 舌尖音', 'Retroflex / 卷舌音', 'Tongue Body / 舌面音']);
});

test('inside a group any two initials connect when the final matches; across groups nothing connects', () => {
  assert.equal(link('bu1', 'wu4').points, 2);         // Labial: b / w
  assert.equal(link('fa1', 'ma4').points, 2);
  assert.equal(link('za1', 'da4').points, 2);         // Tongue Tip: z / d (d t n l z c s)
  assert.equal(link('sha1', 'cha4').points, 2);       // Retroflex: sh / ch (zh ch sh r)
  assert.equal(link('zha1', 'da4').points, 0);        // Retroflex against Tongue Tip: two groups, no bridge
  assert.equal(link('sha1', 'za4').points, 0);
  assert.equal(link('ga1', 'xia4').points, 0);        // different final (a / ia)
  assert.equal(link('gu1', 'ku4').points, 2);         // Tongue Body: g / k
  assert.equal(link('yi1', 'ji4').points, 2);         // y with j q x g k h
  assert.equal(link('yue4', 'hue4').points, 0);       // no such syllable but the rule: üe is not ue
  assert.equal(link('bu1', 'gu4').points, 0);         // Labial b against Tongue Body g
  assert.equal(link('da1', 'ba4').points, 0);         // Tongue Tip d against Labial b
  assert.equal(link('ga1', 'da4').points, 0);
});

test('y and w are written as initials but stay separate: the same syllable needs the same letters (yue → yue 3, yue → jue 2)', () => {
  assert.equal(link('yue4', 'yue2').type, 'differentTone');
  assert.equal(link('yue4', 'jue2').type, 'relatedInitial');
  assert.equal(link('yue4', 'xue2').points, 2);
  assert.equal(link('wu3', 'wu4').points, 3);
  assert.equal(link('wu3', 'bu4').type, 'relatedInitial');   // w joins the labials
  assert.equal(link('wu3', 'gu4').points, 0);                // not the g k h of the other group
  assert.equal(link('yue4', 'lüe4').points, 0);              // l is Tongue Tip
});

test('the directly similar finals link both ways: an–ang en–eng in–ing ian–iang uan–uang uen–ueng o–uo iong–ong', () => {
  assert.deepEqual(FINAL_PAIRS.map(p => p.join('–')), ['an–ang', 'en–eng', 'in–ing', 'ian–iang', 'uan–uang', 'uen–ueng', 'o–uo', 'iong–ong']);
  const cases: [string, string][] = [
    ['ban1', 'pang4'], ['ben1', 'peng4'], ['bin1', 'ping4'], ['dian1', 'liang4'], ['zhuan1', 'zhuang4'], ['wen1', 'weng4'],
    ['bo1', 'wo4'], ['mo1', 'wo4'], ['yong1', 'gong4'], ['xiong1', 'kong4'],
  ];
  for (const [a, b] of cases) {
    const p = parseSyllable(a)!, q = parseSyllable(b)!;
    assert.ok(compatible(p, q, ''), `${a} → ${b}`);
    assert.ok(compatible(q, p, ''), `${b} → ${a} (reverse)`);
    assert.equal(link(a, b).points, 2, `${a} → ${b}`);
    assert.equal(link(b, a).points, 2, `${b} → ${a}`);
  }
});

test('the pairs are not chained and nothing else is similar: an–eng, e–o, ai–ei, ui–ei, in–ang, u–ü, i–ü stay invalid; er is alone', () => {
  assert.equal(link('ban1', 'peng4').points, 0);   // an–ang–… but never an–eng
  assert.equal(link('bin1', 'peng4').points, 0);
  assert.equal(link('ge1', 'bo4').points, 0);      // no general e–o rule
  assert.equal(link('ge1', 'wo4').points, 0);
  assert.equal(link('bai1', 'pei4').points, 0);
  assert.equal(link('dui1', 'bei4').points, 0);
  assert.equal(link('lu4', 'lü4').points, 0);
  assert.equal(link('yu3', 'yi3').points, 0);
  assert.equal(link('er2', 'ar2'.replace('ar', 'e')).points, 0);   // er against e
  assert.equal(link('ban1', 'ban4').type, 'differentTone');
  assert.equal(link('er2', 'er3').type, 'differentTone');          // er only matches er
  assert.equal(link('er2', 'an1').points, 0);
});

test('syllables without an initial (a, an, e, er, o …) are special: they only link to each other', () => {
  assert.equal(link('an1', 'ang4').points, 2);
  assert.equal(link('an1', 'an4').points, 3);
  assert.equal(link('en1', 'eng2').points, 2);
  assert.equal(link('an1', 'ban4').points, 0);     // not even the same final with an initial
  assert.equal(link('an1', 'yan4').points, 0);     // yan is ian
  assert.equal(link('ban1', 'an4').points, 0);
  assert.equal(link('o2', 'bo1').points, 0);       // 哦 (no initial) against bo
  assert.equal(link('a5', 'a1').type, 'differentTone');
});

test('the neutral 么 me: only that character, only as the neutral tone, only to the labial o syllables, only for 2 points', () => {
  const me = (char: string, pinyin: string) => word(`什${char}`, `shen2 ${pinyin}`);
  const to = (pinyin: string) => word('丙丁', `${pinyin} x1`);
  for (const syl of ['bo1', 'po2', 'mo3', 'fo2', 'wo3']) {
    assert.deepEqual(scoreConnection(me('么', 'me5'), to(syl)), { type: 'relatedInitial', points: 2 }, syl);
  }
  for (const syl of ['du1', 'duo1', 'guo2', 'ge1', 'ba1', 'mei2', 'ma1', 'yo1', 'o2']) {
    assert.equal(scoreConnection(me('么', 'me5'), to(syl)).type, 'invalid', `么 → ${syl}`);
  }
  assert.equal(scoreConnection(me('么', 'me5'), to('me4')).type, 'differentTone');   // me → me is the same syllable
  assert.equal(scoreConnection(me('么', 'me5'), to('me5')).type, 'samePronunciation');
  assert.equal(scoreConnection(me('么', 'me1'), to('bo1')).type, 'invalid');           // not neutral
  assert.equal(scoreConnection(me('麽', 'me5'), to('bo1')).type, 'invalid');           // another character
  assert.equal(scoreConnection(me('呢', 'ne5'), to('bo1')).type, 'invalid');
  assert.equal(scoreConnection(word('什么', 'shen2 me5'), word('哦', 'mo2')).type, 'relatedInitial');
  assert.equal(scoreConnection(word('什么', 'shen2 me5'), word('哪个', 'na3 ge4')).type, 'invalid');   // no general e–o and no e–e across groups
  // the special connection is one way: after bo, the neutral 么 is no link
  assert.equal(scoreConnection(word('甲乙', 'x1 bo1'), word('么么', 'me5 me5')).type, 'invalid');
});

test('a one-character 么-like link is still 1 point: 么 → a whitelisted single with o', () => {
  assert.equal(scoreConnection(real('什么'), word('我', 'wo3')).points, 1);
});

// ── Spelling is normalised before anything is compared ────────────────────────

test('tone marks and tone numbers give the same result; the neutral tone is a tone of its own for the label only', () => {
  assert.equal(scoreConnection(word('中国', 'zhōng guó'), word('过年', 'guò nián')).type, 'differentTone');
  assert.equal(scoreConnection(word('甲乙', 'jia3 zi5'), word('丙丁', 'zi4 ding1')).type, 'differentTone');
  assert.equal(scoreConnection(word('甲乙', 'jia3 zi5'), word('丙丁', 'zi5 ding1')).type, 'samePronunciation');
  assert.equal(scoreConnection(word('甲乙', 'jia3 zi5'), word('丙丁', 'zi ding1')).type, 'samePronunciation');
});

test('iu = iou, ui = uei, un = uen, and jqx + u is ü', () => {
  assert.equal(link('jiu3', 'you4').type, 'relatedInitial');    // iou: j / y, same group
  assert.equal(link('liu3', 'liu4').type, 'differentTone');
  assert.equal(link('dui4', 'wei4').points, 0);                 // d (Tongue Tip) against w (Labial), the finals are both uei
  assert.equal(link('gui4', 'wei4').points, 0);                 // Tongue Body against Labial
  assert.equal(link('bei4', 'wei4').points, 0);                 // b / w are one group, but uei is not ei
  assert.equal(link('gun4', 'hun4').points, 2);                 // un = uen
  assert.equal(link('jun4', 'yun4').points, 2);                 // jqx + un is ün
  assert.equal(link('ju4', 'xu4').points, 2);                   // ü
  assert.equal(link('ju4', 'bu4').points, 0);
  assert.equal(link('ju4', 'zhu4').points, 0);                  // ü against u (and another group)
  assert.equal(link('lü4', 'lu4').points, 0);                   // ü ≠ u after l
  assert.equal(link('lu:4', 'nü4').points, 2);                  // u: = ü
  assert.equal(link('wen1', 'gun4').points, 0);                 // uen in two groups
  assert.equal(link('hun1', 'gun4').points, 2);
});

test('the apical vowel of shi is not the vowel of bi, yi and li', () => {
  assert.equal(link('shi4', 'bi3').points, 0);
  assert.equal(link('shi4', 'li3').points, 0);                  // another group, and the final -i against i
  assert.equal(link('shi4', 'zi3').points, 0);                  // both -i, but Retroflex and Tongue Tip are two groups
  assert.equal(link('shi4', 'chi3').points, 2);                 // both -i, Retroflex
  assert.equal(link('zi4', 'si3').points, 2);                   // both -i, Tongue Tip
  assert.equal(link('li3', 'di3').points, 2);                   // i with i, Tongue Tip
  assert.equal(link('shi4', 'shi1').type, 'differentTone');
  assert.equal(link('li3', 'ni3').points, 2);
  assert.equal(link('yi1', 'ji3').points, 2);
});

test('an erhua r is not a syllable of its own: 一下儿 ends in xià, and the r never counts as er', () => {
  const yixiar = word('一下儿', 'yi1 xia4 r5');
  assert.equal(scoreConnection(yixiar, word('夏天', 'xia4 tian1')).type, 'samePronunciation');
  assert.equal(scoreConnection(yixiar, word('耳机', 'er3 ji1')).type, 'invalid');
  assert.equal(scoreConnection(yixiar, word('下午', 'xia4 wu3')).type, 'samePronunciation');
  assert.equal(scoreConnection(yixiar, word('儿子', 'er2 zi5')).type, 'sameCharacter');   // the character 儿 is still the character 儿
  assert.equal(scoreConnection(word('一下', 'yi1 xia4'), word('耳机', 'er3 ji1')).type, 'invalid');
  assert.equal(scoreConnection(real('女儿'), real('耳机')).points, 3);                   // a real er stays er
});

test('yo is excluded: nothing links to or from a yo syllable except the same character', () => {
  assert.equal(link('yo1', 'yo1').points, 0);
  assert.equal(link('bo1', 'yo1').points, 0);
  assert.equal(link('yu1', 'yo1').points, 0);
  assert.equal(scoreConnection(word('甲哟', 'jia3 yo1'), word('哟哟', 'yo1 yo1')).points, 4);
});

// ── Polyphonic characters use the reading inside their word ───────────────────

test('polyphonic 行 uses its reading in each word (银行 háng vs 步行 xíng)', () => {
  assert.deepEqual(real('银行').pinyin.split(' ').at(-1), 'hang2');
  assert.deepEqual(real('步行').pinyin.split(' ').at(-1), 'xing2');
  const hangkong = word('航空', 'hang2 kong1');
  assert.equal(scoreConnection(real('银行'), hangkong).type, 'samePronunciation');   // háng → háng
  assert.equal(scoreConnection(real('步行'), hangkong).type, 'invalid');             // xíng → háng: ing against ang
  const xingcheng = word('形成', 'xing2 cheng2');
  assert.equal(scoreConnection(real('步行'), xingcheng).type, 'samePronunciation');  // xíng → xíng
  assert.equal(scoreConnection(real('银行'), xingcheng).type, 'invalid');            // háng → xíng
});

test('polyphonic 乐 and 重: the reading inside the word decides, the character always links', () => {
  assert.equal(connect('音乐', '学习').type, 'relatedInitial');    // yuè → xué: y / x, üe
  assert.equal(scoreConnection(real('快乐'), real('学习')).type, 'invalid');       // lè → xué
  assert.equal(scoreConnection(real('快乐'), real('乐意')).type, 'sameCharacter');
  assert.equal(real('体重').pinyin.split(' ').at(-1), 'zhong4');
  assert.equal(scoreConnection(real('体重'), word('中心', 'zhong1 xin1')).type, 'differentTone');   // zhòng → zhōng
  assert.equal(scoreConnection(real('体重'), word('重叠', 'chong2 die2')).type, 'sameCharacter');   // the same character 重
});

// ── The rule against a spelling-level model of the specification ───────────────

/** The rule as it is written in the specification, over every pair of syllables of the dictionary. */
const GROUPS = [['b', 'p', 'm', 'f', 'w'], ['d', 't', 'n', 'l', 'z', 'c', 's'], ['zh', 'ch', 'sh', 'r'], ['j', 'q', 'x', 'g', 'k', 'h', 'y']];
const PAIRS = new Set(['an|ang', 'ang|an', 'en|eng', 'eng|en', 'in|ing', 'ing|in', 'ian|iang', 'iang|ian', 'uan|uang', 'uang|uan', 'uen|ueng', 'ueng|uen', 'o|uo', 'uo|o', 'iong|ong', 'ong|iong']);
const groupOf = (key: string) => GROUPS.findIndex(g => g.includes(key));   // -1 for no initial

test('every pair of syllables of the dictionary scores exactly as the specification says (tier 3, tier 2 or nothing)', () => {
  const syllables = SYLLABLES.filter(s => parseSyllable(s + '1'));
  assert.ok(syllables.length > 390);
  let pairs = 0, tier3 = 0, tier2 = 0;
  for (const a of syllables) for (const b of syllables) {
    const sa = parseSyllable(a + '1')!, sb = parseSyllable(b + '1')!;
    const ka = initialKey(sa), kb = initialKey(sb);
    const same = ka === kb && sa.final === sb.final;
    const similar = groupOf(ka) === groupOf(kb) && (sa.final === sb.final || PAIRS.has(`${sa.final}|${sb.final}`));
    const expected = same ? 3 : similar ? 2 : 0;
    const got = scoreConnection(word('甲乙', `x1 ${a}1`), word('丙丁', `${b}2 x1`)).points;
    assert.equal(got, expected, `${a} → ${b}`);
    pairs++; if (expected === 3) tier3++; if (expected === 2) tier2++;
  }
  assert.ok(pairs > 150000 && tier3 === syllables.length && tier2 === 1796, `${pairs} ${tier3} ${tier2}`);   // the four groups
});

test('a syllable never links across the groups, whatever the final', () => {
  const syllables = SYLLABLES.filter(s => parseSyllable(s + '1'));
  for (const a of syllables) for (const b of syllables) {
    const ka = initialKey(parseSyllable(a + '1')!), kb = initialKey(parseSyllable(b + '1')!);
    if (groupOf(ka) !== groupOf(kb)) assert.equal(scoreConnection(word('甲乙', `x1 ${a}1`), word('丙丁', `${b}1 x1`)).points, 0, `${a} → ${b}`);
  }
});

// ── Move evaluation ────────────────────────────────────────────────────────────

test('a repeated word is rejected', () => {
  const result = evaluateMove(real('中国'), real('国家'), new Set(['国家']));
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'already-used');
  assert.equal(result.totalScore, 0);
});

test('an invalid connection is rejected with no score', () => {
  const result = evaluateMove(real('中国'), word('干杯', 'gan1 bei1'), new Set());
  assert.equal(result.valid, false);
  assert.equal(result.reason, 'no-connection');
  assert.equal(result.totalScore, 0);
});

test('the total is the points of the best link times the time factor, at every second: 4 × 3 = 12 at most', () => {
  for (const turn of [15, 30, 60]) for (let left = 1; left <= turn; left++) {
    const factor = calcSpeedMultiplier(left, turn);
    assert.equal(evaluateMove(real('中国'), real('国家'), new Set(), left, turn).totalScore, 4 * factor);
    assert.equal(evaluateMove(real('森林'), real('临时'), new Set(), left, turn).totalScore, 3 * factor);
    assert.equal(evaluateMove(real('森林'), real('您好'), new Set(), left, turn).totalScore, 2 * factor);
    assert.equal(evaluateMove(real('森林'), real('您'), new Set(), left, turn).totalScore, 1 * factor);
  }
  assert.deepEqual([30, 21, 20, 11, 10, 1].map(t => evaluateMove(real('中国'), real('国家'), new Set(), t, 30).totalScore), [12, 12, 8, 8, 4, 4]);
  assert.deepEqual([30, 21, 20, 11, 10, 1].map(t => evaluateMove(real('森林'), real('您'), new Set(), t, 30).totalScore), [3, 3, 2, 2, 1, 1]);
});

test('each timer spends exactly one third of its seconds in each tier', () => {
  for (const seconds of [15, 30, 60]) {
    const third = seconds / 3;
    for (let left = seconds; left > 0; left--) {
      assert.equal(calcSpeedMultiplier(left, seconds), left > 2 * third ? 3 : left > third ? 2 : 1);
    }
  }
  assert.equal(calcSpeedMultiplier(0, 30), 1);
  assert.equal(calcSpeedMultiplier(31, 30), 3);
});

test('findValidMoves returns exactly the unused words that connect (computer opponent)', () => {
  const prev = real('中国');
  const pool = [real('国家'), real('过年'), real('火车'), real('多谢'), word('干杯', 'gan1 bei1')];
  const used = new Set(['多谢']);
  const moves = findValidMoves(prev, pool, used).map(m => m.simplified);
  assert.deepEqual(moves, ['国家', '过年', '火车']);   // 国 → 火 huǒ: g / h are both Tongue Body, uo; 多谢 is used
});

test('every move findValidMoves offers from the real dictionary is accepted by evaluateMove, and nothing else is', () => {
  const prev = real('中国');
  const all = [...dictionary.values()];
  const moves = findValidMoves(prev, all, new Set(['中国']));
  assert.ok(moves.length > 500);
  for (const move of moves.slice(0, 500)) assert.equal(evaluateMove(prev, move, new Set(['中国'])).valid, true, move.simplified);
  const offered = new Set(moves.map(m => m.simplified));
  for (const w of all.slice(0, 4000)) {
    if (offered.has(w.simplified) || w.simplified === '中国') continue;
    assert.equal(evaluateMove(prev, w, new Set(['中国'])).valid, false, w.simplified);
  }
});

test('the rules file keeps one implementation: no length bonus, no chengyu bonus, no old points', () => {
  const rules = readFileSync('src/lib/gameRules.ts', 'utf-8');
  assert.ok(!/wordLengthBonus|lengthBonus|chengyuBonus|0\.5/.test(rules.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
});
