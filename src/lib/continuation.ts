import { GROUP_NAMES, INITIAL_GROUPS, compatible, initialKey, lastSyllableOf, lastSyllableToken, normalizeUmlaut, parseSyllable, similarFinal, syllableGroup, toToneMarks, type Syllable } from './pinyin';
import { SYLLABLES } from './syllables';

/**
 * What the table tells a learner about the next word: the syllable the last character is read as, its group, the final it needs
 * and the syllables that connect. It is built with the same function that scores a move (`compatible`), so it can never name a
 * connection the rules would refuse, and never leaves one out. Beyond this, the same character as the last one always connects (tier 4).
 */
export interface ContinuationHint {
  /** The last syllable with its tone mark: “yuè”. The neutral 么 shows as “me”. */
  syllable: string;
  /** The group of that syllable, as the learner reads it: “Tongue Body / 舌面音”. null for the syllables without an initial (a, an, e, er …). */
  group: string | null;
  /** The final in the usual spelling, as a learner writes it: “üe”, “iu”, “uo” */
  final: string;
  /** The directly similar final (an ↔ ang, o ↔ uo …) when at least one syllable of the group has it */
  alsoFinal?: string;
  /** Initials of the group that exist with this final, as written: ["j", "q", "x", "y"]. Empty when the syllable has no group (a, e, er …). */
  initials: string[];
  /** The syllables those initials make with this final, toneless: ["jue", "que", "xue", "yue"] */
  spellings: string[];
  /** Other connecting syllables in full: those with the similar final (dang, tang … for an), or bo po mo fo wo after 么 */
  additional?: string[];
  /** A sentence for the one special case, the neutral 么 */
  note?: string;
}

/** Finals are stored in their full form (iou, uei, uen); a learner reads and writes them contracted after an initial. */
const DISPLAY_FINAL: Record<string, string> = { iou: 'iu', uei: 'ui', uen: 'un', '-i': 'i' };
export const displayFinal = (final: string) => DISPLAY_FINAL[final] ?? final;

interface Entry { spelling: string; key: string; final: string; group: number; syllable: Syllable }

let index: Entry[] | null = null;
function syllableIndex(): Entry[] {
  if (index) return index;
  index = [];
  for (const spelling of SYLLABLES) {
    const syllable = parseSyllable(spelling);
    if (syllable) index.push({ spelling, key: initialKey(syllable), final: syllable.final, group: syllableGroup(syllable), syllable });
  }
  return index;
}

/** Group order first (b p m f w), then the spelling, so a list reads the way the tiles do. */
function byGroupOrder(group: number) {
  const order = group > 0 ? INITIAL_GROUPS[group - 1] : [];
  return (a: Entry, b: Entry) => (order.indexOf(a.key) - order.indexOf(b.key)) || a.spelling.localeCompare(b.spelling);
}

/**
 * The hint for a word, from its pinyin (numbered or tone-marked) and its last character; null when the last syllable
 * cannot be read (yo is not a game syllable). `lastChar` only matters for 么.
 */
export function continuationHint(pinyin: string, lastChar = ''): ContinuationHint | null {
  const last = lastSyllableOf(pinyin);
  if (!last) return null;

  const group = syllableGroup(last);
  const connecting = syllableIndex().filter(e => compatible(last, e.syllable, lastChar)).sort(byGroupOrder(group));
  const own = connecting.filter(e => e.final === last.final);
  const others = connecting.filter(e => e.final !== last.final);

  const final = displayFinal(last.final);
  const partner = similarFinal(last.final);
  const meSpecial = others.some(e => e.final !== partner);
  const hint: ContinuationHint = {
    syllable: toToneMarks(normalizeUmlaut(lastSyllableToken(pinyin).toLowerCase())),
    group: group > 0 ? GROUP_NAMES[group - 1] : null,
    final,
    initials: group > 0 ? own.map(e => e.key) : [],
    spellings: group > 0 ? own.map(e => e.spelling) : [],
  };
  if (partner && others.some(e => e.final === partner)) hint.alsoFinal = displayFinal(partner);
  if (others.length) hint.additional = others.map(e => e.spelling);
  if (meSpecial) hint.note = 'Special case: after 么 the labial o syllables link too.';
  return hint;
}
