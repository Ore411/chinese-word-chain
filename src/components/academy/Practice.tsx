'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseChoices } from '@/components/teahouse';
import { calcSpeedMultiplier } from '@/lib/gameRules';
import { gloss, QUIZ, quizOptions, type Level } from '@/lib/academy';
import { Heading, LevelTabs, useExerciseView, SpeechNote, Verdict, Word } from './parts';
import styles from './academy.module.css';

/** A short round for each level */
export default function Practice() {
  const [level, setLevel] = useState<Level>('beginner');
  return <><LevelTabs value={level} onChange={setLevel} /><Round key={level} level={level} /></>;
}

/** The first answer counts; every answer is explained. Nothing is stored. */
function Round({ level }: { level: Level }) {
  const questions = QUIZ.filter(q => q.level === level);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const { question, feedback } = useExerciseView(at, picked);
  const [first, setFirst] = useState<readonly boolean[]>([]);
  const restart = () => { setAt(0); setPicked(null); setFirst([]); };

  if (at === questions.length) {
    const right = first.filter(Boolean).length;
    const missed = questions.filter((_, i) => !first[i]);
    return (
      <div ref={question} tabIndex={-1} role="status">
        <Heading>{right} of {questions.length} right on the first try</Heading>
        <p>{missed.length === 0 ? 'Everything right. The tables are waiting for you.' : 'Worth another look:'}</p>
        {missed.length > 0 && <ul className={styles.list}>{missed.map(q => <li key={q.id}>{q.skill}</li>)}</ul>}
        <TeahouseButton size="sm" onClick={restart}>Practise again</TeahouseButton>
      </div>
    );
  }

  const q = questions[at];
  const options = quizOptions(q);
  const answer = options.find(o => o.label === picked);
  const withWords = q.kind === 'next' || q.kind === 'invalid';
  const pick = (label: string) => {
    setPicked(label);
    if (first.length === at) setFirst([...first, options.find(o => o.label === label)!.right]);
  };
  return (
    <>
      <div ref={question} tabIndex={-1}><p className={styles.count}>Question {at + 1} of {questions.length}{q.kind !== 'rule' && ` · ${q.skill}`}</p></div>
      <Heading>{q.ask}</Heading>
      <div key={q.id}>
        {q.kind === 'score' || q.kind === 'rule' ? (
          <>
            <div className={styles.moveWords}><Word word={q.prev} mark="last" /><span className={styles.arrow} aria-hidden="true">→</span><Word word={q.next} mark="first" /></div>
            {q.kind === 'score' && <p>{q.seconds} of 30 seconds are left: speed ×{calcSpeedMultiplier(q.seconds, 30)}.</p>}
          </>
        ) : 'prev' in q && <Word word={q.prev} mark={q.kind === 'character' ? undefined : 'last'} />}
      </div>
      <TeahouseChoices
        label={q.ask} layout="grid" value={picked} onChange={pick} lang={withWords || q.kind === 'character' ? 'zh-CN' : undefined}
        options={options.map(o => {
          const info = withWords ? gloss(o.label) : null;
          return { value: o.label, label: o.label, detail: info && <><span lang="zh-Latn-pinyin">{info.pinyin}</span><br />{info.meaning}</>, disabled: answer?.right, mark: o.label === picked ? (o.right ? 'right' : 'wrong') : undefined };
        })}
      />
      <div ref={feedback}>
        <div role="status">
          {answer && (
            <>
              <Verdict right={answer.right}>{answer.right ? 'Right' : 'Not quite, try another one'}</Verdict>
              {/* The sum of a score question is the answer itself, so it is told only after the right one */}
              {(answer.right || q.kind !== 'score') ? <p className={styles.why}>{answer.feedback}</p> : <p className={styles.why}>{level === 'beginner' ? 'Multiply the link by the speed.' : 'Take the link, add the word bonus, then multiply by the speed.'}</p>}
            </>
          )}
        </div>
        {answer?.right && <TeahouseButton size="sm" onClick={() => { setAt(at + 1); setPicked(null); }}>{at + 1 === questions.length ? 'See your result' : 'Next question'}</TeahouseButton>}
      </div>
      <SpeechNote />
    </>
  );
}
