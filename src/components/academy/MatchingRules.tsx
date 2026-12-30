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
        <p>Look at the last character of <span lang="zh-CN">{LINK_START}</span>. It tells you how to start your next word. Here are four ways.</p>
        <SpeechNote />
      </div>,
    ] },
    ...linkSlides(),
    ...drills,
  ];
  const detailed: Slide[] = [
    { id: 'intro', title: 'The exact rules', parts: [<div key="intro">{tabs}<p>If your word connects in more than one way, only the best link counts. Then add bonuses for the word, its level and your speed. See Scoring.</p><SpeechNote /></div>] },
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
        <div key="key"><SoundKey /><p>Split a syllable in two: in <i>tiān</i>, <i>t</i> is the <b>initial</b> and <i>iān</i> is the <b>final</b>. Initials in the same <b>game group</b> count as similar. Find all groups and close pairs in the Phonetics Lab.</p></div>,
      ] : []),
      ...(hint ? [<div key="stones"><p>After <span lang="zh-CN">{before.simplified}</span>, these stones show which sounds fit:</p><div className={styles.table}><ContinuationRule hint={hint} mode="sounds" /></div></div>] : []),
      ...lesson.moves.map(m => <MoveCard key={m.prev + m.next} prev={m.prev} next={m.next} />),
    ],
  };
}
