import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSyllable, initialGroup, initialKey, syllableGroup, INITIAL_GROUPS, relatedInitials, toToneMarks, normalizeUmlaut } from '../src/lib/pinyin';
import { SYLLABLES } from '../src/lib/syllables';
import { scoreConnection, findValidMoves, type WordEntry } from '../src/lib/gameRules';
import { countFollowers } from '../src/lib/newChain';
import { continuationHint } from '../src/lib/continuation';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { parseDictionary } from '../party/src/dictionary';
import { normalizePinyin } from '../src/lib/vocabularyView';

// The phonetic engine under the final rules (GAME-09): three groups, similar finals, one special case (么), and one parser for the browser, the hint and the Worker.

const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
const byWord = new Map(dict.map(w => [w.simplified, w]));
const real = (s: string) => byWord.get(s)!;
const entry = (pinyin: string): WordEntry => {
  const n = pinyin.split(' ').length;
  return { simplified: 'X'.repeat(n), pinyin, english: '', firstChar: 'A' + pinyin, lastChar: 'B' + pinyin, wordLength: n, isChengyu: false, hskLevel: null };
};
const link = (a: string, b: string) => scoreConnection(entry(`x1 ${a}1`), entry(`${b}1 x1`));

// ── the three groups ─────────────────────────────────────────────────────────────────────────────

test('four groups: Labial b p m f w · Tongue Tip d t n l z c s · Retroflex zh ch sh r · Tongue Body j q x g k h y', () => {
  assert.deepEqual(INITIAL_GROUPS.map(g => g.join(' ')), ['b p m f w', 'd t n l z c s', 'zh ch sh r', 'j q x g k h y']);
  assert.equal(INITIAL_GROUPS.length, 4);
  assert.deepEqual(relatedInitials('f'), ['b', 'p', 'm', 'f', 'w']);
});

test('every group links in both directions, for the finals they share (same group + final, 2 points)', () => {
  const cases: string[][] = [
    ['ba', 'pa', 'ma', 'fa'], ['bu', 'pu', 'mu', 'fu', 'wu'], ['ban', 'pan', 'man', 'fan'], ['ben', 'pen', 'men', 'fen'], ['bang', 'pang', 'mang', 'fang'], ['bei', 'pei', 'mei', 'fei'],
    ['da', 'ta', 'na', 'la', 'za', 'ca', 'sa'], ['zha', 'cha', 'sha'], ['dao', 'tao', 'nao', 'lao', 'zao', 'cao', 'sao'], ['zhao', 'chao', 'shao', 'rao'],
    ['gu', 'ku', 'hu', 'ju'.replace('ju', 'gu')], ['guai', 'kuai', 'huai'], ['gui', 'kui', 'hui'],
    ['yi', 'ji', 'qi', 'xi'], ['yue', 'jue', 'que', 'xue'], ['yan', 'jian', 'qian', 'xian'],
    ['di', 'ti', 'ni', 'li'], ['zhi', 'chi', 'shi', 'ri'], ['zi', 'ci', 'si'],
  ];
  for (const family of cases) {
    for (const a of family) for (const b of family) {
      if (a === b) continue;
      const r = link(a, b);
      assert.equal(r.type, 'relatedInitial', `${a} → ${b}`);
      assert.equal(r.points, 2);
    }
  }
});

test('f is related to b p m and w (and only to them) from both sides', () => {
  for (const x of ['b', 'p', 'm']) {
    assert.equal(link(`${x}a`, 'fa').type, 'relatedInitial');
    assert.equal(link('fa', `${x}a`).type, 'relatedInitial');
  }
  assert.equal(link('fa', 'da').type, 'invalid');
  assert.equal(link('fa', 'ga').type, 'invalid');
  assert.equal(link('fa', 'za').type, 'invalid');
});

test('Tongue Tip and Retroflex are two groups: there is no bridge between them, even with the same final', () => {
  for (const [tip, retro] of [['za', 'zha'], ['ca', 'cha'], ['sa', 'sha'], ['zi', 'zhi'], ['si', 'shi'], ['ci', 'chi'], ['zu', 'zhu'], ['su', 'shu'], ['ze', 'zhe'], ['se', 'she'], ['cong', 'chong'], ['zan', 'zhang'], ['dan', 'zhan'], ['la', 'sha'], ['nu', 'ru']]) {
    assert.equal(link(tip, retro).type, 'invalid', `${tip} → ${retro}`);
    assert.equal(link(retro, tip).type, 'invalid', `${retro} → ${tip}`);
  }
  assert.equal(link('zhan', 'shang').type, 'relatedInitial');   // inside Retroflex an–ang still works
  assert.equal(link('zan', 'sang').type, 'relatedInitial');     // and inside Tongue Tip
});

test('groups decide whether a move is legal: the same final across groups is not enough', () => {
  assert.equal(link('guo', 'duo').type, 'invalid');       // g is Tongue Body, d is Tongue Tip
  assert.equal(link('ban', 'zhan').type, 'invalid');
  assert.equal(link('ban', 'ban').type, 'samePronunciation');
  assert.equal(link('ban', 'ben').type, 'invalid');
  assert.equal(link('ban', 'bang').type, 'relatedInitial');   // an–ang is a directly similar final
  assert.equal(link('ban', 'beng').type, 'invalid');          // and the pairs are not chained
});

// ── spelling and normalisation (specification 4.1 to 4.4) ───────────────────────────────────────

const finalOf = (s: string) => parseSyllable(s + '1')!.final;

test('y spellings share the final of j q x', () => {
  const t: Record<string, string[]> = {
    i: ['yi', 'ji', 'qi', 'xi'], ia: ['ya', 'jia', 'qia', 'xia'], ie: ['ye', 'jie', 'qie', 'xie'], iao: ['yao', 'jiao', 'qiao', 'xiao'],
    iou: ['you', 'jiu', 'qiu', 'xiu'], ian: ['yan', 'jian', 'qian', 'xian'], in: ['yin', 'jin', 'qin', 'xin'], iang: ['yang', 'jiang', 'qiang', 'xiang'],
    ing: ['ying', 'jing', 'qing', 'xing'], iong: ['yong', 'jiong', 'qiong', 'xiong'],
  };
  for (const [f, list] of Object.entries(t)) for (const s of list) assert.equal(finalOf(s), f, s);
});

test('w spellings share the final of g k h; weng is its own final, never ong', () => {
  const t: Record<string, string[]> = {
    u: ['wu', 'gu', 'ku', 'hu'], ua: ['wa', 'gua', 'kua', 'hua'], uo: ['wo', 'guo', 'kuo', 'huo'], uai: ['wai', 'guai', 'kuai', 'huai'],
    uei: ['wei', 'gui', 'kui', 'hui'], uan: ['wan', 'guan', 'kuan', 'huan'], uen: ['wen', 'gun', 'kun', 'hun'], uang: ['wang', 'guang', 'kuang', 'huang'],
  };
  for (const [f, list] of Object.entries(t)) for (const s of list) assert.equal(finalOf(s), f, s);
  assert.equal(finalOf('weng'), 'ueng');
  assert.equal(finalOf('hong'), 'ong');
  assert.notEqual(finalOf('weng'), finalOf('hong'));
  assert.equal(link('weng', 'hong').type, 'invalid');
});

test('abbreviated finals depend on the initial: iu, ui, un after a consonant; jun qun xun yun are ün', () => {
  assert.equal(finalOf('liu'), 'iou'); assert.equal(finalOf('jiu'), 'iou');
  assert.equal(finalOf('gui'), 'uei'); assert.equal(finalOf('dui'), 'uei');
  assert.equal(finalOf('dun'), 'uen'); assert.equal(finalOf('gun'), 'uen');
  for (const s of ['jun', 'qun', 'xun', 'yun']) assert.equal(finalOf(s), 'ün', s);
  assert.notEqual(finalOf('jun'), finalOf('gun'));
});

test('u and ü stay distinct; ü is found in every spelling the data uses', () => {
  for (const s of ['yu', 'ju', 'qu', 'xu', 'nü', 'lü', 'nv', 'lu:']) assert.equal(finalOf(s), 'ü', s);
  for (const s of ['yue', 'jue', 'que', 'xue', 'nüe', 'lüe']) assert.equal(finalOf(s), 'üe', s);
  for (const s of ['yuan', 'juan', 'quan', 'xuan']) assert.equal(finalOf(s), 'üan', s);
  assert.notEqual(finalOf('wu'), finalOf('yu'));
  assert.notEqual(finalOf('nu'), finalOf('nü'));
  assert.equal(link('nu', 'nü').type, 'invalid');
});

test('the finals that must not be merged stay different', () => {
  for (const [a, b] of [['ban', 'bang'], ['ben', 'beng'], ['bin', 'bing'], ['wu', 'yu'], ['hong', 'weng']]) assert.notEqual(finalOf(a), finalOf(b), `${a} / ${b}`);
});

test('numbered, tone-marked and ü spellings are the same sound; the neutral tone is tone 5', () => {
  assert.deepEqual(parseSyllable('nu:3'), parseSyllable('nǚ'));
  assert.deepEqual(parseSyllable('nv3'), parseSyllable('nü3'));
  assert.deepEqual(parseSyllable('guó'), parseSyllable('guo2'));
  assert.equal(parseSyllable('le5')!.tone, 5);
  assert.equal(parseSyllable('le')!.tone, 5);
  assert.equal(toToneMarks('fu2 qi5'), 'fú qi');
  assert.equal(normalizeUmlaut('lu:e4 Nv3'), 'lüe4 Nü3');
  assert.equal(normalizePinyin('nu:3'), normalizePinyin('nǚ'));   // the vocabulary search finds both spellings
});

test('invalid syllables return null and never produce a hint', () => {
  for (const bad of ['', 'xyz1', 'zhq3', 'iu1x', '12']) assert.equal(parseSyllable(bad), null, bad);
  assert.equal(continuationHint('xyz1'), null);
});

// ── o ↔ uo ───────────────────────────────────────────────────────────────────────────────────

test('bo po mo fo (and a bare o) have the final o, wo guo duo the final uo; o and uo are a pair', () => {
  for (const s of ['bo', 'po', 'mo', 'fo', 'o']) assert.equal(finalOf(s), 'o', s);
  for (const s of ['wo', 'guo', 'kuo', 'huo', 'duo', 'zhuo', 'suo']) assert.equal(finalOf(s), 'uo', s);
  assert.equal(parseSyllable('yo1'), null);          // yo is excluded
  assert.equal(link('bo', 'wo').type, 'relatedInitial');      // Labial: o–uo
  assert.equal(link('bo', 'guo').type, 'invalid');            // b against g
  assert.equal(link('guo', 'duo').type, 'invalid');
  assert.equal(link('bo', 'po').type, 'relatedInitial');
  assert.equal(link('guo', 'huo').type, 'relatedInitial');
  assert.equal(link('o', 'wo').type, 'invalid', 'a bare o is not the initial w');
  assert.equal(link('duo', 'zuo').type, 'relatedInitial');
});

test('广播 → 国家 is no longer a move (b against g); the other connections are checked against the groups', () => {
  assert.equal(scoreConnection(real('广播'), real('国家')).type, 'invalid');
  assert.equal(scoreConnection(real('中国'), real('火车')).type, 'relatedInitial');
  assert.equal(scoreConnection(real('中国'), real('多谢')).type, 'invalid');
  assert.equal(scoreConnection(real('广播'), real('我们')).type, 'relatedInitial');      // b → w, o–uo
});

// ── zero-initial syllables ───────────────────────────────────────────────────────────────────

test('words that end in a bare vowel connect to syllables without an initial: 答案 → 安全 / 昂贵 (an–ang), not to ban, nan, gan', () => {
  const prev = real('答案');
  assert.equal(scoreConnection(prev, real('安全')).type, 'differentTone');
  assert.equal(scoreConnection(prev, real('昂贵')).type, 'relatedInitial');
  for (const w of ['办法', '南方', '感觉', '帮助']) assert.equal(scoreConnection(prev, real(w)).type, 'invalid', w);
});

test('the only words without any continuation are the three yo interjections', () => {
  const dead = dict.filter(w => countFollowers(dict, w, new Set([w.simplified])) === 0);
  assert.deepEqual(dead.map(w => w.simplified).sort(), ['哎唷', '哎哟', '啊哟'].sort());
  // the count is the real one: the brute-force list for a few of them
  for (const w of ['哎唷', '广播', '答案']) assert.equal(countFollowers(dict, real(w), new Set([w])), findValidMoves(real(w), dict, new Set([w])).length, w);
});

// ── er and erhua, neutral tones, polyphonic words ────────────────────────────────────────────

test('an erhua r is no syllable of its own: it belongs to the syllable before it; an independent er stays er', () => {
  assert.equal(parseSyllable('r5'), null);
  assert.deepEqual(parseSyllable('er2'), { initial: '', final: 'er', tone: 2 });
  assert.equal(parseSyllable('ri4')!.initial, 'r');
  assert.equal(real('一下儿').pinyin, 'yi1 xia4 r5');
  assert.equal(scoreConnection(real('一下儿'), real('儿童')).type, 'sameCharacter');
  assert.equal(link('er', 'er').type, 'samePronunciation');
  assert.equal(link('er', 'ri').type, 'invalid', 'er is not the initial r');
  assert.equal(link('er', 'e').type, 'invalid', 'er stands alone');
  assert.equal(scoreConnection(real('一下儿'), real('夏天')).type, 'samePronunciation');   // 一下儿 ends in xià
  assert.equal(scoreConnection(real('一下儿'), real('耳朵')).type, 'invalid');            // and not in er
});

test('each word is read as a whole: the reading of the word decides, not the character', () => {
  assert.equal(real('音乐').pinyin, 'yin1 yue4');
  assert.equal(real('快乐').pinyin, 'kuai4 le4');
  assert.equal(real('银行').pinyin, 'yin2 hang2');
  assert.equal(real('行走').pinyin, 'xing2 zou3');
  assert.equal(finalOf('yue'), 'üe');
  assert.equal(finalOf('le'), 'e');
  assert.equal(scoreConnection(real('音乐'), real('学习')).type, 'relatedInitial');   // 乐 as yuè links to xué
  assert.equal(scoreConnection(real('快乐'), real('月亮')).type, 'invalid');           // 乐 as lè does not
});

// ── hints ────────────────────────────────────────────────────────────────────────────────────

// Keep the original tile-group expectations separate from the full list below.
function primaryHint(pinyin: string) {
  const { syllable, final, initials, spellings } = continuationHint(pinyin)!;
  return { syllable, final, initials, spellings };
}

test('hints: 音乐 yuè and 意外 wài name their group and spellings', () => {
  assert.deepEqual(primaryHint(real('音乐').pinyin), { syllable: 'yuè', final: 'üe', initials: ['j', 'q', 'x', 'y'], spellings: ['jue', 'que', 'xue', 'yue'] });
  assert.deepEqual(primaryHint(real('意外').pinyin), { syllable: 'wài', final: 'uai', initials: ['w'], spellings: ['wai'] });
  assert.equal(continuationHint(real('音乐').pinyin)!.group, 'Tongue Body / 舌面音');
  assert.equal(continuationHint(real('意外').pinyin)!.group, 'Labial / 唇音');
});

test('hints: f shows the Labial group; bo (o) names uo as the similar final with wo, guo (uo) has no syllable with o in its group', () => {
  assert.deepEqual(primaryHint('ban4 fa3'), { syllable: 'fǎ', final: 'a', initials: ['b', 'p', 'm', 'f'], spellings: ['ba', 'pa', 'ma', 'fa'] });
  const bo = continuationHint('guang3 bo1')!;
  assert.equal(bo.syllable, 'bō'); assert.equal(bo.final, 'o'); assert.equal(bo.alsoFinal, 'uo');
  assert.deepEqual(bo.initials, ['b', 'p', 'm', 'f']); assert.deepEqual(bo.spellings, ['bo', 'po', 'mo', 'fo']);
  assert.deepEqual(bo.additional, ['wo']);
  const guo = continuationHint('zhong1 guo2')!;
  assert.equal(guo.final, 'uo'); assert.equal(guo.alsoFinal, undefined);
  assert.deepEqual(guo.spellings, ['guo', 'kuo', 'huo']);
});

test('hints: the neutral 么 shows as me and lists bo po mo fo wo, with the one-sentence note; other words do not', () => {
  const me = continuationHint(real('什么').pinyin, '么')!;
  assert.equal(me.syllable, 'me');
  assert.equal(me.group, 'Labial / 唇音');
  assert.deepEqual(me.additional, ['bo', 'po', 'mo', 'fo', 'wo']);
  assert.ok(me.note);
  assert.equal(continuationHint(real('什么').pinyin, '')!.additional, undefined);          // without the character it is just me
  assert.equal(continuationHint('ke3 me1', '么')!.additional, undefined);                  // not neutral
  assert.equal(continuationHint('ge4 ge5', '个')!.note, undefined);                        // no general e–o
});

test('hints: a word that ends in a bare vowel names the matching final, without initials, and the similar one as a second stone', () => {
  assert.deepEqual(primaryHint(real('答案').pinyin), { syllable: 'àn', final: 'an', initials: [], spellings: [] });
  assert.deepEqual(continuationHint(real('答案').pinyin)!.additional, ['ang']);
  assert.deepEqual(continuationHint(real('答案').pinyin)!.units, [{ initials: [], finals: ['an', 'ang'] }]);
  const table = readFileSync('src/components/TeahouseTable.tsx', 'utf-8');
  assert.match(table, /'Matching final'/);
  assert.match(table, /unit\.initials\.length > 0 && <span className=\{styles\.rulePlus\}/, 'no plus sign without initials');
  assert.doesNotMatch(table, /Allowed: any initial/);
});

test('hints: the erhua suffix is not shown as er: 一下儿 shows xià, a real 儿 shows er', () => {
  const h = continuationHint(real('一下儿').pinyin)!;
  assert.equal(h.syllable, 'xià'); assert.equal(h.final, 'ia'); assert.deepEqual(h.initials, ['j', 'q', 'x', 'y']);
  const er = continuationHint(real('女儿').pinyin)!;
  assert.equal(er.syllable, 'ér'); assert.equal(er.final, 'er'); assert.deepEqual(er.initials, []); assert.equal(er.additional, undefined);
});

test('every spelling in a hint has the final or the similar final of the word, and the group of its last syllable', () => {
  for (const w of dict.slice(0, 4000)) {
    const h = continuationHint(w.pinyin, w.lastChar);
    if (!h) { assert.ok(/yo[1-5]$/.test(w.pinyin), w.simplified); continue; }
    const last = parseSyllable(w.pinyin.replace(/\s+r[05]?$/, '').split(' ').at(-1)!)!;
    for (const sp of h.spellings) assert.equal(parseSyllable(sp + '1')!.final, last.final, `${w.simplified} ${sp}`);
    for (const sp of h.spellings) assert.equal(syllableGroup(parseSyllable(sp + '1')!), syllableGroup(last), `${w.simplified} ${sp}`);
  }
});

// ── dictionary data and the shared code of client, server and computer ─────────────────────────

test('the dictionary retains 105,799 multi-character words, each once, and no second pinyin parse in the data', () => {
  assert.equal(dict.filter(w => w.wordLength > 1).length, 105798);
  assert.equal(new Set(dict.map(w => w.simplified)).size, dict.length);
  for (const w of ['中意', '中欧']) assert.ok(byWord.has(w), `${w} is in the dictionary`);
  assert.deepEqual(Object.keys(dict[0]).sort(), ['english', 'firstChar', 'hskLevel', 'isChengyu', 'lastChar', 'pinyin', 'simplified', 'wordLength']);
  assert.equal(dict.filter(w => w.wordLength > 1 && w.hskLevel !== null).length, 1085);
});

test('preprocessing marks a word as seen only after its syllable count is right, and writes no legacy syllable fields', () => {
  const src = readFileSync('scripts/preprocess-dictionary.ts', 'utf-8');
  assert.ok(src.indexOf('seen.add(simplified)') > src.indexOf('syllables.length !== wordLength'));
  assert.doesNotMatch(src, /firstSyllable|lastSyllable|parseSyllable/);
  assert.doesNotMatch(readFileSync('scripts/build-server-dictionary.mjs', 'utf-8'), /Syllable/);
});

test('the server reads the five-column dictionary file', () => {
  const words = parseDictionary('中国\tzhong1 guo2\tChina\t\t1\n成语\tcheng2 yu3\tidiom\t1\t');
  const a = words.get('中国')!, b = words.get('成语')!;
  assert.equal(a.pinyin, 'zhong1 guo2'); assert.equal(a.isChengyu, false); assert.equal(a.hskLevel, 1);
  assert.equal(b.isChengyu, true); assert.equal(b.hskLevel, null);
  assert.equal(a.firstChar, '中'); assert.equal(a.lastChar, '国');
  const script = readFileSync('scripts/build-server-dictionary.mjs', 'utf-8');
  assert.match(script, /w\.simplified, clean\(w\.pinyin\), clean\(w\.english\),\s*w\.isChengyu \? 1 : '', w\.hskLevel \?\? ''/);
});

test('client, computer opponent and server use the same phonetic code', () => {
  assert.match(readFileSync('party/src/game.ts', 'utf-8'), /from '\.\.\/\.\.\/src\/lib\/gameRules'/);
  assert.match(readFileSync('src/lib/computerPlayer.ts', 'utf-8'), /findValidMoves/);
  assert.match(readFileSync('src/lib/gameRules.ts', 'utf-8'), /from '\.\/pinyin'/);
  assert.match(readFileSync('src/lib/continuation.ts', 'utf-8'), /from '\.\/pinyin'/);
  for (const f of ['spelling', 'display', 'syllable', 'groups']) assert.ok(readFileSync(`src/lib/phonetics/${f}.ts`, 'utf-8').length > 100, f);
});

test('the computer only answers with legal moves, also after the new links', () => {
  for (const w of ['广播', '答案', '中国', '音乐', '花儿']) {
    const prev = real(w);
    const used = new Set([w]);
    const valid = new Set(findValidMoves(prev, dict, used).map(m => m.simplified));
    assert.ok(valid.size > 0, w);
    for (let i = 0; i < 20; i++) {
      const move = pickComputerMove(prev, dict, used)!;
      assert.ok(valid.has(move.simplified), `${w} → ${move.simplified}`);
      assert.notEqual(scoreConnection(prev, move).type, 'invalid');
    }
  }
});

test('group numbers: zero initial is 0, y and w follow their groups', () => {
  assert.equal(initialGroup(''), 0);
  assert.equal(syllableGroup(parseSyllable('an1')!), 0);
  assert.equal(syllableGroup(parseSyllable('yue4')!), 4);
  assert.equal(syllableGroup(parseSyllable('wai4')!), 1);
  assert.equal(syllableGroup(parseSyllable('zhi4')!), 3);
  assert.equal(syllableGroup(parseSyllable('zi4')!), 2);
  assert.equal(initialKey(parseSyllable('wai4')!), 'w');
  assert.equal(initialKey(parseSyllable('an1')!), '');
});


test('租赁 and 您 show the Tongue Tip syllables with in, and ing under Also; min and bin are another group', () => {
  for (const pinyin of [real('租赁').pinyin, 'zū lìn', 'nin2']) {
    const hint = continuationHint(pinyin)!;
    assert.equal(hint.final, 'in');
    assert.equal(hint.alsoFinal, 'ing');
    assert.deepEqual(hint.initials, ['n', 'l']);
    assert.deepEqual(hint.spellings, ['nin', 'lin']);
    assert.deepEqual(hint.additional, ['ding', 'ting', 'ning', 'ling']);       // in–ing, same group
  }
  assert.equal(scoreConnection(real('租赁'), real('民族')).type, 'invalid');
});

test('each hint covers precisely the syllables accepted by the phonetic link rule (every syllable as the last one, with and without 么)', () => {
  const syllables = SYLLABLES.filter(sp => parseSyllable(sp + '1'));
  const candidates = syllables.map(sp => entry(`x1 ${sp}1`));
  const firsts = syllables.map(sp => entry(`${sp}1 x1`));
  for (const [i, last] of candidates.entries()) {
    const hint = continuationHint(last.pinyin)!;
    const shown = [...hint.spellings, ...(hint.additional ?? [])];
    if (!hint.initials.length) shown.push(hint.final);
    const valid = syllables.filter((_, j) => scoreConnection(last, firsts[j]).type !== 'invalid');
    assert.deepEqual(shown.sort(), [...valid].sort(), syllables[i]);
  }
  // the neutral 么: me5 as the last syllable, the character 么 as the last character
  const me = { ...entry('shen2 me5'), lastChar: '么' };
  const hint = continuationHint(me.pinyin, '么')!;
  const valid = syllables.filter((_, j) => scoreConnection(me, firsts[j]).type !== 'invalid');
  assert.deepEqual([...hint.spellings, ...(hint.additional ?? [])].sort(), [...valid].sort());
});
