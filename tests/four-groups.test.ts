import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateMove, findValidMoves, scoreConnection, type WordEntry } from '../src/lib/gameRules';
import { continuationHint } from '../src/lib/continuation';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { followerCounts, pickNewChainWord } from '../src/lib/newChain';
import { GROUP_NAMES, INITIAL_GROUPS, FINAL_PAIRS, firstSyllableOf, initialKey, parseSyllable, similarFinal, syllableGroup } from '../src/lib/pinyin';
import { SYLLABLES } from '../src/lib/syllables';
import { GROUPS_TEXT } from '../src/lib/howToPlay';

// GAME-10: four groups. Retroflex (zh ch sh r) is no longer part of Tongue Tip (d t n l z c s); two groups never link by sound,
// whatever their finals. The character rule (tier 4) still comes first for words with two or more syllables.

const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
const byWord = new Map(dict.map(w => [w.simplified, w]));
const real = (w: string) => { const e = byWord.get(w); assert.ok(e, w); return e; };
const read = (p: string) => readFileSync(p, 'utf-8');

test('the groups: Labial b p m f w · Tongue Tip d t n l z c s · Retroflex zh ch sh r · Tongue Body j q x g k h y', () => {
  assert.deepEqual(INITIAL_GROUPS.map(g => g.join(' ')), ['b p m f w', 'd t n l z c s', 'zh ch sh r', 'j q x g k h y']);
  assert.deepEqual([...GROUP_NAMES], ['Labial / 唇音', 'Tongue Tip / 舌尖音', 'Retroflex / 卷舌音', 'Tongue Body / 舌面音']);
  assert.deepEqual(GROUPS_TEXT, ['Labial / 唇音: b p m f w', 'Tongue Tip / 舌尖音: d t n l z c s', 'Retroflex / 卷舌音: zh ch sh r', 'Tongue Body / 舌面音: j q x g k h y']);
  assert.equal(new Set(INITIAL_GROUPS.flat()).size, 23);   // every initial is in exactly one group
});

test('the hint names only the initials of the group: 细腻 ni → d t n l, zi → z c s, 城市 shi → zh ch sh r, 快乐 le → d t n l z c s, 火车 che → zh ch sh r', () => {
  const cases: [string, string, string[], string[], string][] = [
    ['细腻', 'ni', ['d', 't', 'n', 'l'], ['di', 'ti', 'ni', 'li'], 'Tongue Tip / 舌尖音'],
    ['孩子', 'zi', ['z', 'c', 's'], ['zi', 'ci', 'si'], 'Tongue Tip / 舌尖音'],
    ['城市', 'shi', ['zh', 'ch', 'sh', 'r'], ['zhi', 'chi', 'shi', 'ri'], 'Retroflex / 卷舌音'],
    ['快乐', 'le', ['d', 't', 'n', 'l', 'z', 'c', 's'], ['de', 'te', 'ne', 'le', 'ze', 'ce', 'se'], 'Tongue Tip / 舌尖音'],
    ['火车', 'che', ['zh', 'ch', 'sh', 'r'], ['zhe', 'che', 'she', 're'], 'Retroflex / 卷舌音'],
  ];
  for (const [w, last, initials, spellings, group] of cases) {
    const h = continuationHint(real(w).pinyin, real(w).lastChar)!;
    assert.equal(h.group, group, w);
    assert.deepEqual(h.initials, initials, `${w} (${last})`);
    assert.deepEqual(h.spellings, spellings, `${w} (${last})`);
    assert.equal(h.additional, undefined, w);
  }
});

test('at most seven initial tiles, for every syllable and every word of the dictionary', () => {
  for (const sp of SYLLABLES) {
    const h = continuationHint(`x1 ${sp}1`);
    if (h) assert.ok(h.initials.length <= 7 && h.spellings.length <= 7, sp);
  }
  let widest = 0;
  for (const w of dict) {
    const h = continuationHint(w.pinyin, w.lastChar);
    if (h) { assert.ok(h.initials.length <= 7, w.simplified); widest = Math.max(widest, h.initials.length); }
  }
  assert.equal(widest, 7);
  assert.ok(INITIAL_GROUPS.every(g => g.length <= 7));
});

test('no sound bridge between two groups: for every pair of syllables of different groups the score is 0, with the same or a similar final too', () => {
  const syllables = SYLLABLES.filter(s => parseSyllable(s + '1'));
  let crossFinal = 0;
  for (const a of syllables) for (const b of syllables) {
    const A = parseSyllable(a + '1')!, B = parseSyllable(b + '1')!;
    if (syllableGroup(A) === syllableGroup(B)) continue;
    const sameOrSimilar = A.final === B.final || similarFinal(A.final) === B.final;
    const r = scoreConnection(entry(`x1 ${a}1`), entry(`${b}2 x1`));
    assert.equal(r.points, 0, `${a} → ${b}`);
    if (sameOrSimilar) crossFinal++;
  }
  assert.ok(crossFinal > 1500, `${crossFinal} cross-group pairs with a matching final were checked`);
  assert.ok(FINAL_PAIRS.length === 8);
});

test('Retroflex against Tongue Tip, in every direction: zi ↔ zhi, ci ↔ chi, si ↔ shi, zu ↔ zhu, ze ↔ zhe, zan ↔ zhang', () => {
  for (const [tip, retro] of [['zi', 'zhi'], ['ci', 'chi'], ['si', 'shi'], ['zu', 'zhu'], ['ze', 'zhe'], ['zan', 'zhang'], ['sou', 'shou'], ['cong', 'chong'], ['ru', 'lu'], ['rou', 'nou']]) {
    for (const [a, b] of [[tip, retro], [retro, tip]]) {
      if (!SYLLABLES.includes(a) || !SYLLABLES.includes(b)) continue;
      assert.equal(scoreConnection(entry(`x1 ${a}1`), entry(`${b}4 x1`)).points, 0, `${a} → ${b}`);
    }
  }
  // inside one group they still link, with the same and the similar final
  assert.equal(scoreConnection(entry('x1 zhi1'), entry('shi4 x1')).points, 2);
  assert.equal(scoreConnection(entry('x1 zi1'), entry('si4 x1')).points, 2);
  assert.equal(scoreConnection(entry('x1 zhan1'), entry('chang2 x1')).points, 2);
  assert.equal(scoreConnection(entry('x1 zan1'), entry('cang2 x1')).points, 2);
});

test('words: 城市 → 是 (shi → shi) links as a one-character word, 城市 → 四 / 紫 do not; 孩子 → 字 links, 孩子 → 是 does not', () => {
  assert.deepEqual(scoreConnection(real('城市'), real('是')), { type: 'samePronunciation', points: 1 });
  assert.equal(scoreConnection(real('城市'), real('四')).points, 0);
  assert.equal(scoreConnection(real('城市'), real('紫')).points, 0);
  assert.deepEqual(scoreConnection(real('孩子'), real('字')), { type: 'differentTone', points: 1 });
  assert.equal(scoreConnection(real('孩子'), real('是')).points, 0);
  assert.equal(scoreConnection(real('孩子'), real('四')).points, 1);   // zi → si: both Tongue Tip, the same final -i
});

test('the character comes first: 人参 (shen) → 参加 (can) is 4 points although sh and c are in two groups', () => {
  assert.deepEqual(scoreConnection(real('人参'), real('参加')), { type: 'sameCharacter', points: 4 });
  assert.equal(evaluateMove(real('人参'), real('参加'), new Set(['人参']), 30, 30).totalScore, 10);
  assert.equal(scoreConnection(real('银行'), real('行走')).points, 4);   // háng → xíng, the same character
});

test('every follow-up of a word that ends in a Retroflex or Tongue Tip syllable is in its own group (or the same character)', () => {
  for (const w of ['城市', '火车', '孩子', '细腻', '快乐', '什么']) {
    const prev = real(w);
    const last = parseSyllable(prev.pinyin.split(' ').at(-1)!)!;
    const moves = findValidMoves(prev, dict, new Set([w]));
    assert.ok(moves.length > 100, w);
    for (const m of moves) {
      const first = firstSyllableOf(m.pinyin)!;
      const sameChar = m.firstChar === prev.lastChar;
      const ok = sameChar || syllableGroup(first) === syllableGroup(last) || (w === '什么' && ['b', 'p', 'm', 'f', 'w'].includes(initialKey(first)));
      assert.ok(ok, `${w} → ${m.simplified}`);
    }
  }
});

test('the computer, New Chain and the counting use the same four groups', () => {
  const prev = real('城市');
  const used = new Set(['城市']);
  const valid = new Set(findValidMoves(prev, dict, used).map(m => m.simplified));
  for (let i = 0; i < 100; i++) assert.ok(valid.has(pickComputerMove(prev, dict, used)!.simplified));
  for (const w of ['城市', '火车', '孩子', '细腻', '人参', '快乐', '广播']) {
    const word = real(w);
    assert.equal(followerCounts(dict, word, new Set([w])).all, findValidMoves(word, dict, new Set([w])).length, w);
  }
  const start = pickNewChainWord(dict, new Set(['城市']))!;
  assert.ok(followerCounts(dict, start, new Set(['城市'])).all > 0);
  assert.match(read('src/lib/newChain.ts'), /compatible\(last, syllable, lastChar\)/);   // the counting asks the one rule
});

test('the rule has one implementation (browser, Worker, hint) and the texts name the four groups', () => {
  assert.match(read('src/lib/gameRules.ts'), /compatible\(a, b, prev\.lastChar\)/);
  assert.match(read('src/lib/continuation.ts'), /compatible\(last, e\.syllable, lastChar\)/);
  assert.match(read('party/src/game.ts'), /from '\.\.\/\.\.\/src\/lib\/gameRules'/);
  const rules = read('PINYIN-RULES.md');
  assert.match(rules, /\| Retroflex \/ 卷舌音 \| zh ch sh r \|/);
  assert.match(rules, /\| Tongue Tip \/ 舌尖音 \| d t n l z c s \|/);
  assert.match(rules, /z c s never link to zh ch sh r/);
  assert.doesNotMatch(rules, /d t n l z c s zh ch sh r/);
  assert.match(read('src/components/academy/RulesReference.tsx'), /GROUPS_TEXT\.map\(g => <li key=\{g\}>\{g\}/);
  assert.match(read('DESIGN-SYSTEM.md'), /Retroflex \/ 卷舌音, Tongue Body \/ 舌面音; at most seven initial stones/);
});

function entry(pinyin: string): WordEntry {
  const n = pinyin.split(' ').length;
  const chars = Array.from({ length: n }, (_, i) => String.fromCodePoint(0x5000 + (entryCounter++) + i * 0));
  return { simplified: chars.join(''), pinyin, english: '', firstChar: chars[0], lastChar: chars[n - 1], wordLength: n, isChengyu: false, hskLevel: null };
}
let entryCounter = 0;
