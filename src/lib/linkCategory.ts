import { CONNECTION_POINTS, LINK_FACTOR, linkPoints, SINGLE_WORD_POINTS, type ConnectionType } from './gameRules';

// The four kinds of link a player sees (ACA-09). The engine tells more apart (samePronunciation and differentTone, both 3 base points); that stays inside.
// Every screen that names a link asks this file: the feedback of a move, offline and online, the word review, the help and the Academy.
// Display only: nothing here decides whether a move is valid or what it earns.

export type LinkCategoryId = 'character' | 'pinyin' | 'similar' | 'single';

export interface LinkCategory {
  id: LinkCategoryId;
  name: string;
  /** What the link earns: its base points, counted twice (8, 6, 4 or 2) */
  points: number;
  /** A few words under the name, where there is room for them */
  note: string;
  /** The one sentence of its lesson */
  idea: string;
}

/** Best first */
export const LINK_CATEGORIES: readonly LinkCategory[] = [
  { id: 'character', name: 'Same Character', points: LINK_FACTOR * CONNECTION_POINTS.sameCharacter, note: 'The same Chinese character.', idea: 'The same Chinese character.' },
  { id: 'pinyin', name: 'Same Pinyin', points: LINK_FACTOR * CONNECTION_POINTS.samePronunciation, note: "Tones don't matter.", idea: "Same Pinyin. Tones don't matter." },
  { id: 'similar', name: 'Similar Sound', points: LINK_FACTOR * CONNECTION_POINTS.relatedInitial, note: 'Similar sounds can connect too.', idea: 'Similar sounds can connect too.' },
  { id: 'single', name: 'One-character Word', points: LINK_FACTOR * SINGLE_WORD_POINTS, note: `One character, ${LINK_FACTOR * SINGLE_WORD_POINTS} points.`, idea: `A valid one-character word earns ${LINK_FACTOR * SINGLE_WORD_POINTS} points.` },
];

const BY_TYPE: Partial<Record<string, LinkCategoryId>> = {
  sameCharacter: 'character', samePronunciation: 'pinyin', differentTone: 'pinyin', relatedInitial: 'similar',
} satisfies Partial<Record<ConnectionType, LinkCategoryId>>;

export const linkCategoryById = (id: LinkCategoryId): LinkCategory => LINK_CATEGORIES.find(c => c.id === id)!;

/**
 * The category of a scored link, from its type and the base points it really earned. A one-character word keeps the type of its sound link
 * (朋友 → 有 is a differentTone), but its base score is 1, so the points decide. null for anything that is not a scored link.
 */
export function linkCategory(type: string | null | undefined, basePoints: number): LinkCategory | null {
  const id = type && Object.hasOwn(BY_TYPE, type) ? BY_TYPE[type] : undefined;
  if (!id || basePoints <= 0) return null;
  return linkCategoryById(basePoints === SINGLE_WORD_POINTS ? 'single' : id);
}

/** “Same Pinyin +6”: `basePoints` is the base score (4, 3, 2, 1), shown doubled as it counts; '' when there is no link */
export function linkTitle(type: string | null | undefined, basePoints: number): string {
  const category = linkCategory(type, basePoints);
  return category ? `${category.name} +${LINK_FACTOR * basePoints}` : '';
}

/** The same for a move that was stored or sent without its base points (online, the word review): they follow from the type and the length of the word */
export function playedLinkTitle(type: string | null | undefined, wordLength: number): string {
  return type && Object.hasOwn(BY_TYPE, type) ? linkTitle(type, linkPoints(type as ConnectionType, wordLength)) : '';
}
