import { splitTone } from './spelling';

// Syllable parsing: spelling → { initial, final, tone }. Sound rules only; no scoring, no display.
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
//   • The o of bo po mo fo (and of a bare o) is pronounced uo, so it has the final uo, the same as wo guo kuo huo duo …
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
  // bo po mo fo (written o, said uo) and a bare o share the final uo with wo, guo, kuo, huo, duo …
  if (final === 'o' && (initial === '' || 'bpmf'.includes(initial))) final = 'uo';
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
