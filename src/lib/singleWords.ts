// The one-character words that may be played: a fixed whitelist (everyday words, particles and measure-like words), each worth 1 point when its
// sound connects. Any other single character is not a game word. The list is the key set of scripts/single-words.json, the one file that also
// feeds the dictionary build (scripts/preprocess-dictionary.ts), so it is kept in one place; the browser and the Worker bundle it.
import selected from '../../scripts/single-words.json';

export const SINGLE_WORDS: ReadonlySet<string> = new Set(Object.keys(selected));
