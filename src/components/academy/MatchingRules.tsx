'use client';

import { useState } from 'react';
import { ContinuationRule } from '@/components/TeahouseTable';
import { TeahouseButton } from '@/components/teahouse';
import { academyWord, explainSimply, judge, LINK_DRILLS, LINK_START, MATCH_LESSONS, type MatchKind } from '@/lib/academy';
import { continuationHint } from '@/lib/continuation';
import { linkCategoryById, linkTitle } from '@/lib/linkCategory';
import { linkSlides } from './LinkCards';
import { Feedback, LevelTabs, MoveCard, SpeechNote, Word, WordChoices } from './parts';
import Chapter, { useLevel } from './Room';
import { Split, type Slide } from './SlideDeck';
import { SoundKey } from './SoundKey';
import styles from './academy.module.css';

/** One word, four ways to go on, and four taps for a beginner; the exact rules as pages of their own */
export default function MatchingRules() {
  const { level, setLevel, start } = useLevel();
  const [picked, setPicked] = useState<Readonly<Record<string, string>>>({});
  const tabs = <LevelTabs value={level} onChange={setLevel} />;

  const drills: Slide[] = LINK_DRILLS.map((drill, i) => {
    const before = academyWord(drill.prev);
    const answer = picked[drill.category];
    const judged = answer ? judge(before, answer) : null;
    return {
      id: `drill-${drill.category}`, title: `Your turn · ${i + 1} of ${LINK_DRILLS.length}`, layout: 'top',
      parts: [
        <Split key="drill">
          <><p className={styles.ask}>{drill.ask}</p><Word word={drill.prev} mark="last" /></>
          <>
            <WordChoices label={drill.ask} words={drill.choices} picked={answer ?? null} isRight={word => judge(before, word).move.valid} onPick={word => setPicked({ ...picked, [drill.category]: word })} />
            <div role="status">{judged && <Feedback right={judged.move.valid} title={judged.move.valid ? linkTitle(judged.move.connectionType, judged.move.baseScore) : 'Try another one'}>{explainSimply(before, judged)}</Feedback>}</div>
          </>
        </Split>,
      ],
    };
  });

  const beginner: Slide[] = [
    { id: 'intro', title: 'One word, four ways', parts: [
      <div key="intro">
        {tabs}
        <Word word={LINK_START} mark="last" />
        <p>The end of one word meets the start of the next. See four words that can follow <span lang="zh-CN">{LINK_START}</span>.</p>
        <SpeechNote />
      </div>,
    ] },
    ...linkSlides(),
    ...drills,
  ];
  const detailed: Slide[] = [
    { id: 'intro', title: 'The exact rules', parts: [<div key="intro">{tabs}<p>Only the best link counts. A word bonus and a time bonus come on top; see Scoring.</p><SpeechNote /></div>] },
    ...MATCH_LESSONS.map(lesson => detail(lesson.kind)),
  ];
  return (
    <Chapter part={level} slides={level === 'beginner' ? beginner : detailed} start={start}
      more={level === 'beginner' && <TeahouseButton size="sm" variant="secondary" onClick={() => setLevel('detailed')}>Detailed Explanation</TeahouseButton>} />
  );
}

const kindName = (kind: MatchKind) => (kind === 'none' ? 'No connection' : linkCategoryById(kind).name);

/** The exact rule of one kind, with moves the game really judges */
function detail(kind: MatchKind): Slide {
  const lesson = MATCH_LESSONS.find(l => l.kind === kind)!;
  const before = academyWord(lesson.moves[0].prev);
  const hint = kind === 'similar' ? continuationHint(before.pinyin, before.lastChar) : null;
  return {
    id: kind, title: kindName(kind),
    parts: [
      <p key="idea">{lesson.idea}</p>,
      ...(kind === 'similar' ? [
        <div key="key"><SoundKey /><p>The <b>initial</b> is the consonant at the start of a syllable, the <b>final</b> is everything after it. A <b>game group</b> is a set of initials that MandoMino treats as related. See the Phonetics Lab for all groups and close pairs.</p></div>,
      ] : []),
      ...(hint ? [<div key="stones"><p>After <span lang="zh-CN">{before.simplified}</span> the table shows these stones:</p><div className={styles.table}><ContinuationRule hint={hint} /></div></div>] : []),
      ...lesson.moves.map(m => <MoveCard key={m.prev + m.next} prev={m.prev} next={m.next} />),
    ],
  };
}
