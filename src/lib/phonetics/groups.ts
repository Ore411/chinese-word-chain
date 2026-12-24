// Initial groups: which initials sound alike enough to count as “related” (2 points instead of 1).
// Only the points depend on this; whether a move is legal never does (that is decided by the final alone).
import type { Syllable } from './syllable';

// The six groups of the game. y and w are not initials in Mandarin phonology (yi, yue, wu, wai … are zero-initial
// syllables written with a spelling device), but the game deliberately teaches them together with the consonants that
// share their finals:
//   y with j q x: yue ↔ jue ↔ que ↔ xue, yin ↔ jin ↔ qin ↔ xin
//   w with g k h: wai ↔ guai ↔ kuai ↔ huai, wei ↔ gui ↔ kui ↔ hui (ui = uei), wen ↔ gun ↔ kun ↔ hun (un = uen)
// This is a teaching convention of the game, not an official classification. weng (final ueng) has no partner:
// hong, gong, kong have the final ong, which is a different final.
// f belongs with b p m (the labials): fa ↔ ba ↔ pa ↔ ma, fu ↔ bu ↔ pu ↔ mu.
export const INITIAL_GROUPS: readonly (readonly string[])[] = [
  ['b', 'p', 'm', 'f'],
  ['d', 't', 'n', 'l'],
  ['w', 'g', 'k', 'h'],
  ['y', 'j', 'q', 'x'],
  ['zh', 'ch', 'sh', 'r'],
  ['z', 'c', 's'],
];

/** Group number 1–6, or 0 for zero-initial syllables (their own category). 'y' belongs to the j q x group, 'w' to the g k h group. */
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
