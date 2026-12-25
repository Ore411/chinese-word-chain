'use client';

import { useState } from 'react';
import { TeahouseDialog, TeahouseButton, TeahouseToggle } from '@/components/teahouse';
import { setMusicMuted, useMusicMuted } from '@/components/MenuMusic';
import { playTileClick } from '@/lib/sound';
import styles from './settingsDialog.module.css';

/**
 * Settings: the shared teahouse dialog with the two shared switches, background music and sound effects, each with its state
 * written out. Where the settings are kept has not changed: the music uses the same store as the music button on the menu
 * (so the button shows the same state after closing), the sound effects the `soundMuted` entry. The credits and links are as before.
 */
export default function SettingsDialog({ onClose }: { onClose: () => void }) {
  const musicMuted = useMusicMuted();
  const [effectsOff, setEffectsOff] = useState(() => typeof window !== 'undefined' && localStorage.getItem('soundMuted') === '1');
  const close = () => { playTileClick(); onClose(); };
  return (
    <TeahouseDialog
      open
      onClose={onClose}
      title="Settings"
      actions={<TeahouseButton data-autofocus className={styles.close} onClick={close}>Close</TeahouseButton>}
    >
      <div className={styles.toggles}>
        <TeahouseToggle showState checked={!musicMuted} onChange={on => { playTileClick(); setMusicMuted(!on); }}>Background music</TeahouseToggle>
        <TeahouseToggle showState checked={!effectsOff} onChange={on => { playTileClick(); setEffectsOff(!on); localStorage.setItem('soundMuted', on ? '0' : '1'); }}>Sound effects</TeahouseToggle>
      </div>
      <div className={styles.credits}>
        <p>Music: “A Peaceful Morning” by kaazoom, via Pixabay. Dictionary: CC-CEDICT.</p>
        <p>
          MandoMino Chengyu Lexicon · 成语词典. Selected, classified and tagged by MandoMino using data from{' '}
          <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict" target="_blank" rel="noopener noreferrer">CC-CEDICT contributors</a>{' '}
          under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.
        </p>
        <p>
          Gong sound “xiaoluo_65” by ajaysm (Queen Mary University of London), from{' '}
          <a href="https://freesound.org/s/222361/" target="_blank" rel="noopener noreferrer">Freesound</a>,{' '}
          licensed{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>.
          Shortened and faded.
        </p>
      </div>
    </TeahouseDialog>
  );
}
