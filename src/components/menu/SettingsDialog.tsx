'use client';

import Link from 'next/link';
import { TeahouseDialog, TeahouseButton, TeahouseToggle } from '@/components/teahouse';
import { setMusicMuted, useMusicMuted } from '@/components/MenuMusic';
import { playTileClick, setMuted, useEffectsMuted } from '@/lib/sound';
import { useTransferRole } from '@/lib/transfer/useTransferRole';
import styles from './settingsDialog.module.css';

/**
 * Settings: the shared teahouse dialog with the two shared switches, background music and sound effects, each with its state
 * written out. Where the settings are kept has not changed: the music uses the same store as the music button on the menu
 * (so the button shows the same state after closing), the sound effects the `soundMuted` entry. The credits and links are as before.
 */
export default function SettingsDialog({ onClose }: { onClose: () => void }) {
  const musicMuted = useMusicMuted();
  const effectsOff = useEffectsMuted();   // the same setting as the sound button at the table
  const role = useTransferRole();       // the way to /transfer, only at the old and the new address of the game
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
        <TeahouseToggle showState checked={!effectsOff} onChange={on => { setMuted(!on); playTileClick(); }}>Sound effects</TeahouseToggle>
      </div>
      <div className={styles.credits}>
        {(role === 'source' || role === 'target') && (
          <p><Link href="/transfer">{role === 'source' ? 'Take your data to the new address' : 'Bring your data from the old address'}</Link></p>
        )}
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
