import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSyllable, syllableGroup, initialGroup, initialKey, INITIAL_GROUPS } from '../src/lib/pinyin';
import { scoreConnection, findValidMoves, evaluateMove, type WordEntry } from '../src/lib/gameRules';
import { continuationHint } from '../src/lib/continuation';
import { SYLLABLES } from '../src/lib/syllables';

const word = (simplified: string, pinyin: string): WordEntry => ({
  simplified, pinyin, english: '', firstChar: simplified[0], lastChar: simplified[simplified.length - 1],
  wordLength: [...simplified].length, isChengyu: false, hskLevel: null,
});
const link = (a: string, b: string) => scoreConnection(word('甲', a), word('乙', b));

// toneless spellings of the four initials for every final that has all of them (the specification table plus the rest)
const FAMILIES: [string, string[]][] = [
  ['i', ['yi', 'ji', 'qi', 'xi']], ['in', ['yin', 'jin', 'qin', 'xin']], ['ing', ['ying', 'jing', 'qing', 'xing']],
  ['iang', ['yang', 'jiang', 'qiang', 'xiang']], ['üan', ['yuan', 'juan', 'quan', 'xuan']], ['ü', ['yu', 'ju', 'qu', 'xu']],
  ['üe', ['yue', 'jue', 'que', 'xue']], ['ün', ['yun', 'jun', 'qun', 'xun']], ['ia', ['ya', 'jia', 'qia', 'xia']],
  ['ie', ['ye', 'jie', 'qie', 'xie']], ['iao', ['yao', 'jiao', 'qiao', 'xiao']], ['ian', ['yan', 'jian', 'qian', 'xian']],
  ['iou', ['you', 'jiu', 'qiu', 'xiu']], ['iong', ['yong', 'jiong', 'qiong', 'xiong']],
];

test('y is grouped with j q x; the plain vowels stay in their own category', () => {
  assert.deepEqual(INITIAL_GROUPS[3], ['y', 'j', 'q', 'x']);
  assert.equal(syllableGroup(parseSyllable('yue4')!), 4);
  for (const s of ['jue2', 'que1', 'xue3']) assert.equal(syllableGroup(parseSyllable(s)!), 4);
  assert.equal(initialGroup('y'), 4);
  for (const s of ['an1', 'er2', 'ai4', 'ou3', 'e2', 'en1']) assert.equal(syllableGroup(parseSyllable(s)!), 0, s);
  assert.equal(initialKey(parseSyllable('yue4')!), 'y');
  assert.equal(initialKey(parseSyllable('an1')!), '');
});

test('the y flag does not change how a y-syllable is split (the initial stays empty)', () => {
  const s = parseSyllable('yue4')!;
  assert.equal(s.initial, '');
  assert.equal(s.final, 'üe');
  assert.equal(parseSyllable('wu3')!.y, undefined);
  assert.equal(parseSyllable('yue4')!.w, undefined);
});

test('every family: all twelve ordered pairs are valid, related and equal in points, in both directions', () => {
  for (const [final, spellings] of FAMILIES) {
    for (const s of spellings) assert.equal(parseSyllable(s + '1')!.final, final, `${s} has final ${final}`);
    for (const a of spellings) for (const b of spellings) {
      if (a === b) continue;
      const forward = link(`x ${a}1`, `${b}4 x`);                  // tones differ
      assert.equal(forward.type, 'relatedInitial', `${a} → ${b}`);
      assert.equal(forward.points, 1);
    }
  }
});

test('the examples of the specification: yi yin ying yang yuan yu yue', () => {
  const cases: [string, string][] = [['yi1', 'ji4'], ['yin1', 'qin2'], ['ying2', 'xing1'], ['yang2', 'jiang1'], ['yuan2', 'quan2'], ['yu3', 'xu4'], ['yue4', 'jue2']];
  for (const [a, b] of cases) {
    assert.equal(link(`x ${a}`, `${b} x`).type, 'relatedInitial', `${a} → ${b}`);
    assert.equal(link(`x ${b}`, `${a} x`).type, 'relatedInitial', `${b} → ${a} (reverse)`);
  }
});

test('the same initial keeps its tone-based scores (yue → yue)', () => {
  assert.equal(link('yin1 yue4', 'yue4 liang5').type, 'samePronunciation');
  assert.equal(link('yin1 yue4', 'yue2 liang5').type, 'differentTone');
});

test('different finals still do not connect, and neither do the neighbouring groups', () => {
  assert.equal(link('yin1 yue4', 'ji1 e2').type, 'invalid');         // üe vs i
  assert.equal(link('yin1 yue4', 'yuan2 x').type, 'invalid');        // üe vs üan
  assert.equal(link('yin1 yue4', 'jue2').points, 1);
  assert.equal(link('yin1 yue4', 'lüe4').type, 'sameFinal');          // l is in another group: still valid, one point as before
  assert.equal(link('yin1 yue4', 'lüe4').points, 1);
  assert.equal(link('wu3', 'yu3').type, 'invalid');                  // u vs ü
  assert.equal(link('yi1', 'wu3').type, 'invalid');
  assert.equal(link('yue4', 'wei4').type, 'invalid');                // the y group and the w group never meet
});

test('音乐 (yīn yuè): the six continuations of the specification, and 小学 → 月亮 in reverse', () => {
  const yinyue = word('音乐', 'yin1 yue4');
  const cases: [string, string][] = [['月亮', 'yue4 liang5'], ['决定', 'jue2 ding4'], ['缺点', 'que1 dian3'], ['学习', 'xue2 xi2'], ['雪花', 'xue3 hua1'], ['学生', 'xue2 sheng5']];
  for (const [w, p] of cases) {
    const r = evaluateMove(yinyue, word(w, p), new Set(), 30, 30);
    assert.equal(r.valid, true, w);
  }
  assert.equal(scoreConnection(yinyue, word('月亮', 'yue4 liang5')).type, 'samePronunciation');
  assert.equal(scoreConnection(yinyue, word('学习', 'xue2 xi2')).type, 'relatedInitial');
  assert.equal(scoreConnection(word('小学', 'xiao3 xue2'), word('月亮', 'yue4 liang5')).type, 'relatedInitial');
});

test('polyphonic 乐: the reading inside the word decides (音乐 yuè, 快乐 lè)', () => {
  assert.equal(scoreConnection(word('音乐', 'yin1 yue4'), word('学习', 'xue2 xi2')).type, 'relatedInitial');
  assert.equal(scoreConnection(word('快乐', 'kuai4 le4'), word('学习', 'xue2 xi2')).type, 'invalid');
  assert.equal(scoreConnection(word('快乐', 'kuai4 le4'), word('乐意', 'le4 yi4')).type, 'sameCharacter');
  assert.equal(scoreConnection(word('快乐', 'kuai4 le4'), word('乐队', 'yue4 dui4')).type, 'sameCharacter');   // same character wins whatever the reading
});

test('the hint for yuè is the example of the specification', () => {
  const h = continuationHint('yin1 yue4')!;
  assert.equal(h.syllable, 'yuè');
  assert.equal(h.final, 'üe');
  assert.deepEqual(h.initials, ['y', 'j', 'q', 'x']);
  assert.deepEqual(h.spellings, ['yue', 'jue', 'que', 'xue']);
});

test('the hint accepts numbered and tone-marked pinyin and shows the usual finals', () => {
  assert.deepEqual(continuationHint('yīn yuè'), continuationHint('yin1 yue4'));
  assert.equal(continuationHint('hao3 you3')!.final, 'iu');
  assert.equal(continuationHint('hao3 you3')!.spellings.join(' '), 'you jiu qiu xiu');
  assert.equal(continuationHint('xing2 wei2')!.final, 'ui');
  assert.equal(continuationHint('lu:4')!.syllable, 'lǜ');
  assert.equal(continuationHint('er2')!.initials.length, 0);        // bare vowels: final only, as before
  assert.equal(continuationHint('wu3')!.final, 'u');
});

test('hint and validation agree: every syllable the hint names connects, with matching finals, and no listed initial is missing a real syllable', () => {
  const dict = SYLLABLES;
  for (const last of dict) {
    for (const tone of [1, 3]) {
      const h = continuationHint(`xx ${last}${tone}`);
      if (!h) continue;
      for (const sp of h.spellings) {
        for (const t2 of [1, 2, 3, 4]) {
          const r = scoreConnection(word('甲', `x ${last}${tone}`), word('乙', `${sp}${t2} x`));
          assert.ok(['relatedInitial', 'samePronunciation', 'differentTone'].includes(r.type), `${last} → ${sp}${t2} must connect as related (got ${r.type})`);
          const back = scoreConnection(word('乙', `x ${sp}${t2}`), word('甲', `${last}${tone} x`));
          assert.ok(['relatedInitial', 'samePronunciation', 'differentTone'].includes(back.type), `${sp}${t2} → ${last} (reverse)`);
        }
      }
      assert.equal(h.initials.length, h.spellings.length);
    }
  }
});

test('hint and validation agree on the whole dictionary: a word the hint calls related has a matching or related initial', () => {
  const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
  const prev = word('音乐', 'yin1 yue4');
  const hint = continuationHint(prev.pinyin)!;
  const listed = new Set(hint.spellings);
  let related = 0;
  for (const e of dict) {
    const r = scoreConnection(prev, e);
    const first = e.pinyin.split(' ')[0].toLowerCase().replace(/[0-5]$/, '').replace(/u:/g, 'ü');
    if (listed.has(first) && e.simplified[0] !== '乐') {
      assert.ok(['relatedInitial', 'samePronunciation', 'differentTone'].includes(r.type), `${e.simplified} ${e.pinyin}`);
      related++;
    }
    if (r.type === 'relatedInitial') assert.ok(listed.has(first), `${e.simplified} is related but not in the hint`);
  }
  assert.ok(related > 500, `only ${related} related words found`);
});

test('every y/j/q/x syllable that occurs is in one of the families (no syllable is silently left out)', () => {
  const have = new Set(FAMILIES.flatMap(f => f[1]));
  const io = SYLLABLES.filter(s => 'yjqx'.includes(s[0]) && !have.has(s));
  assert.deepEqual(io, ['yo']);                                     // the only syllable without a partner (final io)
  assert.deepEqual(continuationHint('yo1')!.spellings, ['yo']);
});

test('the syllable table is exactly the syllables of the dictionary', () => {
  const dict: { pinyin: string }[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
  const set = new Set<string>();
  const skip = new Set(['r', 'm', 'n', 'ng', 'hm', 'hng', 'ê']);
  for (const { pinyin } of dict) for (const raw of pinyin.split(' ')) {
    const base = raw.toLowerCase().replace(/[0-5]$/, '').replace(/u:/g, 'ü').replace(/v/g, 'ü');
    if (/^[a-zêü]+$/.test(base) && parseSyllable(raw) && !skip.has(base)) set.add(base);
  }
  assert.deepEqual([...SYLLABLES].sort(), [...set].sort());
});

test('client and server use the same functions (the Worker bundles src/lib)', () => {
  const server = readFileSync('party/src/game.ts', 'utf-8');
  assert.match(server, /from '\.\.\/\.\.\/src\/lib\/gameRules'/);
  assert.match(server, /evaluateMove\(/);
  assert.match(server, /findValidMoves\(/);
  const client = readFileSync('src/hooks/useGameState.ts', 'utf-8');
  assert.match(client, /evaluateMove|findValidMoves/);
});

test('the computer only ever answers with moves the rules accept, including the new y links', () => {
  const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
  const prev = dict.find(e => e.simplified === '音乐')!;
  const moves = findValidMoves(prev, dict, new Set(['音乐']));
  for (const m of moves.slice(0, 2000)) assert.notEqual(scoreConnection(prev, m).type, 'invalid');
  for (const w of ['月亮', '决定', '缺点', '学习', '雪花', '学生']) assert.ok(moves.some(m => m.simplified === w), `${w} is a valid move after 音乐`);
});

test('the table shows the hint from continuationHint (same functions as the scoring) and no longer builds its own rule text', () => {
  const table = readFileSync('src/components/TeahouseTable.tsx', 'utf-8');
  assert.match(table, /continuationHint\(current\.pinyin\)/);
  assert.doesNotMatch(table, /relatedInitials|lastSyllableOf/);
  assert.match(table, /Allowed initials \+ final/);
  assert.match(table, /hint\.spellings\.join\(' · '\)/);
  assert.match(table, /<MahjongTile key=\{i\} char=\{i\} small letters \/>/);                 // the initials are tiles
  assert.match(table, /<MahjongTile char=\{hint\.final\} small letters last \/>/);              // the final is a tile of its own
});

test('small phones lose the explanations before the tiles overlap: label and note first, then the spelled syllables, then the whole rule', () => {
  const css = readFileSync('src/components/teahouse.module.css', 'utf-8');
  assert.match(css, /@container \(max-height: 440px\) \{[\s\S]*?\.ruleLabel, \.ruleNote \{ display: none; \}/);
  assert.match(css, /@container \(max-height: 270px\) {[\s\S]*?\.ruleSpellings { display: none; }/);
  assert.match(css, /@container \(max-height: 200px\) \{[\s\S]*?\.gloss, \.rule \{ display: none; \}/);
});
