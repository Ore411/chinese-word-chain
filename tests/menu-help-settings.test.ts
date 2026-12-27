import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreConnection, CONNECTION_POINTS, MAX_SPEED_MULTIPLIER, SINGLE_WORD_POINTS, type WordEntry } from '../src/lib/gameRules';
import { FINAL_PAIRS_TEXT, GROUPS_TEXT, HOW_TO_PLAY_CONNECTIONS, MAX_SPEED_TEXT, MOST_POINTS, SINGLE_SPEED_POINTS, WORD_BONUS_TEXT } from '../src/lib/howToPlay';

const read = (p: string) => readFileSync(p, 'utf-8');

test('the help lists the four links and the one-character word with exactly the points the game scores', () => {
  assert.equal(HOW_TO_PLAY_CONNECTIONS.length, 4);
  for (const c of HOW_TO_PLAY_CONNECTIONS) assert.equal(c.points, `+${CONNECTION_POINTS[c.type]}`, c.type);
  assert.deepEqual(HOW_TO_PLAY_CONNECTIONS.map(c => c.points), ['+4', '+3', '+3', '+2']);
  assert.deepEqual(HOW_TO_PLAY_CONNECTIONS.map(c => c.type), ['sameCharacter', 'samePronunciation', 'differentTone', 'relatedInitial']);
  assert.equal(SINGLE_WORD_POINTS, 1);
});

test('every example in the help really is that kind of link (checked with the real scoring function and the dictionary)', () => {
  const dictionary = new Map((JSON.parse(read('public/dictionary.json')) as WordEntry[]).map(e => [e.simplified, e]));
  const get = (w: string) => { const e = dictionary.get(w); assert.ok(e, w); return e; };
  const pairs: [string, string, string][] = [
    ['sameCharacter', '音乐', '乐器'], ['sameCharacter', '快乐', '乐器'],
    ['samePronunciation', '森林', '临时'],
    ['differentTone', '女儿', '耳机'],
    ['relatedInitial', '森林', '您好'], ['relatedInitial', '周末', '我们'],
  ];
  for (const [type, a, b] of pairs) {
    assert.equal(scoreConnection(get(a), get(b)).type, type, `${a} → ${b}`);
    const row = HOW_TO_PLAY_CONNECTIONS.find(c => c.type === type)!;
    assert.ok(row.example.includes(`${a} → ${b}`), `${type} example ${a} → ${b}`);
  }
  // the one-character example and the 么 example of the dialog
  assert.deepEqual(scoreConnection(get('森林'), get('您')), { type: 'relatedInitial', points: 1 });
  assert.equal(scoreConnection(get('您'), get('您好')).points, 4);
  assert.equal(scoreConnection(get('什么'), get('模型')).points, 2);
  assert.ok(read('src/components/academy/RulesReference.tsx').includes('森林 → 您 → 您好'));
  assert.ok(read('src/components/academy/RulesReference.tsx').includes('什么 → 模型'));
});

test('the help text about groups, finals, speed and one-character words comes from the rules, so it cannot drift', () => {
  assert.deepEqual(GROUPS_TEXT, ['Labial / 唇音: b p m f w', 'Tongue Tip / 舌尖音: d t n l z c s', 'Retroflex / 卷舌音: zh ch sh r', 'Tongue Body / 舌面音: j q x g k h y']);
  assert.equal(FINAL_PAIRS_TEXT, 'an–ang, en–eng, in–ing, ian–iang, uan–uang, uen–ueng, o–uo, iong–ong');
  assert.equal(MAX_SPEED_TEXT, String(MAX_SPEED_MULTIPLIER));
  assert.deepEqual(SINGLE_SPEED_POINTS, [3, 2, 1]);
  assert.equal(MOST_POINTS, 21);   // (4 + 3) × 3
  assert.deepEqual(WORD_BONUS_TEXT, { length: '3–4 characters +1', chengyu: 'a verified Chengyu +2', long: '5 or more characters +3' });
});

test('How to play: shared dialog, parchment, the example, new scoring rules, Close in jade and in view', () => {
  // Since the Academy the dialog is only the frame; the rules it always showed are its page “All rules”
  const frame = read('src/components/menu/HowToPlayDialog.tsx');
  assert.match(frame, /<TeahouseDialog/);
  assert.match(read('src/components/academy/Academy.tsx'), /<TeahousePanel variant="parchment"/);
  const dlg = read('src/components/academy/RulesReference.tsx');
  assert.match(dlg, /<MahjongTile char="中"[\s\S]*?<MahjongTile char="国"[\s\S]*?<MahjongTile char="家"/);   // the 中国 → 国家 example
  for (const sentence of [
    'Each word must start with a character that connects to the <b>last character</b> of the previous word. Only the best matching link counts, and a word can be used once per game.',
    'Example: <span lang="zh-CN">中国 → 国家 → 家人 → 人口</span>',
    '<b>Typing Chinese:</b> In local games type <i>guojia</i>, press Find, choose <span lang="zh-CN">国家</span> and press Play. Online, use a Chinese keyboard.',
    'Only the highest link counts.',
    '<b>Word bonus</b> · Only the highest bonus counts.',
    '<b>Speed</b> multiplies the link and the word bonus together.',
    '<b>Same group + final:</b>',
    'Syllables without an initial (a, an, e, er …) only link to each other',
    '<b>The stones at the table</b> show every sound that connects',
    'any word of two or more syllables that starts with it, in any reading',
    'The neutral <span lang="zh-CN">么</span> (me) is the one special case',
    '<b>One-character words</b> must be on the list of everyday words and connect by sound',
    'the middle third ×2 (gold) and the last third ×1 (red)',
    'at 20 and 10 seconds left',
    '森林 → 您 → 您好 (lín → nín)',
    '<b>New Chain – 新的接龙:</b>',
    'Nobody loses a life for a dead end, and points, lives and the words already played stay.',
    '<b>A word that is not accepted</b>',
    'you can type another word in the same turn until time is up',
    '<b>Running out of time</b> depends on the game. Practice: no life is lost, and a New Chain starts.',
    'in First to 50 and 10 Rounds the game ends; in the 3 Lives game you lose a life and the computer answers the word.',
    'Pass &amp; Play: you lose a life of your {STARTING_LIVES}',
    'Online: you lose {TIMEOUT_PENALTY} points, plus a life in a lives game, or a strike in the other games ({MAX_TIMEOUTS} strikes put you out)',
  ]) assert.ok(dlg.includes(sentence), sentence);
  assert.match(dlg, /<PinyinInstructions/);                              // the device-specific keyboard steps are kept
  assert.match(frame, /<TeahouseButton onClick=\{close\}>Close/);         // Close: the primary (jade) button, outside the part that scrolls
  assert.ok(frame.indexOf('actions={(') < frame.indexOf('>Close') && frame.indexOf('>Close') < frame.indexOf('className={styles.scroll}'));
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
  assert.match(page, /label: 'Quick Match'[\s\S]*?soon: true/);                           // Quick Match stays disabled
  assert.match(page, /\{sheet === 'howto' && <HowToPlayDialog/);
  assert.match(page, /\{sheet === 'settings' && <SettingsDialog/);
  const css = read('src/app/menu.module.css');
  assert.doesNotMatch(css, /\.switchRow|\.switchOn|\.credit \{|\.links \{|\.link \{/);    // the old styles are gone
  assert.doesNotMatch(css, /\.joinSheet|\.overlay|\.sheet \{|\.cancel|\.backButton/);        // the hand-made Join Room overlay and the plain back link are gone
});
