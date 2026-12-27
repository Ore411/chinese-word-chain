'use client';

import { useEffect, useState } from 'react';
import { TeahouseButton } from '@/components/teahouse';
import { listening } from '@/lib/academy/listening';
import { gloss } from '@/lib/academy/gloss';
import { speak, stopSpeaking, useSpeech } from '@/lib/academy/speech';
import { Heading, WordChoices } from './parts';
import styles from './academy.module.css';

export default function Listening() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [played, setPlayed] = useState(false);
  const { problem, speaking } = useSpeech();
  const { target, options, clue, why } = listening[index];
  const correct = picked === target;
  useEffect(() => stopSpeaking, [index]);
  return <>
    <Heading>Which word did you hear?</Heading>
    <div className={styles.buttons}>
      <TeahouseButton size="sm" onClick={() => { setPlayed(true); speak(target); }}>
        {played ? 'Listen again' : 'Listen'} · {index+1} / {listening.length}
      </TeahouseButton>
    </div>
    {played && <>
      {problem && <p>Read the clue instead. {clue}</p>}
      <WordChoices label="Choose what you heard" words={options} picked={picked}
        isRight={word => word === target} onPick={setPicked} disabled={correct} />
      <div role="status">
        {correct ? <p><b>{target} · {gloss(target)?.pinyin} · {gloss(target)?.meaning}.</b> {why}</p>
        : picked && <p>You chose {gloss(picked)?.pinyin}. {clue} Try again.</p>}
      </div>
      {picked && <div className={styles.buttons}>
        {!correct && <TeahouseButton variant="secondary" size="sm" aria-pressed={speaking===picked} onClick={()=>speak(picked)}>Compare {picked}</TeahouseButton>}
        {correct && <TeahouseButton size="sm" onClick={() => {setPicked(null);setPlayed(false);setIndex((index+1)%listening.length);}}>
          {index===listening.length-1?'Practise again':'Next sound'}
        </TeahouseButton>}
      </div>}
    </>}
  </>;
}
