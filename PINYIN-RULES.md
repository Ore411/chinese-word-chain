# Pinyin rules of the game

Where the connection between two words is decided: `src/lib/gameRules.ts` (`scoreConnection`, `evaluateMove`, `findValidMoves`), with the sound rules in `src/lib/phonetics/` (re-exported by `src/lib/pinyin.ts`: `spelling`, `display`, `syllable`, `groups`). The hint at the table is `src/lib/continuation.ts`, New Chain is `src/lib/newChain.ts`. The browser (every mode) and the Cloudflare Worker use the same files, so a rule change reaches players only when **both** Vercel and the Worker (`npm run server:deploy`) are deployed.

These are the final rules (GAME-09, 25.12.2026; GAME-10 splits Retroflex from Tongue Tip, 25.12.2026). They replace the earlier point tables and the older initial groups; GAME-11 adds the word bonus. GAME-18 (29.12.2026) replaces the time factor by a fixed time bonus. GAME-21 (29.12.2026) removed the last factor from the link points. GAME-22 (29.12.2026) sets them to 4, 3, 2 and 1 and adds the level bonus: link, word bonus, level bonus and time bonus are simply added.

## How two words connect
The last character of the previous word is compared with the first character of the new word. Each syllable is read in the reading it has inside its own word (音乐 ends in yuè, 快乐 in lè). Only the **highest** tier that applies counts, never a sum. The **word bonus** (GAME-11), the **level bonus** (GAME-22) and the **time bonus** (GAME-18), all below, come on top of the link.

The link points below are the base score (`baseScore`). They are added to the total exactly as they are, with no factor; players see the same numbers.

| Tier | Link points | Rule | Example |
| --- | --- | --- | --- |
| Same character | **4** | The last character is the first character of a word with two or more syllables, whatever its reading or tone | 音乐 → 乐器 (yuè → yuè), 快乐 → 乐器 (lè → yuè) |
| Same syllable | **3** | The same normalised syllable, tone ignored | 森林 → 临时 (lín → lín), 女儿 → 耳机 (ér → ěr) |
| Same group + final | **2** | Initials in the same one of the four groups, and the same final or a directly similar one | 森林 → 您好 · 灵活 (lín → nín · líng), 周末 → 我们 (mò → wǒ), 使用 → 工作 (yòng → gōng) |
| One-character word | **1** | A whitelisted one-character word whose sound connects by the same syllable or the same group + final; copying the last character is never valid | 森林 → 您 (lín → nín) |
| Nothing | 0 | Not valid | 森林 → 民族 (l is Tongue Tip, m is Labial), 广播 → 国家 (b is Labial, g is Tongue Body), 女儿 → 医院 (er has no initial, yi is written with y) |

### Time bonus (GAME-18)
A quick answer adds **fixed points**, never a factor (`calcTimeBonus`):

| Part of the turn | 30 s turn: time used | Seconds shown | 15 s turn | 60 s turn | Bonus |
| --- | --- | --- | --- | --- | --- |
| First half | before second 15 | 30–16 | 15–8 | 60–31 | **+2** |
| Next third | from 15, before 25 | 15–6 | 7–3 | 30–11 | **+1** |
| Last sixth | from 25 | 5–0 | 2–0 | 10–0 | **+0** |

The number is the whole second shown on the clock; the Worker and the browser both start at the full time and tick once per second. A game without a clock has no time bonus (+0). One-character words get the time bonus as well. The first move of a game scores in full, like every other move.

### Word bonus (GAME-11)
A valid move earns, besides its link, **one word bonus**, looked up once from the word it plays; only the **highest** applies, never a sum. Han characters are counted by Unicode (`\p{Unified_Ideograph}`), not syllables and not UTF-16 units:

| Word | Bonus | Name in the feedback |
| --- | --- | --- |
| 1–2 Han characters | +0 | – |
| 3–4 Han characters | **+1** | Word length |
| a **verified Chengyu** (3–4 characters) | **+2** (replaces the +1) | Chengyu |
| 5 or more Han characters | **+2**, always (a Chengyu or not) | Word length |

“Verified” means `isVerifiedChengyu(hanzi)` in `src/lib/chengyu.ts` (the reviewed lexicon). The dictionary field `isChengyu` is only a guess from the English gloss and is used neither for the bonus nor for the Chengyu count of the results. Examples (bonus only): 朋友 0, 图书馆 1, 公共汽车 1, 一举两得 2, 电子计算机 2, 不可再生资源 2.

### Level bonus (GAME-22)
A valid move also earns points for the **learning level of the word that is played** (`levelBonus`), once:

| Learning level (LANG-13) | Bonus |
| --- | --- |
| Beginner | +0 |
| Intermediate | **+1** |
| Advanced | **+2** |

It is the level of the word itself, never the level a player chose for training, and it counts for one-character words too. The levels are those of `public/difficulty/v1`, the same the word history and the review show. `scripts/build-word-levels.ts` packs them into `src/lib/word-levels.json`, which the browser and the Worker both bundle (`src/lib/wordLevel.ts`), so a move never waits for a download and both sides always agree. Run the script again whenever the difficulty files change; `tests/word-level.test.ts` compares every spelling and fails when the table is stale. Examples: 朋友 0, 话 0, 乐器 1, 锅 1, 一举两得 1, 器官 2, 欠 2, 国色天香 2.

### Total
**Total = link + word bonus + level bonus + time bonus**, always a whole number from 1 to 10, without a factor or a cap:

| Move | Time left (30 s turn) | Link | Word | Level | Time | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 文化 → 话 | 5 s | 1 | 0 | 0 | 0 | **1** |
| 森林 → 您好 | 15 s | 2 | 0 | 0 | 1 | **3** |
| 中国 → 国家 | 25 s | 4 | 0 | 0 | 2 | **6** |
| 森林 → 临时 | 25 s | 3 | 0 | 1 | 2 | **6** |
| 音乐 → 乐器 | 25 s | 4 | 0 | 1 | 2 | **7** |
| 统一 → 一举两得 | 25 s | 4 | 2 | 1 | 2 | **9** |
| 中国 → 国色天香 | 25 s | 4 | 2 | 2 | 2 | **10** |

A one-character word never has a word bonus. A starting word and a refused word earn 0. The rule is the same for every mode, the computer and the Worker (`evaluateMove`); the Worker sends `baseScore`, `bonusScore`, `bonusType`, `levelBonus`, `level` and `timeBonus` with each move so the clients can show them.

**Feedback.** Every valid move shows its line (also inside the New Chain message, and in the review): `3 link + 1 time = +4 pts` without a bonus of the word, `4 link + 2 Chengyu + 2 Advanced + 2 time = +10 pts` with both, and `+1 pt` for a single point. The review caption reads `Same Character +4 · Word length +2 · Intermediate +1 · Time +1`; a bonus of 0 is left out. Chains saved before GAME-22 have no level bonus and keep the points they earned: their link points are the score without the bonuses (`playedLinkPoints`). Chains saved before GAME-11 show no word bonus either. The festive finale of the reward sound and the bigger burst of sparks start at 9 points. The Chengyu count of the results counts verified Chengyu only. The Learner / Advanced label still exists in old links and saved rooms but no longer changes any points.

## Groups (initials)
| Group | Initials |
| --- | --- |
| Labial / 唇音 | b p m f w |
| Tongue Tip / 舌尖音 | d t n l z c s |
| Retroflex / 卷舌音 | zh ch sh r |
| Tongue Body / 舌面音 | j q x g k h y |

There is no sound relation across groups, even with the same or a similar final: b never links to g, l never links to m, and **z c s never link to zh ch sh r** (zi → zhi, si → shi, zu → zhu are not links). The character rule (same character, 4 points) stays first for words with two or more syllables. **y and w** are written as initials in yi, yue, wu, wai … and sit with their groups (w with the labials, y with the tongue body), but they stay orthographically separate: the same syllable needs the very same letters, so yue → jue is 2 points, yue → yue 3. The syllables that are written with no consonant at all (a, ai, an, ang, ao, e, ei, en, eng, er, o, ou) are a **special case**: they are a group of their own and link only to each other, under the same final rules.

## Finals
The same final, or a **directly similar** one. The pairs are symmetric and are not chained:

an–ang · en–eng · in–ing · ian–iang · uan–uang · uen–ueng · o–uo · iong–ong

an–ang does not make an–eng, there is no general e–o, ai–ei and ui–ei are not similar, **er** stands alone, and u and ü are different finals (lu / lü).

**One special connection:** only the neutral **么 (me)**, as the last character of a word, also links to the labial o syllables **bo po mo fo wo** (什么 → 模型, 怎么 → 播放, 为什么 → 破坏, 那么 → 我们), with 2 link points at most (1 for a one-character word). The hint shows it as "me". It does not work for any other character or tone, and not in the other direction. There are no further exceptions.

## Spelling is normalised first
- Tone marks and tone numbers give the same result; the neutral tone is tone 5.
- iu = iou, ui = uei, un = uen. After j q x, written u is ü (ju, que, xuan, jun). ü may be written ü, u: or v.
- y- and w- are expanded to the full final: yi → i, ya → ia, you → iou, yu → ü, yue → üe, yuan → üan, yun → ün, wu → u, wa → ua, wo → uo, wai → uai, wei → uei, wan → uan, wen → uen, wang → uang, weng → ueng. So bo (final o) and wo (final uo) are the o–uo pair.
- The apical vowel of zhi chi shi ri zi ci si is its own final `-i`, not the i of bi, yi, li.
- Polyphonic characters use the reading of the word they stand in (银行 ends in háng, 步行 in xíng).
- **Erhua:** a separate r (一下儿 yi1 xia4 r5) is not a syllable: the word ends in xià, never in er. A real 儿 (er2, as in 女儿) is er. The character itself still counts as a character for the same-character link.
- **yo** is not a game syllable: nothing links to or from it (only the same character does). The three words that end in it, 哎唷 哎哟 啊哟, are blocked (GAME-08).

## One-character words
1,121 standalone characters (`scripts/single-words.json`, one reading and a gloss each; this file is the whitelist in the browser and the Worker) are legal words in every mode. A one-character word needs a sound connection (same syllable, or same group + final) and **may not copy the last character** (文化 → 化 is refused, 文化 → 话 is fine because 话 only sounds like 化). Its link is worth **1**, plus its level bonus and the time bonus: 3 / 2 / 1 points for a Beginner word, up to 5 for an Advanced one. Words are used once per game; the server answers a copy with "Copied character". A character that is not on the whitelist (林) is not a word of the game.

## When a word is refused
Not in the dictionary · blocked (哎唷 哎哟 啊哟: "Word not allowed: no possible follow-up") · already used · no connection · a copy of the last character. A refused word **never ends the turn**: the message says why, nothing is lost, the clock keeps running, and you can type another word in the same turn.

## New Chain – 新的接龙
When a chain cannot go on, the game starts a fresh one in **every mode** (Practice, Play vs Computer, Pass & Play, online):

- **A. Dead end:** the word that was just played has no unused follow-up (decided with the real dictionary, the whitelist, the engine and the used words). The New Chain starts at once and nobody loses a life or a point.
- **B. Everybody failed:** every player still in the game ran out of time on the same word, one after the other, with the time-out and life rules of the mode. A word played in time clears the series; players who are out are not counted; the end of the game comes first. A refused word never counts as a failure.

Points, remaining lives, strikes, used words and the history stay, the turn order continues with the next player, the clock starts again, and the new starting word is shown as an ordinary tile without points. It is unused and has as many legal follow-ups as possible, with the answers of HSK 1–4 weighing first (`pickNewChainWord`). In the history and in the vocabulary review it is marked "New chain". When no unused word has a follow-up, the game ends in order ("Every chain is used up"). The Worker decides everything online: one turn id per turn (a stale clock, word or restart is ignored), the state and the used words are saved in one write, and a room that is woken up again resumes its clock from the saved deadline.

What running out of time costs: Practice nothing (and, as the only player, a New Chain); Play vs Computer: First to 50 and 10 Rounds end the game, 3 Lives takes a life and the computer answers the word; Pass & Play takes a life and the other player gets the same word; online −5 points plus a life (lives game) or a strike (3 strikes put a player out).

## The hint at the table
`src/lib/continuation.ts` builds it with the same function that scores a move (`compatible`) and shows **every syllable that connects** as small stones (UI-12, UI-13), never as a text list: the group (Labial / Tongue Tip / Retroflex / Tongue Body), then the initials (at most seven stones in a row), one gold **+**, and the final(s) as gold-framed stones with a gold slash. The current final comes first, and the group of the current syllable comes first. A syllable without an initial has no plus. It names exactly the syllables the rules accept, nothing else: 因为 (wèi) shows `[w] + [ei]` (wei is uei, so bei, pei, gui are not offered), 你们 (men) `[b][p][m][f] + [en] / [eng]`, 基本上 (shang) `[zh][ch][sh][r] + [ang] / [an]`.

Finals are written the way the syllable is written after the initial, so y and w read correctly: w + ei, w + en / eng (not uen), y + an / ang next to j q x + ian / iang, `[b][p][m][f][w] + [o]` for bo po mo fo wo (o–uo), `[g][k][h][y] + [ong] / [j][q][x] + [iong]` (ong–iong), j q x y + u for ju qu xu yu. When the two finals of a pair do not have the same initials there are two groups, each with its own initials and plus, told apart by a slash: 森林 (lin) `[n][l] + [in] / [d][t][n][l] + [ing]`, 一点 (dian) `[d][t][n][l] + [ian] / [n][l] + [iang]`, 柔软 (ruan) `[zh][ch][sh][r] + [uan] / [zh][ch][sh] + [uang]`, Tongue Tip *en* `[n][z][c][s] + [en] / [d][t][n][l][z][c][s] + [eng]`. The neutral 么 shows `[m] + [e] / [b][p][m][f][w] + [o]` and one sentence about the special case. `tests/stone-hint.test.ts` checks every syllable of the dictionary against the rule.

**The same character** is an option of its own, next to the stones: the last hanzi on a small stone, “Same character · 2+ syllables · any reading”. It stands for any word of two or more syllables that starts with that character (4 points), whatever its reading, and it names no word. With the on-screen keyboard open on a narrow phone the hint is shown above the input instead of on the mat (it scrolls inside, nothing is clipped). A screen reader hears the stones as “b, p, m, f plus en or eng” and the option as “Or any word of two or more syllables that starts with 为, in any reading”.

## Tests
`tests/stone-hint.test.ts` (the hint stones against the rule), `tests/four-groups.test.ts`, `tests/scoring.test.ts` (tiers, groups, finals, every pair of syllables against the specification, the base points of the rules sheet), `tests/new-scoring.test.ts` (time and level bonus, totals, display, online = offline), `tests/word-level.test.ts` (the level table against the LANG-13 files), `tests/new-chain.test.ts` (follow-up counting, start words, failures and turn order), `tests/pinyin.test.ts`, `tests/phonetic-engine.test.ts`, `tests/y-jqx-group.test.ts`, `tests/w-gkh-group.test.ts`, `tests/single-words.test.ts`, `tests/blocked-words.test.ts`, `tests/pinyin-display.test.ts`.

## Dictionary
`public/dictionary.json` is written by `scripts/preprocess-dictionary.ts` from `cedict-json` 1.2.0 with 107,891 base entries, including the approved reading of 夯. MandoMino Lexicon v1.5 adds 我的, 303 contemporary entries and 经济实力 and removes 喝茶 and 打球 from this snapshot, leaving 108,194 entries (1,121 one-character words and 107,073 words of 2 to 8 characters, each with one syllable per character). HSK tags come from `scripts/hsk-vocab.json`. The first usable entry normally wins. Single characters follow `scripts/single-words.json`, and 成功 has an explicit reading. For words in `scripts/learner-senses.json`, the generator selects the ordinary meaning only if exactly one lowercase entry matches the original numbered reading, including tones. The word order and Chengyu flag stay unchanged. It carries no phonetic fields; every sound is read from the numbered `pinyin` by the shared parser. The server file `party/public/dictionary.tsv` has five columns: simplified, pinyin, english, chengyu, HSK level.
