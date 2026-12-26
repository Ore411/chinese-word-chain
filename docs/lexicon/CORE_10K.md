# Core Vocabulary 10K · LANG-10

Run from the project root with Node and the existing dependencies. No paid services.

1. Run `node --import tsx scripts/lexicon/learning.ts`. This checks exact playable forms against public/dictionary.json and isPlayableWord and rebuilds the learning projections. Run explicitly after any batch. Keep lexicon/ud-counts.json, the batch files and the previous learning sources.
2. Read lexicon/core/manifest.json for totals. build/core/entries.jsonl is the local joined dataset (one object per mm: ID). build/core/pending.psv contains only missing examples in selection order, with game Pinyin, gloss and any previous estimate. A dash means unassessed. Keep the active writer's queue fixed. Use this regenerated list only when no overlapping assignments remain.
3. Add an immutable UTF-8 .psv batch in lexicon/core/batches. One line per new spelling, no header. Fields in order are simplified word, estimated band (1–6 or 7 for 7–9), confidence (medium/low), UPOS, English topic, English context gloss, original sentence containing the literal word, full tone-marked Pinyin, English translation. Never overwrite previous author work or append guessed levels. Deliberate corrections should be reviewed by ID. For alternate pedagogical readings record marked Pinyin in senses.json. Validate in a separate copy before integration.
4. Rerun the generator. Run `node --import tsx --test tests/core.test.ts tests/learning.test.ts` and the full checks before shipping. Publication requires explicit approval, with the shared selector change shipped to the Worker before the web release.

## How to interpret the data

UD Chinese GSDSimp r2.17 (123,289 Wikipedia tokens, Peng Qi and Koichi Yasuoka). Exact surface counts among eligible forms. First 10,000 out of 11,968. 6,427 have multiple attestations. For the 3,573 selected singletons all report rank 6,428. Position is a deterministic ordering only. Relative spoken frequency cannot be inferred. UPOS is the most common observed tag (alphabetical ties), superseded by a batch author's tag for their usage. The user spreadsheet informed layout only. See public/core-sources.txt for attribution, source URLs, transformations and CC BY-SA 4.0. Retain these notices with exported data.

Estimate by sense, communicative task, complexity, register and everyday usefulness. Keep numerically grouped advanced bands, low confidence for unclear boundaries, names and highly domain-specific items. Frequency is not a level. Legacy estimates have no measured confidence. An original example can use a common sense different from the saved game gloss. The separate in-context reading never rewrites saved items or changes validation. Examples are only shown in My Vocabulary. Unknown levels are left blank.

A complete record has all learning fields. Structural checks (including character-to-syllable possibilities using CC-CEDICT, script, punctuation, duplicates and English presence) do not establish translation accuracy, tones or naturalness. Sample-checked records are model-reviewed, not teacher certified. Review notes are in review.json. Gameplay selectors add one ticket for a Core entry after normal filtering. No new legality, difficulty gate or score. Opening words and computer moves retain the full eligible fallback. New Chain still uses its best shortlist.

## Initial release candidate

10,000 unique playable spellings with 192 previous and 9,808 additional examples in 197 files. Another 50 earlier examples remain available outside the Core. Only simplified headwords requested. The 81 earlier Core estimates without a confidence field were individually assessed in review.legacyConfidence. Legacy source data remains unchanged. Where estimates diverge (体系, 5 vs 6), display the prior estimate with uncertainty. The sampleChecked count includes targeted sense, example **or** level checks, not full linguistic certification. Of 10,000 estimates 4,226 have low confidence. The highest band contains 5,623 words including names and specialist terms. Treat this as a provisional teaching aid. Prioritize learner review of those estimates. Retain the batch checksums when resuming. Rebuild and re-run the complete-coverage test after any update.

## LANG-12

Eight characters are now eligible. The new cut includes 布宜诺斯艾利斯 and 印第安纳波利斯. The displaced 熟 and 熟悉 keep their original examples, estimates and saved IDs outside the ranked 10K. All 10,000 current records are complete. 4,228 low confidence estimates.
