'use client';

import { useEffect, useState } from 'react';
import { difficultyLabel, loadDifficulty } from '@/lib/difficulty';

// One small shared shard per spelling. An unavailable label must not block a turn.
export default function WordLevel({ word, fallback, className }: {
  word: string; fallback?: number | null; className?: string;
}) {
  const [entry,setEntry] = useState<{word:string;code:number}>();
  useEffect(() => {
    let active = true;
    loadDifficulty([word]).then(index => {
      if (active && index[word]) setEntry({word,code:index[word]});
    }).catch(() => {});
    return () => { active=false; };
  },[word]);
  const label = difficultyLabel(entry?.word===word ? entry.code : fallback ?? undefined);
  return label ? <span lang="en" className={className}>{label}</span> : null;
}
