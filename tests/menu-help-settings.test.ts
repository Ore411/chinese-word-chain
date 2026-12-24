import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreConnection, CONNECTION_POINTS, ADVANCED_BONUSES, MAX_SPEED_MULTIPLIER, type WordEntry } from '../src/lib/gameRules';
import { INITIAL_GROUPS } from '../src/lib/pinyin';
import { HOW_TO_PLAY_CONNECTIONS, INITIAL_GROUPS_TEXT, ADVANCED_TEXT, MAX_SPEED_TEXT } from '../src/lib/howToPlay';

const read = (p: string) => readFileSync(p, 'utf-8');
const word = (simplified: string, pinyin: string): WordEntry => {
  const chars = [...simplified];
  return { simplified, pinyin, english: 'x', firstChar: chars[0], lastChar: chars.at(-1)!, wordLength: chars.length, isChengyu: false, hskLevel: null };
};

test('the help lists the five links with exactly the points the game scores', () => {
  assert.equal(HOW_TO_PLAY_CONNECTIONS.length, 5);
  for (const c of HOW_TO_PLAY_CONNECTIONS) assert.equal(c.points, `+${CONNECTION_POINTS[c.type]}`, c.type);
  assert.deepEqual(HOW_TO_PLAY_CONNECTIONS.map(c => c.points), ['+5', '+4', '+3', '+2', '+1']);
});

test('every example in the help really is that kind of link (checked with the real scoring function)', () => {
  const pairs: [string, WordEntry, WordEntry][] = [
    ['sameCharacter', word('中国', 'zhong1 guo2'), word('国家', 'guo2 jia1')],
    ['samePronunciation', word('时间', 'shi2 jian1'), word('坚强', 'jian1 qiang2')],
    ['differentTone', word('中国', 'zhong1 guo2'), word('过年', 'guo4 nian2')],
    ['relatedInitial', word('中国', 'zhong1 guo2'), word('火车', 'huo3 che1')],
    ['sameFinal', word('中国', 'zhong1 guo2'), word('多谢', 'duo1 xie4')],
  ];
  for (const [type, a, b] of pairs) {
    assert.equal(scoreConnection(a, b).type, type, `${a.simplified} → ${b.simplified}`);
    const row = HOW_TO_PLAY_CONNECTIONS.find(c => c.type === type)!;
    assert.ok(row.example.startsWith(`${a.simplified} → ${b.simplified}`), `${type} example`);
  }
});

test('the help text about initial groups, speed and bonuses comes from the rules, so it cannot drift', () => {
  assert.equal(INITIAL_GROUPS_TEXT, 'b p m f · d t n l · w g k h · y j q x · zh ch sh r · z c s');
  assert.equal(INITIAL_GROUPS_TEXT, INITIAL_GROUPS.map(g => g.join(' ')).join(' · '));
  assert.equal(MAX_SPEED_TEXT, MAX_SPEED_MULTIPLIER.toFixed(1));
  assert.deepEqual(ADVANCED_TEXT, { three: 2, four: 4, fiveUp: 6, chengyu: 5 });
  assert.equal(ADVANCED_BONUSES.wordLength[3], ADVANCED_TEXT.three);
});

test('How to play: shared dialog, parchment, the example, every old sentence, Close in jade and in view', () => {
  const dlg = read('src/components/menu/HowToPlayDialog.tsx');
  assert.match(dlg, /<TeahouseDialog/);
  assert.match(dlg, /<TeahousePanel variant="parchment"/);
  assert.match(dlg, /<MahjongTile char="中"[\s\S]*?<MahjongTile char="国"[\s\S]*?<MahjongTile char="家"/);   // the 中国 → 国家 example
  for (const sentence of [
    'Each word must start with a character that connects to the <b>last character</b> of the previous word. Only the best matching link counts, and a word can be used once per game.',
    'Example: <span lang="zh-CN">中国 → 国家 → 家人 → 人口</span>',
    '<b>Typing Chinese:</b> you need a Pinyin keyboard. Type <i>zhong</i> and pick <span lang="zh-CN">中</span>.',
    'For “same final”, the final must match (tones ignored) but the initials are in different groups; y is taught together with j, q, x (yue, jue, que, xue) and w together with g, k, h (wai, guai, kuai, huai); words that start with a vowel (like an, er) count as their own group.',
    'your points are multiplied by the clock. 30 seconds left means',
    'so answer within the first two seconds for triple points.',
    'One-character words</b> earn exactly {SINGLE_WORD_POINTS} points',
    'without copying the last character',
    '文化 → 话 → 话题',
    'For longer words, each link scores the points above, multiplied by the speed bonus.',
    'Running out of time costs a life. You have 3 lives.',
    'for chengyu idioms',
  ]) assert.ok(dlg.includes(sentence), sentence);
  assert.match(dlg, /RULESET_CHOICE/);                                   // the conditional text is kept
  assert.match(dlg, /<PinyinInstructions/);                              // the device-specific keyboard steps are kept
  assert.match(dlg, /data-autofocus className=\{styles\.close\} onClick=\{close\}>Close/);   // Close: the primary (jade) button
  const css = read('src/components/menu/howToPlay.module.css');
  assert.match(css, /\.scroll \{[^}]*overflow-y: auto/);                 // the long text scrolls inside the dialog
  assert.match(css, /overscroll-behavior: contain/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
});

test('Settings: shared dialog and shared switches with the state written out; storage, audio and credits unchanged', () => {
  const dlg = read('src/components/menu/SettingsDialog.tsx');
  assert.match(dlg, /<TeahouseDialog/);
  assert.equal((dlg.match(/<TeahouseToggle showState/g) ?? []).length, 2);
  assert.match(dlg, /Background music<\/TeahouseToggle>/);
  assert.match(dlg, /Sound effects<\/TeahouseToggle>/);
  assert.match(dlg, /setMusicMuted\(!on\)/);                                              // the same music store as the music button
  assert.match(dlg, /localStorage\.setItem\('soundMuted', on \? '0' : '1'\)/);            // the same key as before
  assert.match(dlg, /useState\(\(\) => typeof window !== 'undefined' && localStorage\.getItem\('soundMuted'\) === '1'\)/);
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
  assert.match(page, /label: 'Quick Match'[\s\S]*?soon: true/);                           // Quick Match stays disabled
  assert.match(page, /\{sheet === 'howto' && <HowToPlayDialog/);
  assert.match(page, /\{sheet === 'settings' && <SettingsDialog/);
  const css = read('src/app/menu.module.css');
  assert.doesNotMatch(css, /\.switchRow|\.switchOn|\.credit \{|\.links \{|\.link \{/);    // the old styles are gone
  assert.doesNotMatch(css, /\.joinSheet|\.overlay|\.sheet \{|\.cancel|\.backButton/);        // the hand-made Join Room overlay and the plain back link are gone
});
