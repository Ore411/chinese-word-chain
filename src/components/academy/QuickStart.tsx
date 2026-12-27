'use client';

import { useState } from 'react';
import { TeahouseButton } from '@/components/teahouse';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { academyWord, explain, gloss, judge, QUICK_LENGTH, QUICK_START, QUICK_STEPS } from '@/lib/academy';
import { Heading, SpeechNote, Verdict, Word, WordChoices } from './parts';
import styles from './academy.module.css';

/** The player builds a chain of three words: 中国 → 国家 → 家人, or 中国 → 国王 → 王子. The word that was chosen is the word that is placed. */
export default function QuickStart() {
  const [chain, setChain] = useState<readonly string[]>([QUICK_START]);
  const [picked, setPicked] = useState<string | null>(null);
  const prev = chain[chain.length - 1];
  const step = chain.length < QUICK_LENGTH ? QUICK_STEPS.find(s => s.prev === prev) : undefined;
  const before = academyWord(prev);
  const judged = picked ? judge(before, picked) : null;
  const show = (words: readonly string[]) => { setChain(words); setPicked(null); };

  return (
    <>
      <p>MandoMino is a word chain. Every new word connects with the <b>last character</b> of the word before.</p>
      <ol className={styles.chain} aria-label="Your chain">
        {chain.map((word, w) => (
          <li key={word}>
            {w > 0 && <span className={styles.arrow} aria-hidden="true">→</span>}
            <Word word={word} mark={w === chain.length - 1 ? 'last' : undefined} />
          </li>
        ))}
      </ol>
      {step ? (
        <>
          <Heading>Which word can follow {prev}?</Heading>
          <WordChoices label={`Words to play on ${prev}`} words={step.choices} picked={picked} isRight={word => judge(before, word).move.valid} onPick={setPicked} />
          <div role="status">
            {judged && picked && (
              <>
                <p className={styles.why}><b>{judged.move.valid ? 'Yes!' : 'Not this one.'}</b> {explain(before, judged)}</p>
                {judged.move.valid ? <TeahouseButton size="sm" onClick={() => show([...chain, picked])}>Place {picked}</TeahouseButton> : <p>Look at the golden tile and try another word.</p>}
              </>
            )}
          </div>
        </>
      ) : (
        <div role="status">
          <Verdict right>You built your first chain!</Verdict>
          <p>{chain.map(word => gloss(word)?.meaning).join(', ')}: three words, and each picks up where the last one ended.</p>
          <TeahouseButton size="sm" variant="secondary" onClick={() => show([QUICK_START])}>Build another one</TeahouseButton>
        </div>
      )}
      <SpeechNote />
      <Heading>Typing Chinese</Heading>
      <p>In a game you type your words with a Pinyin keyboard: type <i>zhong</i> and pick <span lang="zh-CN">中</span>.</p>
      <PinyinInstructions className={styles.slip} />
    </>
  );
}
