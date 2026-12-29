import { GROUP_NAMES, INITIAL_GROUPS, compatible, initialKey, lastSyllableOf, lastSyllableToken, normalizeUmlaut, parseSyllable, similarFinal, syllableGroup, toToneMarks, type Syllable } from './pinyin';
import { SYLLABLES } from './syllables';

/**
 * What the table tells a learner about the next word: the syllable the last character is read as, its group, the final it needs
 * and the syllables that connect. It is built with the same function that scores a move (`compatible`), so it can never name a
 * connection the rules would refuse, and never leaves one out. Beyond this, the same character as the last one always connects (Same Character).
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
  /**
   * Every syllable that connects, as stone groups the table draws (UI-13): the group of the current syllable first, the current final first.
   * Empty only when the last syllable cannot be read (yo). Combining any initial of a unit with any of its finals always gives a syllable the rules accept.
   */
  units: HintUnit[];
  /**
   * The last character, when it is known: a word of two or more syllables that starts with the same character connects whatever its reading (Same Character).
   * It is an option of its own and names no word.
   */
  sameCharacter?: string;
}

/**
 * One stone group of the hint: initials (empty for a syllable without an initial: no plus) and the finals that go with exactly these initials,
 * written the way the syllable is written after the initial (wen → w + en, wei → w + ei, yan → y + an, jian → j + ian, bo and wo → b p m f w + o).
 * Several finals are shown as “en / eng”.
 */
export interface HintUnit {
  initials: string[];
  finals: string[];
}

/** What a screen reader hears for the same-character option: no word is named. */
export function sameCharacterLabel(char: string): string {
  return `Or any word of two or more syllables that starts with ${char}, in any reading`;
}

/** The words of a unit group for a screen reader: “b, p, m, f plus en or eng”, several groups joined by “; or ”. */
export function describeUnits(units: readonly HintUnit[]): string {
  return units.map(u => `${u.initials.length ? `${u.initials.join(', ')} plus ` : ''}${u.finals.join(' or ')}`).join('; or ');
}

/** Finals are stored in their full form (iou, uei, uen); a learner reads and writes them contracted after an initial. */
const DISPLAY_FINAL: Record<string, string> = { iou: 'iu', uei: 'ui', uen: 'un', '-i': 'i' };
export const displayFinal = (final: string) => DISPLAY_FINAL[final] ?? final;

interface Entry { spelling: string; key: string; rest: string; final: string; group: number; syllable: Syllable }

let index: Entry[] | null = null;
function syllableIndex(): Entry[] {
  if (index) return index;
  index = [];
  for (const spelling of SYLLABLES) {
    const syllable = parseSyllable(spelling);
    if (syllable) {
      const key = initialKey(syllable);
      index.push({ spelling, key, rest: spelling.startsWith(key) ? spelling.slice(key.length) : spelling, final: syllable.final, group: syllableGroup(syllable), syllable });
    }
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
  if (!last) {
    // A syllable the game does not read (yo): nothing connects by sound, only the same character
    return lastChar ? { syllable: '', group: null, final: '', initials: [], spellings: [], units: [], sameCharacter: lastChar } : null;
  }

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
    units: stoneUnits([...own, ...others], own.find(e => e.key === initialKey(last)), group),
  };
  if (partner && others.some(e => e.final === partner)) hint.alsoFinal = displayFinal(partner);
  if (others.length) hint.additional = others.map(e => e.spelling);
  if (meSpecial) hint.note = 'Special case: after 么 the labial o syllables link too.';
  if (lastChar) hint.sameCharacter = lastChar;
  return hint;
}

/**
 * The stone groups, from all the syllables that connect (the current final first, each in group order). Syllables that share the same written ending
 * are one option (bo po mo fo wo → b p m f w + o); options with exactly the same initials are one group, written “initials + final / final”.
 * Nothing is added that is not a connecting syllable, so every initial of a group combines with every final of it.
 */
function stoneUnits(entries: Entry[], current: Entry | undefined, group: number): HintUnit[] {
  const order = group > 0 ? INITIAL_GROUPS[group - 1] : [];
  const options = new Map<string, { initials: string[]; rest: string }>();
  for (const e of entries) {
    const key = e.rest;
    const option = options.get(key) ?? { initials: [], rest: e.rest };
    if (e.key) option.initials.push(e.key);
    options.set(key, option);
  }
  const units = new Map<string, HintUnit>();
  for (const option of options.values()) {
    // The initials read in the order of their group (b p m f w), whichever syllable comes first
    const initials = [...option.initials].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const rest = option.rest;
    const signature = initials.join(',');
    const unit = units.get(signature) ?? { initials, finals: [] };
    unit.finals.push(rest);
    units.set(signature, unit);
  }
  if (units.size === 0) return [];
  // The group that holds the syllable itself leads, and inside it the current final
  const list = [...units.values()];
  const own = current ? list.findIndex(u => u.finals.includes(current.rest) && (current.key ? u.initials.includes(current.key) : u.initials.length === 0)) : -1;
  if (own > 0) list.unshift(...list.splice(own, 1));
  return list;
}
