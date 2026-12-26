import { readFileSync } from 'node:fs';

export function parseModern(text: string) {
  const seen = new Set<string>();
  return text.trimEnd().split(/\r?\n/).map(line => {
    const fields = line.split('|');
    const [word,pinyin,sense,usage,topic,sentence,reading,english] = fields;
    if (fields.length !== 8 || fields.some(x=>!x.trim() || x!==x.trim() || x.includes('\t')) ||
      seen.has(word) || !/^[一-鿿]{2,6}$/.test(word) || !sentence.includes(word) ||
      (usage !== 'modern' && usage !== 'slang') || !/[a-z]/i.test(english) ||
      !/[a-z]/i.test(sense) || !/[\u0300\u0301\u0304\u030c]/.test(reading.normalize('NFD')) ||
      /[\d一-鿿]/.test(reading)) throw Error('Invalid modern entry: '+word);
    seen.add(word);
    return {
      addition: { word, pinyin, english: usage==='slang' ? '(slang) '+sense : sense,
        source: 'MandoMino LANG-11 · editorial review · 2026-12-26' },
      usage: usage as 'modern'|'slang',
      example: { sense, topic, sentence, pinyin: reading, english },
    };
  });
}

export const modern = parseModern(readFileSync(new URL('../lexicon/modern.psv', import.meta.url),'utf8'));
