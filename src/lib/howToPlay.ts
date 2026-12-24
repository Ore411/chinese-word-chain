// What the "How to play" dialog says about the links and their points. The numbers are not typed twice: they come from the
// rules (CONNECTION_POINTS, ADVANCED_BONUSES), so the help text can never drift away from what the game really scores.

import { CONNECTION_LABELS, CONNECTION_POINTS, ADVANCED_BONUSES, MAX_SPEED_MULTIPLIER, type ConnectionType } from '@/lib/gameRules';
import { INITIAL_GROUPS } from '@/lib/pinyin';

export interface HowToConnection {
  type: Exclude<ConnectionType, 'invalid'>;
  label: string;
  /** The example words, as before, with the pinyin that shows the link */
  example: string;
  points: string;
}

const ROWS: { type: HowToConnection['type']; example: string }[] = [
  { type: 'sameCharacter', example: '中国 → 国家' },
  { type: 'samePronunciation', example: '时间 → 坚强 (jiān → jiān)' },
  { type: 'differentTone', example: '中国 → 过年 (guó → guò)' },
  { type: 'relatedInitial', example: '中国 → 火车 (guó → huǒ)' },
  { type: 'sameFinal', example: '中国 → 多谢 (guó → duō)' },
];

export const HOW_TO_PLAY_CONNECTIONS: HowToConnection[] = ROWS.map(r => ({
  type: r.type,
  label: CONNECTION_LABELS[r.type],
  example: r.example,
  points: `+${CONNECTION_POINTS[r.type]}`,
}));

/** "b p m f · d t n l · w g k h · y j q x · zh ch sh r · z c s" */
export const INITIAL_GROUPS_TEXT = INITIAL_GROUPS.map(g => g.join(' ')).join(' · ');

/** The Advanced ruleset's bonuses as the help sentence names them */
export const ADVANCED_TEXT = {
  three: ADVANCED_BONUSES.wordLength[3],
  four: ADVANCED_BONUSES.wordLength[4],
  fiveUp: ADVANCED_BONUSES.wordLength[5],
  chengyu: ADVANCED_BONUSES.chengyu,
};

export const MAX_SPEED_TEXT = MAX_SPEED_MULTIPLIER.toFixed(1);
