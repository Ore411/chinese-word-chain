import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSyllable, initialGroup, initialKey, syllableGroup, INITIAL_GROUPS, relatedInitials, toToneMarks, normalizeUmlaut } from '../src/lib/pinyin';
import { SYLLABLES } from '../src/lib/syllables';
import { scoreConnection, findValidMoves, type WordEntry } from '../src/lib/gameRules';
import { continuationHint } from '../src/lib/continuation';
import { pickComputerMove } from '../src/lib/computerPlayer';
import { parseDictionary } from '../party/src/dictionary';
import { normalizePinyin } from '../src/lib/vocabularyView';

// Phonetic Engine v1.0 (GAME-05, phase B). Approved changes: f joins b p m (six groups), o ↔ uo, hint wording.
// Everything else must behave exactly as before; the frozen copy of the old rules below proves it syllable by syllable.

const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
const byWord = new Map(dict.map(w => [w.simplified, w]));
const real = (s: string) => byWord.get(s)!;
const entry = (pinyin: string): WordEntry => {
  const n = pinyin.split(' ').length;
  return { simplified: 'X'.repeat(n), pinyin, english: '', firstChar: 'A' + pinyin, lastChar: 'B' + pinyin, wordLength: n, isChengyu: false, hskLevel: null };
};
const link = (a: string, b: string) => scoreConnection(entry(`x1 ${a}1`), entry(`${b}1 x1`));

// ── the six groups ───────────────────────────────────────────────────────────────────────────────

test('six groups: b p m f · d t n l · w g k h · y j q x · zh ch sh r · z c s', () => {
  assert.deepEqual(INITIAL_GROUPS.map(g => g.join(' ')), ['b p m f', 'd t n l', 'w g k h', 'y j q x', 'zh ch sh r', 'z c s']);
  assert.equal(INITIAL_GROUPS.length, 6);
  assert.deepEqual(relatedInitials('f'), ['b', 'p', 'm', 'f']);
});

test('every group links in both directions, for the finals they share (related initials, 2 points)', () => {
  const finalsOf = (spellings: string[][]) => spellings;
  const cases: string[][] = [
    ['ba', 'pa', 'ma', 'fa'], ['bu', 'pu', 'mu', 'fu'], ['ban', 'pan', 'man', 'fan'], ['ben', 'pen', 'men', 'fen'], ['bang', 'pang', 'mang', 'fang'], ['bei', 'pei', 'mei', 'fei'],
    ['da', 'ta', 'na', 'la'], ['dao', 'tao', 'nao', 'lao'],
    ['wu', 'gu', 'ku', 'hu'], ['wai', 'guai', 'kuai', 'huai'], ['wei', 'gui', 'kui', 'hui'],
    ['yi', 'ji', 'qi', 'xi'], ['yue', 'jue', 'que', 'xue'], ['yan', 'jian', 'qian', 'xian'],
    ['zha', 'cha', 'sha'], ['zhi', 'chi', 'shi', 'ri'], ['za', 'ca', 'sa'], ['zi', 'ci', 'si'],
  ];
  for (const family of finalsOf(cases)) {
    for (const a of family) for (const b of family) {
      if (a === b) continue;
      const r = link(a, b);
      assert.equal(r.type, 'relatedInitial', `${a} → ${b}`);
      assert.equal(r.points, 2);
    }
  }
});

test('f is related to b p m (and only to them) from both sides', () => {
  for (const x of ['b', 'p', 'm']) {
    assert.equal(link(`${x}a`, 'fa').type, 'relatedInitial');
    assert.equal(link('fa', `${x}a`).type, 'relatedInitial');
  }
  assert.equal(link('fa', 'da').type, 'sameFinal');
  assert.equal(link('fa', 'ga').type, 'sameFinal');
  assert.equal(link('fa', 'za').type, 'sameFinal');
});

test('groups never decide whether a move is legal: the same final is enough', () => {
  assert.equal(link('guo', 'duo').type, 'sameFinal');     // g and d are in different groups
  assert.equal(link('ban', 'zhan').type, 'sameFinal');
  assert.equal(link('ban', 'ban').type, 'samePronunciation');
  assert.equal(link('ban', 'ben').type, 'invalid');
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

// ── frozen copy of the rules before the phonetic engine, compared syllable by syllable ──────────

const OLD_INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's'];
const OLD_FINALS = new Set(['a', 'o', 'e', 'ê', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er', 'ia', 'io', 'ie', 'iao', 'iou', 'ian', 'in', 'iang', 'ing', 'iong', 'ua', 'uo', 'uai', 'uei', 'uan', 'uen', 'uang', 'ueng', 'üe', 'üan', 'ün', '-i', 'm', 'n', 'ng', 'hm', 'hng']);
const OLD_GROUPS = [['b', 'p', 'm'], ['f'], ['d', 't', 'n', 'l'], ['w', 'g', 'k', 'h'], ['y', 'j', 'q', 'x'], ['zh', 'ch', 'sh', 'r'], ['z', 'c', 's']];
function oldParse(raw: string) {
  const base = raw.toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü');
  let initial = ''; let final: string; let key = '';
  if (base === 'r') final = 'er';
  else if (['m', 'n', 'ng', 'hm', 'hng', 'ê'].includes(base)) final = base;
  else if (base[0] === 'y') { const rest = base.slice(1); key = 'y'; final = rest.startsWith('i') || rest.startsWith('ü') ? rest : rest.startsWith('u') ? 'ü' + rest.slice(1) : rest === 'ong' ? 'iong' : rest === 'ou' ? 'iou' : 'i' + rest; }
  else if (base[0] === 'w') { const rest = base.slice(1); key = 'w'; final = rest.startsWith('u') ? rest : 'u' + rest; }
  else {
    initial = OLD_INITIALS.find(i => base.startsWith(i)) ?? ''; key = initial;
    final = base.slice(initial.length);
    if (initial && 'jqx'.includes(initial) && final.startsWith('u')) final = 'ü' + final.slice(1);
    if (final === 'iu') final = 'iou'; else if (final === 'ui') final = 'uei'; else if (final === 'un') final = 'uen';
    else if (final === 'i' && ['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(initial)) final = '-i';
  }
  return OLD_FINALS.has(final) ? { initial, key, final } : null;
}
const oldGroup = (key: string) => key === '' ? 0 : OLD_GROUPS.findIndex(g => g.includes(key)) + 1;
function oldPoints(a: string, b: string): number {
  const A = oldParse(a)!, B = oldParse(b)!;
  if (A.final !== B.final) return 0;
  if (A.initial === B.initial) return 4;
  return oldGroup(A.key) === oldGroup(B.key) && oldGroup(A.key) !== 0 ? 2 : 1;
}

test('nothing that was legal is lost, and points change only for f ↔ b p m (1 → 2) and the o ↔ uo family (new links)', () => {
  const dictSyllables = new Set<string>();
  for (const w of dict) for (const t of w.pinyin.split(' ')) dictSyllables.add(t.toLowerCase().replace(/[0-5]$/, ''));
  const all = [...new Set([...dictSyllables, ...SYLLABLES])].filter(s => oldParse(s));
  assert.ok(all.length > 400);
  let gainedLinks = 0; let raisedF = 0;
  for (const a of all) for (const b of all) {
    const before = oldPoints(a, b);
    const after = link(a, b).points;
    if (before > 0) {
      assert.ok(after >= before, `${a} → ${b} lost points: ${before} → ${after}`);
      if (after > before) {
        const A = oldParse(a)!.key, B = oldParse(b)!.key;
        assert.ok(([A, B].includes('f') && [A, B].some(k => ['b', 'p', 'm'].includes(k))) && before === 1 && after === 2, `${a} → ${b}: unexpected rise ${before} → ${after}`);
        raisedF++;
      }
    } else if (after > 0) {
      const A = oldParse(a)!.final, B = oldParse(b)!.final;
      assert.ok((A === 'o' && B === 'uo') || (A === 'uo' && B === 'o'), `${a} → ${b}: new link outside the o ↔ uo family`);
      gainedLinks++;
    }
  }
  assert.ok(raisedF > 0 && gainedLinks > 0);
});

// ── o ↔ uo ───────────────────────────────────────────────────────────────────────────────────

test('bo po mo fo have the final uo (as in guo, wo, duo); bare o too', () => {
  for (const s of ['bo', 'po', 'mo', 'fo', 'o', 'wo', 'guo', 'kuo', 'huo', 'duo', 'zhuo', 'suo']) assert.equal(finalOf(s), 'uo', s);
  assert.equal(finalOf('yo'), 'io');          // yo is its own final
  assert.equal(link('bo', 'guo').type, 'sameFinal');
  assert.equal(link('bo', 'po').type, 'relatedInitial');
  assert.equal(link('guo', 'huo').type, 'relatedInitial');
  assert.equal(link('o', 'wo').type, 'sameFinal', 'a bare o is not the initial w');
});

test('广播 → 国家 is a legal move now; the connection existing before stays', () => {
  assert.equal(scoreConnection(real('广播'), real('国家')).type, 'sameFinal');
  assert.equal(scoreConnection(real('中国'), real('火车')).type, 'relatedInitial');
  assert.equal(scoreConnection(real('中国'), real('多谢')).type, 'sameFinal');
});

// ── zero-initial syllables ───────────────────────────────────────────────────────────────────

test('words that end in a bare vowel connect to the same final: 答案 → 安全 / 办法 / 南方 / 感觉', () => {
  const prev = real('答案');
  assert.equal(scoreConnection(prev, real('安全')).type, 'differentTone');
  for (const w of ['办法', '南方', '感觉']) assert.equal(scoreConnection(prev, real(w)).type, 'sameFinal', w);
  assert.equal(scoreConnection(prev, real('帮助')).type, 'invalid', 'ang is not an');
});

test('the only words without any continuation are the three yo interjections', () => {
  const firstFinals = new Map<string, number>();
  const firstByChar = new Map<string, Map<string, number>>();
  for (const w of dict) {
    const f = parseSyllable(w.pinyin.split(' ')[0])!.final;
    firstFinals.set(f, (firstFinals.get(f) ?? 0) + 1);
    const m = firstByChar.get(w.firstChar) ?? new Map<string, number>();
    m.set(f, (m.get(f) ?? 0) + 1); firstByChar.set(w.firstChar, m);
  }
  const dead: string[] = [];
  for (const w of dict) {
    const last = parseSyllable(w.pinyin.split(' ').at(-1)!)!;
    let n = firstFinals.get(last.final) ?? 0;
    for (const [f, c] of firstByChar.get(w.lastChar) ?? []) if (f !== last.final) n += c;
    const first = parseSyllable(w.pinyin.split(' ')[0])!;
    if (first.final === last.final || w.firstChar === w.lastChar) n -= 1;    // the word itself
    // A single-character reply copying the last tile is illegal even when its reading differs.
    if (w.wordLength > 1 && byWord.has(w.lastChar)) n -= 1;
    if (n === 0) dead.push(w.simplified);
  }
  assert.deepEqual(dead.sort(), ['哎唷', '哎哟', '啊哟'].sort());
});

// ── er and erhua, neutral tones, polyphonic words ────────────────────────────────────────────

test('erhua r is the syllable er, not the initial r; independent er stays er', () => {
  assert.deepEqual(parseSyllable('r5'), { initial: '', final: 'er', tone: 5 });
  assert.deepEqual(parseSyllable('er2'), { initial: '', final: 'er', tone: 2 });
  assert.equal(parseSyllable('ri4')!.initial, 'r');
  assert.equal(real('一下儿').pinyin, 'yi1 xia4 r5');
  assert.equal(scoreConnection(real('一下儿'), real('儿童')).type, 'sameCharacter');
  assert.equal(link('er', 'r').type, 'samePronunciation', 'r and er are the same syllable');
  assert.equal(link('er', 'ri').type, 'invalid', 'the suffix is not the initial r');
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

test('hints: 音乐 yuè and 意外 wài keep their groups and spellings', () => {
  assert.deepEqual(continuationHint(real('音乐').pinyin), { syllable: 'yuè', final: 'üe', initials: ['y', 'j', 'q', 'x'], spellings: ['yue', 'jue', 'que', 'xue'] });
  assert.deepEqual(continuationHint(real('意外').pinyin), { syllable: 'wài', final: 'uai', initials: ['w', 'g', 'k', 'h'], spellings: ['wai', 'guai', 'kuai', 'huai'] });
});

test('hints: f shows the labial group; bo says o with uo as the other spelling, guo says uo with o', () => {
  assert.deepEqual(continuationHint('ban4 fa3'), { syllable: 'fǎ', final: 'a', initials: ['b', 'p', 'm', 'f'], spellings: ['ba', 'pa', 'ma', 'fa'] });
  const bo = continuationHint('guang3 bo1')!;
  assert.equal(bo.syllable, 'bō'); assert.equal(bo.final, 'o'); assert.equal(bo.alsoFinal, 'uo');
  assert.deepEqual(bo.initials, ['b', 'p', 'm', 'f']); assert.deepEqual(bo.spellings, ['bo', 'po', 'mo', 'fo']);
  const guo = continuationHint('zhong1 guo2')!;
  assert.equal(guo.final, 'uo'); assert.equal(guo.alsoFinal, 'o');
  assert.deepEqual(guo.spellings, ['wo', 'guo', 'kuo', 'huo']);
});

test('hints: a word that ends in a bare vowel names the matching final, without initials', () => {
  assert.deepEqual(continuationHint(real('答案').pinyin), { syllable: 'àn', final: 'an', initials: [], spellings: [] });
  const table = readFileSync('src/components/TeahouseTable.tsx', 'utf-8');
  assert.match(table, /'Matching final'/);
  assert.match(table, /hint\.initials\.length > 0 && <span className=\{styles\.rulePlus\}/, 'no plus sign without initials');
  assert.doesNotMatch(table, /Allowed: any initial/);
});

test('hints: the erhua suffix is shown as er', () => {
  const h = continuationHint(real('一下儿').pinyin)!;
  assert.equal(h.syllable, 'er'); assert.equal(h.final, 'er'); assert.deepEqual(h.initials, []);
});

test('every hint lists only initials whose group shares the final, and every spelling parses to that final', () => {
  for (const w of dict.slice(0, 4000)) {
    const h = continuationHint(w.pinyin);
    assert.ok(h, w.simplified);
    for (const sp of h!.spellings) assert.equal(parseSyllable(sp + '1')!.final, parseSyllable(w.pinyin.split(' ').at(-1)!)!.final, `${w.simplified} ${sp}`);
  }
});

// ── dictionary data and the shared code of client, server and computer ─────────────────────────

test('the dictionary retains 105,799 multi-character words, each once, and no second pinyin parse in the data', () => {
  assert.equal(dict.filter(w => w.wordLength > 1).length, 105799);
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
  assert.equal(syllableGroup(parseSyllable('wai4')!), 3);
  assert.equal(initialKey(parseSyllable('wai4')!), 'w');
  assert.equal(initialKey(parseSyllable('an1')!), '');
});
