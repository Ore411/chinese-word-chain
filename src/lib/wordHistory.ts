// The word history on the table (UI-14): every earlier word of the game, newest first, without the word on the table.
// One function for every mode, so Practice, Play vs Computer, Pass & Play and online show the same list. It only reads the chain.

export interface HistoryChainEntry {
  word: { simplified: string; pinyin: string; english: string };
  /** 'start' for a starting word, otherwise the player (a seat number or a player id) */
  playedBy: string | number;
  score: number;
  /** Set on a starting word the game chose after the first one (a New Chain) */
  newChain?: string;
}

export interface HistoryItem {
  /** Stable key: the position in the chain, so a repeated render never reshuffles the list */
  key: string;
  hanzi: string;
  /** Numbered pinyin as in the dictionary; the table shows it with tone marks */
  pinyin: string;
  english: string;
  /** Who played it ("You", "Computer", a name); null for a starting word */
  by: string | null;
  /** The points the move earned; null for a starting word */
  score: number | null;
  /** The first word of the game, or a chain the game started by itself; null for a word somebody played */
  start: 'start' | 'new-chain' | null;
}

/** Newest first, the current word (the last of the chain) left out. `playerName` is asked only for words somebody played. */
export function buildHistory<E extends HistoryChainEntry>(chain: readonly E[], playerName: (entry: E) => string): HistoryItem[] {
  const items: HistoryItem[] = [];
  for (let i = chain.length - 2; i >= 0; i--) {
    const entry = chain[i];
    const start = entry.playedBy === 'start' ? (entry.newChain ? 'new-chain' : 'start') : null;
    items.push({
      key: `${i}-${entry.word.simplified}`,
      hanzi: entry.word.simplified,
      pinyin: entry.word.pinyin,
      english: entry.word.english,
      by: start ? null : playerName(entry),
      score: start ? null : entry.score,
      start,
    });
  }
  return items;
}
