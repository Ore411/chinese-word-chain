// The Academy's shared content and logic (ACA-06). Content is data (examples, phonetics, quiz, onboarding, guidedMatch); judge.ts asks the real rules.
export * from './examples';
export * from './phonetics';
export * from './quiz';
export * from './onboarding';
export * from './guidedMatch';
export * from './matchDemo';
export * from './judge';
export { academyEntries, academyLookup, academyWord } from './dictionary';
export { gloss, type Gloss } from './gloss';
