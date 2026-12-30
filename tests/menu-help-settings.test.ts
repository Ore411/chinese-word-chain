import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateMove, scoreConnection, CONNECTION_POINTS, SINGLE_WORD_POINTS, type WordEntry } from '../src/lib/gameRules';
import { FINAL_PAIRS_TEXT, GROUPS_TEXT, MOST_POINTS, SINGLE_TIME_POINTS, WORD_BONUS_TEXT } from '../src/lib/howToPlay';
import { LINK_CATEGORIES } from '../src/lib/linkCategory';

const read = (p: string) => readFileSync(p, 'utf-8');

test('the help lists the four kinds of link with exactly the points the game scores', () => {
  assert.deepEqual(LINK_CATEGORIES.map(c => [c.name, c.points]), [['Same Character', 4], ['Same Pinyin', 3], ['Similar Sound', 2], ['One-character Word', 1]]);
  assert.deepEqual(LINK_CATEGORIES.map(c => c.points), [CONNECTION_POINTS.sameCharacter, CONNECTION_POINTS.samePronunciation, CONNECTION_POINTS.relatedInitial, SINGLE_WORD_POINTS]);
  assert.match(read('src/components/academy/RulesReference.tsx'), /<LinkCards(?: key="cards")? \/>/);
});

test('the examples in the text of the help really are that kind of link (the cards are checked in academy-categories.test.ts)', () => {
  const dictionary = new Map((JSON.parse(read('public/dictionary.json')) as WordEntry[]).map(e => [e.simplified, e]));
  const get = (w: string) => { const e = dictionary.get(w); assert.ok(e, w); return e; };
  assert.equal(scoreConnection(get('什么'), get('模型')).points, 2);
  assert.ok(read('src/components/academy/RulesReference.tsx').includes('什么 → 模型'));
});

test('“Can I play just one character?”: one example that works, one that copies the last character, and no row of times', () => {
  const rules = read('src/components/academy/RulesReference.tsx');
  const page = rules.split(/(?=\{ id: ')/).find(slide => slide.includes('Can I play just one character?'));
  assert.ok(page, 'the page is missing');
  const dictionary = new Map((JSON.parse(read('public/dictionary.json')) as WordEntry[]).map(e => [e.simplified, e]));
  const play = (next: string) => evaluateMove(dictionary.get('今天')!, dictionary.get(next)!, new Set(['今天']));
  const yes = play('电'), no = play('天');
  assert.deepEqual([yes.valid, yes.baseScore], [true, 1]);
  assert.deepEqual([no.valid, no.reason, no.totalScore], [false, 'copied-character', 0]);
  // as text or as tiles (prev="今天" next="电")
  for (const next of ['电', '天']) assert.match(page, new RegExp(`今天 → ${next}(?!\\p{Script=Han})|prev="今天" next="${next}"`, 'u'), next);
  assert.doesNotMatch(rules, /SINGLE_TIME_POINTS|森林 → 您/);
});

test('the help text about groups, finals, time bonus and one-character words comes from the rules, so it cannot drift', () => {
  assert.deepEqual(GROUPS_TEXT, ['Labial / 唇音: b p m f w', 'Tongue Tip / 舌尖音: d t n l z c s', 'Retroflex / 卷舌音: zh ch sh r', 'Tongue Body / 舌面音: j q x g k h y']);
  assert.equal(FINAL_PAIRS_TEXT, 'an–ang, en–eng, in–ing, ian–iang, uan–uang, uen–ueng, o–uo, iong–ong');
  assert.deepEqual(SINGLE_TIME_POINTS, [3, 2, 1]);
  assert.equal(MOST_POINTS, 10);   // 4 + 2 + 2 + 2
  assert.deepEqual(WORD_BONUS_TEXT, { length: '3–4 characters +1', chengyu: 'a verified Chengyu +2', long: '5 or more characters +2' });
});

test('How to play keeps the complete rules on parchment with navigation outside the lesson', () => {
  const frame = read('src/components/menu/HowToPlayDialog.tsx');
  const deck = read('src/components/academy/SlideDeck.tsx');
  const rules = read('src/components/academy/RulesReference.tsx');
  assert.match(frame, /<TeahouseDialog open portal/);
  assert.match(frame, /text: 'Chapters'.*text: 'Close'/);
  assert.match(deck, /<TeahousePanel variant="parchment"/);
  assert.match(deck, /<nav[\s\S]+>Back<[\s\S]+aria-live="polite"[\s\S]+finishLabel : 'Next'/);
  assert.match(rules, /<WordPair prev="中国" next="国家"/);
  for (const term of [
    'last character', 'Only the best matching link counts', '中国 → 国家 → 家人 → 人口', 'GOAL_TEXT',
    'Find', 'KeyboardTip', 'PinyinInstructions', 'Only the highest link counts.', 'Only the highest word bonus counts.',
    'Points = link + word bonus + level bonus + time bonus', 'Similar Sound', 'Syllables without a first consonant',
    'show every sound that connects', 'even if it sounds different there', '银行', 'yínháng', '行李', 'xíngli', 'One special case: after',
    '+1 in the next 10 (gold) and +0 in the last 5 (red)', 'Without a clock there is no time bonus.', '新的接龙', 'Nobody loses a life for a dead end',
    'A word that is not accepted', 'Running out of time', 'STARTING_LIVES', 'TIMEOUT_PENALTY',
  ]) assert.ok(rules.includes(term), term);
  assert.doesNotMatch(rules, /First to 50|10 Rounds/);
  assert.doesNotMatch(rules, /MAX_TIMEOUTS|An online room opened before this goal existed|Older online rooms keep their old rules/);   // the footnote about old rooms is gone, in both versions
  assert.match(read('src/components/academy/slides.module.css'), /overscroll-behavior: contain/);
});

test('Settings: shared dialog and shared switches with the state written out; storage, audio and credits unchanged', () => {
  const dlg = read('src/components/menu/SettingsDialog.tsx');
  assert.match(dlg, /<TeahouseDialog/);
  assert.equal((dlg.match(/<TeahouseToggle showState/g) ?? []).length, 2);
  assert.match(dlg, /Background music<\/TeahouseToggle>/);
  assert.match(dlg, /Sound effects<\/TeahouseToggle>/);
  assert.match(dlg, /setMusicMuted\(!on\)/);                                              // the same music store as the music button
  assert.match(dlg, /onChange=\{on => \{ setMuted\(!on\); playTileClick\(\); \}\}/);            // one shared switch (lib/sound.ts), which keeps the same 'soundMuted' entry
  assert.match(dlg, /const effectsOff = useEffectsMuted\(\);/);
  assert.match(read('src/lib/sound.ts'), /const MUTE_KEY = 'soundMuted';/);
  for (const text of ['Music: “A Peaceful Morning” by kaazoom, via Pixabay. Dictionary: CC-CEDICT.', 'Gong sound “xiaoluo_65” by ajaysm (Queen Mary University of London), from', 'Shortened and faded.', 'https://freesound.org/s/222361/', 'https://creativecommons.org/licenses/by/4.0/']) assert.ok(dlg.includes(text), text);
  assert.match(dlg, /rel="noopener noreferrer"/);
  const toggle = read('src/components/teahouse/TeahouseToggle.tsx');
  assert.match(toggle, /role="switch" aria-checked=\{checked\}/);
  assert.match(toggle, /aria-hidden="true">\s*<span className=\{styles\.stateText\}/);      // "On"/"Off" is for the eye; the switch role says it to screen readers
});

test('main menu: two equal wooden buttons replace the small links; the tiles and their targets are unchanged', () => {
  const page = read('src/app/page.tsx');
  assert.equal((page.match(/<TeahouseButton variant="secondary" fullWidth/g) ?? []).length, 2);
  assert.match(page, />How to Play<\/TeahouseButton>/);
  assert.match(page, />Settings<\/TeahouseButton>/);
  assert.doesNotMatch(page, /styles\.links|styles\.link\b|HowToPlaySheet|SettingsSheet|function Switch|function Sheet/);
  assert.match(page, /onSelect: \(\) => go\('online'\)/);
  assert.match(page, /onSelect: \(\) => go\('training'\)/);
  assert.match(page, /href: '\/vocabulary'/);
  assert.match(page, /label: 'Quick Match'[\s\S]*?onSelect: \(\) => \{ playTileClick\(\); router\.push\('\/room\/quick'\)/);                           // Quick Match opens the search
  assert.match(page, /\{sheet === 'howto' && <HowToPlayDialog/);
  assert.match(page, /\{sheet === 'settings' && <SettingsDialog/);
  const css = read('src/app/menu.module.css');
  assert.doesNotMatch(css, /\.switchRow|\.switchOn|\.credit \{|\.links \{|\.link \{/);    // the old styles are gone
  assert.doesNotMatch(css, /\.joinSheet|\.overlay|\.sheet \{|\.cancel|\.backButton/);        // the hand-made Join Room overlay and the plain back link are gone
});
