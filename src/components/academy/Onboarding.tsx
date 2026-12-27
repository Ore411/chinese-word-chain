'use client';

import { useEffect, useState } from 'react';
import { TeahouseButton, TeahouseDialog, TeahousePanel, TeahouseProgress, TeahouseSeats } from '@/components/teahouse';
import { moveBreakdown } from '@/lib/gameRules';
import { academyWord, explain, gloss, judge, ONBOARDING_CHOICE, ONBOARDING_MOVE_NAMES, ONBOARDING_MOVES, ONBOARDING_SCORE, ONBOARDING_STEPS, type OnboardingStep } from '@/lib/academy';
import { useQuietRoom } from '@/lib/academy/quietRoom';
import { stopSpeaking } from '@/lib/academy/speech';
import { playTileClick } from '@/lib/sound';
import { STARTING_LIVES } from '@/lib/timeoutRules';
import { Pinyin, SpeechNote, Verdict, Word, WordChoices } from './parts';
import styles from './academy.module.css';

export interface OnboardingProps {
  /** Finished or skipped */
  onClose: () => void;
  /** The last step leads on to a menu */
  onMenu: (menu: 'training' | 'online') => void;
}

/** The welcome for new players: five short steps with Skip, Back and Next */
export default function Onboarding({ onClose, onMenu }: OnboardingProps) {
  const [at, setAt] = useState(0);
  useQuietRoom();
  const step = ONBOARDING_STEPS[at];
  const last = at === ONBOARDING_STEPS.length - 1;
  useEffect(() => stopSpeaking, [at]);
  const go = (to: number) => { playTileClick(); setAt(to); };
  const skip = () => { playTileClick(); onClose(); };
  return (
    <TeahouseDialog
      open
      onClose={onClose}
      dismissible={false}
      scrollContent
      title={step.title}
      actions={(
        <div className={styles.steps}>
          <TeahouseButton size="sm" variant="secondary" onClick={skip}>{last ? 'Close' : 'Skip'}</TeahouseButton>
          {at > 0 && <TeahouseButton size="sm" variant="secondary" onClick={() => go(at - 1)}>Back</TeahouseButton>}
          {!last && <TeahouseButton size="sm" data-autofocus onClick={() => go(at + 1)}>Next</TeahouseButton>}
        </div>
      )}
    >
      <div className={styles.welcome} key={step.id}>
        <div className={styles.progress}>
          <TeahouseProgress value={(at + 1) / ONBOARDING_STEPS.length} label="Progress of the welcome" />
          <span>Step {at + 1} of {ONBOARDING_STEPS.length}</span>
        </div>
        <TeahousePanel variant="parchment" padding="sm" className={styles.page}>
          <p>{step.text}</p>
          <StepContent id={step.id} onClose={onClose} onMenu={onMenu} />
        </TeahousePanel>
      </div>
    </TeahouseDialog>
  );
}

function StepContent({ id, onClose, onMenu }: OnboardingProps & { id: OnboardingStep['id'] }) {
  switch (id) {
    case 'welcome': return (
      <div className={styles.moveWords}>
        <Word word="中国" mark="last" sound={false} />
        <span className={styles.arrow} role="img" aria-label="then">→</span>
        <Word word="国家" mark="first" sound={false} />
      </div>
    );
    case 'connect': return <ConnectStep />;
    case 'rules': return (
      <ul className={styles.moves}>
        {ONBOARDING_MOVES.map((m, i) => {
          const prev = academyWord(m.prev);
          const { entry, move } = judge(prev, m.next);
          return (
            <li key={m.prev}>
              <span>
                <b>{ONBOARDING_MOVE_NAMES[i]}</b><br />
                <span className={styles.han} lang="zh-CN">{m.prev} → {m.next}</span><br />
                <Pinyin entry={prev} mark="last" /> → {entry && <Pinyin entry={entry} mark="first" />}<br />
                <span className={styles.meaning}>{gloss(m.prev)?.meaning} → {gloss(m.next)?.meaning}</span>
              </span>
              <span className={styles.points} aria-label={`${move.baseScore} points`}>+{move.baseScore}</span>
            </li>
          );
        })}
      </ul>
    );
    case 'points': {
      const { move } = judge(academyWord(ONBOARDING_SCORE.prev), ONBOARDING_SCORE.next, { seconds: ONBOARDING_SCORE.seconds });
      return (
        <>
          <TeahouseProgress tone="timer" value={ONBOARDING_SCORE.seconds / 30} label="Time left on the clock" />
          <p className={styles.why}><span lang="zh-CN">{ONBOARDING_SCORE.prev} → {ONBOARDING_SCORE.next}</span> with {ONBOARDING_SCORE.seconds} of 30 seconds left:<br /><b>{moveBreakdown(move.baseScore, move.speedMultiplier, move.totalScore, move.bonusScore, move.bonusType)}</b></p>
          <div className={styles.table}><TeahouseSeats seats={[{ key: 'you', name: 'You', score: move.totalScore, isYou: true, lives: STARTING_LIVES }]} /></div>
          <p>The hearts are your {STARTING_LIVES} lives.</p>
        </>
      );
    }
    case 'start': return (
      <div className={styles.buttons}>
        <TeahouseButton fullWidth data-autofocus href="/academy/match" onClick={onClose}>Play a guided match</TeahouseButton>
        <TeahouseButton size="sm" fullWidth variant="secondary" onClick={() => { playTileClick(); onMenu('training'); }}>Training</TeahouseButton>
        <TeahouseButton size="sm" fullWidth variant="secondary" onClick={() => { playTileClick(); onMenu('online'); }}>Play Online</TeahouseButton>
      </div>
    );
  }
}

function ConnectStep() {
  const [picked, setPicked] = useState<string | null>(null);
  const { prev, choices } = ONBOARDING_CHOICE;
  const before = academyWord(prev);
  const judged = picked ? judge(before, picked) : null;
  return (
    <>
      <Word word={prev} mark="last" />
      <WordChoices label={`Words that may follow ${prev}`} words={choices} picked={picked} isRight={word => judge(before, word).move.valid} onPick={setPicked} />
      <div role="status">{judged && <><Verdict right={judged.move.valid}>{judged.move.valid ? 'It connects!' : 'Try another one'}</Verdict><p className={styles.why}>{explain(before, judged)}</p></>}</div>
      <SpeechNote />
    </>
  );
}
