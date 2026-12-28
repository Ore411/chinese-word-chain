'use client';

import { useState } from 'react';
import KeyboardTip from '@/components/KeyboardTip';
import { PinyinInstructions } from '@/components/PinyinNotice';
import { ContinuationRule } from '@/components/TeahouseTable';
import { TeahouseButton } from '@/components/teahouse';
import { academyWord, explainSimply, FINDING_STEPS, FINDING_WORD, gloss, judge, QUICK_LENGTH, QUICK_START, QUICK_STEPS, type FindingStep } from '@/lib/academy';
import { continuationHint } from '@/lib/continuation';
import { MOVE_ERROR_TEXT } from '@/lib/gameRules';
import { linkTitle } from '@/lib/linkCategory';
import { Feedback, SpeechNote, Word, WordChoices } from './parts';
import Chapter from './Room';
import { Split, type Slide } from './SlideDeck';
import styles from './academy.module.css';

/** The words a player has placed; where a page was skipped, the first word that fits stands in, so the next page always has a question */
function chainOf(picked: Readonly<Record<number, string>>): string[] {
  const chain = [QUICK_START];
  for (let i = 0; chain.length < QUICK_LENGTH; i++) {
    const before = academyWord(chain[i]);
    const fits = (word: string) => judge(before, word).move.valid;
    const step = QUICK_STEPS.find(s => s.prev === chain[i])!;
    chain.push(picked[i] && step.choices.includes(picked[i]) && fits(picked[i]) ? picked[i] : step.choices.find(fits)!);
  }
  return chain;
}

/** From the first tap to a word of one's own: build a chain, read the help on the table, know what to do when stuck, enter a word */
export default function QuickStart() {
  const [picked, setPicked] = useState<Readonly<Record<number, string>>>({});
  const [found, setFound] = useState<Readonly<Record<string, string>>>({});
  const chain = chainOf(picked);
  const before = academyWord(FINDING_WORD);
  const hint = continuationHint(before.pinyin, before.lastChar)!;
  const again = judge(before, FINDING_WORD).move.reason!;

  const build: Slide[] = chain.slice(0, -1).map((prev, i) => ({
    id: `build-${i}`, title: `Which word can follow ${prev}?`, layout: 'top',
    parts: [<BuildStep key="step" chain={chain.slice(0, i + 1)} picked={picked[i] ?? null} onPick={word => setPicked(i === 0 ? { 0: word } : { ...picked, [i]: word })} />],
  }));
  const find: Slide[] = FINDING_STEPS.map(step => ({
    id: `find-${step.id}`, title: step.title, layout: 'top',
    parts: [<FindStep key="step" step={step} picked={found[step.id] ?? null} onPick={word => setFound({ ...found, [step.id]: word })} />],
  }));

  return (
    <Chapter slides={[
      { id: 'idea', title: 'A chain of words', parts: [
        <div key="idea">
          <Word word={QUICK_START} mark="last" />
          <p>Take the <b>last character</b>, the golden tile. Make it the <b>first character</b> of a new word.</p>
          <SpeechNote />
        </div>,
      ] },
      ...build,
      { id: 'built', title: 'Your first chain', parts: [
        <div key="built">
          <Chain words={chain} />
          <p>Each word starts with the character the last one ended with. The meanings do not have to match.</p>
          <div className={styles.buttons}><TeahouseButton size="sm" variant="secondary" onClick={() => setPicked({})}>Clear my answers</TeahouseButton></div>
        </div>,
      ] },
      { id: 'clues', title: 'Find a word of your own', parts: [
        <Split key="clues">
          <Word word={FINDING_WORD} mark="last" />
          <><p>The table gives you three clues: the character, its sound and these stones.</p><div className={styles.table}><ContinuationRule hint={hint} /></div></>
        </Split>,
      ] },
      ...find,
      { id: 'stuck', title: 'You do not know the word?', parts: [
        <p key="need">You only need its <b>last character</b>.</p>,
        <ol key="steps" className={styles.numbers}>
          <li>Read the pinyin under the last tile.</li>
          <li>Think of a word with this character, then with this sound, then with the stones.</li>
          <li>Not sure? Just try it. A refused word costs nothing, but the clock keeps running.</li>
        </ol>,
      ] },
      { id: 'never', title: 'Two moves never work', parts: [
        <p key="same"><b>The same word again.</b> After <span lang="zh-CN">{FINDING_WORD}</span> you cannot play <span lang="zh-CN">{FINDING_WORD}</span>. The game says: “{MOVE_ERROR_TEXT[again]}”.</p>,
        <p key="copy"><b>Only the last character.</b> After <span lang="zh-CN">{FINDING_WORD}</span> you cannot play <span lang="zh-CN">{before.lastChar}</span> alone. Add something to it: <span lang="zh-CN">机场</span> (jīchǎng, airport).</p>,
      ] },
      { id: 'type', title: 'Enter your word', parts: [
        <p key="local"><b>Solo, Computer, Pass &amp; Play:</b> you need no Chinese keyboard.</p>,
        <ol key="steps" className={styles.numbers}>
          <li>Type the whole word without tones and without a space: <b>guojia</b>. Tap <b>Find</b>.</li>
          <li>Choose the word you mean: <span lang="zh-CN">国家</span> (guó jiā, country).</li>
          <li>Tap <b>Play</b>.</li>
        </ol>,
        <p key="enter"><b>Use the Find button.</b> The Enter key only plays Chinese characters. It clears Latin letters and shows a short tip. You lose no points and no life.</p>,
      ] },
      { id: 'umlaut', title: 'How to type ü', parts: [<div key="tip" className={styles.tip}><KeyboardTip /></div>] },
      { id: 'online', title: 'Playing online', parts: [
        <p key="need"><b>Online:</b> you need a Chinese keyboard. Type <i>guojia</i> on it, pick <span lang="zh-CN">国家</span> and tap Play. It works in the local games too.</p>,
        <div key="how"><p>This is how you switch it on:</p><PinyinInstructions className={styles.slip} /></div>,
      ] },
    ]} more={<TeahouseButton size="sm" variant="secondary" href="/academy/challenge">Try without choices</TeahouseButton>} />
  );
}

function Chain({ words }: { words: readonly string[] }) {
  return (
    <ol className={styles.chain} aria-label="Your chain">
      {words.map((word, w) => (
        <li key={word}>
          {w > 0 && <span className={styles.arrow} aria-hidden="true">→</span>}
          <Word word={word} mark={w === words.length - 1 ? 'last' : undefined} small={words.length > 1} />
        </li>
      ))}
    </ol>
  );
}

/** One link of the chain. The word that was chosen is the word that is placed on the next page. */
function BuildStep({ chain, picked, onPick }: { chain: readonly string[]; picked: string | null; onPick: (word: string) => void }) {
  const prev = chain[chain.length - 1];
  const before = academyWord(prev);
  const judged = picked ? judge(before, picked) : null;
  return (
    <Split>
      <Chain words={chain} />
      <>
        <WordChoices label={`Words to play on ${prev}`} words={QUICK_STEPS.find(s => s.prev === prev)!.choices} picked={picked} isRight={word => judge(before, word).move.valid} onPick={onPick} />
        <div role="status">{judged && picked && <Feedback right={judged.move.valid} title={judged.move.valid ? `${gloss(picked)?.pinyin}: it connects!` : 'Try another one'}>{judged.move.valid ? explainSimply(before, judged) : `Look for ${before.lastChar} at the front of a word.`}</Feedback>}</div>
      </>
    </Split>
  );
}

/** One of the three clues of the game table, tried out on one word */
function FindStep({ step, picked, onPick }: { step: FindingStep; picked: string | null; onPick: (word: string) => void }) {
  const before = academyWord(FINDING_WORD);
  const hint = continuationHint(before.pinyin, before.lastChar)!;
  const fits = (word: string) => { const { move } = judge(before, word); return move.valid && step.links.some(link => link === move.connectionType); };
  const judged = picked ? judge(before, picked) : null;
  const right = picked !== null && fits(picked);
  return (
    <Split>
      <>
        <p className={styles.ask}>{step.text}</p>
        {step.id === 'stones' ? <div className={styles.table}><ContinuationRule hint={hint} /></div> : <Word word={FINDING_WORD} mark="last" />}
      </>
      <>
        <p className={styles.ask}><b>{step.ask}</b></p>
        <WordChoices label={step.ask} words={step.choices} picked={picked} isRight={fits} onPick={onPick} />
        <div role="status">{judged && <Feedback right={right} title={right ? linkTitle(judged.move.connectionType, judged.move.baseScore) : 'Try another one'}>{explainSimply(before, judged)}</Feedback>}</div>
      </>
    </Split>
  );
}
