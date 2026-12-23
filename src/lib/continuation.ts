import { INITIAL_GROUPS, initialKey, lastSyllableOf, parseSyllable, syllableGroup, toToneMarks } from './pinyin';
import { SYLLABLES } from './syllables';

/**
 * What the table tells a learner about the next word: the syllable the last character is read as, the final it needs,
 * and the initials that give the best link (2 points). It is built from the same functions that score a move
 * (parseSyllable, syllableGroup), so it can never name a connection the rules would refuse.
 */
export interface ContinuationHint {
  /** The last syllable with its tone mark: “yuè” */
  syllable: string;
  /** The final in the usual spelling, as a learner writes it: “üe”, “iu”, “uo” */
  final: string;
  /** Initials of the same group that exist with this final, upper case: ["Y", "J", "Q", "X"]. Empty when the syllable has no group (a, e, wu …). */
  initials: string[];
  /** The syllables those initials make with this final, toneless: ["yue", "jue", "que", "xue"] */
  spellings: string[];
}

/** Finals are stored in their full form (iou, uei, uen); a learner reads and writes them contracted after an initial. */
const DISPLAY_FINAL: Record<string, string> = { iou: 'iu', uei: 'ui', uen: 'un', '-i': 'i' };
export const displayFinal = (final: string) => DISPLAY_FINAL[final] ?? final;

interface Entry { spelling: string; key: string; final: string }

let index: Entry[] | null = null;
function syllableIndex(): Entry[] {
  if (index) return index;
  index = [];
  for (const spelling of SYLLABLES) {
    const s = parseSyllable(spelling);
    if (s) index.push({ spelling, key: initialKey(s), final: s.final });
  }
  return index;
}

/** The hint for a word, from its pinyin (numbered or tone-marked); null when the last syllable cannot be read. */
export function continuationHint(pinyin: string): ContinuationHint | null {
  const last = lastSyllableOf(pinyin);
  if (!last) return null;

  const group = syllableGroup(last);
  const members = group > 0 ? INITIAL_GROUPS[group - 1] : [];
  const entries = syllableIndex();

  const initials: string[] = [];
  const spellings: string[] = [];
  for (const key of members) {
    const hit = entries.find(e => e.key === key && e.final === last.final);
    if (!hit) continue;
    initials.push(key.toUpperCase());
    spellings.push(hit.spelling);
  }

  const raw = pinyin.trim().split(' ').at(-1)!.toLowerCase().replace(/u:/g, 'ü').replace(/v/g, 'ü');
  return { syllable: toToneMarks(raw), final: displayFinal(last.final), initials, spellings };
}
