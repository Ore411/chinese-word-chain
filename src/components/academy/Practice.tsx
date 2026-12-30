'use client';

import { useState } from 'react';
import { TeahouseButton, TeahouseChoices } from '@/components/teahouse';
import { calcTimeBonus } from '@/lib/gameRules';
import { gloss, QUIZ, quizOptions, type QuizQuestion } from '@/lib/academy';
import { Feedback, LevelTabs, SpeechNote, Word, WordPair } from './parts';
import Chapter, { useLevel } from './Room';
import { Split, type Slide } from './SlideDeck';
import styles from './academy.module.css';

interface Answer { picked: string; /** Whether the first tap was right */ first: boolean }

/** A short round for each level, one question to a page. The first answer counts; every answer is explained. Nothing is stored. */
export default function Practice() {
  const { level, setLevel, start } = useLevel();
  const [answers, setAnswers] = useState<Readonly<Record<string, Answer>>>({});
  const [round, setRound] = useState(0);
  const questions = QUIZ.filter(q => q.level === level);
  const right = questions.filter(q => answers[q.id]?.first).length;
  const missed = questions.filter(q => !answers[q.id]?.first);
  const slides: Slide[] = [
    { id: 'intro', title: 'Short questions', parts: [
      <div key="intro"><LevelTabs value={level} onChange={setLevel} /><p>{questions.length} questions. Tap an answer to see why it fits or misses. Only your first try counts.</p><SpeechNote /></div>,
    ] },
    ...questions.map((q, i): Slide => ({
      id: q.id, title: q.ask, layout: 'top',
      parts: [<Question key="question" q={q} count={`Question ${i + 1} of ${questions.length}`} picked={answers[q.id]?.picked ?? null}
        onPick={(picked, isRight) => setAnswers({ ...answers, [q.id]: { picked, first: answers[q.id]?.first ?? isRight } })} />],
    })),
    { id: 'result', title: `${right} of ${questions.length} right on the first try`, parts: [
      <div key="result" className={styles.complete}>
        <p>{missed.length === 0 ? 'Everything right. The tables are waiting for you.' : 'Worth another look:'}</p>
        {missed.length > 0 && <ul className={styles.list}>{missed.map(q => <li key={q.id}>{q.skill}</li>)}</ul>}
        <TeahouseButton size="sm" variant="secondary" onClick={() => { setAnswers({}); setRound(round + 1); }}>Practise again</TeahouseButton>
      </div>,
    ] },
  ];
  return (
    <Chapter key={round} part={level} slides={slides} start={round > 0 ? 'intro' : start}
      more={level === 'beginner' && <TeahouseButton size="sm" variant="secondary" onClick={() => setLevel('detailed')}>Harder questions</TeahouseButton>} />
  );
}

function Question({ q, count, picked, onPick }: { q: QuizQuestion; count: string; picked: string | null; onPick: (label: string, right: boolean) => void }) {
  const options = quizOptions(q);
  const answer = options.find(o => o.label === picked);
  const withWords = q.kind === 'next' || q.kind === 'invalid';
  return (
    <Split>
      <>
        <p className={styles.count}>{count}{q.kind !== 'rule' && ` · ${q.skill}`}</p>
        {q.kind === 'score' || q.kind === 'rule' ? <WordPair prev={q.prev} next={q.next} /> : 'prev' in q && <Word word={q.prev} mark={q.kind === 'character' ? undefined : 'last'} />}
        {q.kind === 'score' && <p className={styles.ask}>{q.seconds} of 30 seconds are left: time bonus +{calcTimeBonus(q.seconds, 30)}.</p>}
      </>
      <>
        <TeahouseChoices
          className={options.length === 4 ? styles.two : styles.three}
          label={q.ask} layout="grid" value={picked} onChange={label => onPick(label, options.find(o => o.label === label)!.right)} lang={withWords || q.kind === 'character' ? 'zh-CN' : undefined}
          options={options.map(o => {
            const info = withWords ? gloss(o.label) : null;
            return { value: o.label, label: o.label, detail: info && <><span lang="zh-Latn-pinyin">{info.pinyin}</span><br />{info.meaning}</>, disabled: answer?.right, mark: o.label === picked ? (o.right ? 'right' as const : 'wrong' as const) : undefined };
          })}
        />
        <div role="status">
          {/* The sum of a score question is the answer itself, so it is told only after the right one */}
          {answer && <Feedback right={answer.right} title={answer.right ? 'Right' : 'Not quite, try another one'}>
            {answer.right || q.kind !== 'score' ? answer.feedback : q.level === 'beginner' ? 'Add the points for the matching tile and the time bonus.' : 'Add the link, the Chengyu bonus, the Advanced bonus and the time bonus.'}
          </Feedback>}
        </div>
      </>
    </Split>
  );
}
