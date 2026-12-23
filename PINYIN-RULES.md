# Pinyin rules of the game

Where the connection between two words is decided: `src/lib/gameRules.ts` (`scoreConnection`, `evaluateMove`, `findValidMoves`), with the sound rules in `src/lib/pinyin.ts`. The browser and the Cloudflare Worker use the same files, so a rule change reaches players only when **both** Vercel and the Worker (`npm run server:deploy`) are deployed.

## When a word is a legal move
The last character of the previous word equals the first character of the next word, **or** the last syllable of the previous word and the first syllable of the next word have the same normalised **final** (tone ignored). Each syllable is read in the reading it has inside its own word (音乐 ends in yuè, 快乐 in lè). Initial groups never decide legality; they only decide the points.

## Points (unchanged)
5 same character · 4 same pronunciation · 3 different tone · 2 related initial · 1 same final. A connection counts as *related initial* when the final matches and both initials belong to the same group.

## Initial groups
| Group | Members | Note |
| --- | --- | --- |
| 1 | b p m | |
| 2 | f | |
| 3 | d t n l | |
| 4 | **w** g k h | w added by decision (teaching convention) |
| 5 | **y** j q x | y added by decision (teaching convention) |
| 6 | zh ch sh r | |
| 7 | z c s | |
| 0 | bare vowels (a, e, er, ai, an …) | their own category, never related to a consonant |

y and w are spelling devices, not consonants: the parser keeps them as a zero initial (`initial === ''`) and only sets a flag (`Syllable.y`, `Syllable.w`); `initialKey` / `syllableGroup` read the flag. These groupings are a teaching convention of the game, not an official classification.

## Normalisation of finals
- y- and w- are expanded to the full final: yi → i, ya → ia, you → iou, yu → ü, yue → üe, yuan → üan, yun → ün, wu → u, wa → ua, wo → uo, wai → uai, wei → uei, wan → uan, wen → uen, wang → uang, weng → ueng.
- After j q x, written u is ü (ju, que, xuan, jun). Contracted spellings are expanded: iu → iou, ui → uei, un → uen. ü may be written ü, u: or v.
- u and ü are different finals (wu/gu/ku/hu never connect with yu/ju/lü). The apical vowel of zhi chi shi ri zi ci si is its own final `-i`.
- **weng** (ueng) is not equated with ong: hong, gong, kong have a different final, so weng connects only with weng.

## Families that now count as related initials
`w g k h`: u, ua, uo, uai, uei (wei gui kui hui), uan, uen (wen gun kun hun), uang. `y j q x`: i, in, ing, ia, ie, iao, ian, iang, iou (you jiu qiu xiu), iong, ü, üe, üan, ün.

## The hint at the table
`src/lib/continuation.ts` builds it from the same functions: the last syllable of the current word, its final, the initials of its group that really exist with that final (checked against the table of the 404 syllables in `src/lib/syllables.ts`, which `tests/y-jqx-group.test.ts` compares with the dictionary), and the resulting syllables. Other initials with the same final stay legal (1 point); the hint says so.

## Tests
`tests/pinyin.test.ts`, `tests/scoring.test.ts`, `tests/y-jqx-group.test.ts`, `tests/w-gkh-group.test.ts`.
