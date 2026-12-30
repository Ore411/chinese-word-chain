import tags from '../../lexicon/collection-tags.json';
import { collectionLabels, type Collection } from '../../src/lib/collections';
import learningData from '../../lexicon/learning-data.json';
import { toToneMarks } from '../../src/lib/pinyin';
import { modern } from '../modern';
import { checkSentence } from './core-check';
import { projectCore, writeCore } from './core';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isPlayableWord, type WordEntry } from '../../src/lib/gameRules';
import type { LearningIndex } from '../../src/components/vocabulary/learning';
import { lexicalId } from './identity';

const read = (path: string) => readFileSync(path, 'utf8');
function rows(text: string, width: number) {
  return text.trim().split(/\r?\n/).map(line => {
    const fields = line.split('|');
    if (fields.length !== width || fields.some(v => !v || v.trim() !== v)) throw Error('Invalid row: ' + line);
    return fields;
  });
}

// Only original learning material goes into this optional projection. Never rewrite game entries.
export function baseLearning(
  estimates = read('lexicon/learning/estimates.psv'),
  examples = [
    'lexicon/learning/core.psv',
    'lexicon/everyday.psv',
    'lexicon/learning/openings.psv',
    'lexicon/learning/connections.psv',
  ].map(path => read(path).trim()).join('\n'),
) {
  const base = JSON.parse(read('public/hsk-levels.json'));
  const words = new Map((JSON.parse(read('public/dictionary.json')) as WordEntry[]).map(w => [w.simplified, w]));
  const index: LearningIndex = {};
  function entry(word: string) {
    if (!words.has(word) || !isPlayableWord(word)) throw Error('Not playable: ' + word);
    return index[lexicalId(word)] ??= {};
  }
  for (const [value, confidence, task, group] of rows(estimates, 4)) {
    if (!/^[1-6]$/.test(value) || (confidence !== 'low' && confidence !== 'medium')) throw Error('Invalid estimate');
    for (const word of group.split(' ')) {
      const item = entry(word);
      if (base[word] || item.estimate) throw Error('Duplicate estimate: ' + word);
      item.estimate = { level: Number(value), confidence, task };
    }
  }
  for (const [word, sense, topic, sentence, pinyin, english] of rows(examples.replace(/\r?\n\r?\n/g, '\n'), 6)) {
    const item = entry(word);
    if (item.example || !sentence.includes(word) || !/[\u0300\u0301\u0304\u030c]/u.test(pinyin.normalize('NFD')) ||
        /[0-9\p{Script=Han}]/u.test(pinyin) || !/[A-Za-z]/.test(english)) throw Error('Invalid example: ' + word);
    item.example = { sense, topic, sentence, pinyin, english };
  }

  if (!arguments.length) {
    for (const collection of Object.keys(collectionLabels) as Collection[]) {
      for (const word of tags[collection]) {
        const item = entry(word);
        if (item.collection) throw Error('Duplicate collection tag: '+word);
        item.collection = collection;
      }
    }
    // Only tagged records are published. Other learning notes may still be drafts.
    for (const {word, collection, category, examples, usage, displayPinyin} of learningData) {
      if (!collection) continue;
      const item = entry(word);
      const example = examples[0];
      const normal = (text: string) => text.toLowerCase().replaceAll(' ', '').normalize('NFC');
      if (item.collection || item.example || !Object.hasOwn(collectionLabels, collection) ||
          !example?.hanzi.includes(word) || !example.sense || checkSentence(example.hanzi, example.pinyin) ||
          !displayPinyin || normal(displayPinyin) !== normal(toToneMarks(words.get(word)!.pinyin)))
        throw Error('Check editorial example: ' + word);
      item.collection = collection as Collection;
      if (usage === 'modern' || usage === 'slang') item.usage = usage;
      item.displayPinyin = displayPinyin;
      // A sentence may reflect tone sandhi while the headword keeps its dictionary tones.
      if ('reading' in example && example.reading) {
        if (checkSentence(word, example.reading) || !normal(example.pinyin).includes(normal(example.reading)))
          throw Error('Check contextual reading: ' + word);
        item.reading = example.reading;
      }
      item.category = category;
      item.example = { sense: example.sense, topic: collection,
        sentence: example.hanzi, pinyin: example.pinyin, english: example.english };
    }
    for (const {addition,usage,example,collection} of modern) {
      const item = entry(addition.word);
      if (item.collection || item.example || checkSentence(example.sentence, example.pinyin))
        throw Error('Check modern example: '+addition.word);
      item.usage = usage;
      item.collection = collection;
      item.example = example;
    }
  }
  return index;
}

export function compileLearning(...args: Parameters<typeof baseLearning>) {
  const index = baseLearning(...args);
  if (!args.length) projectCore(index);
  return index;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const index = baseLearning();
  writeCore(projectCore(index));
  writeFileSync('public/learning-v1.json.tmp', JSON.stringify(index) + '\n');
  renameSync('public/learning-v1.json.tmp','public/learning-v1.json');
}
