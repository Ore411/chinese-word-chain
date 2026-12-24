import { test } from 'node:test';
import assert from 'node:assert/strict';
import { definitionSenses, formatDefinition } from '../src/lib/definition';
import { reviewWords } from '../src/lib/results';
import { meaningsOf } from '../src/lib/vocabularyView';

test('姐姐 and embedded, multiple or clipped classifiers', () => {
  assert.equal(formatDefinition('older sister; CL:個|个[ge4]'), 'older sister');
  assert.equal(formatDefinition('world (CL:個|个[ge4])'), 'world');
  assert.equal(formatDefinition('lunch （CL：份[fen4],頓|顿[dun4]）; Chinese meal'), 'lunch; Chinese meal');
  assert.equal(formatDefinition('action (CL:個|个[g…'), 'action');
  assert.equal(formatDefinition('/chairperson/CL:個|个[ge4],位[wei4]/premier/'), 'chairperson; premier');
});

test('remove metadata before applying the display budget and leave the original unchanged', () => {
  const english = 'CL:個|个[ge4]; afternoon; see also 下午[xia4 wu3]; p.m.; later';
  const word = { simplified: '下午', english, pinyin: 'xia4 wu3', wordLength: 2, hskLevel: 1, isChengyu: false };
  assert.equal(formatDefinition(english, 1), 'afternoon');
  assert.equal(reviewWords([{ word, playedBy: 'start', score: 0, connectionType: '' }])[0].meaning, 'afternoon; p.m.');
  assert.equal(word.english, english);
  assert.deepEqual(meaningsOf(english), ['afternoon', 'p.m.', 'later']);
});

test('preserve usage, literal and figurative senses, examples and meaningful brackets', () => {
  assert.equal(formatDefinition('(tennis) to serve; (golf) to tee off'), '(tennis) to serve; (golf) to tee off');
  assert.equal(formatDefinition('lit. fire; fig. anger [informal]'), 'lit. fire; fig. anger [informal]');
  assert.deepEqual(definitionSenses('particle (used with 的; also 地); [grammar] marker'), ['particle (used with 的; also 地)', '[grammar] marker']);
  assert.equal(formatDefinition('see you later!; classifier for books'), 'see you later!; classifier for books');
  assert.equal(formatDefinition('as in 學習|学习[xue2 xi2] (school); square brackets [ ]'), 'as in 学习 (school); square brackets [ ]');
});

test('references and alternate pronunciations yield to real definitions', () => {
  assert.equal(formatDefinition('variant of 學|学[xue2]; to learn (see 學習|学习[xue2 xi2]); also pr. [xiao2]'), 'to learn');
  assert.equal(formatDefinition('abbr. for 上海汽車工業集團|上海汽车工业集团, Shanghai Automotive Industry Corp.'), 'Shanghai Automotive Industry Corp.');
  assert.equal(formatDefinition('quality control (QC), abbr. for 品質控制|品质控制[pin3 zhi4 kong4 zhi4]'), 'quality control (QC)');
  assert.equal(formatDefinition('erhua variant of 一下[yi1 xia4]'), 'Related word · 一下');
  assert.equal(formatDefinition('CL:個|个[ge4]'), 'Translation unavailable');
});

test('trim separators, normalize spacing, deduplicate and handle an empty definition', () => {
  assert.equal(formatDefinition('  ; ; to   study ;； to learn ;; to learn ;  '), 'to study; to learn');
  assert.equal(formatDefinition('   '), '');
});
