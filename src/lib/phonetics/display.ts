// Standard pinyin as a learner reads it: “gong1 zuo4” → “gōng zuò”, “nu:3” → “nǚ”. Display only; no sound rules here.
import { TONE_MARKS, normalizeUmlaut } from './spelling';

// Tone placement: a and e always take the mark; in ou it is the o; otherwise the last vowel.
function applyTone(syllable: string, tone: number): string {
  const s = normalizeUmlaut(syllable);
  if (tone === 5 || tone === 0) return s; // neutral tone: no mark
  const t = tone - 1;
  const lower = s.toLowerCase();
  let index = lower.search(/[ae]/);
  if (index < 0) index = lower.indexOf('ou');
  if (index < 0) index = lower.search(/[üaeiou](?!.*[üaeiou])/);
  if (index < 0) return s;
  const vowel = lower[index];
  const marked = TONE_MARKS[vowel][t];
  return s.slice(0, index) + (vowel === s[index] ? marked : marked.toUpperCase()) + s.slice(index + 1);
}

function convertSyllable(syl: string): string {
  const spelled = normalizeUmlaut(syl);
  const match = spelled.match(/^([a-züA-ZÜ]+)([0-5])$/);
  if (!match) return spelled;
  return applyTone(match[1], parseInt(match[2]));
}

/**
 * Convert numbered pinyin to tone-marked. e.g. "gong1 zuo4" → "gōng zuò", "nu:3" → "nǚ".
 * The one place where pinyin is prepared for display; text that is already tone-marked passes through unchanged.
 */
export function toToneMarks(pinyin: string): string {
  return pinyin.split(' ').map(convertSyllable).join(' ').replace(/ r(?= |$)/gi, 'r');
}
