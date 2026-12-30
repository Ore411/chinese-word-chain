'use client';

import ScorePopup from '@/components/ScorePopup';
import { useState, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useMultiplayerGame } from '@/hooks/useMultiplayerGame';
import MultiplayerBoard from '@/components/MultiplayerBoard';
import { TeahouseConfirmDialog } from '@/components/teahouse';
import KeepWordsDialog from '@/components/results/KeepWordsDialog';
import { wordsToOffer } from '@/lib/keepWords';
import { effectiveChainMode } from '@/lib/features';
import { getSavedWords, saveWords } from '@/lib/vocabulary';
import type { ReviewWord } from '@/lib/results';
import Lobby from '@/components/lobby/Lobby';
import RoomEntry from '@/components/lobby/RoomEntry';
import RoomConnecting from '@/components/lobby/RoomConnecting';
import { QuickSearch, QuickWaiting } from '@/components/lobby/QuickSearch';
import RoomFull from '@/components/lobby/RoomFull';
import { GENERATION, isQuickRoom, NUMERIC_ROOM, OLD_ROOM, ROOM_MESSAGES, roomRetryDelay } from '@/lib/roomProtocol';
import { GAME_NAME } from '@/lib/brand';
import { useGameMusic } from '@/lib/gameMusic';

/** The frame of a running game and its results (not the lobby): header with the room code and a scrolling body */
function GameShell({ roomId, children }: { roomId: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 top-[var(--app-top,0px)] h-[var(--app-height,100dvh)] flex flex-col bg-slate-900 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] group/room has-[[data-teahouse],[data-teahouse-screen]]:bg-[#2a130a]">
      <header className="flex-none flex items-center justify-between px-4 py-3 short:py-1 typing:hidden border-b border-slate-700 group-has-[[data-teahouse],[data-teahouse-screen]]/room:hidden">
        {/* Menu link: GameSession handles the confirm modal when playing */}
        <Link href="/" className="text-slate-400 hover:text-white text-sm transition-colors">← Menu</Link>
        <span className="text-white font-semibold tracking-wide">{GAME_NAME}</span>
        <span className="text-slate-500 text-xs font-mono">{roomId.toUpperCase()}</span>
      </header>
      <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
    </div>
  );
}

// Only mounts (and connects) after the player has entered their name
function GameSession({ roomId, playerName, onRetry, generation }: { roomId: string; generation?: string; playerName: string; onRetry: () => void }) {
  const router = useRouter();
  const { roomState, myIndex, isMyTurn, isHost, serverError, connected, roomFull, unavailable, submitWord, startGame, setChainMode, rematch } = useMultiplayerGame(roomId, playerName, generation);
  useGameMusic(roomState?.status === 'playing', 'online');   // the game music plays while the table is playing, never in the lobby or on the results
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [offer, setOffer] = useState<ReviewWord[] | null>(null);   // words to keep when leaving a running game
  const [confirmLeaveTable, setConfirmLeaveTable] = useState(false);   // leaving the waiting room
  const leave = () => router.push('/');

  // A question about leaving belongs to the game that is running. When it ends, the results page takes over and asks for itself.
  const [seenStatus, setSeenStatus] = useState(roomState?.status);
  if (roomState?.status !== seenStatus) {
    setSeenStatus(roomState?.status);
    if (roomState && roomState.status !== 'playing') { setConfirmLeave(false); setOffer(null); }
    if (roomState && roomState.status !== 'waiting') setConfirmLeaveTable(false);
  }

  if (unavailable) return (
    <RoomFull message={ROOM_MESSAGES[unavailable]} onBack={leave}
      onRetry={roomRetryDelay(unavailable, 0) !== null ? onRetry : undefined} />
  );
  if (roomFull) return <RoomFull onBack={leave} />;
  if (roomId.startsWith('q-') && (!roomState || roomState.status === 'waiting')) {
    return <QuickWaiting error={serverError} onRetry={() => router.replace('/room/quick')} onBack={leave} />;
  }
  if (!roomState) return <RoomConnecting onRetry={onRetry} onBack={leave} />;

  // Waiting for players: the teahouse lobby. Leaving the table asks first (the host role passes to the next player).
  if (roomState.status === 'waiting') {
    const handsOver = isHost && roomState.players.length > 1;
    return (
      <>
        <Lobby
          roomId={roomId}
          roomState={roomState}
          myIndex={myIndex}
          isHost={isHost}
          connected={connected}
          onStart={startGame}
          onChainMode={setChainMode}
          onLeave={() => setConfirmLeaveTable(true)}
        />
        <TeahouseConfirmDialog
          open={confirmLeaveTable}
          title="Leave the table?"
          message={`Are you sure you want to leave the table?${handsOver ? ' You are the host, so the host role passes to the next player.' : ''}`}
          confirmLabel="Leave table"
          onConfirm={leave}
          onCancel={() => setConfirmLeaveTable(false)}
        />
      </>
    );
  }

  const isPlaying = roomState.status === 'playing';

  return (
    <GameShell roomId={roomId}>
      <ScorePopup chain={roomState.chain} mode="online" myIndex={myIndex} />
      <MultiplayerBoard
        connected={connected}
        key={roomState.quick?.game}
        roomState={roomState}
        myIndex={myIndex}
        isMyTurn={isMyTurn}
        isHost={isHost}
        serverError={serverError}
        roomId={roomId}
        onSubmit={submitWord}
        onRematch={rematch}
        onLeave={() => {
          if (!isPlaying) { leave(); return; }
          // Leaving a running game: first ask whether to keep the words played so far (from every player), then the plain question
          const words = wordsToOffer(roomState.chain, effectiveChainMode(roomState.chainMode), new Set(getSavedWords().map(w => w.hanzi)));
          if (words.length > 0) setOffer(words); else setConfirmLeave(true);
        }}
      />
      <KeepWordsDialog
        open={offer !== null}
        words={offer ?? []}
        leavingMidGame
        onSave={words => saveWords(words.map(w => ({ hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning })))}
        onLeave={leave}
        onStay={() => setOffer(null)}
      />
      <TeahouseConfirmDialog
        open={confirmLeave}
        title="Quit game?"
        message="Are you sure you want to quit the game? Your current progress will be lost."
        confirmLabel="Quit game"
        onConfirm={leave}
        onCancel={() => setConfirmLeave(false)}
      />
    </GameShell>
  );
}

function RoomContent({ roomId, generation }: { roomId: string; generation?: string }) {
  const router = useRouter();
  const [playerName, setPlayerName] = useState<string | null>(null);
  // Changing the attempt number remounts the session, which opens a fresh connection
  const [attempt, setAttempt] = useState(0);

  if (roomId.startsWith('q-')) {
    // Refreshing reclaims the same seat. A third browser cannot join.
    return <GameSession key={roomId} roomId={roomId} playerName="" onRetry={() => router.replace('/room/quick')} />;
  }
  if (!playerName) {
    return (
      <RoomEntry
        roomId={roomId}
        onEnter={name => { localStorage.setItem('playerName', name); setPlayerName(name); }}
        onBack={() => router.push('/')}
      />
    );
  }

  if (roomId === 'quick') {
    return <QuickSearch key={attempt} onRetry={() => setAttempt(a => a + 1)} onBack={() => router.push('/')} />;
  }
  return <GameSession key={attempt} roomId={roomId} generation={generation} playerName={playerName} onRetry={() => setAttempt(a => a + 1)} />;
}

export default function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const roomId = use(params).roomId.toLowerCase();
  const versions = useSearchParams().getAll('v');
  const generation = versions[0];
  const router = useRouter();
  if ((!OLD_ROOM.test(roomId) && roomId !== 'quick' && !isQuickRoom(roomId)) ||
      (versions.length && (versions.length !== 1 || !NUMERIC_ROOM.test(roomId) || !GENERATION.test(generation)))) {
    return <RoomFull message={ROOM_MESSAGES.missing} onBack={() => router.push('/')} />;
  }
  return <RoomContent key={roomId + (generation ?? '')} roomId={roomId} generation={generation} />;
}
