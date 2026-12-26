import cedict from 'cedict-json';
import { toToneMarks } from '../../src/lib/phonetics/display';

// Orthographic sanity check, not a judge of meaning, tone sandhi or grammaticality.
function letters(text:string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/gu,'').normalize('NFC').replace(/[^a-zü]/gu,'');
}
const readings = new Map<string, Set<string>>();
for (const entry of cedict) {
  const chars = [...entry.simplified];
  const syllables = entry.pinyin.split(' ');
  if (chars.length !== syllables.length) continue;
  chars.forEach((ch,i) => {
    const set = readings.get(ch) ?? new Set<string>();
    set.add(letters(toToneMarks(syllables[i])));
    readings.set(ch,set);
  });
}

export function checkSentence(sentence:string, pinyin:string) {
  const text = letters(pinyin);
  let offsets = new Set([0]);
  for (const char of sentence.match(/\p{Script=Han}/gu) ?? []) {
    const next = new Set<number>();
    for (const offset of offsets) for (const syllable of readings.get(char) ?? []) {
      if (syllable && text.startsWith(syllable, offset)) next.add(offset+syllable.length);
    }
    if (!next.size) return char;
    offsets = next;
  }
  return offsets.has(text.length) ? null : 'trailing syllable';
}
