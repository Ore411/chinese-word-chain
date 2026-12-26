import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toToneMarks } from '../src/lib/phonetics/display';
import type { WordEntry } from '../src/lib/gameRules';
import { compileLearning } from '../scripts/lexicon/learning';
import { levelLabel } from '../src/components/vocabulary/learning';
import { lexicalId } from '../scripts/lexicon/identity';

const data = compileLearning();
test('learning projection is reproducible, additive and sense-specific', () => {
  assert.equal(readFileSync('public/learning-v1.json', 'utf8'), JSON.stringify(data) + '\n');
  for (const word of '小汽车 河 比赛 块 个 种 都 可能 小孩'.split(' ')) {
    assert.ok(data[lexicalId(word)].example?.sentence.includes(word));
  }
  assert.match(data['mm:块'].example!.sense, /pieces/);
  assert.match(data['mm:种'].example!.pinyin, /zhǒng/);
  assert.equal(data['mm:成功'].estimate, undefined);
  assert.ok(Object.values(data).filter(x => x.example).length >= 242);
  assert.ok(Object.values(data).filter(x => x.estimate).length >= 275);
});

test('both legacy and new learning levels are estimates', () => {
  assert.match(levelLabel(1), /Estimated/);
  assert.match(levelLabel(2, data['mm:河'].estimate), /Uncertain estimate/);
  assert.equal(data['mm:你好'].estimate?.level, 1);
});

test('generation refuses duplicate estimates, invalid examples and excluded expressions', () => {
  const line = '1|medium|Greetings|你好';
  const example = '你好|hello|Greeting|你好！|Nǐ hǎo!|Hello!';
  for (const word of ['你好 你好', '学习', '喝茶']) {
    assert.throws(() => compileLearning(line.replace('你好', word), example));
  }
  for (const row of [example + '\n' + example, example.replace('你好！', '早！'), example.replace('Nǐ hǎo', 'Ni3 hao3')]) {
    assert.throws(() => compileLearning(line, row));
  }
});

test('opening replies and common connections have both an estimate and the intended reading in context', () => {
  const dictionary: WordEntry[] = JSON.parse(readFileSync('public/dictionary.json', 'utf8'));
  const words = new Map(dictionary.map(w => [w.simplified, w]));
  for (const group of ['openings', 'connections']) {
    const rows = readFileSync('lexicon/learning/' + group + '.psv', 'utf8').trim().split('\n');
    for (const row of rows) {
      const key = row.split('|')[0];
      const word = words.get(key)!;
      const item = data[lexicalId(key)];
      assert.ok(item.example, key);
      assert.ok(word.hskLevel ?? item.estimate?.level, key);
      if (group === 'connections') assert.ok(item.estimate, key);
      // 一 before a fourth tone takes the second tone in connected speech.
      const reading = key === '一切' ? 'yíqiè' : (item.reading ?? toToneMarks(word.pinyin)).toLowerCase().replaceAll(' ', '');
      assert.ok(item.example.pinyin.toLowerCase().replaceAll(' ', '').includes(reading), key);
    }
  }
  assert.match(data['mm:便宜'].example!.pinyin, /piányi/);
});
