'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import MoveFeedback, { MOVE_ERROR_TEXT } from '@/components/MoveFeedback';
import LessonMenu, { ChoicePages } from './LessonMenu';
import IndependentPlay from './IndependentPlay';
import ScorePopup from '@/components/ScorePopup';
import TeahouseTable from '@/components/TeahouseTable';
import { TeahouseButton, TeahouseDialog, TeahouseNotification } from '@/components/teahouse';
import type { ChainEntry } from '@/hooks/useGameState';
import { academyWord, explainSimply, judge, LESSONS, lessonTimeout, reachesGoal, type Judgement } from '@/lib/academy';
import { clockCue } from '@/lib/countdownSound';
import { loadDictionary, lookupWord } from '@/lib/dictionary';
import { calcSpeedMultiplier, moveBreakdown, type WordEntry } from '@/lib/gameRules';
import { linkTitle } from '@/lib/linkCategory';
import { isSubmitEnter } from '@/lib/ime';
import { playCountdownTick, playMoveReward, playSound, playTileClick, playTimeoutGong } from '@/lib/sound';
import { STARTING_LIVES } from '@/lib/timeoutRules';
import { buildHistory } from '@/lib/wordHistory';
import { gloss } from '@/lib/academy/gloss';
import { stopSpeaking } from '@/lib/academy/speech';
import { toToneMarks } from '@/lib/pinyin';
import { formatDefinition } from '@/lib/definition';
import Frame from './Frame';
import { SpeakButton, SpeechNote, WordChoices } from './parts';
import SlideDeck from './SlideDeck';
import styles from './guidedMatch.module.css';
import looks from './academy.module.css';

const TURN = 30;
/** Lessons without a clock are scored as if half of the time were left: ×2 */
const CALM_SECONDS = 15;

const opening = (at: number): ChainEntry => ({ word: academyWord(LESSONS[at].start), playedBy: 'start', score: 0, connectionType: '', speedMultiplier: 1 });

type Said =
  | { kind: 'task' }
  | { kind: 'refused' | 'other' | 'done'; prev: WordEntry; judged: Judgement }
  | { kind: 'timeout'; refilled: boolean }
  | { kind: 'offline' };

/**
 * Six lessons at the real game table. Any word of the dictionary that reaches the goal is accepted, typed or tapped. The clock runs in the last lesson only.
 * Nothing is saved: no score, no words, no statistics.
 */
export default function GuidedMatch() {
  const router = useRouter();
  const [at, setAt] = useState(0);
  const [chain, setChain] = useState<ChainEntry[]>(() => [opening(0)]);
  const [said, setSaid] = useState<Said>({ kind: 'task' });
  const [picked, setPicked] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [hints, setHints] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [seconds, setSeconds] = useState(TURN);
  const [reviewing, setReviewing] = useState(false);
  const [running, setRunning] = useState(false);
  const [trial,setTrial] = useState(false);
  const [finished, setFinished] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const lesson = LESSONS[at];
  const played = chain.filter(item => item.playedBy === 0);
  useEffect(() => stopSpeaking, [finished, at]);
  const done = said.kind === 'done';
  const waiting = lesson.clock === true && !running && !done;   // the clock lesson starts when the player says so
  const locked = busy || done || waiting;
  const current = chain[chain.length - 1];
  const score = chain.reduce((sum, e) => sum + e.score, 0);

  useEffect(() => {
    if (!running || busy || reviewing) return;
    const timer = setTimeout(() => {
      const next = seconds - 1;
      const cue = clockCue(next);
      if (cue === 'tick') playCountdownTick();
      if (next > 0) { setSeconds(next); return; }
      playTimeoutGong();
      const after = lessonTimeout(lives, STARTING_LIVES);
      setLives(after.lives);
      setSaid({ kind: 'timeout', refilled: after.refilled });
      setSeconds(TURN);
      setRunning(false);
      setPicked(null);
      setInput('');
    }, 1000);
    return () => clearTimeout(timer);
  }, [running, busy, seconds, lives, reviewing]);

  const begin = (to: number, fresh = false) => {
    setAt(to);
    setChain(old => (fresh ? [opening(to)] : [...old, opening(to)]));
    setSaid({ kind: 'task' });
    setPicked(null); setInput(''); setHints(0); setWrong(0); setSeconds(TURN); setRunning(false);
    if (fresh) { setLives(STARTING_LIVES); setFinished(false); }
  };

  const play = async (typed: string) => {
    if (locked || !typed.trim()) return;
    const prev = current.word;
    // the clock stands while a word is looked up, so the time that counts is the time of the tap
    const options = { used: chain.map(e => e.word.simplified), seconds: lesson.clock ? seconds : CALM_SECONDS, turnSeconds: TURN };
    let judged = judge(prev, typed, options);
    if (judged.move.reason === 'not-found' && !lesson.choices.includes(typed)) {
      // Not in the small extract: ask the whole dictionary, which is fetched the first time it is needed
      setBusy(true);
      try {
        await loadDictionary();
        judged = judge(prev, typed, { ...options, lookup: lookupWord });
      } catch {
        setSaid({ kind: 'offline' });
        setBusy(false);
        return;
      }
      setBusy(false);
    }
    const { entry, move } = judged;
    setInput('');
    if (!entry || !move.valid) {
      playSound('wrong');
      setWrong(n => n + 1);
      setSaid({ kind: 'refused', prev, judged });
      return;
    }
    if (!reachesGoal(lesson.id, move, entry)) { setSaid({ kind: 'other', prev, judged }); return; }
    playMoveReward(move);
    setRunning(false);
    setChain([...chain, { word: entry, playedBy: 0, score: move.totalScore, connectionType: move.connectionType, speedMultiplier: move.speedMultiplier, bonusScore: move.bonusScore, bonusType: move.bonusType }]);
    setSaid({ kind: 'done', prev, judged });
  };

  /** Jade only for a word that reaches the goal of the lesson; a word that connects in another way is explained, but it is not the answer */
  const isRight = (word: string) => {
    const { entry, move } = judge(current.word, word, { used: chain.map(e => e.word.simplified) });
    return entry !== null && reachesGoal(lesson.id, move, entry);
  };

  if (trial) return <IndependentPlay back={() => setTrial(false)} />;

  const coach = (
    <div className={styles.coach} data-lesson={lesson.id}>
      <p aria-live="polite"><b>{done ? 'Well done.' : `${lesson.title}.`}</b> {said.kind === 'done' ? explainSimply(said.prev, said.judged) : lesson.task}</p>
      {!done && !running && !hints && said.kind === 'task' && <p className={styles.calm}>{waiting ? 'The clock is paused until you start it.' : `No time limit. Tap a word or type your own. Practice points ×${calcSpeedMultiplier(CALM_SECONDS, TURN)}.`}</p>}
      {said.kind === 'refused' && <p role="status">{explainSimply(said.prev, said.judged)}</p>}
      {!done && hints > 0 && said.kind === 'task' && <p role="status">Hint: {lesson.hints[hints - 1]}</p>}
    </div>
  );

  return (
    <>
      <ScorePopup key={at} mode="solo" chain={chain} />
      <TeahouseTable StudyMenu={LessonMenu} ChoicePages={ChoicePages} onStudyMenu={setReviewing} localPinyin untimed={!lesson.clock}
        subtitle={`Lesson ${at + 1} of ${LESSONS.length}`}
        seats={[{ key: 'you', name: 'You', score, isMe: true, active: true, lives: lesson.clock ? lives : undefined }]}
        timeRemaining={lesson.clock ? seconds : CALM_SECONDS}
        timerPaused={!running}
        turnSeconds={TURN}
        current={current.word} teachingMeaning={gloss(current.word.simplified)?.meaning}
        history={buildHistory(chain, () => 'You')}
        input={input}
        inputRef={inputRef}
        placeholder={busy ? 'Looking…' : 'Chinese or pinyin…'}
        inputDisabled={locked}
        onInput={setInput}
        onKey={e => { if (isSubmitEnter(e, false, -1)) void play(input.trim()); }}
        onPlay={() => void play(input.trim())}
        onLeave={() => { playTileClick(); router.push('/'); }}
        wrong={wrong || null}
        notice={<>{coach}<Notice said={said} other={lesson.other} /></>}
        footer={(
          <div className={`${styles.answers} typing:hidden`}>
            {!done && <WordChoices label="Words you can play" words={lesson.choices} picked={picked} isRight={isRight} disabled={locked} onPick={word => { setPicked(word); void play(word); }} />}
            <div className={styles.coachRow}>
              {done && <TeahouseButton size="sm" onClick={() => { playTileClick(); if (at + 1 === LESSONS.length) setFinished(true); else begin(at + 1); }}>{at + 1 === LESSONS.length ? 'Finish' : 'Next lesson'}</TeahouseButton>}
              {waiting && <TeahouseButton size="sm" onClick={() => { setSaid({ kind: 'task' }); setSeconds(TURN); setRunning(true); }}>Start the clock</TeahouseButton>}
              {running && seconds > 4 && <TeahouseButton size="sm" variant="secondary" onClick={() => setSeconds(4)}>Last 3 seconds</TeahouseButton>}
              {!done && !waiting && !busy && hints < lesson.hints.length && <TeahouseButton size="sm" variant="secondary" onClick={() => { setHints(hints + 1); setSaid({ kind: 'task' }); }}>{hints === 0 ? 'Hint' : 'Another hint'}</TeahouseButton>}
              {!lesson.clock && !busy && !done && <TeahouseButton size="sm" variant="secondary" onClick={() => begin(at + 1)}>Skip lesson</TeahouseButton>}
            </div>
          </div>
        )}
      />
      <TeahouseDialog open={finished} portal onClose={() => setFinished(false)} dismissible={false} scrollContent title="Guided match">
        <Frame label="Your guided match" right={{ text: 'Close', onClick: () => setFinished(false) }}>
          <SlideDeck name="Your guided match" onFinish={() => { playTileClick(); router.push('/'); }} finishLabel="Menu" slides={[
            { id: 'result', title: played.length === LESSONS.length ? 'Six lessons solved' : 'Your practice so far', parts: [
              <p key="sum">{played.length} of {LESSONS.length} lessons solved · {score} practice points. Nothing was saved.</p>,
              <p key="next">Can you make two links without answer cards? Try it at your own pace before playing against the clock.</p>,
              <div key="ways" className={looks.ways}>
                <TeahouseButton size="sm" onClick={() => { stopSpeaking(); setTrial(true); }}>Try without choices</TeahouseButton>
                <TeahouseButton size="sm" variant="secondary" onClick={() => begin(0, true)}>Play again</TeahouseButton>
              </div>,
            ] },
            ...(played.length > 0 ? [{ id: 'words', title: 'Your words', layout: 'grid' as const, parts: [
              ...played.map(({ word }) => (
                <div key={word.simplified} className={styles.played}>
                  <span><b lang="zh-CN">{word.simplified}</b> · {toToneMarks(word.pinyin)}<br />{gloss(word.simplified)?.meaning ?? formatDefinition(word.english, 1)}</span>
                  <SpeakButton word={word.simplified} />
                </div>
              )),
              <SpeechNote key="note" />,
            ] }] : []),
          ]} />
        </Frame>
      </TeahouseDialog>
    </>
  );
}

function Notice({ said, other }: { said: Said; other: string }) {
  switch (said.kind) {
    case 'task': return null;
    case 'offline': return <TeahouseNotification compact tone="error" title="The dictionary could not be loaded">Try again, or tap one of the words below.</TeahouseNotification>;
    case 'timeout': return (
      <TeahouseNotification compact tone="error" title="Time is up: one life lost">
        {said.refilled ? 'Last life. A match ends here. In practice you get all three back.' : 'Start the clock and try again.'}
      </TeahouseNotification>
    );
    case 'refused': return <MoveFeedback title={MOVE_ERROR_TEXT[said.judged.move.reason ?? 'no-connection']} />;
    case 'other': return <TeahouseNotification compact title={`${said.judged.entry!.simplified} connects too`}>{other}</TeahouseNotification>;
    case 'done': {
      const { move } = said.judged;
      return <MoveFeedback title={linkTitle(move.connectionType, move.baseScore)} score={move.totalScore}>{moveBreakdown(move.baseScore, move.speedMultiplier, move.totalScore, move.bonusScore, move.bonusType)}</MoveFeedback>;
    }
  }
}
