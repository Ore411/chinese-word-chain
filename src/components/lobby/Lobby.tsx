'use client';

import { useState } from 'react';
import { TeahouseScreen, TeahousePanel, TeahouseButton, TeahousePlayerRow, TeahouseNotification } from '@/components/teahouse';
import ModeTiles, { chainModeDescription } from '@/components/ModeTiles';
import { DEFAULT_TARGET_SCORE } from '@/lib/matchGoal';
import { STARTING_LIVES } from '@/lib/timeoutRules';
import PinyinNotice, { usePinyinNoticeHidden } from '@/components/PinyinNotice';
import RoomCodeTiles from '@/components/lobby/RoomCodeTiles';
import { RULESET_CHOICE } from '@/lib/features';
import { lobbySeats, MAX_PLAYERS, roomCodeChars } from '@/lib/lobby';
import { unlockGameAudio } from '@/lib/sound';
import type { RoomState, ChainMode } from '@/hooks/useMultiplayerGame';
import styles from './lobby.module.css';
import { GAME_NAME } from '@/lib/brand';

interface Props {
  roomId: string;
  roomState: RoomState;
  myIndex: number | null;
  isHost: boolean;
  /** False while the connection to the table is lost and being re-established */
  connected: boolean;
  onStart: (turnSeconds: 15 | 30 | 60, targetScore: number | null, livesMode: number | null, chainMode: ChainMode) => void;
  onChainMode: (chainMode: ChainMode) => void;
  onLeave: () => void;
}

/**
 * The waiting room of an online table: the room code on four ivory tiles, the players on wooden
 * nameplates (golden crown for the host, jade highlight for you), and one jade Start Game button.
 */
export default function Lobby({ roomId, roomState, myIndex, isHost, connected, onStart, onChainMode, onLeave }: Props) {
  const code = roomCodeChars(roomId).join('');
  const { players, hostId } = roomState;
  const seats = lobbySeats(players);
  const canStart = players.length >= 2;

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [noticeDone, setNoticeDone] = useState(false);
  const noticeHidden = usePinyinNoticeHidden();

  const [copiedLink, setCopiedLink] = useState(false);
  const copyCode = async (link = false) => {
    setCopiedLink(link);
    // Only the public generation travels with the code. Do not forward arbitrary parameters.
    const url = new URL(window.location.pathname, window.location.origin);
    const version = new URLSearchParams(window.location.search).get('v');
    if (version) url.searchParams.set('v', version);
    const value = link ? url.href : code;
    const done = (ok: boolean) => {
      setCopyState(ok ? 'copied' : 'failed');
      setTimeout(() => setCopyState('idle'), 2200);
    };
    try {
      await navigator.clipboard.writeText(value);
      done(true);
    } catch {
      // Older browsers and plain-http pages: fall back to selecting a hidden field and copying
      const field = document.createElement('textarea');
      field.value = value;
      field.setAttribute('readonly', '');
      field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(field);
      field.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* not allowed */ }
      field.remove();
      done(ok);
    }
  };

  return (
    <TeahouseScreen title={GAME_NAME} subtitle={`Table ${code}`} onBack={onLeave} backLabel="Leave room" music={false} wide>
      <div className={styles.stack}>
        <TeahousePanel variant="wood" ornaments padding="lg" className={`${styles.codePanel} ${styles.areaCode}`}>
          <RoomCodeTiles roomId={roomId} caption="Share this code with friends" />
          <div className={styles.codeFooter}>
            <span className={styles.count}>{players.length} / {MAX_PLAYERS} players</span>
            <TeahouseButton size="sm" variant="secondary" onClick={() => copyCode()}>{copiedLink || copyState === 'idle' ? 'Copy code' : copyState === 'copied' ? 'Code copied' : 'Copy failed'}</TeahouseButton>
            <TeahouseButton size="sm" variant="secondary" onClick={() => copyCode(true)}>{!copiedLink || copyState === 'idle' ? 'Copy link' : copyState === 'copied' ? 'Link copied' : 'Copy failed'}</TeahouseButton>
          </div>
        </TeahousePanel>

        {!connected && <div className={styles.areaNote}><TeahouseNotification tone="info" title="Connection lost">Reconnecting to the tea house…</TeahouseNotification></div>}

        <TeahousePanel variant="translucent" padding="md" className={styles.areaPlayers}>
          <div className={styles.listHeader}>
            <h2 className={styles.listTitle}>Players</h2>
          </div>
          <ul className={styles.list} aria-label="Players at the table">
            {seats.map(seat => (
              <li key={seat.number}>
                <TeahousePlayerRow
                  index={seat.number}
                  name={seat.player?.name}
                  host={seat.player !== undefined && seat.player.id === hostId}
                  isYou={seat.player !== undefined && seat.player.index === myIndex}
                  trailing={seat.player && !seat.player.connected ? 'offline' : undefined}
                />
              </li>
            ))}
          </ul>
          <p className={styles.rules}>First to {DEFAULT_TARGET_SCORE} or last standing · {STARTING_LIVES} lives · 30s</p>
        </TeahousePanel>

        {RULESET_CHOICE && (
          <TeahousePanel variant="translucent" padding="md" className={styles.areaMode}>
            <ModeTiles value={roomState.chainMode} onChange={isHost ? onChainMode : undefined} tileHeight="clamp(84px, 17dvh, 190px)" />
            <p className={styles.rules} aria-live="polite">{chainModeDescription(roomState.chainMode)}</p>
          </TeahousePanel>
        )}

        <div className={`${styles.actions} ${styles.areaActions}`}>
          {isHost ? (
            <TeahouseButton
              fullWidth
              disabled={!canStart || !connected}
              onClick={() => { unlockGameAudio(); onStart(30, DEFAULT_TARGET_SCORE, STARTING_LIVES, RULESET_CHOICE ? roomState.chainMode : 'learner'); }}
            >
              {canStart ? 'Start Game' : 'Waiting for a second player…'}
            </TeahouseButton>
          ) : (
            <TeahouseNotification tone="info" title="Waiting for the host to start…" />
          )}
        </div>
      </div>

      {!noticeHidden && !noticeDone && <PinyinNotice confirmLabel="Got it" onConfirm={() => setNoticeDone(true)} />}
    </TeahouseScreen>
  );
}
