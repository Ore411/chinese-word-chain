import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { continuationHint, describeUnits, sameCharacterLabel } from '../src/lib/continuation';
import { scoreConnection, type WordEntry } from '../src/lib/gameRules';
import { FINAL_PAIRS, initialKey, parseSyllable } from '../src/lib/pinyin';
import { SYLLABLES } from '../src/lib/syllables';

// UI-12 and UI-13: the hint at the table shows every syllable that connects as small stones, never as a text list. The stones come from the
// engine (continuationHint → units); the table only draws them. The same character is an option of its own and names no word.

const dict: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf-8'));
const byWord = new Map(dict.map(w => [w.simplified, w]));
const real = (w: string) => { const e = byWord.get(w); assert.ok(e, w); return e; };
const read = (p: string) => readFileSync(p, 'utf-8');
const units = (pinyin: string, char = '') => continuationHint(pinyin, char)!.units;
const entry = (pinyin: string, lastChar?: string): WordEntry => {
  const n = pinyin.split(' ').length;
  return { simplified: 'X'.repeat(n), pinyin, english: '', firstChar: 'A' + pinyin, lastChar: lastChar ?? 'B' + pinyin, wordLength: n, isChengyu: false, hskLevel: null };
};

// ── The regression of Horst's screenshot ───────────────────────────────────────

test('因为 (yīn wèi): [w] + [ei] for wei, never w + ui, and [为] as the same-character option; no invented rhymes', () => {
  const hint = continuationHint(real('因为').pinyin, real('因为').lastChar)!;
  assert.deepEqual(hint.units, [{ initials: ['w'], finals: ['ei'] }]);
  assert.equal(hint.sameCharacter, '为');
  assert.equal(describeUnits(hint.units), 'w plus ei');
  assert.equal(sameCharacterLabel('为'), 'Or any word of two or more syllables that starts with 为, in any reading');
  assert.equal(hint.group, 'Labial / 唇音');
  // wei is uei: bei pei mei fei are another final (ei), gui kui hui another group; nothing is added
  const text = JSON.stringify(hint.units);
  assert.ok(!text.includes('ui') && !text.includes('"b"') && !text.includes('"g"') && !text.includes('"h"'));
  assert.deepEqual(hint.spellings, ['wei']);
});

// ── Every syllable against the engine ──────────────────────────────────────────

/** All syllables the stones of a hint make: every initial with every final of its group (as written), or the finals alone. */
function drawn(hint: ReturnType<typeof continuationHint>): string[] {
  return hint!.units.flatMap(u => u.finals.flatMap(f => u.initials.length ? u.initials.map(i => i + f) : [f]));
}

test('every syllable as the last one: the stones make exactly the syllables the rule accepts, no more, no fewer, none twice', () => {
  const readable = SYLLABLES.filter(s => parseSyllable(s + '1'));
  let checked = 0;
  for (const sp of readable) {
    const hint = continuationHint(`x1 ${sp}1`)!;
    const accepted = readable.filter(s => scoreConnection(entry(`x1 ${sp}1`), entry(`${s}2 x1`)).type !== 'invalid');
    const made = drawn(hint);
    assert.deepEqual([...new Set(made)].sort(), [...accepted].sort(), `${sp}: the stones and the rule differ`);
    assert.equal(made.length, new Set(made).size, `${sp}: a syllable is drawn twice`);
    assert.ok(hint.units.length > 0 && hint.units.every(u => u.finals.length > 0), sp);
    // inside a group every initial goes with every final: all combinations are accepted
    for (const u of hint.units) for (const f of u.finals) for (const i of u.initials.length ? u.initials : ['']) assert.ok(accepted.includes(i + f), `${sp}: ${i}+${f}`);
    checked++;
  }
  assert.ok(checked > 400, `${checked} syllables`);
});

test('the neutral 么 (me): the stones make me and bo po mo fo wo, and only for the character 么', () => {
  const me = entry('shen2 me5', '么');
  const readable = SYLLABLES.filter(s => parseSyllable(s + '1'));
  const accepted = readable.filter(s => scoreConnection(me, entry(`${s}2 x1`)).type !== 'invalid');
  const hint = continuationHint(me.pinyin, '么')!;
  assert.deepEqual([...drawn(hint)].sort(), [...accepted].sort());
  assert.deepEqual(hint.units, [{ initials: ['m'], finals: ['e'] }, { initials: ['b', 'p', 'm', 'f', 'w'], finals: ['o'] }]);
  assert.ok(hint.note);
  assert.deepEqual(continuationHint('shen2 me5', '')!.units, [{ initials: ['m'], finals: ['e'] }]);   // another character: just me
  assert.deepEqual(continuationHint('x1 ke3 me1', '么')!.units, continuationHint('x1 ke3 me1', '')!.units);
});

// ── The cases of the orders ────────────────────────────────────────────────────

test('n / ng pairs (UI-12): 你们 men, 基本上 shang, an / ang, lin / ling, dian / liang, ruan / uang, en / eng, wen / weng, yan', () => {
  assert.deepEqual(units(real('你们').pinyin), [{ initials: ['b', 'p', 'm', 'f'], finals: ['en', 'eng'] }]);
  assert.deepEqual(units(real('基本上').pinyin), [{ initials: ['zh', 'ch', 'sh', 'r'], finals: ['ang', 'an'] }]);
  assert.deepEqual(units(real('平安').pinyin), [{ initials: [], finals: ['an', 'ang'] }]);
  assert.deepEqual(units(real('森林').pinyin), [{ initials: ['n', 'l'], finals: ['in'] }, { initials: ['d', 't', 'n', 'l'], finals: ['ing'] }]);
  assert.deepEqual(units('x1 ling2'), [{ initials: ['d', 't', 'n', 'l'], finals: ['ing'] }, { initials: ['n', 'l'], finals: ['in'] }]);
  assert.deepEqual(units(real('一点').pinyin), [{ initials: ['d', 't', 'n', 'l'], finals: ['ian'] }, { initials: ['n', 'l'], finals: ['iang'] }]);
  assert.deepEqual(units(real('柔软').pinyin), [{ initials: ['zh', 'ch', 'sh', 'r'], finals: ['uan'] }, { initials: ['zh', 'ch', 'sh'], finals: ['uang'] }]);
  assert.deepEqual(units('x1 nen4'), [{ initials: ['n', 'z', 'c', 's'], finals: ['en'] }, { initials: ['d', 't', 'n', 'l', 'z', 'c', 's'], finals: ['eng'] }]);
  assert.deepEqual(units(real('作文').pinyin), [{ initials: ['w'], finals: ['en', 'eng'] }]);          // w + en, not uen
  assert.deepEqual(units('x1 weng1'), [{ initials: ['w'], finals: ['eng', 'en'] }]);
  assert.deepEqual(units(real('蔓延').pinyin), [{ initials: ['y'], finals: ['an', 'ang'] }, { initials: ['j', 'q', 'x'], finals: ['ian', 'iang'] }]);   // the group of yan first
  assert.deepEqual(units(real('吸引').pinyin), [{ initials: ['j', 'q', 'x', 'y'], finals: ['in', 'ing'] }]);
  assert.deepEqual(units('x1 dun4'), [{ initials: ['d', 't', 'l', 'z', 'c', 's'], finals: ['un'] }]);   // uen without ueng in this group: no slash
});

test('the current final comes first, and the group that holds the syllable itself comes first, in every pair and direction', () => {
  const pairFinals = FINAL_PAIRS.filter(([a, b]) => a + 'g' === b).flat() as string[];
  let checked = 0;
  for (const sp of SYLLABLES) {
    const s = parseSyllable(sp + '1');
    if (!s || !pairFinals.includes(s.final)) continue;
    const hint = continuationHint(`x1 ${sp}1`)!;
    const key = initialKey(s);
    const rest = sp.slice(key.length);
    const own = hint.units.find(u => u.finals.includes(rest) && (key === '' ? u.initials.length === 0 : u.initials.includes(key)));
    assert.ok(own, sp);
    assert.equal(own!.finals[0], rest, `${sp}: the current final is not first`);
    assert.equal(hint.units[0], own, `${sp}: the group of the syllable is not first`);
    checked++;
  }
  assert.ok(checked > 60);
});

test('o / uo, ong / iong, single finals, y and w, syllables without an initial: all as stones, the current group first', () => {
  assert.deepEqual(units(real('广播').pinyin), [{ initials: ['b', 'p', 'm', 'f', 'w'], finals: ['o'] }]);       // bo po mo fo wo
  assert.deepEqual(units('x1 wo3'), [{ initials: ['b', 'p', 'm', 'f', 'w'], finals: ['o'] }]);
  assert.deepEqual(units('x1 guo2'), [{ initials: ['g', 'k', 'h'], finals: ['uo'] }]);
  assert.deepEqual(units('x1 gong1'), [{ initials: ['g', 'k', 'h', 'y'], finals: ['ong'] }, { initials: ['j', 'q', 'x'], finals: ['iong'] }]);
  assert.deepEqual(units('x1 xiong2'), [{ initials: ['j', 'q', 'x'], finals: ['iong'] }, { initials: ['g', 'k', 'h', 'y'], finals: ['ong'] }]);
  assert.deepEqual(units('x1 yong3'), [{ initials: ['g', 'k', 'h', 'y'], finals: ['ong'] }, { initials: ['j', 'q', 'x'], finals: ['iong'] }]);   // the initials always in the order of the group
  assert.deepEqual(units('x1 hao3'), [{ initials: ['g', 'k', 'h'], finals: ['ao'] }]);
  assert.deepEqual(units('x1 yi4'), [{ initials: ['j', 'q', 'x', 'y'], finals: ['i'] }]);                     // y + i is yi
  assert.deepEqual(units('x1 yu2'), [{ initials: ['j', 'q', 'x', 'y'], finals: ['u'] }]);                     // ju qu xu yu are written with u
  assert.deepEqual(units('x1 you3'), [{ initials: ['y'], finals: ['ou'] }, { initials: ['j', 'q', 'x'], finals: ['iu'] }]);
  assert.deepEqual(units('x1 gui4'), [{ initials: ['g', 'k', 'h'], finals: ['ui'] }]);
  assert.deepEqual(units('x1 shi4'), [{ initials: ['zh', 'ch', 'sh', 'r'], finals: ['i'] }]);
  assert.deepEqual(units('x1 zi3'), [{ initials: ['z', 'c', 's'], finals: ['i'] }]);
  assert.deepEqual(units('x1 de5'), [{ initials: ['d', 't', 'n', 'l', 'z', 'c', 's'], finals: ['e'] }]);
  assert.deepEqual(units('x1 er2'), [{ initials: [], finals: ['er'] }]);                                       // no initial: no plus
  assert.deepEqual(units('x1 e2'), [{ initials: [], finals: ['e'] }]);
  assert.deepEqual(units('x1 ai4'), [{ initials: [], finals: ['ai'] }]);
});

test('the largest hint has at most eleven stones of initials and never more than seven in one row of one final', () => {
  let widest = 0;
  for (const sp of SYLLABLES) {
    const h = continuationHint(`x1 ${sp}1`);
    if (!h) continue;
    for (const u of h.units) assert.ok(u.initials.length <= 7, `${sp}: ${u.initials.length} initials in one group`);
    widest = Math.max(widest, h.units.flatMap(u => u.initials).length);
  }
  assert.ok(widest <= 11 && widest >= 8, `${widest}`);
});

// ── The same character ─────────────────────────────────────────────────────────

test('the same character is an option of its own: for every word, with the character only, naming no word', () => {
  for (const w of ['中国', '音乐', '快乐', '什么', '因为', '一下儿', '女儿']) {
    const word = real(w);
    const hint = continuationHint(word.pinyin, word.lastChar)!;
    assert.equal(hint.sameCharacter, word.lastChar, w);
    assert.equal([...hint.sameCharacter!].length, 1);
  }
  assert.equal(continuationHint('x1 hao3')!.sameCharacter, undefined);       // without the character there is nothing to show
  // another reading does not matter: 快乐 (lè) offers 乐, whose words may read yuè
  assert.equal(continuationHint(real('快乐').pinyin, '乐')!.sameCharacter, '乐');
  assert.equal(scoreConnection(real('快乐'), real('乐器')).type, 'sameCharacter');
  // a syllable the game does not read (yo) still offers the same character, and nothing by sound
  const yo = continuationHint('hua1 yo1', '哟')!;
  assert.deepEqual([yo.units, yo.sameCharacter, yo.syllable], [[], '哟', '']);
  assert.equal(continuationHint('hua1 yo1'), null);
  // it never lists words: the hint holds no string with two or more Chinese characters
  for (const w of dict.slice(0, 3000)) {
    const text = JSON.stringify({ ...continuationHint(w.pinyin, w.lastChar), group: undefined });
    assert.ok(!/[\u4e00-\u9fff]{2}/.test(text), w.simplified);
  }
});

// ── The table draws it ─────────────────────────────────────────────────────────

test('the table draws the stones and the option from the engine, in every mode, and has no text list of syllables', () => {
  const table = read('src/components/TeahouseTable.tsx');
  assert.match(table, /export function ContinuationRule\(\{ hint, mode = 'game' \}: \{ hint: ContinuationHint; mode\?: HintMode \}\)/);
  assert.match(table, /hint\.units\.length > 0 && \(/);
  assert.match(table, /aria-label=\{describeUnits\(hint\.units\)\}/);
  assert.match(table, /<span className=\{styles\.ruleSlash\} aria-hidden="true">\/<\/span>/);
  assert.match(table, /unit\.initials\.length > 0 && <span className=\{styles\.rulePlus\} aria-hidden="true">\+<\/span>/);   // no plus without initials
  assert.match(table, /<MahjongTile char=\{f\} small letters last \/>/);                                                       // gold-framed final stones
  assert.match(table, /<MahjongTile key=\{i\} char=\{i\} small letters \/>/);                                                  // plain initial stones
  assert.match(table, /hint\.sameCharacter && \(/);
  assert.match(table, /aria-label=\{sameCharacterLabel\(hint\.sameCharacter\)\}/);
  assert.match(table, /<MahjongTile char=\{hint\.sameCharacter\} small \/>/);
  assert.match(table, /Same Character/);
  assert.match(table, /hint\.group \?\? 'Matching final'/);
  assert.match(table, /continuationHint\(current\.pinyin, current\.lastChar\)/);
  assert.match(table, /<ContinuationRule hint=\{hint\} mode=\{mode\} \/>/);
  // no Also / Both / spelled lists any more
  assert.doesNotMatch(table, /Also|Both|spellings\.join|additional|alsoFinal|ruleSpellings|otherSpellings/);
  const css = read('src/components/teahouse.module.css');
  assert.doesNotMatch(css, /ruleSpellings|otherSpellings/);
});

test('the same hint is shown above the input while the keyboard is open on a narrow phone, once for a screen reader', () => {
  const table = read('src/components/TeahouseTable.tsx');
  assert.match(table, /\{hint && <div className=\{styles\.typingHint\}><ContinuationRule hint=\{hint\} mode=\{mode\} \/><\/div>\}/);
  const css = read('src/components/teahouse.module.css');
  // hidden by default (display: none leaves the screen reader tree), shown in the narrow keyboard layout; the copy on the mat is hidden there
  assert.match(css, /\.typingHint \{\s+display: none;/);
  assert.match(css, /@container game \(max-width: 559px\) \{[\s\S]*?:global\(\[data-typing\]\) \.mat \.continue \{ display: none; \}\s+:global\(\[data-typing\]\) \.typingHint \{ display: flex; \}/);   // under 560 px always, whatever the height
  // it scrolls inside, never clips, and the timer and the input stay below it
  assert.match(css, /\.typingHint \{[^}]*max-height: min\(42cqh, 15rem\);[^}]*overflow-y: auto;/);
  assert.match(css, /:global\(\[data-typing\]\) \.entry \{ position: sticky; bottom: 0; \}/);
  assert.match(table, /<Countdown /);   // the timer is the table's own, above the input, in every layout
  // the stones are never hidden on a small mat or by the keyboard
  assert.doesNotMatch(css, /\.ruleTiles[^{}]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(css, /\.ruleSame\b[^{}]*\{[^}]*display:\s*none/);
  assert.match(css, /\.ruleSame \{[^}]*border: 1px dashed/);                                   // an option of its own, clearly marked
  assert.match(css, /\.ruleSlash \{[^}]*color: var\(--tea-gold-300\)/);
  assert.match(css, /\.ruleFinals \{ flex-wrap: nowrap; \}/);                                   // the plus and the finals stay together
  assert.match(css, /@container \(max-width: 440px\) \{\s+\.rule \.ruleTilesPair \{ --small-tile-width: 21px;/);
  assert.equal(css.match(/#[0-9a-fA-F]{3,8}\b/g), null);
});

test('the design-system preview and the docs show the stones, 因为 and the same-character option', () => {
  const preview = read('src/app/dev/design-system/DesignSystemPreview.tsx');
  assert.match(preview, /connection hint as stones \(UI-12, UI-13\)/);
  assert.match(preview, /因为 wei/);
  assert.match(preview, /<ContinuationRule hint=\{hint\} \/>/);
  assert.match(preview, /continuationHint\(pinyin, last\)/);
  assert.match(read('DESIGN-SYSTEM.md'), /UI-13/);
  assert.match(read('DESIGN-SYSTEM.md'), /Same character/);
  assert.match(read('PINYIN-RULES.md'), /every syllable that connects/);
  assert.match(read('PINYIN-RULES.md'), /w \+ ei/);
});
