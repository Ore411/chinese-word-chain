// The numbers and lists "All rules" and the Academy name (the four kinds of link are in lib/linkCategory). The numbers are not typed twice: they come from the
// rules (CONNECTION_POINTS, SINGLE_WORD_POINTS, FINAL_PAIRS, the groups), so the help text can never drift away from what the game really scores.

import {
  CHENGYU_BONUS_POINTS, CONNECTION_POINTS, LENGTH_BONUS_MIN, LENGTH_BONUS_POINTS, LONG_BONUS_POINTS, LINK_FACTOR, LONG_WORD_MIN, MAX_TIME_BONUS, SINGLE_WORD_POINTS,
} from '@/lib/gameRules';
import { FINAL_PAIRS, GROUP_NAMES, INITIAL_GROUPS } from '@/lib/pinyin';

/** The four groups with their initials: "Labial / 唇音: b p m f w" … */
export const GROUPS_TEXT = GROUP_NAMES.map((name, i) => `${name}: ${INITIAL_GROUPS[i].join(' ')}`);

/** The directly similar finals: "an–ang, en–eng, in–ing, ian–iang, uan–uang, uen–ueng, o–uo, iong–ong" */
export const FINAL_PAIRS_TEXT = FINAL_PAIRS.map(([a, b]) => `${a}–${b}`).join(', ');

/** What a one-character word earns with the time bonus +2, +1 and +0: 4, 3, 2 */
export const SINGLE_TIME_POINTS = [MAX_TIME_BONUS, 1, 0].map(time => LINK_FACTOR * SINGLE_WORD_POINTS + time);

/** The word bonus the help names, from the rules: 3–4 characters +1, a verified Chengyu +2, 5 or more +2 (only the highest, once) */
export const WORD_BONUS_TEXT = {
  length: `${LENGTH_BONUS_MIN}–${LONG_WORD_MIN - 1} characters +${LENGTH_BONUS_POINTS}`,
  chengyu: `a verified Chengyu +${CHENGYU_BONUS_POINTS}`,
  long: `${LONG_WORD_MIN} or more characters +${LONG_BONUS_POINTS}`,
};

/** A move that earns the most: the best link (2 × 4), the best word bonus (2) and the full time bonus (2) */
export const MOST_POINTS = LINK_FACTOR * CONNECTION_POINTS.sameCharacter + LONG_BONUS_POINTS + MAX_TIME_BONUS;
