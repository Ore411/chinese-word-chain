'use client';

import { useState } from 'react';
import { loadDictionary } from '@/lib/dictionary';
import { scoreConnection } from '@/lib/gameRules';
import { linkTitle } from '@/lib/linkCategory';
import { practiceWord } from '@/lib/academy/practiceWord';
import { toToneMarks } from '@/lib/pinyin';
import { spelling } from '@/lib/pinyinInput';
import { formatDefinition } from '@/lib/definition';
import type { ChainEntry } from '@/hooks/useGameState';
import { TeahouseButton } from './teahouse';

export default function SoloClue({ chain }: { chain: ChainEntry[] }) {
  const [detail, setDetail] = useState('');
  async function reveal() {
    const word = chain[chain.length-1].word;
    const example = practiceWord(word, await loadDictionary(), new Set(chain.map(e=>e.word.simplified)));
    if (!example) { setDetail('Try the syllables on the stones.'); return; }
    const { type, points } = scoreConnection(word, example);
    const link = linkTitle(type, points);
    setDetail(link + ' · ' + example.simplified + ' (' + toToneMarks(example.pinyin) + ') · ' +
      formatDefinition(example.english,1) + ' · Type ' + spelling(example.pinyin) + ' → Find.');
  }
  return <div className="mt-1 text-center text-sm rounded-[var(--tea-radius-sm)] bg-[var(--tea-wood-950)] text-[var(--tea-ivory-bright)]">
    {detail ? <p className="p-2" role="status">{detail}</p> :
      <TeahouseButton size="sm" variant="secondary" onClick={reveal}>Stuck? Learn a word</TeahouseButton>}
  </div>;
}
