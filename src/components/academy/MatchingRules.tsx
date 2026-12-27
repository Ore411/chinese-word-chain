'use client';

import { useState } from 'react';
import { TeahouseChoices } from '@/components/teahouse';
import { ContinuationRule } from '@/components/TeahouseTable';
import { academyWord, MATCH_LESSONS, type MatchKind } from '@/lib/academy';
import { continuationHint } from '@/lib/continuation';
import { Heading, MoveCard, SpeechNote } from './parts';
import { SoundKey } from './SoundKey';
import styles from './academy.module.css';

/** The kinds of links in the order a player looks for them */
const STEPS: readonly { title: string; text: string; kinds: readonly MatchKind[] }[] = [
  { title: '1. Look', text: 'Start with the golden tile, the last character.', kinds: ['character'] },
  { title: '2. Say it', text: 'No such word? Use the same sound. The tone does not matter.', kinds: ['syllable', 'tone'] },
  { title: '3. Read the stones', text: 'Still nothing? Use a related sound from the stones.', kinds: ['group'] },
  { title: 'Good to know', text: 'Short words, and words that do not connect.', kinds: ['single', 'none'] },
];

/** How to find such a word at the table, in plain words */
const HOW: Record<MatchKind, string> = {
  character: 'Think of a word that begins with the golden character. You may not repeat a word, and the golden character alone is not enough.',
  syllable: 'Say the last syllable aloud. Any other character with this sound can start your word.',
  tone: 'Ignore the tone mark: shī, shí, shǐ and shì are the same for a link.',
  group: 'Take a stone from the left of the plus and add a golden ending. The result is the first syllable of your word.',
  single: 'Only everyday words such as 有 (to have) or 您 (you) work alone. They earn fewer points.',
  none: 'Check the first syllable: does it have the same sound, or can you build it from the stones? If not, look for another word.',
};

const lessonOf = (kind: MatchKind) => MATCH_LESSONS.find(l => l.kind === kind)!;

/** Every kind of link, one at a time, with moves the game really judges */
export default function MatchingRules() {
  const [kind, setKind] = useState<MatchKind>('character');
  const lesson = lessonOf(kind);
  const before = academyWord(lesson.moves[0].prev);
  const hint = kind === 'group' ? continuationHint(before.pinyin, before.lastChar) : null;
  return (
    <>
      <p>Look for your next word in this order. The first steps earn the most points. Tap a kind of link to see it.</p>
      {STEPS.map(step => (
        <div key={step.title}>
          <p><b>{step.title}.</b> {step.text}</p>
          <TeahouseChoices label={step.title} value={step.kinds.includes(kind) ? kind : null} onChange={setKind} options={step.kinds.map(k => ({ value: k, label: lessonOf(k).title }))} />
        </div>
      ))}
      <section aria-live="polite" key={kind}>
        <Heading>{lesson.title}</Heading>
        <p>{lesson.idea}</p>
        <p className={styles.gameRule}><b>How to find one:</b> {HOW[kind]}</p>
        {hint && (
          <>
            <p>After <span lang="zh-CN">{before.simplified}</span> the table shows these stones:</p>
            <div className={styles.table}><ContinuationRule hint={hint} /></div>
          </>
        )}
        {kind !== 'character' && (
          <>
            <SoundKey />
            <p>The <b>initial</b> is the consonant at the start of a syllable, the <b>final</b> is everything after it. In <i>xíng</i>, x is the initial and ing the final. A <b>game group</b> is a set of initials that MandoMino treats as related.</p>
          </>
        )}
        {lesson.moves.map(m => <MoveCard key={m.prev + m.next} prev={m.prev} next={m.next} />)}
      </section>
      <SpeechNote />
      <p>Only the best link counts. The points shown are for the link. A word bonus and your speed come on top; see Scoring.</p>
    </>
  );
}
