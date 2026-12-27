'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { TeahouseDialog, TeahouseButton } from '@/components/teahouse';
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
 * "How to play": the MandoMino Academy in the shared teahouse dialog. This file is only the frame (title, scrolling page, buttons); the rooms are in
 * components/academy. The page scrolls inside the dialog, Chapters and Close stay in view below it.
 */
export default function HowToPlayDialog({ onClose, onReplayWelcome }: { onClose: () => void; onReplayWelcome: () => void }) {
  const [view, setView] = useState<AcademyView>('menu');
  const close = () => { playTileClick(); onClose(); };
  const open = (next: AcademyView) => { playTileClick(); setView(next); };
  const title = viewTitle(view);
  return (
    <TeahouseDialog
      open
      onClose={onClose}
      title={title}
      size="wide"
      scrollContent
      actions={(
        <div className={styles.bar}>
          {view !== 'menu' && <TeahouseButton variant="secondary" onClick={() => open('menu')}>Chapters</TeahouseButton>}
          <TeahouseButton onClick={close}>Close</TeahouseButton>
        </div>
      )}
    >
      {/* a new key for every room: it starts at the top, and the dialog moves the focus to it because the title changed */}
      <div key={view} className={styles.scroll} role="region" aria-label={title} tabIndex={0} data-autofocus>
        <Academy view={view} onOpen={open} onReplayWelcome={onReplayWelcome} />
      </div>
    </TeahouseDialog>
  );
}
