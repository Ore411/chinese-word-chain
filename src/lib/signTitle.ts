import { GAME_NAME, GAME_NAME_PARTS } from './brand';

// The writing of the wooden signs (UI-21, UI-23): the title in two colours, as pieces, one typography for all of them (the one of MANDOMINO).
// Ivory #FFF0D5 and gold #E5B74B come from the tokens --tea-sign-ivory and --tea-sign-gold.

export interface SignTitlePart {
  text: string;
  tone: 'ivory' | 'gold';
  /** A word space before this piece (a margin of a little less than a third of the letter size); without it the pieces touch, as in MAN DO MI NO */
  spaceBefore?: boolean;
}

export interface SignTitleSpec {
  /** The name for screen readers and the page: the title as plain words */
  title: string;
  parts: readonly SignTitlePart[];
}

export const SIGN_TITLES = {
  /** MANDO MINO: MAN DO MI NO, ivory and gold in turn, no spaces */
  main: { title: GAME_NAME, parts: GAME_NAME_PARTS },
  /** PLAY in ivory, ONLINE in gold, with a word space */
  online: { title: 'Play Online', parts: [{ text: 'PLAY', tone: 'ivory' }, { text: 'ONLINE', tone: 'gold', spaceBefore: true }] },
  /** TRAIN in ivory and ING in gold, no space */
  training: { title: 'Training', parts: [{ text: 'TRAIN', tone: 'ivory' }, { text: 'ING', tone: 'gold' }] },
  /** MY in ivory, VOCABULARY in gold, with a word space; the sign of My Vocabulary writes 生词本 under it */
  vocabulary: { title: 'My Vocabulary', parts: [{ text: 'MY', tone: 'ivory' }, { text: 'VOCABULARY', tone: 'gold', spaceBefore: true }] },
} as const satisfies Record<string, SignTitleSpec>;

/** The Chinese line under the title of the My Vocabulary sign (the menu signs carry theirs in the menu: 在线对战, 练习模式, 蛮多接龙) */
export const VOCABULARY_SIGN_ZH = '生词本';

/** What a capital of the sign's heavy serif is wide, in letter sizes (em); the two spacings below are the same measure for the gap between words and between letters */
export const SIGN_CAPITAL_EM = 0.8;
export const SIGN_WORD_SPACE_EM = 0.3;
export const SIGN_LETTER_SPACING_EM = 0.02;

/**
 * How wide the title is, in letter sizes: the number the sign's CSS divides the room of the writing by, so that the longest title (MY VOCABULARY, PLAY ONLINE) is as large
 * as the room allows and never wider than it. MANDOMINO is the measure: it gets the size it always had.
 */
export function signTitleEm(parts: readonly SignTitlePart[]): number {
  let width = 0;
  for (const part of parts) {
    width += [...part.text].length * (SIGN_CAPITAL_EM + SIGN_LETTER_SPACING_EM);
    if (part.spaceBefore) width += SIGN_WORD_SPACE_EM;
  }
  return Math.round(width * 100) / 100;
}
