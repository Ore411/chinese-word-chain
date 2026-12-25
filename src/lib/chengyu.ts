// Generated from the reviewed lexicon, never from the dictionary's candidate flag.
import approved from './chengyu-index.json';

const verified = new Set<string>(Array.isArray(approved) ? approved : []);
export function isVerifiedChengyu(hanzi: string): boolean {
  return verified.has(hanzi);
}
