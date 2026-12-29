'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import usePartySocket from 'partysocket/react';
import { TeahouseScreen, TeahousePanel, TeahouseButton, TeahouseProgress, TeahouseNotification } from '@/components/teahouse';
import { getOrCreateClientId, PARTYKIT_HOST } from '@/hooks/useMultiplayerGame';
import { GAME_NAME } from '@/lib/brand';
import styles from './lobby.module.css';

type Actions = { onRetry: () => void; onBack: () => void };

export function QuickSearch({ onRetry, onBack }: Actions) {
  const router = useRouter();
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);
  const ws = usePartySocket({
    host: PARTYKIT_HOST, party: 'quick-queue', room: 'lobby',
    onOpen() {
      if (!done.current) ws.send(JSON.stringify({ type: 'search', clientId: getOrCreateClientId() }));
    },
    onClose() { setSearching(false); },
    onMessage(event) {
      if (done.current) return;
      const msg = JSON.parse(event.data);
      if (msg.type === 'paired' && /^q-[0-9a-f-]{36}$/.test(msg.roomId)) {
        done.current = true;
        ws.close();
        router.replace('/room/' + msg.roomId);
      } else if (msg.type === 'error') {
        done.current = true;
        ws.close();
        setError(msg.message);
      } else if (msg.type === 'searching') setSearching(true);
    },
  });
  const exit = (action: () => void) => () => {
    if (!done.current) { done.current = true; ws.close(); }
    action();
  };
  return <QuickWaiting searching={searching} error={error} onBack={exit(onBack)} onRetry={exit(onRetry)} />;
}

export function QuickWaiting({ searching, error, onRetry, onBack }: Actions & { searching?: boolean; error: string | null }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (searching || error) return;
    const timer = setTimeout(() => setSlow(true), 15000);
    return () => clearTimeout(timer);
  }, [searching, error]);
  const label = searching ? 'Looking for an opponent…' : searching === false ? 'Connecting…' : 'Waiting for your opponent to join…';
  return (
    <TeahouseScreen title={GAME_NAME} subtitle="Quick Match" onBack={onBack} backLabel="Back to the menu" music={false}>
      <TeahousePanel variant="wood" ornaments padding="lg">
        <div className={styles.connecting}>
          {error || (slow && !searching) ? (
            <>
              <TeahouseNotification tone="error" title={error || 'Connection is taking longer than expected.'} />
              <TeahouseButton fullWidth onClick={onRetry}>Try again</TeahouseButton>
            </>
          ) : (
            <>
              <p className={styles.connectingText} role="status">{label}</p>
              <TeahouseProgress label={label} />
            </>
          )}
          <TeahouseButton fullWidth variant="secondary" onClick={onBack}>Cancel</TeahouseButton>
        </div>
      </TeahousePanel>
    </TeahouseScreen>
  );
}
