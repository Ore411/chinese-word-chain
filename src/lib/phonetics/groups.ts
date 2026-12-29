import type { Syllable } from './syllable';

// The four groups of the game, by where the sound is made. The names are what a learner sees; the letters are the initials
// as they are written in Pinyin. Retroflex (zh ch sh r) and Tongue Tip (d t n l z c s) are separate groups, and so are all the others:
// there is no sound bridge between two groups, whatever their finals. w and y are written as initials in yi, yue, wu, wai … and sit with their groups
// (w with the labials, y with the tongue body); they stay separate from a real initial in one rule: Same Pinyin (the same
// syllable) needs the very same initial, so yue and jue are a Similar Sound, never Same Pinyin.
// The syllables that are written without any consonant (a, ai, an, ang, ao, e, ei, en, eng, er, o, ou) are a special case:
// they are a group of their own (0) and link only to each other. There is no sound relation across groups.
export const GROUP_NAMES = ['Labial / 唇音', 'Tongue Tip / 舌尖音', 'Retroflex / 卷舌音', 'Tongue Body / 舌面音'] as const;
export const INITIAL_GROUPS: readonly (readonly string[])[] = [
  ['b', 'p', 'm', 'f', 'w'],
  ['d', 't', 'n', 'l', 'z', 'c', 's'],
  ['zh', 'ch', 'sh', 'r'],
  ['j', 'q', 'x', 'g', 'k', 'h', 'y'],
];

/** Finals that count as directly similar. The pairs are symmetric and not transitive: an–ang, but nothing links an to eng. er stands alone. */
export const FINAL_PAIRS = [
  ['an', 'ang'], ['en', 'eng'], ['in', 'ing'], ['ian', 'iang'],
  ['uan', 'uang'], ['uen', 'ueng'], ['o', 'uo'], ['iong', 'ong'],
] as const;

const partners = new Map<string, string>();
for (const [a, b] of FINAL_PAIRS) {
  partners.set(a, b);
  partners.set(b, a);
}

/** The partner of a final in FINAL_PAIRS (an → ang), or undefined. */
export function similarFinal(final: string): string | undefined {
  return partners.get(final);
}

/** The labial syllables with the final o or uo that the neutral 么 (me) may be followed by: bo po mo fo wo. */
function isLabialO(b: Syllable): boolean {
  return (b.final === 'o' || b.final === 'uo') && initialGroup(initialKey(b)) === 1;
}

/** Only the neutral 么 me: the one special connection beyond the pairs (no general e–o rule). */
export function isNeutralMe(s: Syllable, char: string): boolean {
  return char === '么' && s.initial === 'm' && s.final === 'e' && s.tone === 5;
}

/**
 * Tier 2: the two syllables are in the same group and have the same final or a directly similar one (FINAL_PAIRS),
 * or the first one is the neutral 么 me and the second a labial o/uo syllable. Tones and the particular initial do not matter.
 * `left` is the last character of the previous word (the special case belongs to one character, not to a sound).
 */
export function compatible(a: Syllable, b: Syllable, left: string): boolean {
  if (isNeutralMe(a, left) && isLabialO(b)) return true;
  if (syllableGroup(a) !== syllableGroup(b)) return false;
  return a.final === b.final || partners.get(a.final) === b.final;
}

export function initialGroup(initial: string): number {
  if (initial === '') return 0;
  return INITIAL_GROUPS.findIndex(g => g.includes(initial)) + 1;
}

/** The initial as the game groups it: the consonant, 'y' / 'w' for y- and w-syllables, '' for every other zero-initial syllable (a, e, er …). */
export function initialKey(s: Syllable): string {
  return s.initial || (s.y ? 'y' : s.w ? 'w' : '');
}

/** Group number 1–4 (Labial, Tongue Tip, Retroflex, Tongue Body), or 0 for the syllables without an initial. */
export function syllableGroup(s: Syllable): number {
  return initialGroup(initialKey(s));
}

/** The sounds that count as related to this initial (same group, itself included). */
export function relatedInitials(initial: string): string[] {
  const g = initialGroup(initial);
  return g > 0 ? [...INITIAL_GROUPS[g - 1]] : [];
}
