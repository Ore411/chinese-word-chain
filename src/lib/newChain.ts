import { weightedChoice } from './coreVocabulary';
import { canStart } from './lexicon';
import { isPlayableWord, scoreConnection, type WordEntry } from './gameRules';
import { compatible, firstSyllableOf, initialKey, isNeutralMe, lastSyllableOf, type Syllable } from './pinyin';

// New Chain: when a chain cannot go on, the game starts a fresh one instead of ending or stalling. Two causes:
//   dead-end    the word that was just played has no legal follow-up left (nothing unused connects to it): at once, no life is lost
//   all-failed  every active player ran out of time one after the other on the same word (a success clears that series)
// The rules, the follow-up counting and the choice of the new starting word live here, once, for the browser (all modes)
// and the Cloudflare Worker. Points, lives, used words and the history are never touched by a New Chain.

export type NewChainReason = 'dead-end' | 'all-failed';

/** The message on the table: “New Chain – 新的接龙” and a short reason */
export const NEW_CHAIN_TITLE = 'New Chain – 新的接龙';
export const NEW_CHAIN_DETAIL: Record<NewChainReason, string> = {
  'dead-end': 'No word can follow that one.',
  'all-failed': 'Nobody found a word, so here is a fresh one.',
};

// ── Follow-ups ────────────────────────────────────────────────────────────────

/** Answers a learner knows: the follow-up has an HSK level from 1 to 4 */
export const KNOWN_HSK_MAX = 4;
const isKnown = (w: WordEntry) => w.hskLevel !== null && w.hskLevel <= KNOWN_HSK_MAX;

/** How many words can follow: all of them, and those of HSK 1–4 among them */
export interface Followers {
  all: number;
  known: number;
}

interface CharInfo {
  /** Playable words with two or more characters that start with this character: the best link, whatever their sound */
  multi: Followers;
  /** Of these, how many start with each first-syllable key */
  multiByKey: Map<string, Followers>;
  /** The one-character word of this very character, if it is playable: its key and level (copying it is never valid) */
  single: { key: string | null; known: boolean } | null;
}

/** Everything needed to count follow-ups without scanning the dictionary: counts of playable words by their first syllable and first character. */
export interface FollowerIndex {
  byWord: Map<string, WordEntry>;
  /** Count of playable words by first-syllable key “initial|final” */
  byKey: Map<string, Followers>;
  /** One syllable per key, to ask the rule (tones and the exact word do not matter for the first syllable) */
  keySyllable: Map<string, Syllable>;
  byChar: Map<string, CharInfo>;
  compatKeys: Map<string, Set<string>>;
  rawCounts: Map<string, Followers>;
}

const keyOf = (s: Syllable) => `${initialKey(s)}|${s.final}`;
const none = (): Followers => ({ all: 0, known: 0 });
function bump(map: Map<string, Followers>, key: string, known: boolean) {
  const f = map.get(key) ?? none();
  f.all++;
  if (known) f.known++;
  map.set(key, f);
}

const indexes = new WeakMap<readonly WordEntry[], FollowerIndex>();

/** Builds (once per dictionary) the counts behind `followerCounts`. */
export function followerIndex(dictionary: readonly WordEntry[]): FollowerIndex {
  const cached = indexes.get(dictionary);
  if (cached) return cached;
  const index = buildFollowerIndex(dictionary.filter(w => isPlayableWord(w.simplified)));
  indexes.set(dictionary, index);
  return index;
}

/** For comparing historical dictionaries. Caller supplies the exact playable pool. */
export function buildFollowerIndex(dictionary: readonly WordEntry[]) {
  const index: FollowerIndex = { byWord: new Map(), byKey: new Map(), keySyllable: new Map(), byChar: new Map(), compatKeys: new Map(), rawCounts: new Map() };
  for (const word of dictionary) {
    index.byWord.set(word.simplified, word);
    const known = isKnown(word);
    const first = firstSyllableOf(word.pinyin);
    const key = first ? keyOf(first) : null;
    if (first && key) {
      bump(index.byKey, key, known);
      if (!index.keySyllable.has(key)) index.keySyllable.set(key, first);
    }
    let info = index.byChar.get(word.firstChar);
    if (!info) { info = { multi: none(), multiByKey: new Map(), single: null }; index.byChar.set(word.firstChar, info); }
    if (word.wordLength === 1) info.single = { key, known };
    else {
      info.multi.all++;
      if (known) info.multi.known++;
      if (key) bump(info.multiByKey, key, known);
    }
  }
  return index;
}

/** The first-syllable keys that connect to a last syllable (Same Pinyin or Similar Sound), computed by the rule itself and remembered per syllable. */
function compatKeysFor(index: FollowerIndex, last: Syllable, lastChar: string): { signature: string; keys: Set<string> } {
  const signature = `${keyOf(last)}${isNeutralMe(last, lastChar) ? '|me' : ''}`;
  let keys = index.compatKeys.get(signature);
  if (!keys) {
    keys = new Set();
    for (const [key, syllable] of index.keySyllable) if (compatible(last, syllable, lastChar)) keys.add(key);
    index.compatKeys.set(signature, keys);
  }
  return { signature, keys };
}

/** How many playable words follow `word` if nothing had been used yet (and `word` itself counted): the number the brute-force `findValidMoves` would find. */
function rawFollowers(index: FollowerIndex, word: WordEntry): Followers {
  const last = lastSyllableOf(word.pinyin);
  const { signature, keys } = last ? compatKeysFor(index, last, word.lastChar) : { signature: '', keys: new Set<string>() };
  const memo = `${word.lastChar}#${signature}`;
  const known = index.rawCounts.get(memo);
  if (known) return known;

  const total = none();
  for (const key of keys) {
    const f = index.byKey.get(key);
    if (f) { total.all += f.all; total.known += f.known; }
  }
  const info = index.byChar.get(word.lastChar);
  if (info) {
    // Words that start with the same character link whatever their sound: add those the sound rule did not already count
    const counted = none();
    for (const key of keys) {
      const f = info.multiByKey.get(key);
      if (f) { counted.all += f.all; counted.known += f.known; }
    }
    total.all += info.multi.all - counted.all;
    total.known += info.multi.known - counted.known;
    // The one-character word of that same character was counted by sound, but copying it is not valid
    if (info.single && info.single.key !== null && keys.has(info.single.key)) {
      total.all -= 1;
      if (info.single.known) total.known -= 1;
    }
  }
  index.rawCounts.set(memo, total);
  return total;
}

/**
 * The unused playable words that may follow `word`, and how many of them a learner knows (HSK 1–4). `used` holds the played words; they are never
 * offered again, and neither is `word` itself: a word that is the only one left cannot follow itself.
 */
export function followerCounts(dictionary: readonly WordEntry[], word: WordEntry, used: ReadonlySet<string>): Followers {
  return indexedFollowers(followerIndex(dictionary), word, used);
}

export function indexedFollowers(index: FollowerIndex, word: WordEntry, used: ReadonlySet<string>): Followers {
  const raw = rawFollowers(index, word);
  const total = { all: raw.all, known: raw.known };
  const spend = (entry: WordEntry | undefined) => {
    if (entry && scoreConnection(word, entry).type !== 'invalid') {
      total.all -= 1;
      if (isKnown(entry)) total.known -= 1;
    }
  };
  for (const u of used) spend(index.byWord.get(u));
  if (!used.has(word.simplified)) spend(index.byWord.get(word.simplified));
  return { all: Math.max(0, total.all), known: Math.max(0, total.known) };
}

/** The number of unused playable words that may follow `word` (see `followerCounts`). */
export function countFollowers(dictionary: readonly WordEntry[], word: WordEntry, used: ReadonlySet<string>): number {
  return followerCounts(dictionary, word, used).all;
}

/** True when the chain is a real dead end: no unused word in the dictionary connects to `word`. Same dictionary, whitelist, engine and used words as a move. */
export function isDeadEnd(dictionary: readonly WordEntry[], word: WordEntry, used: ReadonlySet<string>): boolean {
  return countFollowers(dictionary, word, used) === 0;
}

// ── The new starting word ─────────────────────────────────────────────────────

/** How many of the best candidates (by the cheap count) are checked exactly before the search may stop. It never decides whether a start exists: the scan goes on past it until one is found. */
const SHORTLIST = 60;
const TOP_CHOICES = 10;

/**
 * Candidates for a starting word, best first. `raw` is the cheap count (nothing used); ranked by the answers a learner knows (HSK 1–4), then by all answers.
 * Only words that have at least one follow-up by the cheap count are listed; the exact count decides.
 */
function rankedStarts(dictionary: readonly WordEntry[], used: ReadonlySet<string>, inPool: (w: WordEntry) => boolean, random: () => number) {
  const index = followerIndex(dictionary);
  return dictionary
    .filter(w => inPool(w) && isPlayableWord(w.simplified) && canStart(w.simplified) && !used.has(w.simplified))
    .map(word => ({ word, raw: rawFollowers(index, word), tie: random() }))
    .filter(c => c.raw.all > 0)
    .sort((a, b) => (b.raw.known - a.raw.known) || (b.raw.all - a.raw.all) || (a.tie - b.tie));
}

/**
 * A fresh, unused, playable starting word with as many legal follow-ups as possible. The answers a learner knows (HSK 1–4) weigh first, then all of them;
 * the word itself and the used words are not counted. The pool is a two-syllable word of HSK 1–4, then any word with two or more characters, then (so the game
 * can still go on) any playable word, whitelisted one-character words included. Among the best few it picks at random, so chains differ.
 * Returns null when no unused word has even one follow-up: the dictionary is exhausted and the game ends in order.
 */
export function pickNewChainWord(dictionary: readonly WordEntry[], used: ReadonlySet<string>, random: () => number = Math.random): WordEntry | null {
  const pools: ((w: WordEntry) => boolean)[] = [
    w => w.wordLength === 2 && isKnown(w),
    w => w.wordLength >= 2,
    () => true,
  ];
  for (const inPool of pools) {
    const exact: { word: WordEntry; f: Followers; tie: number }[] = [];
    let checked = 0;
    for (const c of rankedStarts(dictionary, used, inPool, random)) {
      const f = followerCounts(dictionary, c.word, used);
      checked++;
      if (f.all > 0) exact.push({ word: c.word, f, tie: c.tie });
      // The best SHORTLIST by the cheap count are all looked at; the scan goes further only while nothing usable was found
      if (checked >= SHORTLIST && exact.length > 0) break;
    }
    if (exact.length === 0) continue;
    exact.sort((a, b) => (b.f.known - a.f.known) || (b.f.all - a.f.all) || (a.tie - b.tie));
    const top = exact.slice(0, TOP_CHOICES);
    return weightedChoice(top.map(c => c.word), random);
  }
  return null;
}

/** The word a game opens with: a random two-syllable HSK 1–4 word that has at least one follow-up (so no game starts in a dead end). null when there is none. */
export function pickOpeningWord(dictionary: readonly WordEntry[], used: ReadonlySet<string> = new Set(), random: () => number = Math.random): WordEntry | null {
  const pool = dictionary.filter(w => w.wordLength === 2 && isKnown(w) && isPlayableWord(w.simplified) && canStart(w.simplified) && !used.has(w.simplified));
  for (let tries = 0; tries < 200 && pool.length > 0; tries++) {
    const word = weightedChoice(pool, random);
    if (countFollowers(dictionary, word, used) > 0) return word;
  }
  return pickNewChainWord(dictionary, used, random);
}

// ── Failures and turn order ───────────────────────────────────────────────────

export interface FlowPlayer {
  index: number;
  eliminated: boolean;
}

/** The next player after `current`, in seat order, who is still in the game. With nobody else left, `current`. */
export function nextActivePlayer(current: number, players: readonly FlowPlayer[]): number {
  const total = players.length;
  for (let step = 1; step <= total; step++) {
    const candidate = players[(current + step) % total];
    if (candidate && !candidate.eliminated) return candidate.index;
  }
  return current;
}

/**
 * A player ran out of time on the current word. `series` is who failed on this word before; `players` must already show who
 * the failure eliminated. When every player who is still in the game has failed on this word, the chain is replaced.
 * (A player who is out does not count, so leaving during the series cannot block or force a New Chain by itself.)
 */
export function registerFailure(series: readonly number[], who: number, players: readonly FlowPlayer[]): { series: number[]; allFailed: boolean } {
  const active = players.filter(p => !p.eliminated).map(p => p.index);
  const next = [...new Set([...series, who])].filter(i => active.includes(i));
  return { series: next, allFailed: active.length > 0 && active.every(i => next.includes(i)) };
}
