// Standard pinyin as a learner reads it: “gong1 zuo4” → “gōng zuò”, “nu:3” → “nǚ”. Display only; no sound rules here.
import { TONE_MARKS, normalizeUmlaut } from './spelling';

// Tone placement: a and e always take the mark; in ou it is the o; otherwise the last vowel.
function applyTone(syllable: string, tone: number): string {
  const s = normalizeUmlaut(syllable);
  if (tone === 5 || tone === 0) return s; // neutral tone: no mark
  const t = tone - 1;
  if (/a|e/.test(s)) return s.replace(/[ae]/, m => TONE_MARKS[m][t]);
  if (s.includes('ou')) return s.replace('o', TONE_MARKS['o'][t]);
  const vowels = ['ü', 'a', 'e', 'i', 'o', 'u'];
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s[i];
    if (vowels.includes(c)) return s.slice(0, i) + TONE_MARKS[c][t] + s.slice(i + 1);
  }
  return s;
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
