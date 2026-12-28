'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { TeahouseDialog } from '@/components/teahouse';
import Frame from '@/components/academy/Frame';
import { viewTitle, type AcademyView } from '@/lib/academy/chapters';
import { playTileClick } from '@/lib/sound';
import styles from './howToPlay.module.css';

/** Shown when the Academy could not be fetched (offline, or a new version was published in the meantime), instead of an error that takes the menu with it */
function Unavailable() {
  return <p className={styles.loading} role="alert">The Academy could not be loaded. Check your connection, reload the page and try again.</p>;
}

// The menu stays light: the lessons, their words and the film are fetched when the dialog opens
const Academy = dynamic(() => import('@/components/academy/Academy').catch(() => ({ default: Unavailable })), {
  ssr: false,
  loading: () => <p className={styles.loading} role="status">Opening the Academy…</p>,
});

/**
 * "How to play": the MandoMino Academy in the shared teahouse dialog. This file is only the frame (title, Chapters, Close); the rooms are in components/academy.
 * Every room is a deck of pages that brings its own Back, progress and Next, so nothing scrolls.
 */
export default function HowToPlayDialog({ onClose, onReplayWelcome }: { onClose: () => void; onReplayWelcome: () => void }) {
  const [view, setView] = useState<AcademyView>('menu');
  const close = () => { playTileClick(); onClose(); };
  const open = (next: AcademyView) => { playTileClick(); setView(next); };
  const title = viewTitle(view);
  return (
    <TeahouseDialog open portal onClose={onClose} title={title} size="wide" scrollContent>
      <Frame label={title} left={view === 'menu' ? undefined : { text: 'Chapters', onClick: () => open('menu') }} right={{ text: 'Close', onClick: close }}>
        <Academy view={view} onOpen={open} onClose={close} onReplayWelcome={onReplayWelcome} />
      </Frame>
    </TeahouseDialog>
  );
}
