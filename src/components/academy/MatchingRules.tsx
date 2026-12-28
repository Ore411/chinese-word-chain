'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseChoices } from '@/components/teahouse';
import { ContinuationRule } from '@/components/TeahouseTable';
import { academyWord, explainSimply, judge, LINK_DRILLS, MATCH_LESSONS, type Level, type MatchKind } from '@/lib/academy';
import { continuationHint } from '@/lib/continuation';
import { linkCategoryById, linkTitle } from '@/lib/linkCategory';
import LinkCards from './LinkCards';
import { Heading, LevelTabs, useExerciseView, MoveCard, SpeechNote, Verdict, Word, WordChoices } from './parts';
import { SoundKey } from './SoundKey';
import styles from './academy.module.css';

/** Four cards and four taps for a beginner; the exact rules behind a second tab */
export default function MatchingRules() {
  const [level, setLevel] = useState<Level>('beginner');
  return (
    <>
      <LevelTabs value={level} onChange={setLevel} />
      <SpeechNote />
      {level === 'beginner' ? <Basics /> : <Details />}
    </>
  );
}

function Basics() {
  return (
    <>
      <p>The end of one word meets the start of the next. The best match counts. Tap a word to hear it.</p>
      <LinkCards />
      <Drills />
    </>
  );
}

/** One question for each kind of link */
function Drills() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const { question, feedback } = useExerciseView(at, picked);
  const go = (to: number) => { setAt(to); setPicked(null); };
  if (at === LINK_DRILLS.length) {
    return (
      <div ref={question} tabIndex={-1} role="status">
        <Verdict right>All four links found!</Verdict>
        <TeahouseButton size="sm" variant="secondary" onClick={() => go(0)}>Try again</TeahouseButton>
      </div>
    );
  }
  const drill = LINK_DRILLS[at];
  const before = academyWord(drill.prev);
  const judged = picked ? judge(before, picked) : null;
  return (
    <section className={styles.drill} aria-label="Your turn">
      <div ref={question} tabIndex={-1}><Heading>Your turn · {at + 1} of {LINK_DRILLS.length}</Heading></div>
      <p>{drill.ask}</p>
      <Word key={at} word={drill.prev} mark="last" sound={false} />
      <WordChoices label={drill.ask} words={drill.choices} picked={picked} isRight={word => judge(before, word).move.valid} onPick={setPicked} />
      <div ref={feedback}>
        <div role="status">
          {judged && (
            <>
              <Verdict right={judged.move.valid}>{judged.move.valid ? linkTitle(judged.move.connectionType, judged.move.baseScore) : 'Try another one'}</Verdict>
              <p className={styles.why}>{explainSimply(before, judged)}</p>
            </>
          )}
        </div>
        {judged?.move.valid && <TeahouseButton size="sm" onClick={() => go(at + 1)}>{at + 1 === LINK_DRILLS.length ? 'Finish' : 'Next'}</TeahouseButton>}
      </div>
    </section>
  );
}

const kindName = (kind: MatchKind) => (kind === 'none' ? 'No connection' : linkCategoryById(kind).name);

/** The exact rule of every kind, with moves the game really judges */
function Details() {
  const [kind, setKind] = useState<MatchKind>('character');
  const lesson = MATCH_LESSONS.find(l => l.kind === kind)!;
  const before = academyWord(lesson.moves[0].prev);
  const hint = kind === 'similar' ? continuationHint(before.pinyin, before.lastChar) : null;
  return (
    <>
      <TeahouseChoices label="Kinds of links" value={kind} onChange={setKind} options={MATCH_LESSONS.map(l => ({ value: l.kind, label: kindName(l.kind) }))} />
      <section aria-live="polite" key={kind}>
        <Heading>{kindName(kind)}</Heading>
        <p>{lesson.idea}</p>
        {kind === 'similar' && (
          <>
            <SoundKey />
            <p>The <b>initial</b> is the consonant at the start of a syllable, the <b>final</b> is everything after it. A <b>game group</b> is a set of initials that MandoMino treats as related. See the Phonetics Lab for all groups and close pairs.</p>
          </>
        )}
        {hint && (
          <>
            <p>After <span lang="zh-CN">{before.simplified}</span> the table shows these stones:</p>
            <div className={styles.table}><ContinuationRule hint={hint} /></div>
          </>
        )}
        {lesson.moves.map(m => <MoveCard key={m.prev + m.next} prev={m.prev} next={m.next} />)}
      </section>
      <p>Only the best link counts. A word bonus and your speed come on top; see Scoring.</p>
    </>
  );
}
