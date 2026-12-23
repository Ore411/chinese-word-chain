'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { StudyInitial, StudyStore } from '@/components/study/StudyScreen';
import { defaultSrs, schedule } from '@/lib/srs';
import { ensureSrs, type SavedWord } from '@/lib/vocabulary';

// The screen only ever renders in the browser (it reads storage); mirror that here
const StudyScreen = dynamic(() => import('@/components/study/StudyScreen'), { ssr: false });

type Row = { hanzi: string; pinyin: string; meaning: string };

const TENNIS: Row = { hanzi: '网球', pinyin: 'wǎng qiú', meaning: 'tennis; tennis ball' };
const GOOD: Row = { hanzi: '好', pinyin: 'hǎo', meaning: 'good; well' };
const THREE: Row = { hanzi: '自行车', pinyin: 'zì xíng chē', meaning: 'bicycle' };
const IDIOM: Row = { hanzi: '画蛇添足', pinyin: 'huà shé tiān zú', meaning: 'to ruin the effect by adding something superfluous (idiom); to gild the lily' };
const LONG_NAME: Row = { hanzi: '中华人民共和国', pinyin: 'zhōng huá rén mín gòng hé guó', meaning: "People's Republic of China (PRC)" };
const LONG_MEANING: Row = { hanzi: '一个头两个大', pinyin: 'yī gè tóu liǎng gè dà', meaning: 'lit. one head, two big (idiom); fig. to have a headache; to be in a quandary; overwhelmed with troubles' };
const SERVE: Row = { hanzi: '发球', pinyin: 'fā qiú', meaning: '(tennis etc) to serve; (golf) to tee off; to pitch; to throw a ball; to deliver the ball' };

/** Test words that are due now (or, with `later`, not for a few days). Nothing here is the player's real vocabulary. */
function sample(rows: Row[], later = false): SavedWord[] {
  const now = Date.now();
  return rows.map((r, i) => {
    let srs = i % 2 === 1 ? schedule(defaultSrs(new Date(now - 86400_000 * 5)), 'good', new Date(now - 86400_000 * 4)) : defaultSrs(new Date(now - 86400_000));
    if (i % 2 === 1) srs = { ...srs, due: new Date(now - 3600_000).toISOString() };
    if (later) srs = { ...srs, due: new Date(now + 86400_000 * 4).toISOString() };
    return { ...r, savedAt: new Date(now - i * 3600_000).toISOString(), srs };
  });
}

const SCENARIOS: Record<string, { label: string; words: () => SavedWord[]; initial?: StudyInitial }> = {
  loading: { label: '1 Loading', words: () => [], initial: { state: 'loading' } },
  empty: { label: '2 No saved words', words: () => [] },
  'caught-up': { label: '3 No cards due', words: () => sample([TENNIS, GOOD], true) },
  front: { label: '4 Front of the card', words: () => sample([TENNIS, GOOD, THREE]) },
  answer: { label: '5 Answer and grading', words: () => sample([TENNIS, GOOD, THREE]), initial: { revealed: true } },
  done: { label: '6 Session complete', words: () => sample([GOOD]), initial: { state: 'done', reviewedCount: 7 } },
  single: { label: 'Single character, answer', words: () => sample([GOOD]), initial: { revealed: true } },
  idiom: { label: 'Four-character idiom, answer', words: () => sample([IDIOM]), initial: { revealed: true } },
  'long-name': { label: 'Seven characters, answer', words: () => sample([LONG_NAME]), initial: { revealed: true } },
  'long-meaning': { label: 'Long translation, answer', words: () => sample([LONG_MEANING]), initial: { revealed: true } },
  'very-long-meaning': { label: 'Very long translation, answer', words: () => sample([SERVE]), initial: { revealed: true } },
  'long-front': { label: 'Long expression, front', words: () => sample([LONG_MEANING]) },
  session: { label: 'A real session with three due words (grade them, Again goes to the back)', words: () => sample([TENNIS, IDIOM, GOOD]) },
};

export default function StudyPreview({ scenario }: { scenario: string }) {
  const found = SCENARIOS[scenario];
  // The test words live in this closure only; grading changes them and nothing else (the real scheduling functions are used)
  const [store] = useState<StudyStore>(() => {
    const list = found ? found.words() : [];
    return {
      getWords: () => [...list],
      getDueWords: () => list.filter(w => new Date(ensureSrs(w).due).getTime() <= Date.now()),
      gradeWord: (hanzi, grade) => {
        const i = list.findIndex(w => w.hanzi === hanzi);
        if (i === -1) return null;
        list[i] = { ...list[i], srs: schedule(ensureSrs(list[i]), grade) };
        return list[i];
      },
    };
  });
  if (!found) {
    return (
      <main style={{ padding: 24, fontFamily: 'serif', color: '#f0e4cc', background: '#2a130a', minHeight: '100vh' }}>
        <h1>Study Flashcards preview (test data, the real storage is never touched)</h1>
        <ul>{Object.entries(SCENARIOS).map(([key, s]) => <li key={key}><Link href={`/dev/study?s=${key}`} style={{ color: '#e0b36b' }}>{s.label}</Link></li>)}</ul>
      </main>
    );
  }
  return <StudyScreen key={scenario} store={store} initial={found.initial} />;
}
