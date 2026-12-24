'use client';

import { useState } from 'react';
import { useEffect } from 'react';
import { TeahouseScreen, TeahousePanel, TeahouseButton, TeahouseProgress, TeahouseNotification } from '@/components/teahouse';
import styles from './lobby.module.css';
import { GAME_NAME } from '@/lib/brand';

const GIVE_UP_AFTER_MS = 10_000;

/**
 * Shown while the connection to the table is being made. After ten seconds without an answer it says so
 * and offers to try again or go back, instead of waiting for ever.
 */
export default function RoomConnecting({ onRetry, onBack }: { onRetry: () => void; onBack: () => void }) {
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <TeahouseScreen title={GAME_NAME} subtitle={gaveUp ? 'Connection lost' : 'Connecting'} onBack={onBack} backLabel="Back to the menu" music={false}>
      <TeahousePanel variant="wood" ornaments padding="lg">
        <div className={styles.connecting}>
          {gaveUp ? (
            <>
              <TeahouseNotification tone="error" title="We can’t reach the tea house">Check your connection and try again.</TeahouseNotification>
              <TeahouseButton fullWidth onClick={onRetry}>Try again</TeahouseButton>
              <TeahouseButton fullWidth variant="secondary" size="sm" onClick={onBack}>Back to the menu</TeahouseButton>
            </>
          ) : (
            <>
              <p className={styles.connectingText}>Connecting to the tea house…</p>
              <TeahouseProgress label="Connecting to the table" />
            </>
          )}
        </div>
      </TeahousePanel>
    </TeahouseScreen>
  );
}
