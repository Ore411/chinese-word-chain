'use client';

import { useState, type ComponentType } from 'react';
import { TeahouseButton, TeahouseTileRow } from '@/components/teahouse';
import { CHAPTERS, type AcademyView, type ChapterId } from '@/lib/academy/chapters';
import { useQuietRoom } from '@/lib/academy/quietRoom';
import AcademyFilm from '@/components/academy/AcademyFilm';
import CharacterLab from '@/components/academy/CharacterLab';
import MatchingRules from './MatchingRules';
import MatchRules from './MatchRules';
import PhoneticsLab from './PhoneticsLab';
import Practice from './Practice';
import QuickStart from './QuickStart';
import { RememberedDeck, RoomContext, useRoom } from './Room';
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
  onClose: () => void;
  onReplayWelcome: () => void;
}

/** The Academy: the pages of the menu, or the pages of the room that is open. Loaded only when How to Play is opened. Every deck opens again where it was left. */
export default function Academy({ view, onOpen, onClose, onReplayWelcome }: AcademyProps) {
  useQuietRoom();
  const [places] = useState(() => new Map<string, string>());
  const Room = view === 'menu' ? null : ROOMS[view];
  return (
    <RoomContext.Provider value={{ view, onOpen, places }}>
      {Room ? <Room key={view} /> : <Menu onClose={onClose} onReplayWelcome={onReplayWelcome} />}
    </RoomContext.Provider>
  );
}

function Menu({ onClose, onReplayWelcome }: { onClose: () => void; onReplayWelcome: () => void }) {
  const { onOpen } = useRoom();
  // A new film for every visit to its page: turning the page also stops it
  const [filmVisit, setFilmVisit] = useState(0);
  return (
    <RememberedDeck id="menu" name="Academy menu" wood onFinish={onClose} finishLabel="Close" onTurn={() => setFilmVisit(n => n + 1)} slides={[
      { id: 'start', title: 'Start here', parts: [
        <p key="intro">New here? Open Quick Start, play a guided match, then try two moves on your own.</p>,
        <div key="ways" className={styles.ways}>
          <TeahouseButton size="sm" onClick={() => onOpen('quick-start')}>Quick Start</TeahouseButton>
          <TeahouseButton size="sm" variant="secondary" href="/academy/match">Play a guided match</TeahouseButton>
          <TeahouseButton size="sm" variant="secondary" href="/academy/challenge">Try without choices</TeahouseButton>
        </div>,
      ] },
      { id: 'chapters', title: 'Chapters', layout: 'grid', parts: CHAPTERS.map(c => <TeahouseTileRow key={c.id} tile={c.tile} title={c.title} text={c.text} onClick={() => onOpen(c.id)} />) },
      { id: 'more', title: 'Film and all rules', parts: [
        <AcademyFilm key={filmVisit}>
          <TeahouseButton size="sm" variant="secondary" onClick={() => onOpen('rules')}>All rules</TeahouseButton>
          <TeahouseButton size="sm" variant="secondary" onClick={onReplayWelcome}>Watch the welcome again</TeahouseButton>
        </AcademyFilm>,
      ] },
    ]} />
  );
}
