import { tooLong } from '../src/lib/wordLength';
import { collectionLabels, type Collection } from '../src/lib/collections';
import { readFileSync } from 'node:fs';

export function parseModern(text: string, collection?: Collection) {
  const seen = new Set<string>();
  return text.trimEnd().split(/\r?\n/).map(line => {
    const fields = line.split('|');
    const [word,pinyin,sense,usage,topic,sentence,reading,english] = fields;
    if (collection && (topic !== collection || (usage === 'slang') !== (collection === 'internet' || collection === 'youth')))
      throw Error('Collection mismatch: '+word);
    if (fields.length !== 8 || fields.some(x=>!x.trim() || x!==x.trim() || x.includes('\t')) ||
      seen.has(word) || tooLong(word) || !/^[一-鿿]{2,}$/.test(word) || !sentence.includes(word) ||
      (usage !== 'modern' && usage !== 'slang') || !/[a-z]/i.test(english) ||
      !/[a-z]/i.test(sense) || !/[\u0300\u0301\u0304\u030c]/.test(reading.normalize('NFD')) ||
      /[\d一-鿿]/.test(reading)) throw Error('Invalid modern entry: '+word);
    seen.add(word);
    return {
      addition: { word, pinyin, english: usage==='slang' ? '(slang) '+sense : sense,
        source: collection ? 'MandoMino LANG-12 · '+collection+' · 2026-12-26' : 'MandoMino LANG-11 · editorial review · 2026-12-26' },
      collection: collection ?? legacyCollection(usage,topic),
      usage: usage as 'modern'|'slang',
      example: { sense, topic, sentence, pinyin: reading, english },
    };
  });
}

function legacyCollection(usage:string, topic:string): Collection {
  if (usage==='slang') return 'internet';
  if (topic==='technology') return 'tech';
  if (topic==='sport' || topic==='food' || topic==='health' || topic==='work') return topic;
  return 'daily';
}

const original = parseModern(readFileSync(new URL('../lexicon/modern.psv', import.meta.url),'utf8'));

export const modern = original.concat((Object.keys(collectionLabels) as Collection[]).flatMap(id =>
  parseModern(readFileSync(new URL('../lexicon/collections/'+id+'.psv', import.meta.url),'utf8'), id)
));
