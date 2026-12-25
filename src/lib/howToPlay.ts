// What the "How to play" dialog says about the links and their points. The numbers are not typed twice: they come from the
// rules (CONNECTION_POINTS, SINGLE_WORD_POINTS, FINAL_PAIRS, the groups), so the help text can never drift away from what the game really scores.

import {
  CHENGYU_BONUS_POINTS, CONNECTION_LABELS, CONNECTION_POINTS, LENGTH_BONUS_MIN, LENGTH_BONUS_POINTS, LONG_BONUS_POINTS, LONG_WORD_MIN, MAX_SPEED_MULTIPLIER, SINGLE_WORD_POINTS,
  type ConnectionType,
} from '@/lib/gameRules';
import { FINAL_PAIRS, GROUP_NAMES, INITIAL_GROUPS } from '@/lib/pinyin';

export interface HowToConnection {
  type: Exclude<ConnectionType, 'invalid' | 'sameFinal'>;
  label: string;
  /** The example words, with the pinyin that shows the link */
  example: string;
  points: string;
}

const ROWS: { type: HowToConnection['type']; example: string }[] = [
  { type: 'sameCharacter', example: '音乐 → 乐器 · 快乐 → 乐器 (lè → yuè)' },
  { type: 'samePronunciation', example: '森林 → 临时 (lín → lín)' },
  { type: 'differentTone', example: '女儿 → 耳机 (ér → ěr)' },
  { type: 'relatedInitial', example: '森林 → 您好 (lín → nín) · 周末 → 我们 (mò → wǒ)' },
];

export const HOW_TO_PLAY_CONNECTIONS: HowToConnection[] = ROWS.map(r => ({
  type: r.type,
  label: CONNECTION_LABELS[r.type],
  example: r.example,
  points: `+${CONNECTION_POINTS[r.type]}`,
}));

/** The four groups with their initials: "Labial / 唇音: b p m f w" … */
export const GROUPS_TEXT = GROUP_NAMES.map((name, i) => `${name}: ${INITIAL_GROUPS[i].join(' ')}`);

/** The directly similar finals: "an–ang, en–eng, in–ing, ian–iang, uan–uang, uen–ueng, o–uo, iong–ong" */
export const FINAL_PAIRS_TEXT = FINAL_PAIRS.map(([a, b]) => `${a}–${b}`).join(', ');

export const MAX_SPEED_TEXT = String(MAX_SPEED_MULTIPLIER);

/** What a one-character word earns in the first, middle and last third of the turn: 3, 2, 1 */
export const SINGLE_SPEED_POINTS = [3, 2, 1].map(f => SINGLE_WORD_POINTS * f);

/** The word bonus the help names, from the rules: 3–4 characters +1, a verified Chengyu +2, 5 or more +3 (only the highest, once) */
export const WORD_BONUS_TEXT = {
  length: `${LENGTH_BONUS_MIN}–${LONG_WORD_MIN - 1} characters +${LENGTH_BONUS_POINTS}`,
  chengyu: `a verified Chengyu +${CHENGYU_BONUS_POINTS}`,
  long: `${LONG_WORD_MIN} or more characters +${LONG_BONUS_POINTS}`,
};

/** A move that earns the most: the best link (4) and the best word bonus (3) in the first third of the turn (×3) */
export const MOST_POINTS = (CONNECTION_POINTS.sameCharacter + LONG_BONUS_POINTS) * MAX_SPEED_MULTIPLIER;
