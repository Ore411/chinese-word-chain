'use client';

import { useEffect, type ComponentType } from 'react';
import { TeahouseButton, TeahousePanel, TeahouseTileRow } from '@/components/teahouse';
import { CHAPTERS, nextChapter, type AcademyView, type ChapterId } from '@/lib/academy/chapters';
import { useQuietRoom } from '@/lib/academy/quietRoom';
import { stopSpeaking } from '@/lib/academy/speech';
import AcademyFilm from '@/components/academy/AcademyFilm';
import CharacterLab from '@/components/academy/CharacterLab';
import MatchingRules from './MatchingRules';
import MatchRules from './MatchRules';
import PhoneticsLab from './PhoneticsLab';
import Practice from './Practice';
import QuickStart from './QuickStart';
import RulesReference from './RulesReference';
import Scoring from './Scoring';
import ValidWords from './ValidWords';
import styles from './academy.module.css';

const ROOMS: Record<ChapterId | 'rules', ComponentType> = {
  'quick-start': QuickStart, 'characters': CharacterLab, 'matching': MatchingRules, 'words': ValidWords, 'scoring': Scoring, 'match': MatchRules, 'practice': Practice, 'phonetics': PhoneticsLab, 'rules': RulesReference,
};

export interface AcademyProps {
  view: AcademyView;
  onOpen: (view: AcademyView) => void;
  onReplayWelcome: () => void;
}

/** The Academy: a list of rooms, and the room that is open. Loaded only when How to Play is opened. */
export default function Academy({ view, onOpen, onReplayWelcome }: AcademyProps) {
  useQuietRoom();
  // No voice goes on talking after its room was left or the dialog was closed
  useEffect(() => stopSpeaking, [view]);

  if (view === 'menu') {
    return (
      <div className={styles.menu}>
        <p className={styles.intro}>New here? Open Quick Start, play a guided match, then try two moves on your own.</p>
        <div className={styles.startHere}>
          <TeahouseButton size="sm" href="/academy/match">Play a guided match</TeahouseButton>
          <TeahouseButton size="sm" variant="secondary" href="/academy/challenge">Try without choices</TeahouseButton>
          <AcademyFilm />
        </div>
        <ul className={styles.rooms} aria-label="Chapters">
          {CHAPTERS.map(c => <li key={c.id}><TeahouseTileRow tile={c.tile} title={c.title} text={c.text} onClick={() => onOpen(c.id)} /></li>)}
        </ul>
        <div className={styles.buttons}>
          <TeahouseButton size="sm" variant="secondary" onClick={() => onOpen('rules')}>All rules</TeahouseButton>
          <TeahouseButton size="sm" variant="secondary" onClick={onReplayWelcome}>Watch the welcome again</TeahouseButton>
        </div>
      </div>
    );
  }

  const Room = ROOMS[view];
  const next = nextChapter(view);
  const onward = next && <div className={styles.next}><TeahouseButton size="sm" variant="secondary" onClick={() => onOpen(next.id)}>Next · {next.title}</TeahouseButton></div>;
  // The character lab brings its own sheet of parchment
  if (view === 'characters') return <><Room />{onward}</>;
  return (
    <TeahousePanel variant="parchment" padding="md" className={styles.page}>
      <Room />
      {onward}
    </TeahousePanel>
  );
}
