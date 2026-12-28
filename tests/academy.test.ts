import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { calcSpeedMultiplier, evaluateMove, type InvalidReason, type WordEntry } from '../src/lib/gameRules';
import { linkCategory } from '../src/lib/linkCategory';
import { lookupSubmission } from '../src/lib/lexicon';
import { compatible, FINAL_PAIRS, INITIAL_GROUPS, parseSyllable } from '../src/lib/pinyin';
import * as A from '../src/lib/academy';
import { CHAPTERS, nextChapter, viewTitle } from '../src/lib/academy/chapters';
import { closeWelcome, isNewcomer, isWelcomeOpen, PLAYED_BEFORE_KEYS, replayWelcome, subscribeWelcome } from '../src/lib/academy/newcomer';
import { pickMandarinVoice } from '../src/lib/academy/speech';
import { academyWordList } from '../src/lib/academy/wordList';
import words from '../src/lib/academy/words.json';
import { STARTING_LIVES, TIMEOUT_PENALTY } from '../src/lib/timeoutRules';
import { academyExtract } from '../scripts/build-academy-words';

const read = (p: string) => readFileSync(p, 'utf8');
const dictionary = JSON.parse(read('public/dictionary.json')) as WordEntry[];
const byWord = new Map(dictionary.map(e => [e.simplified, e]));
const full = (w: string) => byWord.get(w);
const must = (w: string) => { const e = full(w); assert.ok(e, `${w} is not in the dictionary`); return e; };

// ── Data ──────────────────────────────────────────────────────────────────────

test('the extract is exactly what the script makes of the dictionary, and it stays small', () => {
  assert.deepEqual(words, academyExtract(dictionary));
  assert.ok(read('src/lib/academy/words.json').length < 20_000);
});

test('every example move is judged the same with the extract and with the full dictionary, and as the engine itself judges it', () => {
  const moves: A.ExampleMove[] = [...A.MATCH_LESSONS.flatMap(l => l.moves), ...A.SCORING_MOVES, ...A.BONUS_MOVES, ...Object.values(A.LINK_EXAMPLES), A.ONBOARDING_SCORE, ...Object.values(A.CLOSE_FINAL_MOVES), ...A.SPECIAL_RULES.flatMap(r => r.moves)];
  for (const m of moves) for (const seconds of [30, 15, 5]) {
    const small = A.judge(A.academyWord(m.prev), m.next, { seconds });
    const { entry } = lookupSubmission(m.next, full);
    assert.ok(entry, m.next);
    const engine = evaluateMove(must(m.prev), entry, new Set([m.prev]), seconds, 30);
    assert.deepEqual(small.move, engine, `${m.prev} → ${m.next}`);
  }
});

test('each kind of link is shown by moves that really are that kind', () => {
  for (const l of A.MATCH_LESSONS) for (const m of l.moves) {
    const { entry, move } = A.judge(must(m.prev), m.next, { lookup: full });
    const name = `${l.kind}: ${m.prev} → ${m.next}`;
    if (l.kind === 'none') { assert.equal(move.reason, 'no-connection', name); continue; }
    assert.ok(move.valid, name);
    assert.equal(linkCategory(move.connectionType, move.baseScore)!.id, l.kind, name);
    assert.equal(entry!.wordLength === 1, l.kind === 'single', name);
    assert.ok(A.explain(must(m.prev), { entry, move }).length > 10, name);
  }
  assert.deepEqual(A.MATCH_LESSONS.map(l => l.kind), ['character', 'pinyin', 'similar', 'single', 'none']);
});

test('Valid Words shows every reason for a refusal, and the game gives exactly that reason', () => {
  const reasons: Record<InvalidReason, true> = {
    'no-connection': true, 'copied-character': true, 'single-not-allowed': true, 'already-used': true, 'multiple-words': true, 'invalid-characters': true, 'too-long': true, 'blocked': true, 'not-found': true,
  } as Record<InvalidReason, true>;
  for (const c of A.WORD_CASES) for (const lookup of [full, A.academyLookup]) {
    const { move } = A.judge(must(c.prev), c.typed, { used: c.used, lookup });
    assert.equal(move.valid ? 'valid' : move.reason, c.expects, `${c.prev} → ${c.typed}`);
  }
  for (const r of Object.keys(reasons)) assert.ok(A.WORD_CASES.some(c => c.expects === r), r);
});

test('every word that can be chosen has pinyin and a short, plain meaning', () => {
  const chosen = [...A.QUICK_STEPS.flatMap(s => s.choices), ...A.LESSONS.flatMap(l => l.choices), ...A.QUIZ.flatMap(q => (q.kind === 'next' || q.kind === 'invalid' ? q.options : [])), ...[...A.SCORING_MOVES, ...A.BONUS_MOVES].map(m => m.next), ...A.LINK_DRILLS.flatMap(d => d.choices)];
  for (const w of [...chosen, ...academyWordList().filter(x => A.academyLookup(x))]) {
    const g = A.gloss(w);
    assert.ok(g && g.pinyin && g.meaning, w);
    assert.ok(g.meaning.length <= 40, `${w}: ${g.meaning}`);
    assert.doesNotMatch(g.pinyin, /\d/, w);
    assert.doesNotMatch(g.meaning, /Related word|\p{Script=Han}/u, `${w}: ${g.meaning}`);
  }
  assert.equal(A.gloss('guojia'), null);
});

// ── Phonetics ─────────────────────────────────────────────────────────────────

test('six families of sounds hold every initial once, with words that start with it; the four game groups are the real ones', () => {
  assert.equal(A.SOUND_FAMILIES.length, 6);
  const initials = A.SOUND_FAMILIES.flatMap(f => Object.keys(f.words));
  assert.equal(new Set(initials).size, 21);
  assert.deepEqual([...initials, 'y', 'w'].sort(), INITIAL_GROUPS.flat().sort());
  for (const f of A.SOUND_FAMILIES) for (const [initial, word] of Object.entries(f.words)) assert.equal(A.firstParts(must(word))!.initial, initial, word);
  for (const g of A.GLIDES) for (const w of g.words) assert.equal(A.firstParts(must(w))!.initial, g.letter, w);
  for (const w of A.NO_INITIAL_WORDS) assert.equal(A.firstParts(must(w))!.initial, '', w);
  assert.match(read('src/components/academy/PhoneticsLab.tsx'), /rule of MandoMino, not phonetics/);
});

test('finals: each example has the final it stands for, each close pair is one of the engine, each spelling can be read', () => {
  for (const f of A.FINAL_FAMILIES) for (const [final, word] of Object.entries(f.words)) assert.equal(A.firstParts(must(word))!.final, final, word);
  const pairs = FINAL_PAIRS.map(([a, b]) => `${a}–${b}`);
  assert.deepEqual(pairs.filter(p => !(p in A.CLOSE_FINAL_MOVES)), ['uen–ueng']);
  for (const [pair, m] of Object.entries(A.CLOSE_FINAL_MOVES)) {
    const finals = [A.lastParts(must(m.prev))!.final, A.firstParts(must(m.next))!.final].sort();
    assert.deepEqual(finals, pair.split('–').sort(), pair);
    assert.equal(A.judge(must(m.prev), m.next, { lookup: full }).move.connectionType, 'relatedInitial', pair);
  }
  const final = (s: string) => parseSyllable(s)!.final;
  for (const s of A.SPELLINGS) assert.ok(final(s.written), s.written);
  assert.equal(final('ju'), 'ü'); assert.notEqual(final('lu'), final('lü')); assert.equal(final('you'), final('liu')); assert.equal(final('wei'), final('gui')); assert.notEqual(final('shi'), final('ni'));
});

test('the parts of a syllable and the connecting syllable of a word with -r', () => {
  assert.deepEqual(A.firstParts(must('国家')), { marked: 'guó', initial: 'g', rest: 'uó', final: 'uo', tone: 2 });
  assert.equal(A.connectingIndex(must('一下儿')), 1);
  assert.equal(A.connectingIndex(must('女儿')), 1);
  assert.deepEqual(A.TONE_WORDS.map(({ word, at }) => A.syllableParts(A.pinyinTokens(must(word))[at])!.tone), [1, 2, 3, 4, 5]);
  assert.ok(compatible(parseSyllable('me5')!, parseSyllable('mo2')!, '么'));
});

// ── Practice, welcome, guided match ───────────────────────────────────────────

test('every quiz question has exactly one right answer, and every answer is explained', () => {
  assert.equal(new Set(A.QUIZ.map(q => q.id)).size, A.QUIZ.length);
  for (const q of A.QUIZ) {
    const options = A.quizOptions(q);
    assert.equal(options.filter(o => o.right).length, 1, q.id);
    assert.equal(new Set(options.map(o => o.label)).size, options.length, q.id);
    for (const o of options) assert.ok(o.feedback.length > 15, `${q.id}: ${o.label}`);
  }
});

test('the welcome: six steps, short enough for 45 to 60 seconds, with a choice of more than one right word', () => {
  assert.equal(A.ONBOARDING_STEPS.length, 6);
  const count = A.ONBOARDING_STEPS.map(s => `${s.title} ${s.text}`).join(' ').split(/\s+/).length;
  // 150 words a minute for a learner of English, and a few seconds to look at each picture
  const seconds = (count / 150) * 60 + A.ONBOARDING_STEPS.length * 3;
  assert.ok(seconds >= 45 && seconds <= 60, `${Math.round(seconds)} s for ${count} words`);
  const right = A.ONBOARDING_CHOICE.choices.filter(w => A.judge(must(A.ONBOARDING_CHOICE.prev), w).move.valid);
  assert.ok(right.length >= 2 && right.length < A.ONBOARDING_CHOICE.choices.length);
});

test('only newcomers see the welcome; it is remembered, and the Academy can show it again', () => {
  const storage = (data: Record<string, string>) => ({ getItem: (k: string) => data[k] ?? null });
  assert.equal(isNewcomer(storage({})), true);
  assert.equal(isNewcomer(storage({ onboardingDone: '1' })), false);
  for (const key of PLAYED_BEFORE_KEYS) assert.equal(isNewcomer(storage({ [key]: '0' })), false, key);
  assert.equal(isNewcomer({ getItem: () => { throw new Error('blocked'); } }), false);

  const data: Record<string, string> = {};
  const g = globalThis as { window?: unknown };
  const before = g.window;
  g.window = { localStorage: { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } } };
  try {
    let calls = 0;
    const stop = subscribeWelcome(() => { calls++; });
    assert.equal(isWelcomeOpen(), true);
    closeWelcome();
    assert.equal(isWelcomeOpen(), false);
    assert.deepEqual(data, { onboardingDone: '1' });
    replayWelcome();
    assert.equal(isWelcomeOpen(), true);
    closeWelcome();
    stop();
    assert.equal(calls, 3);
  } finally { g.window = before; }
});

test('Quick Start: every right choice leads on, so each one can really be placed and finished', () => {
  const walk = (chain: string[]): string[][] => {
    if (chain.length === A.QUICK_LENGTH) return [chain];
    const prev = chain[chain.length - 1];
    const step = A.QUICK_STEPS.find(s => s.prev === prev);
    assert.ok(step, `no choices after ${prev}`);
    const right = step.choices.filter(w => A.judge(must(prev), w, { lookup: full }).move.valid);
    assert.ok(right.length >= 1 && right.length < step.choices.length, prev);
    return right.flatMap(w => walk([...chain, w]));
  };
  assert.deepEqual(walk([A.QUICK_START]), [['中国', '国家', '家人'], ['中国', '国王', '王子']]);
});

test('the guided match: six lessons, each with several solutions among its choices and many in the dictionary, hints, and one clock', () => {
  assert.equal(A.LESSONS.length, 6);
  assert.deepEqual(A.LESSONS.filter(l => l.clock).map(l => l.id), ['clock']);
  for (const l of A.LESSONS) {
    const start = must(l.start);
    const reaches = (w: string, lookup = full) => { const { entry, move } = A.judge(start, w, { lookup }); return !!entry && A.reachesGoal(l.id, move, entry); };
    const good = l.choices.filter(w => reaches(w));
    assert.ok(good.length >= 2, `${l.id}: ${good}`);
    assert.ok(good.length < l.choices.length, l.id);
    for (const w of l.choices) assert.equal(reaches(w, A.academyLookup), reaches(w), `${l.id}: ${w}`);
    assert.ok(A.academyEntries().filter(e => reaches(e.simplified)).length >= 3, l.id);
    assert.ok(l.hints.length >= 2, l.id);
  }
  // 友 is not an entry: the tap is refused with a reason, without asking for the whole dictionary
  assert.equal(A.academyLookup('友'), undefined);
  assert.equal(A.judge(must('朋友'), '友').move.valid, false);
  assert.deepEqual(A.lessonTimeout(3, 3), { lives: 2, refilled: false });
  assert.deepEqual(A.lessonTimeout(1, 3), { lives: 3, refilled: true });
});

// ── Match Rules ───────────────────────────────────────────────────────────────

test('the demo chains really connect, word by word', () => {
  for (const chain of A.DEMO_CHAINS) for (let i = 1; i < chain.length; i++) assert.ok(A.judge(must(chain[i - 1]), chain[i], { lookup: full }).move.valid, `${chain[i - 1]} → ${chain[i]}`);
});

test('solo: a missed turn costs nothing and starts a New Chain', () => {
  const s = A.demoTimeout(A.demoPlay(A.startDemo('solo')));
  assert.equal(s.players[0].lives, null);
  assert.ok(s.players[0].score > 0);
  assert.ok(s.event.kind === 'timeout' && s.event.newChain === 'all-failed');
  assert.equal(s.at, 0);
});

test('computer: a missed turn costs a life and the computer answers; without lives the computer wins', () => {
  let s = A.demoTimeout(A.startDemo('computer'));
  assert.equal(s.players[0].lives, STARTING_LIVES - 1);
  assert.ok(s.event.kind === 'timeout' && s.event.answer);
  assert.ok(s.players[1].score > 0);
  assert.equal(s.active, 0);
  s = A.demoTimeout(A.demoTimeout(s));
  assert.equal(s.over, true);
  assert.equal(s.winner, 1);
});

test('Pass & Play: the same word goes to the other player, both failing starts a New Chain, and the one with lives wins', () => {
  let s = A.startDemo('pass');
  const word = A.demoWord(s);
  s = A.demoTimeout(s);
  assert.equal(A.demoWord(s), word);
  assert.equal(s.active, 1);
  s = A.demoTimeout(s);
  assert.ok(s.event.kind === 'timeout' && s.event.newChain === 'all-failed');
  assert.notEqual(A.demoWord(s), word);
  while (!s.over) s = A.demoTimeout(s);
  assert.equal(s.players[s.winner!].out, false);
});

test('online demo loses points and lives and always honours the survivor', () => {
  let state = A.startDemo('online');
  const score = state.players[0].score;
  const remaining = state.players[0].lives!;
  state = A.demoTimeout(state);
  assert.equal(state.players[0].score, score - TIMEOUT_PENALTY);
  assert.equal(state.players[0].lives, remaining - 1);
  for (let i = 0; i < 15 && !state.over; i++) state = A.demoTimeout(state);
  assert.ok(state.over);
  assert.equal(state.players.filter(p => !p.out).length, 1);
  assert.equal(state.winner, state.players.findIndex(p => !p.out));
  assert.match(A.MODE_FACTS.find(m => m.id === 'online')!.winner, /last player/);
});

test('a lesson also ends immediately when either competitor crosses the goal', () => {
  for (const mode of ['online', 'pass', 'computer'] as const) {
    const game = A.startDemo(mode);
    const near = { ...game, players: game.players.map((p, i) => i ? p : { ...p, score: 99 }) };
    const after = A.demoPlay(near);
    assert.equal(after.over, true, mode);
    assert.equal(after.winner, 0, mode);
    assert.ok(after.players[0].score >= 100);
    assert.equal(after.players[1].score, near.players[1].score);
  }
});

test('a refused word changes nothing but the message', () => {
  const s = A.demoPlay(A.startDemo('online'));
  assert.deepEqual({ ...A.demoWrong(s), event: null }, { ...s, event: null });
});

// ── Chapters, sound, look ─────────────────────────────────────────────────────

test('the menu lists the six chapters, the characters and the lab; the last chapter has no next one', () => {
  assert.deepEqual(CHAPTERS.map(c => c.title), ['Quick Start', 'How characters work', 'Matching Rules', 'Valid Words', 'Scoring', 'Match Rules', 'Practice', 'Phonetics Lab']);
  assert.equal(nextChapter('quick-start')?.id, 'characters');
  assert.equal(nextChapter('phonetics'), null);
  assert.equal(nextChapter('rules'), null);
  assert.equal(new Set(['menu', 'rules', ...CHAPTERS.map(c => c.id)].map(v => viewTitle(v as 'menu'))).size, CHAPTERS.length + 2);   // the dialog moves the focus when its title changes
});

test('only a Mandarin voice speaks, mainland first, never Cantonese', () => {
  const v = (lang: string, localService = true) => ({ lang, localService });
  assert.equal(pickMandarinVoice([v('en-US'), v('zh-HK'), v('zh-TW'), v('zh_CN', false)])?.lang, 'zh_CN');
  assert.equal(pickMandarinVoice([v('zh-HK'), v('zh-TW')])?.lang, 'zh-TW');
  assert.equal(pickMandarinVoice([v('zh-HK'), v('yue-Hant-HK'), v('en-GB')]), null);
  assert.equal(calcSpeedMultiplier(25, 30), 3);
});

test('the Academy is lazy, stores nothing of a match, speaks on a tap only and has no colours of its own', () => {
  const frame = read('src/components/menu/HowToPlayDialog.tsx');
  assert.match(frame, /dynamic\(\(\) => import\('@\/components\/academy\/Academy'\)/);
  assert.match(read('src/app/page.tsx'), /dynamic\(\(\) => import\('@\/components\/academy\/Onboarding'\)/);
  assert.doesNotMatch(frame.replace("import Frame from '@/components/academy/Frame';", '') + read('src/app/page.tsx'), /from '@\/(components\/academy|lib\/academy')/);
  const mine = readdirSync('src/components/academy');
  assert.ok(mine.length >= 14);
  for (const f of mine) {
    const text = read(`src/components/academy/${f}`);
    assert.doesNotMatch(text, /#[0-9a-fA-F]{3,8}\b/, f);
    assert.doesNotMatch(text, /localStorage|saveWords|useEffect\([^)]*speak\(/, f);
  }
  for (const f of ['TeahouseChoices.tsx', 'teahouseChoices.module.css', 'TeahouseSlider.tsx', 'teahouseSlider.module.css', 'TeahouseTileRow.tsx', 'teahouseTileRow.module.css']) assert.doesNotMatch(read(`src/components/teahouse/${f}`), /#[0-9a-fA-F]{3,8}\b/, f);
});
