import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSyllable, firstSyllableOf, lastSyllableOf, initialGroup, relatedInitials, INITIAL_GROUPS } from '../src/lib/pinyin';

const parse = (s: string) => parseSyllable(s);
const sound = (s: string) => { const p = parse(s); return p && `${p.initial || '∅'}|${p.final}|${p.tone}`; };

test('splits plain and compound initials', () => {
  assert.equal(sound('ba1'), 'b|a|1');
  assert.equal(sound('zhong1'), 'zh|ong|1');
  assert.equal(sound('chuang2'), 'ch|uang|2');
  assert.equal(sound('shuai4'), 'sh|uai|4');
  assert.equal(sound('ren2'), 'r|en|2');
  assert.equal(sound('zi3'), 'z|-i|3');
});

test('zero-initial syllables have an empty initial', () => {
  assert.equal(sound('a1'), '∅|a|1');
  assert.equal(sound('ai4'), '∅|ai|4');
  assert.equal(sound('er2'), '∅|er|2');
  assert.equal(sound('ou3'), '∅|ou|3');
  assert.equal(sound('en1'), '∅|en|1');
});

test('orthographic y is normalised to a zero initial with the full final', () => {
  assert.equal(sound('yi1'), '∅|i|1');
  assert.equal(sound('ya2'), '∅|ia|2');
  assert.equal(sound('ye4'), '∅|ie|4');
  assert.equal(sound('yao4'), '∅|iao|4');
  assert.equal(sound('you3'), '∅|iou|3');
  assert.equal(sound('yan3'), '∅|ian|3');
  assert.equal(sound('yin1'), '∅|in|1');
  assert.equal(sound('yang2'), '∅|iang|2');
  assert.equal(sound('ying2'), '∅|ing|2');
  assert.equal(sound('yong3'), '∅|iong|3');
  assert.equal(sound('yu2'), '∅|ü|2');
  assert.equal(sound('yue4'), '∅|üe|4');
  assert.equal(sound('yuan2'), '∅|üan|2');
  assert.equal(sound('yun2'), '∅|ün|2');
});

test('orthographic w is normalised to a zero initial with the full final', () => {
  assert.equal(sound('wu3'), '∅|u|3');
  assert.equal(sound('wa1'), '∅|ua|1');
  assert.equal(sound('wo3'), '∅|uo|3');
  assert.equal(sound('wai4'), '∅|uai|4');
  assert.equal(sound('wei4'), '∅|uei|4');
  assert.equal(sound('wan3'), '∅|uan|3');
  assert.equal(sound('wen4'), '∅|uen|4');
  assert.equal(sound('wang2'), '∅|uang|2');
  assert.equal(sound('weng1'), '∅|ueng|1');
});

test('u after j, q, x is read as ü', () => {
  assert.equal(sound('ju1'), 'j|ü|1');
  assert.equal(sound('qu4'), 'q|ü|4');
  assert.equal(sound('xue2'), 'x|üe|2');
  assert.equal(sound('quan2'), 'q|üan|2');
  assert.equal(sound('jun1'), 'j|ün|1');
});

test('ü is accepted as ü, u: and v, and stays distinct from u after n and l', () => {
  for (const spelling of ['lu:4', 'lü4', 'lv4']) assert.equal(sound(spelling), 'l|ü|4');
  assert.equal(sound('nu:e4'), 'n|üe|4');
  assert.equal(sound('lu4'), 'l|u|4');
  assert.notEqual(parse('lu:4')!.final, parse('lu4')!.final);
});

test('contracted finals iu, ui, un are expanded so they equal their full forms', () => {
  assert.equal(parse('jiu3')!.final, parse('you3')!.final);   // iou
  assert.equal(parse('dui4')!.final, parse('wei4')!.final);   // uei
  assert.equal(parse('dun4')!.final, parse('wen4')!.final);   // uen
});

test('the apical vowel of zhi chi shi ri zi ci si is its own final, distinct from i', () => {
  for (const s of ['zhi1', 'chi2', 'shi4', 'ri4', 'zi3', 'ci2', 'si4']) assert.equal(parse(s)!.final, '-i');
  assert.equal(parse('bi3')!.final, 'i');
  assert.equal(parse('yi1')!.final, 'i');
  assert.equal(parse('ji4')!.final, 'i');
});

test('tones, including the neutral tone', () => {
  assert.equal(parse('ma1')!.tone, 1);
  assert.equal(parse('ma4')!.tone, 4);
  assert.equal(parse('ma5')!.tone, 5);
  assert.equal(parse('ma0')!.tone, 5);
  assert.equal(parse('ma')!.tone, 5);
});

test('numbered and tone-marked pinyin parse the same', () => {
  assert.deepEqual(parse('guó'), parse('guo2'));
  assert.deepEqual(parse('jiān'), parse('jian1'));
  assert.deepEqual(parse('lǜ'), parse('lu:4'));
  assert.deepEqual(parse('yuè'), parse('yue4'));
  assert.deepEqual(parse('Zhong1'), parse('zhong1'));   // proper nouns are capitalised in CC-CEDICT
});

test('syllabic consonants; the erhua r and yo are no syllables of the game', () => {
  assert.equal(sound('m2'), '∅|m|2');
  assert.equal(sound('ng2'), '∅|ng|2');
  assert.equal(parse('r5'), null);                       // the erhua r belongs to the syllable before it, it is not er
  assert.equal(sound('er2'), '∅|er|2');                  // a real er stays er
  assert.equal(parse('yo1'), null);                      // yo is excluded: no word starts with it, so it never links
  assert.equal(parse('yo5'), null);
});

test('an erhua r at the end is ignored when a word is read: 一下儿 ends in xià, 花儿 (hua1 er2) in ér', () => {
  assert.deepEqual(lastSyllableOf('yi1 xia4 r5'), parse('xia4'));
  assert.deepEqual(lastSyllableOf('yi1 xia4 r'), parse('xia4'));
  assert.deepEqual(lastSyllableOf('hua1 er2'), parse('er2'));
  assert.deepEqual(firstSyllableOf('yi1 xia4 r5'), parse('yi1'));
});

test('rejects things that are not Mandarin syllables', () => {
  for (const bad of ['', 'xyz1', 'bu0u', 'zhq3', 'iu1x']) assert.equal(parse(bad), null, bad);
});

test('first and last syllable of a word', () => {
  assert.deepEqual(firstSyllableOf('zhong1 yao4'), parse('zhong1'));
  assert.deepEqual(lastSyllableOf('zhong1 yao4'), parse('yao4'));
  assert.deepEqual(firstSyllableOf('yi1'), lastSyllableOf('yi1'));
});

test('the four groups: Labial b p m f w, Tongue Tip d t n l z c s, Retroflex zh ch sh r, Tongue Body j q x g k h y; no initial is its own category', () => {
  assert.deepEqual(INITIAL_GROUPS.map(g => [...g]), [['b', 'p', 'm', 'f', 'w'], ['d', 't', 'n', 'l', 'z', 'c', 's'], ['zh', 'ch', 'sh', 'r'], ['j', 'q', 'x', 'g', 'k', 'h', 'y']]);
  for (const i of 'bpmfw') assert.equal(initialGroup(i), 1, i);
  for (const i of ['d', 't', 'n', 'l', 'z', 'c', 's']) assert.equal(initialGroup(i), 2, i);
  for (const i of ['zh', 'ch', 'sh', 'r']) assert.equal(initialGroup(i), 3, i);
  for (const i of 'jqxgkhy') assert.equal(initialGroup(i), 4, i);
  assert.equal(initialGroup(''), 0);
  assert.deepEqual(relatedInitials('zh'), ['zh', 'ch', 'sh', 'r']);
  assert.deepEqual(relatedInitials('z'), ['d', 't', 'n', 'l', 'z', 'c', 's']);
  assert.deepEqual(relatedInitials('f'), ['b', 'p', 'm', 'f', 'w']);
  assert.deepEqual(relatedInitials(''), []);
});

test('every syllable in the dictionary parses', () => {
  const dict: { pinyin: string }[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
  const failures = new Set<string>();
  for (const { pinyin } of dict) for (const syl of pinyin.split(' ')) if (!parseSyllable(syl)) failures.add(syl);
  // The only syllables the game does not read: a separate erhua r (it belongs to the syllable before it) and yo (no word starts with it)
  assert.deepEqual([...failures].sort(), ['r5', 'yo1', 'yo5']);
});
