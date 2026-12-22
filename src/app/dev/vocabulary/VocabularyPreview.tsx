'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { VocabularyStore } from '@/components/vocabulary/VocabularyScreen';
import { defaultSrs, schedule } from '@/lib/srs';
import type { SavedWord } from '@/lib/vocabulary';
import words from './words.json';

// The screen only ever renders in the browser (it reads storage); mirror that here
const VocabularyScreen = dynamic(() => import('@/components/vocabulary/VocabularyScreen'), { ssr: false });

type Row = { hanzi: string; pinyin: string; meaning: string };
const ALL = words as Row[];

/** Test words with saved dates (newest first) and some flashcard progress. Nothing here is the player's real vocabulary. */
function sample(rows: Row[], due = true): SavedWord[] {
  const now = Date.now();
  return rows.map((r, i) => {
    const savedAt = new Date(now - i * 3600_000 * 7).toISOString();
    let srs = defaultSrs(new Date(savedAt));
    if (i % 4 === 1) srs = schedule(srs, 'good', new Date(now - 86400_000 * 2));
    if (i % 6 === 2) srs = schedule(schedule(srs, 'again', new Date(now - 86400_000)), 'good', new Date(now - 3600_000 * 5));
    if (!due) srs = { ...srs, due: new Date(now + 86400_000 * 4).toISOString() };
    return { ...r, savedAt, srs };
  });
}

const MIXED: Row[] = [
  ALL[0],
  { hanzi: '好', pinyin: 'hǎo', meaning: 'good; well' },
  { hanzi: '自行车', pinyin: 'zì xíng chē', meaning: 'bicycle' },
  { hanzi: '一心一意', pinyin: 'yī xīn yī yì', meaning: 'single-minded; whole-hearted' },
  { hanzi: '画蛇添足', pinyin: 'huà shé tiān zú', meaning: 'to ruin the effect by adding something superfluous (idiom); to gild the lily' },
  { hanzi: '中华人民共和国', pinyin: 'zhōng huá rén mín gòng hé guó', meaning: "People's Republic of China (PRC)" },
  { hanzi: '一个头两个大', pinyin: 'yī gè tóu liǎng gè dà', meaning: 'lit. one head, two big (idiom); fig. to have a headache; to be in a quandary; overwhelmed with troubles' },
  { hanzi: '发球', pinyin: 'fā qiú', meaning: '(tennis etc) to serve; (golf) to tee off; to pitch; to throw a ball; to deliver the ball' },
];

const SCENARIOS: Record<string, { label: string; words: () => SavedWord[] }> = {
  empty: { label: 'Empty vocabulary', words: () => [] },
  one: { label: 'One saved word', words: () => sample(ALL.slice(0, 1)) },
  five: { label: 'Five words (the mockup)', words: () => sample(ALL.slice(0, 5)) },
  mixed: { label: 'Mixed lengths: single character, chengyu, long expressions, long translations', words: () => sample(MIXED) },
  fifty: { label: 'Fifty words', words: () => sample(ALL.slice(0, 50)) },
  '500': { label: 'Five hundred words', words: () => sample(ALL.slice(0, 500)) },
  'none-due': { label: 'Fifty words, none due for flashcards', words: () => sample(ALL.slice(0, 50), false) },
};

export default function VocabularyPreview({ scenario }: { scenario: string }) {
  const found = SCENARIOS[scenario];
  // The test words live in this closure only; deleting a word changes it and nothing else
  const [store] = useState<VocabularyStore>(() => {
    let list = found ? found.words() : [];
    return {
      getWords: () => [...list],
      deleteWord: hanzi => { list = list.filter(w => w.hanzi !== hanzi); },
      getDueCount: () => list.filter(w => !w.srs || new Date(w.srs.due).getTime() <= Date.now()).length,
    };
  });
  if (!found) {
    return (
      <main style={{ padding: 24, fontFamily: 'serif', color: '#f0e4cc', background: '#2a130a', minHeight: '100vh' }}>
        <h1>My Vocabulary preview (test data, the real storage is never touched)</h1>
        <ul>{Object.entries(SCENARIOS).map(([key, s]) => <li key={key}><Link href={`/dev/vocabulary?s=${key}`} style={{ color: '#e0b36b' }}>{s.label}</Link></li>)}</ul>
      </main>
    );
  }
  return <VocabularyScreen key={scenario} store={store} />;
}
