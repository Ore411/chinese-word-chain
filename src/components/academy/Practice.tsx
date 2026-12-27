'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseChoices } from '@/components/teahouse';
import { gloss, QUIZ, quizOptions } from '@/lib/academy';
import { Heading, SpeechNote, Verdict, Word } from './parts';
import styles from './academy.module.css';

/** Ten questions. The first answer counts; every answer is explained. Nothing is stored. */
export default function Practice() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [first, setFirst] = useState<readonly boolean[]>([]);
  const restart = () => { setAt(0); setPicked(null); setFirst([]); };

  if (at === QUIZ.length) {
    const right = first.filter(Boolean).length;
    const missed = QUIZ.filter((_, i) => !first[i]);
    return (
      <div role="status">
        <Heading>{right} of {QUIZ.length} right on the first try</Heading>
        <p>{missed.length === 0 ? 'Everything right. The tables are waiting for you.' : 'Worth another look:'}</p>
        {missed.length > 0 && <ul className={styles.list}>{missed.map(q => <li key={q.id}>{q.skill}</li>)}</ul>}
        <TeahouseButton size="sm" onClick={restart}>Practise again</TeahouseButton>
      </div>
    );
  }

  const q = QUIZ[at];
  const options = quizOptions(q);
  const answer = options.find(o => o.label === picked);
  const withWords = q.kind === 'next' || q.kind === 'invalid';
  const pick = (label: string) => {
    setPicked(label);
    if (first.length === at) setFirst([...first, options.find(o => o.label === label)!.right]);
  };
  return (
    <>
      <p className={styles.count}>Question {at + 1} of {QUIZ.length} · {q.skill}</p>
      <Heading>{q.ask}</Heading>
      <div key={q.id}>
        {q.kind === 'score' ? (
          <>
            <div className={styles.moveWords}><Word word={q.prev} mark="last" /><span className={styles.arrow} aria-hidden="true">→</span><Word word={q.next} mark="first" /></div>
            <p>{q.seconds} of 30 seconds are left.</p>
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
      <div role="status">
        {answer && (
          <>
            <Verdict right={answer.right}>{answer.right ? 'Right' : 'Not quite, try another one'}</Verdict>
            {/* The sum of a score question is the answer itself, so it is told only after the right one */}
            {(answer.right || q.kind !== 'score') ? <p className={styles.why}>{answer.feedback}</p> : <p className={styles.why}>Take the link, add the word bonus, then multiply by the speed.</p>}
          </>
        )}
      </div>
      {answer?.right && <TeahouseButton size="sm" onClick={() => { setAt(at + 1); setPicked(null); }}>{at + 1 === QUIZ.length ? 'See your result' : 'Next question'}</TeahouseButton>}
      <SpeechNote />
    </>
  );
}
