# LANG-13 · Learning difficulty v1

Difficulty is an optional, read-only overlay. The local rebuild needs the repository's existing Node dependencies and no remote service. Do not feed the private HSK pilots, third-party exam lists or player data into this build.

## Rebuild and resume

Run from the repository root.

~~~sh
node --import tsx scripts/lexicon/audit-examples.ts
node --import tsx scripts/lexicon/classify.ts
node --import tsx --test tests/difficulty.test.ts
~~~

If an editor has changed sentence sources, run the existing learning compiler first with `node --import tsx scripts/lexicon/learning.ts`. Normal classification reads existing examples without regenerating them.

BATCH_SIZE defaults to 1000. MAX_BATCHES optionally limits the number of new batches. Run again with the same batch size to resume. Batches under build/difficulty/v1-1000 contain estimates, provenance, confidence, review status, training eligibility and stable IDs. They are ordered by prior core rank and corpus exposure, then existing levels, game presence and spelling. The checkpoint file records the latest validated position. Input fingerprints include feature values, source entries, model code and editorial reviews. Reused batches must also match their output digest, exact keys, group mapping and prior levels. Only a completed pass writes the public shards and lexicon/difficulty/progress.json. That manifest records counts and checksums for distribution and coverage tests.

## Unit and evidence

The join key is the existing mm: prefix plus the unchanged simplified spelling. Alternate CC-CEDICT readings, senses and traditional forms stay in their original rows. The actual game reading and gloss take precedence. The union also includes unplayable source entries and editorial candidates. Corpus tokens serve as frequency evidence only. They are not another dictionary of candidate game words. The single-character, Academy, additions, approved words, overrides, learning data, thematic collections and verified idioms are audited against the union.

All levels here are independent estimates. No official levels are imported. Existing combined 7–9 values remain combined. The original core data encode that band as 7. Only the new overlay distinguishes that code from individual 7. Groups are Beginner 初级 (1–3), Intermediate 中级 (4–6) and Advanced 高级 (7–9). The independent classification combines a sense and register assessment with learner character exposure, rough stroke complexity bins, comparable gloss terms and a bounded corpus signal. A second pass tests narrow combinations of concrete meaning and productive endings, specialist vocabulary and cultural usage. Lexical categories do not prescribe levels.

Automatic group estimates stay provisional. Medium confidence inherited estimates retain their provenance without a new reviewer claim. Existing uncertain estimates stay in the review queue even where an individual estimate has been preserved. Individual editorial decisions are recorded separately from automatic assignments. For a review, edit lexicon/difficulty/reviews.json with an exact spelling, reason, training choice, group or supported level, and the actual reviewer type (ai-reviewed or human-reviewed). Reconcile conflicts in the original evidence before replacing a retained level. The pipeline rejects duplicate or orphan reviews. If two new individual AI opinions cross a group boundary or differ by two or more steps, the editorial group is retained provisionally and the exact level withheld. The local build/difficulty/review.tsv queue is ordered in processing priority and flags multiple CC-CEDICT senses. Use the exact ID to join to the reading and definition from difficulty-sources.ts.

## Runtime

The only browser data are signed codes keyed by exact spelling in 16 cached JSON shards. Magnitudes 1–9 are individual levels, 10 means combined 7–9, and 11–13 mean group only. Negative values exclude suggestions, never human submissions. A saved list requests only its shards and the existing optional learning projection. A selected offline training pool requests the full compact index before starting its clock. Default play and online rooms need no index to start. If a shard is unavailable, unrestricted play remains possible. The legacy level query used by Academy exercises stays separate. The new vocabulary query selects a group, one exact level or the combined band. Suggestions prefer natural words and available continuations. If needed, they broaden within the group, then to easier practice pools and finally to the existing legal-move logic. No storage migration or Worker change is required.

## Example audit

The audit rebuilds the eligible top 10,000 in memory, compares all learning records and ranks to the checked-in projections, checks complete fields and unique Chinese sentences, aligns syllables against known readings and reports possible tone, target and English issues in build/difficulty/examples.psv. The context.tsv file also helps review gloss differences, alternative readings and a few repeated-particle patterns. A separate repeated.json lists repeated sentence frames after replacing the target and identical translations. These are review signals. Neutral tone, tone sandhi, proper names and repeated content can be correct. Interpretation, grammar and translation require contextual review. This is not a certification by a language teacher.

See public/core-sources.txt for CC-CEDICT and UD Chinese GSDSimp attribution and CC BY-SA 4.0 licensing.
