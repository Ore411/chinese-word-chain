'use client';

import { useState } from 'react';
import KeyboardTip from '@/components/KeyboardTip';
import { TeahouseButton, TeahouseDialog, TeahouseSeats } from '@/components/teahouse';
import { moveBreakdown } from '@/lib/gameRules';
import { academyWord, judge, ONBOARDING_CHOICE, ONBOARDING_SCORE, ONBOARDING_STEPS, explainSimply, type OnboardingStep } from '@/lib/academy';
import { DEFAULT_TARGET_SCORE } from '@/lib/matchGoal';
import { useQuietRoom } from '@/lib/academy/quietRoom';
import { playTileClick } from '@/lib/sound';
import { STARTING_LIVES } from '@/lib/timeoutRules';
import Frame from './Frame';
import LinkCards from './LinkCards';
import { Feedback, SpeechNote, Word, WordChoices, WordPair } from './parts';
import SlideDeck, { Split, type Slide } from './SlideDeck';
import styles from './academy.module.css';

export interface OnboardingProps {
  /** Finished or skipped */
  onClose: () => void;
  /** The last step leads on to a menu */
  onMenu: (menu: 'training' | 'online') => void;
}

/** The welcome for new players: short steps with Back and Next below, Skip in the corner */
export default function Onboarding({ onClose, onMenu }: OnboardingProps) {
  useQuietRoom();
  const close = () => { playTileClick(); onClose(); };
  return (
    <TeahouseDialog open portal onClose={onClose} dismissible={false} scrollContent size="wide" title="Welcome">
      <Frame label="Welcome to MandoMino" right={{ text: 'Skip', onClick: close }}>
        <SlideDeck name="Welcome" onFinish={close} finishLabel="Close" slides={ONBOARDING_STEPS.map((step): Slide => ({
          id: step.id, title: step.title, layout: step.id === 'connect' ? 'top' : 'stack',
          parts: [...(step.text ? [<p key="text">{step.text}</p>] : []), <StepContent key="content" id={step.id} onClose={onClose} onMenu={onMenu} />],
        }))} />
      </Frame>
    </TeahouseDialog>
  );
}

function StepContent({ id, onClose, onMenu }: OnboardingProps & { id: OnboardingStep['id'] }) {
  switch (id) {
    case 'welcome': return <WordPair prev="中国" next="国家" />;
    case 'connect': return <ConnectStep />;
    case 'rules': return <LinkCards />;
    case 'points': {
      const { move } = judge(academyWord(ONBOARDING_SCORE.prev), ONBOARDING_SCORE.next, { seconds: ONBOARDING_SCORE.seconds });
      return (
        <Split>
          <>
            <div className={styles.table}><TeahouseSeats seats={[{ key: 'you', name: 'You', score: DEFAULT_TARGET_SCORE - move.totalScore, targetScore: DEFAULT_TARGET_SCORE, isYou: true, lives: STARTING_LIVES }]} /></div>
            <p>The hearts are your {STARTING_LIVES} lives. Running out of time costs one, a wrong word does not.</p>
          </>
          <p>Fast answers earn up to three times the points: <span lang="zh-CN">{ONBOARDING_SCORE.prev} → {ONBOARDING_SCORE.next}</span> with {ONBOARDING_SCORE.seconds} of 30 seconds left is <b>{moveBreakdown(move.baseScore, move.speedMultiplier, move.totalScore, move.bonusScore, move.bonusType)}</b></p>
        </Split>
      );
    }
    case 'keyboard': return <div className={styles.tip}><KeyboardTip /></div>;
    case 'start': return (
      <div className={styles.ways}>
        <TeahouseButton size="sm" href="/academy/match" onClick={onClose}>Play a guided match</TeahouseButton>
        <TeahouseButton size="sm" variant="secondary" onClick={() => { playTileClick(); onMenu('training'); }}>Training</TeahouseButton>
        <TeahouseButton size="sm" variant="secondary" onClick={() => { playTileClick(); onMenu('online'); }}>Play Online</TeahouseButton>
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
    <Split>
      <Word word={prev} mark="last" />
      <>
        <WordChoices label={`Words that may follow ${prev}`} words={choices} picked={picked} isRight={word => judge(before, word).move.valid} onPick={setPicked} />
        <div role="status">{judged && <Feedback right={judged.move.valid} title={judged.move.valid ? 'It connects!' : 'Try another one'}>{explainSimply(before, judged)}</Feedback>}</div>
        <SpeechNote />
      </>
    </Split>
  );
}
