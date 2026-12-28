'use client';

import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { loadDictionary } from '@/lib/dictionary';
import { conversions } from '@/lib/pinyinInput';
import { toToneMarks } from '@/lib/pinyin';
import { formatDefinition } from '@/lib/definition';
import type { WordEntry } from '@/lib/gameRules';
import { TeahouseButton, TeahouseDialog } from './teahouse';
import styles from './pinyinPicker.module.css';

export interface ChoicePageProps {
  choices: ReactNode[];
  seconds?: number;
  close: () => void;
}

export default function PinyinPicker({ query, seconds, onPick, close, ChoicePages }: {
  ChoicePages?: ComponentType<ChoicePageProps>;
  query: string; seconds?: number; onPick: (word:string) => void; close: () => void;
}) {
  const [words,setWords] = useState<WordEntry[] | 'error'>();
  useEffect(() => {
    let active = true;
    loadDictionary().then(data => {
      if (active) setWords(conversions(query,data));
    }).catch(() => { if (active) setWords('error'); });
    return () => { active = false; };
  },[query]);

  const choices = Array.isArray(words) ? words.map(w => <button className={styles.candidate} key={w.simplified} type="button" onClick={() => onPick(w.simplified)}>
            <b lang="zh-CN">{w.simplified}</b><span>{toToneMarks(w.pinyin)} · {formatDefinition(w.english,1)}</span>
          </button>) : [];
  if (ChoicePages && choices.length) return <ChoicePages choices={choices} seconds={seconds} close={close} />;

  return <TeahouseDialog open portal scrollContent title="Choose your word" onClose={close}
    actions={<TeahouseButton size="sm" variant="secondary" onClick={close}>Edit spelling</TeahouseButton>}>
    <div className={styles.content}>
      <p>{seconds !== undefined && <strong>{seconds}s left · </strong>}Pick a meaning for “{query}”, then press Play to check the link.</p>
      <div role="status">
        {!words ? 'Looking up your spelling…' : words === 'error' ? 'Dictionary unavailable. Try again or use Chinese characters.'
          : !words.length ? <>No word found for “{query}”. Type the whole word without tones. Use v for ü.</>
          : choices}
      </div>
    </div>
  </TeahouseDialog>;
}
