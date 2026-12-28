'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { MahjongTile, TeahouseButton } from '@/components/teahouse';
import type { Level } from '@/lib/academy';
import { CHAPTERS, nextChapter, viewTitle, type AcademyView } from '@/lib/academy/chapters';
import SlideDeck, { type Slide, type SlideDeckProps } from './SlideDeck';
import styles from './academy.module.css';

export interface RoomControls {
  view: AcademyView;
  onOpen: (view: AcademyView) => void;
  /** The slide a deck was left on, by the name of the deck; kept while the Academy is open */
  places: Map<string, string>;
}

export const RoomContext = createContext<RoomControls>({ view: 'menu', onOpen: () => {}, places: new Map() });

export const useRoom = () => useContext(RoomContext);

/** The two depths of a chapter. After a change of depth the first page is shown, where the change was made. */
export function useLevel() {
  const [level, setLevel] = useState<Level>('beginner');
  const [start, setStart] = useState<string | undefined>(undefined);
  return { level, start, setLevel: (next: Level) => { setLevel(next); setStart('intro'); } };
}

/** The last page of a chapter; a chapter left there starts from the front again */
const COMPLETE = 'complete';

/** A deck that opens where it was left. */
export function RememberedDeck({ id, start, onFinish, ...deck }: Omit<SlideDeckProps, 'onPlace'> & { id: string }) {
  const { places } = useRoom();
  const onPlace = useCallback((slide: string) => { if (slide === COMPLETE) places.delete(id); else places.set(id, slide); }, [places, id]);
  return <SlideDeck {...deck} start={start ?? places.get(id)} onPlace={onPlace} onFinish={() => { places.delete(id); onFinish(); }} />;
}

/** The pages of a chapter and, at the end, what to do next. Back on the first page and Finish both lead to the chapters. */
export default function Chapter({ part, slides, more, start, onBack }: {
  /** Tells the decks of one chapter apart (Beginner, Detailed Explanation) */
  part?: string;
  slides: readonly Slide[];
  /** Another way on from the last page */
  more?: ReactNode;
  start?: string;
  onBack?: () => void;
}) {
  const { view, onOpen, places } = useRoom();
  const id = part ? `${view}:${part}` : view;
  const chapter = CHAPTERS.find(c => c.id === view);
  const next = nextChapter(view);
  const menu = () => onOpen('menu');
  const complete: Slide = {
    id: COMPLETE, title: 'Chapter complete',
    parts: [
      <div key="done" className={styles.complete}>
        <MahjongTile char={chapter?.tile ?? '好'} last />
        <p>Well done. {next ? 'Go on, or choose another chapter.' : 'The tables are waiting for you.'}</p>
        <div className={styles.buttons}>
          {next && <TeahouseButton size="sm" onClick={() => { places.delete(id); onOpen(next.id); }}>{next.title}</TeahouseButton>}
          {more}
          {!next && <TeahouseButton size="sm" href="/academy/match">Play a guided match</TeahouseButton>}
        </div>
      </div>,
    ],
  };
  return <RememberedDeck key={id} id={id} name={viewTitle(view)} slides={[...slides, complete]} start={start} onBack={onBack ?? menu} onFinish={menu} />;
}
