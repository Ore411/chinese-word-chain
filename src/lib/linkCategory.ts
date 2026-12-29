import { CONNECTION_POINTS, linkPoints, pointsText, SINGLE_WORD_POINTS, type ConnectionType } from './gameRules';

// The four kinds of link a player sees (ACA-09). The engine tells more apart (samePronunciation and differentTone, both 5 points); that stays inside.
// Every screen that names a link asks this file: the feedback of a move, offline and online, the word review, the help and the Academy.
// Display only: nothing here decides whether a move is valid or what it earns.

export type LinkCategoryId = 'character' | 'pinyin' | 'similar' | 'single';

export interface LinkCategory {
  id: LinkCategoryId;
  name: string;
  /** What the link earns: 6, 5, 4 or 1 */
  points: number;
  /** A few words under the name, where there is room for them */
  note: string;
  /** The one sentence of its lesson */
  idea: string;
}

/** Best first */
export const LINK_CATEGORIES: readonly LinkCategory[] = [
  { id: 'character', name: 'Same Character', points: CONNECTION_POINTS.sameCharacter, note: 'The same Chinese character.', idea: 'The same Chinese character.' },
  { id: 'pinyin', name: 'Same Pinyin', points: CONNECTION_POINTS.samePronunciation, note: "Tones don't matter.", idea: "Same Pinyin. Tones don't matter." },
  { id: 'similar', name: 'Similar Sound', points: CONNECTION_POINTS.relatedInitial, note: 'Similar sounds can connect too.', idea: 'Similar sounds can connect too.' },
  { id: 'single', name: 'One-character Word', points: SINGLE_WORD_POINTS, note: `One character, ${pointsText(SINGLE_WORD_POINTS)}.`, idea: `A valid one-character word earns ${pointsText(SINGLE_WORD_POINTS)}.` },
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

/** “Same Pinyin +5”: `basePoints` is the base score (6, 5, 4, 1); '' when there is no link */
export function linkTitle(type: string | null | undefined, basePoints: number): string {
  const category = linkCategory(type, basePoints);
  return category ? `${category.name} +${basePoints}` : '';
}

/** The same for a move that was stored or sent without its base points (online, the word review): they follow from the type and the length of the word */
export function playedLinkTitle(type: string | null | undefined, wordLength: number): string {
  return type && Object.hasOwn(BY_TYPE, type) ? linkTitle(type, linkPoints(type as ConnectionType, wordLength)) : '';
}
