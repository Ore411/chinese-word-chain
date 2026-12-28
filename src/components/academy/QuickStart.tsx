'use client';

import { useRef, useState } from 'react';
import { TeahouseButton } from '@/components/teahouse';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { ContinuationRule } from '@/components/TeahouseTable';
import { academyWord, explainSimply, FINDING_STEPS, FINDING_WORD, gloss, judge, QUICK_LENGTH, QUICK_START, QUICK_STEPS } from '@/lib/academy';
import { continuationHint } from '@/lib/continuation';
import { MOVE_ERROR_TEXT } from '@/lib/gameRules';
import { linkTitle } from '@/lib/linkCategory';
import { Heading, Pager, SpeechNote, Verdict, Word, WordChoices } from './parts';
import styles from './academy.module.css';

/** In this order; exported for the render test */
export const PARTS = [BuildPart, FindPart, StuckPart, TypePart];

/** From the first tap to a word of one's own, in four short parts: build a chain, read the help on the table, know what to do when stuck, enter a word */
export default function QuickStart() {
  const [part, setPart] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const go = (to: number) => {
    setPart(to);
    // the buttons are at the end of a part, the next one begins above them
    requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start' }); });
  };
  const Part = PARTS[part];
  return (
    <>
      <div key={part} ref={top} tabIndex={-1} role="region" aria-label={`Quick Start, part ${part + 1} of ${PARTS.length}`} style={{ outline: 'none' }}>
        <Part />
      </div>
      <SpeechNote />
      <Pager name="Part" at={part} count={PARTS.length} onGo={go} />
    </>
  );
}

/** The player builds a chain of three words: 中国 → 国家 → 家人, or 中国 → 国王 → 王子. The word that was chosen is the word that is placed. */
function BuildPart() {
  const [chain, setChain] = useState<readonly string[]>([QUICK_START]);
  const [picked, setPicked] = useState<string | null>(null);
  const prev = chain[chain.length - 1];
  const step = chain.length < QUICK_LENGTH ? QUICK_STEPS.find(s => s.prev === prev) : undefined;
  const before = academyWord(prev);
  const judged = picked ? judge(before, picked) : null;
  const show = (words: readonly string[]) => { setChain(words); setPicked(null); };

  return (
    <>
      <p>MandoMino is a word chain. Take the <b>last character</b> of the word on the table, the golden tile. Make it the <b>first character</b> of a new word.</p>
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
                <p className={styles.why}><b>{judged.move.valid ? 'Yes!' : 'Not this one.'}</b> {judged.move.valid ? explainSimply(before, judged) : `Look for ${before.lastChar} at the front of a word.`}</p>
                {judged.move.valid && <TeahouseButton size="sm" onClick={() => show([...chain, picked])}>Place {picked}</TeahouseButton>}
              </>
            )}
          </div>
        </>
      ) : (
        <div role="status">
          <Verdict right>You built your first chain!</Verdict>
          <p>{chain.map(word => gloss(word)?.meaning).join(', ')}: each word starts with the character the last one ended with. The meanings do not have to match.</p>
          <TeahouseButton size="sm" variant="secondary" onClick={() => show([QUICK_START])}>Build another one</TeahouseButton>
        </div>
      )}
    </>
  );
}

/** The real help of the game table, read step by step on one word: the character, its sound, the related sounds on the stones */
function FindPart() {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const question = useRef<HTMLDivElement>(null);
  function goToStep(index: number) {
    setAt(index);
    setPicked(null);
    requestAnimationFrame(() => {
      question.current?.focus({ preventScroll: true });
      question.current?.scrollIntoView({ block: 'start' });
    });
  }
  const before = academyWord(FINDING_WORD);
  const hint = continuationHint(before.pinyin, before.lastChar)!;
  const step = FINDING_STEPS[at];
  const fits = (word: string) => { const { move } = judge(before, word); return move.valid && step.links.some(link => link === move.connectionType); };
  const right = picked !== null && fits(picked);
  const judged = picked ? judge(before, picked) : null;
  const last = at === FINDING_STEPS.length - 1;
  return (
    <>
      <Heading>Find a word of your own</Heading>
      <p>When there are no answer cards, use these three clues on the table.</p>
      <Word word={FINDING_WORD} mark="last" />
      <div ref={question} tabIndex={-1} className={styles.table}><ContinuationRule hint={hint} /></div>
      <div key={step.id}>
        <Heading>{step.title}</Heading>
        <p>{step.text}</p>
        {step.id === 'stones' && (
          <p>{hint.units.flatMap(u => u.finals.flatMap(final => u.initials.map(initial => `${initial} + ${final} = ${initial}${final}`))).join(', ')}</p>
        )}
        <p><b>{step.ask}</b></p>
        <WordChoices label={step.ask} words={step.choices} picked={picked} isRight={fits} onPick={setPicked} />
        <div role="status">
          {judged && <><Verdict right={right}>{right ? linkTitle(judged.move.connectionType, judged.move.baseScore) : 'Not this one'}</Verdict><p className={styles.why}>{explainSimply(before, judged)}</p></>}
          {right && last && <p>Look, listen, read the stones: that is the whole trick.</p>}
        </div>
      </div>
      <div className={styles.buttons}>
        {right && !last && <TeahouseButton size="sm" onClick={() => goToStep(at + 1)}>Next question</TeahouseButton>}
        {at > 0 && <TeahouseButton size="sm" variant="secondary" onClick={() => goToStep(0)}>Start with question 1</TeahouseButton>}
      </div>
    </>
  );
}

/** What to do with a word the player does not know, and the two moves that never work */
function StuckPart() {
  const before = academyWord(FINDING_WORD);
  const again = judge(before, FINDING_WORD).move.reason!;
  return (
    <>
      <Heading>You do not know the word?</Heading>
      <p>No problem. You only need its <b>last character</b>.</p>
      <ol className={styles.list} style={{ listStyle: 'decimal' }}>
        <li>Read the pinyin under the tiles. You need only the last syllable.</li>
        <li>Think of a word you know with this character, then with this sound, then with the stones.</li>
        <li>Not sure? Just try it. A refused word costs nothing, but the clock keeps running.</li>
      </ol>
      <Heading>Two moves never work</Heading>
      <ul className={styles.list}>
        <li><b>The same word again.</b> After <span lang="zh-CN">{FINDING_WORD}</span> you cannot play <span lang="zh-CN">{FINDING_WORD}</span>. The game says: “{MOVE_ERROR_TEXT[again]}”. Every word counts once per game.</li>
        <li><b>Only the last character.</b> After <span lang="zh-CN">{FINDING_WORD}</span> you cannot play <span lang="zh-CN">{before.lastChar}</span> alone. Add something to it: <span lang="zh-CN">机场</span> (jīchǎng, airport).</li>
      </ul>
    </>
  );
}

/** Two ways to enter a word: plain pinyin in the local games, a Chinese keyboard everywhere */
function TypePart() {
  return (
    <>
      <Heading>Enter your word</Heading>
      <p><b>Solo, Computer, Pass &amp; Play:</b> you need no Chinese keyboard.</p>
      <ol className={styles.list} style={{ listStyle: 'decimal' }}>
        <li>Type the whole word without tones and without a space: <b>guojia</b>. Press <b>Find</b>.</li>
        <li>Choose the word you mean: <span lang="zh-CN">国家</span> (guó jiā, country)</li>
        <li>Press Play.</li>
      </ol>
      <TeahouseButton size="sm" href="/academy/challenge">Try without choices</TeahouseButton>
      <p><b>Online:</b> you need a Chinese keyboard. Type <i>guojia</i> on it, pick <span lang="zh-CN">国家</span> and press Play. This is how you switch it on:</p>
      <PinyinInstructions className={styles.slip} />
      <p>A Chinese keyboard works in the local games too.</p>
    </>
  );
}
