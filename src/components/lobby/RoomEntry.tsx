'use client';

import { useRef } from 'react';
import { TeahouseScreen, TeahousePanel, TeahouseButton, TeahouseInput } from '@/components/teahouse';
import RoomCodeTiles from '@/components/lobby/RoomCodeTiles';
import { unlockGameAudio } from '@/lib/sound';
import styles from './lobby.module.css';
import { GAME_NAME } from '@/lib/brand';

/** Asks for the player's name before joining a table. The name is remembered on this device. */
export default function RoomEntry({ roomId, onEnter, onBack }: { roomId: string; onEnter: (name: string) => void; onBack: () => void }) {
  const quick = roomId === 'quick';
  const inputRef = useRef<HTMLInputElement | null>(null);

  const submit = () => {
    unlockGameAudio();
    onEnter(inputRef.current?.value.trim() || 'Player');
  };

  return (
    <TeahouseScreen title={GAME_NAME} subtitle={quick ? 'Quick Match' : 'Enter a table'} onBack={onBack} backLabel="Back to the menu" music={false}>
      <TeahousePanel variant="wood" ornaments padding="lg">
        <form className={styles.entryForm} onSubmit={e => { e.preventDefault(); submit(); }}>
          {quick ? (
            <div className={[styles.entryCode, styles.connectingText].join(' ')}>
              <p>First to 100 · 3 lives · 30s per turn</p>
              <p>We draw who goes first. The other player starts the rematch.</p>
            </div>
          ) : <div className={styles.entryCode}><RoomCodeTiles roomId={roomId} caption="Table code" /></div>}
          <TeahouseInput
            ref={el => {
              inputRef.current = el;
              // Fill in the remembered name once (an uncontrolled field avoids a state update in an effect)
              if (el && !el.dataset.filled) { el.dataset.filled = '1'; if (!el.value) el.value = localStorage.getItem('playerName') ?? ''; }
            }}
            label="Your name"
            placeholder="Your name"
            maxLength={20}
            enterKeyHint="go"
            onEnter={submit}
          />
          <div className={styles.entryActions}>
            <TeahouseButton type="submit" fullWidth>{quick ? 'Find opponent' : 'Enter Room'}</TeahouseButton>
            <TeahouseButton fullWidth variant="secondary" size="sm" onClick={onBack}>Back</TeahouseButton>
          </div>
        </form>
      </TeahousePanel>
    </TeahouseScreen>
  );
}
