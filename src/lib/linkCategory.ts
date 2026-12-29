import { CONNECTION_POINTS, linkPoints, pointsText, SINGLE_WORD_POINTS, type ConnectionType } from './gameRules';

// The four kinds of link a player sees (ACA-09). The engine tells more apart (samePronunciation and differentTone, both 3 points); that stays inside.
// Every screen that names a link asks this file: the feedback of a move, offline and online, the word review, the help and the Academy.
// Display only: nothing here decides whether a move is valid or what it earns.

export type LinkCategoryId = 'character' | 'pinyin' | 'similar' | 'single';

export interface LinkCategory {
  id: LinkCategoryId;
  name: string;
  /** What the link earns: 4, 3, 2 or 1 */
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

/** “Same Pinyin +3”: `basePoints` is the base score (4, 3, 2, 1); '' when there is no link */
export function linkTitle(type: string | null | undefined, basePoints: number): string {
  const category = linkCategory(type, basePoints);
  return category ? `${category.name} +${basePoints}` : '';
}

/** A move of a chain, offline or from the server. Chains saved by an earlier version have only some of the fields. */
export interface PlayedMove {
  score: number;
  connectionType?: string;
  baseScore?: number;
  bonusScore?: number;
  levelBonus?: number;
  timeBonus?: number;
  word?: { wordLength: number };
}

/**
 * The link points a move of a chain really earned. Moves since GAME-22 carry them; for an older move with a time bonus (GAME-18, GAME-21: other link points)
 * they are what is left of its score without the bonuses, so an old chain keeps adding up. Anything older only has the type of its link.
 */
export function playedLinkPoints(move: PlayedMove): number {
  const type = move.connectionType;
  if (!type || !Object.hasOwn(BY_TYPE, type)) return 0;
  if (move.baseScore !== undefined) return move.baseScore;
  const rest = move.score - (move.bonusScore ?? 0) - (move.levelBonus ?? 0) - (move.timeBonus ?? 0);
  return move.timeBonus !== undefined && rest > 0 ? rest : linkPoints(type as ConnectionType, move.word?.wordLength ?? 2);
}

/**
 * The title of a move that was stored or sent (online, the word review): `points` is what its link earned (playedLinkPoints), today's points without it.
 * The length of the word tells a one-character word, because the link points changed over time.
 */
export function playedLinkTitle(type: string | null | undefined, wordLength: number, points?: number): string {
  if (!type || !Object.hasOwn(BY_TYPE, type)) return '';
  const earned = points ?? linkPoints(type as ConnectionType, wordLength);
  return earned > 0 ? `${linkCategoryById(wordLength === 1 ? 'single' : BY_TYPE[type]!).name} +${earned}` : '';
}
