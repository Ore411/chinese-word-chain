import { BONUS_MOVES, LINK_DRILLS, LINK_EXAMPLES, MATCH_LESSONS, QUICK_START, QUICK_STEPS, SCORING_MOVES, WORD_CASES } from './examples';
import { LESSONS } from './guidedMatch';
import { listening } from './listening';
import { DEMO_CHAINS } from './matchDemo';
import { FINDING_STEPS, FINDING_WORD, ONBOARDING_SCORE } from './onboarding';
import { ANATOMY_WORD, CLOSE_FINAL_MOVES, FINAL_FAMILIES, GLIDES, NO_INITIAL_WORDS, SOUND_FAMILIES, SPECIAL_RULES, TONE_WORDS } from './phonetics';
import { QUIZ } from './quiz';

/**
 * Every text the Academy shows as a word, collected from its content. scripts/build-academy-words.ts looks them up in public/dictionary.json.
 * Used by that script and the tests only, never by the app.
 */
export function academyWordList(): string[] {
  const words = new Set<string>([QUICK_START, ANATOMY_WORD, ...NO_INITIAL_WORDS]);
  const add = (...list: readonly string[]) => list.forEach(w => words.add(w));
  const addMoves = (moves: readonly { prev: string; next: string }[]) => moves.forEach(m => add(m.prev, m.next));
  for (const s of QUICK_STEPS) add(s.prev, ...s.choices);
  for (const l of MATCH_LESSONS) addMoves(l.moves);
  for (const c of WORD_CASES) add(c.prev, c.typed, ...(c.used ?? []));
  add('文明', '明天', '心情');   // 心情: the last question of the character puzzles
  add('年轻人');   // one more long word that follows 商店 in the bonus lesson
  for (const l of listening) add(l.target, ...l.options);
  addMoves(SCORING_MOVES);
  addMoves(BONUS_MOVES);
  add('国家图书馆', '一举两得'); // examples in All rules
  addMoves(Object.values(LINK_EXAMPLES));
  for (const d of LINK_DRILLS) add(d.prev, ...d.choices);
  add(FINDING_WORD, ...FINDING_STEPS.flatMap(s => s.choices));
  addMoves([ONBOARDING_SCORE]);
  for (const f of SOUND_FAMILIES) add(...Object.values(f.words));
  for (const g of GLIDES) add(...g.words);
  for (const t of TONE_WORDS) add(t.word);
  for (const f of FINAL_FAMILIES) add(...Object.values(f.words));
  addMoves(Object.values(CLOSE_FINAL_MOVES));
  for (const r of SPECIAL_RULES) addMoves(r.moves);
  for (const q of QUIZ) {
    if ('prev' in q) add(q.prev);
    if (q.kind === 'next' || q.kind === 'invalid') add(...q.options);
    if (q.kind === 'score' || q.kind === 'rule') add(q.next);
  }
  for (const chain of DEMO_CHAINS) add(...chain);
  for (const l of LESSONS) add(l.start, ...l.choices);
  return [...words];
}
