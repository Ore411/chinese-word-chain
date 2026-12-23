import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wordsToOffer, keptText } from '../src/lib/keepWords';

const entry = (simplified: string, playedBy: string | number = 0) => ({
  word: { simplified, pinyin: 'ni3 hao3', english: 'hello; hi', wordLength: [...simplified].length, isChengyu: false, hskLevel: null },
  playedBy,
  score: 5,
  connectionType: 'sameCharacter',
});
const read = (p: string) => readFileSync(p, 'utf-8');

test('the offer is every played word except the starting word, in the order of the chain, from every player', () => {
  const chain = [entry('网球', 'start'), entry('球场', 0), entry('场合', 1), entry('合理', 'p2')];
  assert.deepEqual(wordsToOffer(chain, 'learner', new Set()).map(w => w.hanzi), ['球场', '场合', '合理']);
});

test('words that are already in My Vocabulary are not offered again', () => {
  const chain = [entry('网球', 'start'), entry('球场', 0), entry('场合', 1)];
  assert.deepEqual(wordsToOffer(chain, 'learner', new Set(['球场'])).map(w => w.hanzi), ['场合']);
  assert.deepEqual(wordsToOffer(chain, 'learner', new Set(['球场', '场合'])), []);
});

test('only the starting word, or an empty chain, offers nothing (so no question is asked)', () => {
  assert.deepEqual(wordsToOffer([entry('网球', 'start')], 'learner', new Set()), []);
  assert.deepEqual(wordsToOffer([], 'learner', new Set()), []);
});

test('the offered words carry what My Vocabulary stores: characters, pinyin with tone marks and the meaning', () => {
  const [w] = wordsToOffer([entry('网球', 'start'), entry('球场', 0)], 'learner', new Set());
  assert.equal(w.hanzi, '球场');
  assert.match(w.pinyin, /[ǎ]/);
  assert.equal(w.meaning, 'hello; hi');
});

test('the confirmation text counts the words', () => {
  assert.equal(keptText(1), '1 word added to My Vocabulary');
  assert.equal(keptText(4), '4 words added to My Vocabulary');
});

test('the question is asked on every way out: a running game offline and online, and the results page', () => {
  for (const file of ['src/app/game/page.tsx', 'src/app/room/[roomId]/page.tsx', 'src/components/results/GameResults.tsx']) {
    assert.match(read(file), /<KeepWordsDialog/, file);
  }
  // offline and online first look at the words played so far, and only ask when there are some
  assert.match(read('src/app/game/page.tsx'), /wordsToOffer\(chain, activeChainMode/);
  assert.match(read('src/app/room/[roomId]/page.tsx'), /wordsToOffer\(roomState\.chain/);
  // the old plain "Quit game?" stays as the question when there is nothing to keep
  assert.match(read('src/app/game/page.tsx'), /setModal\('quit'\)/);
});

test('the dialog: Yes opens the list with every word ticked, No leaves without saving, Stay here goes back; one component, no emoji', () => {
  const dlg = read('src/components/results/KeepWordsDialog.tsx');
  assert.match(dlg, /Yes, choose words/);
  assert.match(dlg, /Stay here/);
  assert.match(dlg, /new Set\(words\.filter\(w => !initialSelected \|\| initialSelected\.has\(w\.hanzi\)\)/);   // all ticked unless the page already had a choice
  assert.match(dlg, /onSave\(chosen\); onLeave\(\)/);                // saves only the ticked words, then leaves
  assert.match(dlg, /onClick=\{onLeave\}/);                          // "No": leave without saving
  assert.doesNotMatch(dlg, /\p{Extended_Pictographic}/u);
  assert.doesNotMatch(read('src/components/results/keepWordsDialog.module.css'), /#[0-9a-fA-F]{3,8}\b/);
});
