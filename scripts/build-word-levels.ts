// Packs the group of every spelling in public/difficulty/v1 into src/lib/word-levels.json (how it is read: src/lib/wordLevel.ts).
// Run it after the difficulty files change: node --import tsx scripts/build-word-levels.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { difficulty, groups, shardCount, type DifficultyIndex } from '../src/lib/difficulty';
import { levelSlots } from '../src/lib/wordLevel';

const levels = new Map<string, number>();
for (let i = 0; i < shardCount; i++) {
  for (const [word, code] of Object.entries(JSON.parse(readFileSync(`public/difficulty/v1/${i}.json`, 'utf8')) as DifficultyIndex)) {
    levels.set(word, groups.indexOf(difficulty(code)!.group));
  }
}
const words = [...levels.keys()];
const size = Math.ceil(words.length * 1.25 / 3);

/** Takes the words away one by one, always one that has a slot to itself. In the reverse order every word can then set its own slot freely. */
function solve(seed: number): Uint8Array | null {
  const at = words.map(word => levelSlots(word, seed, size));
  const count = new Int32Array(size * 3), sum = new Int32Array(size * 3);   // sum: XOR of the word numbers in the slot
  at.forEach((slots, i) => slots.forEach(s => { count[s]++; sum[s] ^= i; }));
  const free = [...count.keys()].filter(s => count[s] === 1);
  const order: [word: number, slot: number][] = [];
  while (free.length) {
    const slot = free.pop()!;
    if (count[slot] !== 1) continue;
    const word = sum[slot];
    order.push([word, slot]);
    for (const s of at[word]) {
      sum[s] ^= word;
      if (--count[s] === 1) free.push(s);
    }
  }
  if (order.length !== words.length) return null;
  const values = new Uint8Array(size * 3);
  for (const [word, slot] of order.reverse()) {
    values[slot] = levels.get(words[word])! ^ at[word].reduce((x, s) => s === slot ? x : x ^ values[s], 0);
  }
  return values;
}

for (let seed = 1; ; seed++) {
  if (seed > 50) throw Error('No table found');
  const values = solve(seed);
  if (!values) continue;
  const bytes = new Uint8Array(Math.ceil(values.length / 4));
  values.forEach((value, s) => { bytes[s >> 2] |= value << ((s & 3) * 2); });
  writeFileSync('src/lib/word-levels.json', JSON.stringify({ seed, size, data: Buffer.from(bytes).toString('base64') }) + '\n');
  console.log(`Packed the levels of ${words.length} spellings (seed ${seed})`);
  break;
}
