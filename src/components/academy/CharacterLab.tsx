'use client';

import { useRef, useState } from 'react';
import { MahjongTile, TeahouseButton } from '@/components/teahouse';
import { clues, mood, answers, tryLink } from '@/lib/academy/characterClues';
import { linkTitle } from '@/lib/linkCategory';
import { explainSimply } from '@/lib/academy/judge';
import { stopSpeaking, speak, useSpeech, SPEECH_PROBLEM_TEXT } from '@/lib/academy/speech';
import { toToneMarks } from '@/lib/pinyin';
import styles from './characterLab.module.css';

export default function CharacterLab() {
  const [index, setIndex] = useState(0);
  const [pick, choose] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const { problem } = useSpeech();
  const item = clues[index];
  const done = index === clues.length;
  const correct = !done && pick === item.answer;
  const result = done && pick ? tryLink(pick) : null;
  function go(to:number) {
    stopSpeaking();
    setIndex(to); choose('');
    requestAnimationFrame(() => {heading.current?.focus({preventScroll:true}); heading.current?.scrollIntoView({block:'nearest'});});
  }
  return <section className={styles.lab} aria-label="How characters work">
    <small>{index+1} / {clues.length+1} · 汉字 · Chinese characters</small>
    <h3 tabIndex={-1} ref={heading}>{done ? 'Which words can follow?' : item.title}</h3>
    {done ? <>
      <p>Listen for qíng at the end of 心情. Try all four. Sharing a written part alone earns no points.</p>
      <div className={styles.row}><MahjongTile char="心"/><MahjongTile char="情" last/><TeahouseButton size="sm" variant="secondary" onClick={()=>speak(mood.simplified)}>Hear xīn qíng · mood</TeahouseButton></div>
      <div className={styles.grid}>
        {answers.map(w=><button key={w.simplified} aria-pressed={pick===w.simplified} data-wrong={pick===w.simplified && !result?.move.valid} onClick={()=>choose(w.simplified)}>
          <strong lang="zh-CN">{w.simplified}</strong>{toToneMarks(w.pinyin)}<br/>{w.english}
        </button>)}
      </div>
      <div role="status">{result && <p>{result.move.valid ? linkTitle(result.move.connectionType, result.move.baseScore) + '. ' : 'Try again. '}{explainSimply(mood,result)}</p>}</div>
      {pick && <TeahouseButton size="sm" onClick={()=>speak(pick)}>Hear {pick}</TeahouseButton>}
    </> : <>
      <p>{item.ask}</p>
      <div className={styles.row}>
        {('left' in item ? [null,item.part] : [item.part,null]).map(part=>
          <span className={styles.piece} key={part??'slot'}><strong lang="zh-CN">{part??(correct?pick:'?')}</strong>{part?item.hint:'piece'}</span>)}
        <span aria-hidden="true">→</span>
        <span key={index} className={styles.result}><MahjongTile char={item.target} last/>{item.reading}</span>
      </div>
      <div className={styles.grid}>{item.choices.map(([han,help])=>
        <button key={han} onClick={()=>choose(han)} aria-pressed={pick===han} data-wrong={pick===han && !correct}><strong lang="zh-CN">{han}</strong>{help}</button>)}</div>
      <div role="status">{pick && (correct ? <>
        <p><b>{item.target} · {item.meaning}.</b> {item.why}</p>
        <TeahouseButton size="sm" onClick={()=>speak(item.word)}>Hear {item.word} · {toToneMarks(item.pinyin)}</TeahouseButton>
        <p>{item.gloss}</p></> : <p>Look at the {'left' in item?'left':'right'} side of {item.target}. Compare its strokes with {pick} and try again.</p>)}</div>
    </>}
    {problem && <p role="status">{SPEECH_PROBLEM_TEXT[problem]}</p>}
    <div className={styles.row}>
      {index>0 && <TeahouseButton size="sm" variant="secondary" onClick={()=>go(index-1)}>Previous</TeahouseButton>}
      <TeahouseButton size="sm" variant={correct?'primary':'secondary'} onClick={()=>go(done?0:index+1)}>{done?'Replay':correct?'Continue':'Skip puzzle'}</TeahouseButton>
    </div>
  </section>;
}
