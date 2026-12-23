// ── Tone mark conversion ──────────────────────────────────────────────────────
// Converts numbered pinyin "gong1 zuo4" → tone-marked "gōng zuò"

const TONE_MARKS: Record<string, string[]> = {
  a: ['ā','á','ǎ','à','a'],
  e: ['ē','é','ě','è','e'],
  i: ['ī','í','ǐ','ì','i'],
  o: ['ō','ó','ǒ','ò','o'],
  u: ['ū','ú','ǔ','ù','u'],
  ü: ['ǖ','ǘ','ǚ','ǜ','ü'],
};

// Tone placement rules: a/e always take the mark; ou → o; otherwise last vowel
function applyTone(syllable: string, tone: number): string {
  // ü may be written v (nv3)
  const s = syllable.replace(/v/g, 'ü');
  if (tone === 5 || tone === 0) return s; // neutral tone — no mark
  const t = tone - 1;
  if (/a|e/.test(s)) return s.replace(/[ae]/, m => TONE_MARKS[m][t]);
  if (s.includes('ou')) return s.replace('o', TONE_MARKS['o'][t]);
  // find last vowel
  const vowels = ['ü','a','e','i','o','u'];
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s[i];
    if (vowels.includes(c)) return s.slice(0, i) + TONE_MARKS[c][t] + s.slice(i + 1);
  }
  return s;
}

function convertSyllable(syl: string): string {
  // CC-CEDICT writes ü as “u:” (nu:3, lu:e4); some sources write “v” (nv3). Show all of them as ü.
  const spelled = syl.replace(/u:/g, 'ü').replace(/U:/g, 'Ü');
  const match = spelled.match(/^([a-züA-ZÜ]+)([1-5])$/);
  if (!match) return spelled;
  return applyTone(match[1], parseInt(match[2]));
}

/**
 * Convert numbered pinyin string to tone-marked. e.g. "gong1 zuo4" → "gōng zuò", "nu:3" → "nǚ".
 * The one place where pinyin is prepared for display; text that is already tone-marked passes through unchanged.
 */
export function toToneMarks(pinyin: string): string {
  return pinyin.split(' ').map(convertSyllable).join(' ');
}

// ── Syllable parsing ──────────────────────────────────────────────────────────
// Splits a Mandarin syllable into initial, final and tone using standard Pinyin rules,
// so two syllables can be compared by sound instead of by their spelling.
//
// Normalisation applied to the final (so equal sounds compare equal):
//   • y- and w- are spelling devices, not initials: yi → i, ya → ia, you → iou, yu → ü,
//     wu → u, wo → uo, wei → uei, wen → uen … and such syllables have a ZERO initial ('').
//   • u after j / q / x is really ü: ju → j + ü, xue → x + üe, quan → q + üan, jun → j + ün.
//   • Contracted spellings are expanded: iu → iou, ui → uei, un → uen.
//   • “ü” may be written ü, u: or v (CC-CEDICT uses u:).
//   • The vowel in zhi chi shi ri zi ci si is its own final “-i”, distinct from the i of bi, yi …
//   • The erhua suffix “r” (儿) is read as the syllable er; neutral tone is tone 5.

export interface Syllable {
  initial: string;  // '' for zero-initial syllables
  final: string;
  tone: number;     // 1–4, or 5 for the neutral tone
  /** Written with y (yi, yue, yuan …). The initial stays '' as before; the flag only lets the game group y with j, q, x. */
  y?: true;
  /** Written with w (wu, wai, wei …). The initial stays ''; the flag only lets the game group w with g, k, h. */
  w?: true;
}

/** Written order matters: two-letter initials first. */
const INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's'];

const FINALS = new Set([
  'a', 'o', 'e', 'ê', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er',
  'ia', 'io', 'ie', 'iao', 'iou', 'ian', 'in', 'iang', 'ing', 'iong',
  'ua', 'uo', 'uai', 'uei', 'uan', 'uen', 'uang', 'ueng',
  'üe', 'üan', 'ün', '-i',
  'm', 'n', 'ng', 'hm', 'hng',
]);

const TONE_MARKED: Record<string, [string, number]> = {
  'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4],
  'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4],
  'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4],
  'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4],
  'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4],
  'ǖ': ['ü', 1], 'ǘ': ['ü', 2], 'ǚ': ['ü', 3], 'ǜ': ['ü', 4],
  'ń': ['n', 2], 'ň': ['n', 3], 'ǹ': ['n', 4], 'ḿ': ['m', 2],
};

/** Letters and tone of one syllable, accepting numbered (“guo2”) and tone-marked (“guó”) pinyin. */
function splitTone(raw: string): { base: string; tone: number } {
  let tone = 5;
  let base = '';
  for (const ch of raw.trim().toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü').replace(/['’]/g, '')) {
    const marked = TONE_MARKED[ch];
    if (marked) { base += marked[0]; tone = marked[1]; }
    else if (ch >= '0' && ch <= '5') tone = ch === '0' ? 5 : Number(ch);
    else base += ch;
  }
  return { base, tone };
}

function finalAfterY(rest: string): string {
  if (rest.startsWith('i') || rest.startsWith('ü')) return rest;                // yi, yin, ying · yü
  if (rest.startsWith('u')) return 'ü' + rest.slice(1);                         // yu, yue, yuan, yun
  if (rest === 'ong') return 'iong';
  if (rest === 'ou') return 'iou';
  return 'i' + rest;                                                            // ya, ye, yao, yan, yang, yo
}

function finalAfterW(rest: string): string {
  return rest.startsWith('u') ? rest : 'u' + rest;                              // wu · wa, wo, wai, wei, wan, wen, wang, weng
}

const parseCache = new Map<string, Syllable | null>();

/** Parses one pinyin syllable; returns null when it is not a valid Mandarin syllable. */
export function parseSyllable(raw: string): Syllable | null {
  const cached = parseCache.get(raw);
  if (cached !== undefined) return cached;
  const result = parseUncached(raw);
  parseCache.set(raw, result);
  return result;
}

function parseUncached(raw: string): Syllable | null {
  const { base, tone } = splitTone(raw);
  if (!base) return null;

  let initial = '';
  let final: string;
  let y = false;
  let w = false;

  if (base === 'r') {
    final = 'er';                                  // erhua suffix 儿
  } else if (base === 'm' || base === 'n' || base === 'ng' || base === 'hm' || base === 'hng' || base === 'ê') {
    final = base;
  } else if (base[0] === 'y') {
    final = finalAfterY(base.slice(1));
    y = true;
  } else if (base[0] === 'w') {
    final = finalAfterW(base.slice(1));
    w = true;
  } else {
    const found = INITIALS.find(i => base.startsWith(i));
    if (found) initial = found;
    final = base.slice(initial.length);
    if ('jqx'.includes(initial) && initial !== '') {
      if (final.startsWith('u')) final = 'ü' + final.slice(1);   // ju, que, xuan, jun → ü
    }
    if (final === 'iu') final = 'iou';
    else if (final === 'ui') final = 'uei';
    else if (final === 'un') final = 'uen';
    else if (final === 'i' && ['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(initial)) final = '-i';
  }

  if (!FINALS.has(final)) return null;
  if (y) return { initial, final, tone, y: true };
  return w ? { initial, final, tone, w: true } : { initial, final, tone };
}

/** The first syllable of a word's pinyin (“zhong1 yao4” → zh + ong, tone 1). */
export function firstSyllableOf(pinyin: string): Syllable | null {
  const p = pinyin.trim();
  const cut = p.indexOf(' ');
  return parseSyllable(cut === -1 ? p : p.slice(0, cut));
}

/** The last syllable of a word's pinyin (“zhong1 yao4” → y→zero initial + iao, tone 4). */
export function lastSyllableOf(pinyin: string): Syllable | null {
  const p = pinyin.trim();
  const cut = p.lastIndexOf(' ');
  return parseSyllable(cut === -1 ? p : p.slice(cut + 1));
}

// ── Initial groups ────────────────────────────────────────────────────────────
// Initials in the same group sound alike enough to count as “related”.

// y and w are not initials in Mandarin phonology (yi, yue, wu, wai … are zero-initial syllables written with a
// spelling device), but the game deliberately teaches them together with the consonants that share their finals:
//   y with j q x: yue ↔ jue ↔ que ↔ xue, yin ↔ jin ↔ qin ↔ xin
//   w with g k h: wai ↔ guai ↔ kuai ↔ huai, wei ↔ gui ↔ kui ↔ hui (ui = uei), wen ↔ gun ↔ kun ↔ hun (un = uen)
// This is a teaching convention of the game, not an official classification. weng (final ueng) has no partner:
// hong, gong, kong have the final ong, which is a different final.
export const INITIAL_GROUPS: readonly (readonly string[])[] = [
  ['b', 'p', 'm'],
  ['f'],
  ['d', 't', 'n', 'l'],
  ['w', 'g', 'k', 'h'],
  ['y', 'j', 'q', 'x'],
  ['zh', 'ch', 'sh', 'r'],
  ['z', 'c', 's'],
];

/** Group number 1–7, or 0 for zero-initial syllables (their own category). 'y' belongs to the j q x group, 'w' to the g k h group. */
export function initialGroup(initial: string): number {
  if (initial === '') return 0;
  return INITIAL_GROUPS.findIndex(g => g.includes(initial)) + 1;
}

/** The initial as the game groups it: the consonant, 'y' / 'w' for y- and w-syllables, '' for every other zero-initial syllable (a, e, er …). */
export function initialKey(s: Syllable): string {
  return s.initial || (s.y ? 'y' : s.w ? 'w' : '');
}

/** Group of a whole syllable: like initialGroup, but y-syllables count as 'y' (with j q x) and w-syllables as 'w' (with g k h). */
export function syllableGroup(s: Syllable): number {
  return initialGroup(initialKey(s));
}

/** The sounds that count as related to this initial (same group, itself included). */
export function relatedInitials(initial: string): string[] {
  const g = initialGroup(initial);
  return g > 0 ? [...INITIAL_GROUPS[g - 1]] : [];
}
