// Spelling of one pinyin syllable, before any sound rule is applied.
// The only place that knows how a dictionary writes ü and how tones are written (digits or marks).

/**
 * CC-CEDICT writes ü as "u:" (nu:3, lu:e4); some sources write "v" (nv3). Both become ü; ü itself is left alone.
 * Used by the parser, by the display (toToneMarks), by the hint and by the vocabulary search.
 */
export function normalizeUmlaut(text: string): string {
  return text.replace(/u:/g, 'ü').replace(/U:/g, 'Ü').replace(/v/g, 'ü').replace(/V/g, 'Ü');
}

/** Tone marks of every vowel: index 0 to 3 are tones 1 to 4, index 4 is the plain (neutral) vowel. */
export const TONE_MARKS: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à', 'a'],
  e: ['ē', 'é', 'ě', 'è', 'e'],
  i: ['ī', 'í', 'ǐ', 'ì', 'i'],
  o: ['ō', 'ó', 'ǒ', 'ò', 'o'],
  u: ['ū', 'ú', 'ǔ', 'ù', 'u'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü'],
};

/** The reverse table (“ǎ” → a, 3), built from TONE_MARKS so the two can never disagree, plus the syllabic n and m. */
const TONE_MARKED: Record<string, [string, number]> = {
  ...Object.fromEntries(
    Object.entries(TONE_MARKS).flatMap(([vowel, marks]) => marks.slice(0, 4).map((mark, i) => [mark, [vowel, i + 1] as [string, number]])),
  ),
  'ń': ['n', 2], 'ň': ['n', 3], 'ǹ': ['n', 4], 'ḿ': ['m', 2],
};

/** Letters and tone of one syllable, accepting numbered (“guo2”) and tone-marked (“guó”) pinyin. A syllable without a tone is neutral (5). */
export function splitTone(raw: string): { base: string; tone: number } {
  let tone = 5;
  let base = '';
  for (const ch of normalizeUmlaut(raw.normalize('NFC').trim().toLowerCase()).replace(/['’]/g, '')) {
    const marked = TONE_MARKED[ch];
    if (marked) { base += marked[0]; tone = marked[1]; }
    else if (ch >= '0' && ch <= '5') tone = ch === '0' ? 5 : Number(ch);
    else base += ch;
  }
  return { base, tone };
}
