# Pinyin rules of the game

Where the connection between two words is decided: `src/lib/gameRules.ts` (`scoreConnection`, `evaluateMove`, `findValidMoves`), with the sound rules in `src/lib/phonetics/` (re-exported by `src/lib/pinyin.ts`: `spelling`, `display`, `syllable`, `groups`). The browser and the Cloudflare Worker use the same files, so a rule change reaches players only when **both** Vercel and the Worker (`npm run server:deploy`) are deployed.

## When a word is a legal move
The last character of the previous word equals the first character of the next word, **or** the last syllable of the previous word and the first syllable of the next word have the same normalised **final** (tone ignored). Each syllable is read in the reading it has inside its own word (音乐 ends in yuè, 快乐 in lè). Initial groups never decide legality; they only decide the points.

## One-character words (#002, 24.12.2026)
345 hand-picked standalone characters (`scripts/single-words.json`: one reading and a short gloss each, such as 话 hua4 "speech; words") are legal words in every mode. The same sound rules apply, but a single character **may not copy the last character** of the previous word (文化 → 化 is refused, 文化 → 话 is fine because 话 only sounds like 化). Every legal single-character move is worth **0.5 base points** (whatever the link), without length bonus, **times the normal time factor**: 1.5 / 1 / 0.5 on a 30 s turn (30–21 s, 20–11 s, 10–1 s); the single character becomes the new link (文化 → 话 → 话题). Words are still used once per game. The server answers a copy with "Copied character".

## Points (new scoring, 24.12.2026)
Only the **best** matching link counts, never a sum. The last character of the previous word is compared with the first character of the new word:

| Link | Link points | Example |
| --- | --- | --- |
| Same character | 3 | 中国 → 国家 |
| Same pronunciation, same or different tone | 2 | 时间 → 坚信 (jiān → jiān), 时间 → 见到 (jiān → jiàn) |
| Related initial with the same final | 1 | 时间 → 前世 (j and q share a group) |
| Same final alone | 1 | 时间 → 年下 (j and n do not) |

**Length bonus** (words of 2 to 6 syllables, one syllable per character): +0, +1, +2, +3, +4. Idioms get the same bonus; there is no separate chengyu bonus.

**Time factor:** the turn is split into thirds. On a 30 s turn, 30–21 s left → ×3, 20–11 s → ×2, 10–1 s → ×1 (15 s and 60 s turns use the same thirds). The number is the whole second shown on the clock; the Worker and the browser both start at the full time and tick once per second.

**Total = (link points + length bonus) × time factor.** 中国 → 国家图书馆 with 25 s left: (3 + 3) × 3 = 18. One-character words are worth 0.5 instead of the link value, with no length bonus, and take the same time factor: 文化 → 话 at 25 s = 0.5 × 3 = 1.5, at 15 s = 1, at 5 s = 0.5. A copy of the last character is invalid. Totals are whole numbers or end in .5. The Learner / Advanced label still exists in old links and saved rooms but no longer changes any points.

## Initial groups
| Group | Members | Note |
| --- | --- | --- |
| 1 | b p m **f** | labials; f added by decision (GAME-05, 24.12.2026) |
| 2 | d t n l | |
| 3 | **w** g k h | w added by decision (teaching convention) |
| 4 | **y** j q x | y added by decision (teaching convention) |
| 5 | zh ch sh r | |
| 6 | z c s | |
| 0 | bare vowels (a, e, er, ai, an …) | their own category, never related to a consonant |

Six groups (until GAME-05 f stood alone and there were seven). y and w are spelling devices, not consonants: the parser keeps them as a zero initial (`initial === ''`) and only sets a flag (`Syllable.y`, `Syllable.w`); `initialKey` / `syllableGroup` read the flag. These groupings are a teaching convention of the game, not an official classification. Groups only change the points (related initial 2 instead of same final 1), never whether a move is legal.

## Normalisation of finals
- y- and w- are expanded to the full final: yi → i, ya → ia, you → iou, yu → ü, yue → üe, yuan → üan, yun → ün, wu → u, wa → ua, wo → uo, wai → uai, wei → uei, wan → uan, wen → uen, wang → uang, weng → ueng.
- After j q x, written u is ü (ju, que, xuan, jun). Contracted spellings are expanded: iu → iou, ui → uei, un → uen. ü may be written ü, u: or v.
- **o and uo are one final.** The o of bo po mo fo (and of a bare o) is pronounced uo, so it has the final `uo`, like wo guo kuo huo duo …; 广播 → 国家 is a legal move (same final, 1 point). yo is a final of its own (io).
- u and ü are different finals (wu/gu/ku/hu never connect with yu/ju/lü). The apical vowel of zhi chi shi ri zi ci si is its own final `-i`.
- **weng** (ueng) is not equated with ong: hong, gong, kong have a different final, so weng connects only with weng.

## Families that now count as related initials
`w g k h`: u, ua, uo, uai, uei (wei gui kui hui), uan, uen (wen gun kun hun), uang. `y j q x`: i, in, ing, ia, ie, iao, ian, iang, iou (you jiu qiu xiu), iong, ü, üe, üan, ün.

## Syllables without an initial, erhua, neutral tone
- A word that ends in a bare vowel syllable (a, e, er, an, ang …) links to every word whose first syllable has the same final (1 point; the same syllable 2 points, the same character 3). Example: 答案 (àn) → 安全, 办法, 南方, 感觉. There is no wildcard initial; the final must match.
- The erhua suffix written `r` (一下儿 yi1 xia4 r5) is read as the syllable `er`, never as the initial r. Independent 儿 (er2) is the same final.
- Neutral tone is tone 5 and is shown without a tone mark (fú qi). Tones are the dictionary tones; no tone sandhi is applied.
- The apical vowel of zhi chi shi ri and zi ci si is one final (`-i`), so the two families link (1 point). It is not the same final as the i of yi, ji, qi, xi, mi, ni, li.

## The hint at the table
`src/lib/continuation.ts` builds it from the same functions: the last syllable of the current word, its final, the initials of its group that really exist with that final (checked against the table of the 404 syllables in `src/lib/syllables.ts`, which `tests/y-jqx-group.test.ts` compares with the dictionary), and the resulting syllables. Other initials with the same final stay legal (1 point); the hint says so. Words ending in a bare vowel show "Matching final" without initials; bo po mo fo name both spellings (o and uo).

## Tests
`tests/pinyin.test.ts`, `tests/scoring.test.ts`, `tests/y-jqx-group.test.ts`, `tests/w-gkh-group.test.ts`, `tests/pinyin-display.test.ts`, `tests/phonetic-engine.test.ts` (compares the rules syllable by syllable with a frozen copy of the rules before GAME-05).

## Dictionary
`public/dictionary.json` is written by `scripts/preprocess-dictionary.ts` from `cedict-json` 1.2.0: 106,144 words: 345 one-character words (see above) and 105,799 words of 2 to 6 characters, each with one syllable per character, the first usable entry of a word wins, HSK tags from `scripts/hsk-vocab.json`. It carries no phonetic fields; every sound is read from the numbered `pinyin` by the shared parser. The server file `party/public/dictionary.tsv` has five columns: simplified, pinyin, english, chengyu, HSK level.
