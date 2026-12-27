'use client';

import { useState } from 'react';
import { TeahouseChoices } from '@/components/teahouse';
import { MATCH_LESSONS, type MatchKind } from '@/lib/academy';
import { Heading, MoveCard, SpeechNote } from './parts';
import { SoundKey } from './SoundKey';

/** Every kind of link, one at a time, with moves the game really judges */
export default function MatchingRules() {
  const [kind, setKind] = useState<MatchKind>('character');
  const lesson = MATCH_LESSONS.find(l => l.kind === kind)!;
  return (
    <>
      <p>Two words can connect in several ways. Only the best link counts. Tap a kind of link to see it.</p>
      <TeahouseChoices label="Kinds of links" value={kind} onChange={setKind} options={MATCH_LESSONS.map(l => ({ value: l.kind, label: l.title }))} />
      <section aria-live="polite" key={kind}>
        <Heading>{lesson.title}</Heading>
        <p>{lesson.idea}</p>
        <SoundKey />
        {lesson.moves.map(m => <MoveCard key={m.prev + m.next} prev={m.prev} next={m.next} />)}
      </section>
      <SpeechNote />
      <p>The points shown are for the link. A word bonus and your speed come on top; see Scoring.</p>
    </>
  );
}
