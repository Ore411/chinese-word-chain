'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import type { RoomState } from '@/hooks/useMultiplayerGame';
import GameResults from '@/components/results/GameResults';
import { onlineReasonText, onlineTone, rankPlayers } from '@/lib/results';
import TeahouseTable from '@/components/TeahouseTable';
import NewChainNotice from '@/components/NewChainNotice';
import { buildHistory } from '@/lib/wordHistory';
import { moveBreakdown, linkPoints, type ConnectionType } from '@/lib/gameRules';
import { activeWinner } from '@/lib/matchGoal';
import { linkTitle } from '@/lib/linkCategory';
import MoveFeedback, { onlineMoveErrorText } from './MoveFeedback';
import { effectiveChainMode } from '@/lib/features';
import { onlineSeatState } from '@/lib/tableSeats';

interface Props {
  roomState: RoomState;
  myIndex: number | null;
  isMyTurn: boolean;
  isHost: boolean;
  serverError: string | null;
  roomId: string;
  onSubmit: (word: string) => void;
  onRematch: () => void;
  onLeave: () => void;
}

export default function MultiplayerBoard({
  roomState, myIndex, isMyTurn, isHost, serverError, roomId, onSubmit, onRematch, onLeave,
}: Props) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (isMyTurn && roomState.status === 'playing') inputRef.current?.focus(); }, [isMyTurn, roomState.status]);

  function handleSubmit() {
    if (!input.trim()) return;
    onSubmit(input.trim());
    setInput('');
    inputRef.current?.focus();
  }
  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) handleSubmit();
  }

  const { players, chain, currentPlayerIndex, turnSeconds, timeRemaining, targetScore, livesMode, chainMode, status, gameOverReason, lastMoveError } = roomState;

  // ── Game Over ─────────────────────────────────────────────────────────────
  if (status === 'game-over') {
    const { ranked, winnerId } = rankPlayers(players, roomState.winnerId === undefined ? activeWinner(players) : roomState.winnerId);
    const me = myIndex === null ? undefined : players.find(p => p.index === myIndex);
    const winner = ranked.find(r => r.isWinner)?.player;
    const tone = onlineTone(winnerId, me?.id ?? null);
    const title = winner === undefined ? "It's a draw" : winner.id === me?.id ? 'You win!' : `${winner.name} wins`;

    const entries = ranked.map(r => ({
      id: r.player.id,
      name: r.player.name,
      position: r.position,
      score: r.player.score,
      isYou: r.player.index === myIndex,
      isWinner: r.isWinner,
      lives: livesMode ? { current: Math.max(0, r.player.lives), max: livesMode } : undefined,
      strikes: livesMode ? undefined : r.player.timeouts,
      eliminated: r.player.eliminated,
    }));

    const meta = [`Table ${roomId.toUpperCase()}`, targetScore ? `First to ${targetScore}` : null, livesMode ? `${livesMode} ${livesMode === 1 ? 'life' : 'lives'}` : null].filter(Boolean).join(' · ');

    return (
      <GameResults
        kind="competitive"
        reviewPresentation="scroll"
        tone={tone}
        title={title}
        detail={onlineReasonText(gameOverReason)}
        meta={meta}
        entries={entries}
        chain={chain}
        chainMode={effectiveChainMode(chainMode)}
        playAgain={isHost ? onRematch : undefined}
        waitingText="Waiting for the host to start again…"
        onMenu={onLeave}
      />
    );
  }

  // ── Playing ───────────────────────────────────────────────────────────────
  const current = chain[chain.length - 1];
  if (!current) return null;
  // Every earlier word, newest first, for the word history (the word on the table is not in it)
  const nameOf = (index: number) => (index === myIndex ? 'You' : players.find(p => p.index === index)?.name ?? '?');
  const turnPlayer = players.find(p => p.index === currentPlayerIndex);
  const error = lastMoveError ?? serverError;
  // The word that was just scored: the current one, or (when it ended the chain and a New Chain began) the one before it
  const scored = current.playedBy !== 'start' ? current : current.newChain === 'dead-end' ? chain[chain.length - 2] : undefined;
  const connection = scored?.connectionType ?? '';
  const points = scored ? linkPoints(connection as ConnectionType, scored.word.wordLength) : 0;
  // the word bonus the server added (GAME-11); a move saved before it has none
  const bonus = scored?.bonusScore ?? 0;
  const bonusType = scored?.bonusType ?? 'none';
  const link = linkTitle(connection, points);
  const success = scored !== undefined && scored.playedBy !== 'start' && link !== '';

  const scoreTitle = scored && success ? `${nameOf(scored.playerIndex)} · ${link}` : '';
  return (
    <TeahouseTable
      subtitle={`Table ${roomId.toUpperCase()} · ${turnSeconds}s per move${targetScore ? ` · first to ${targetScore}` : ''}`}
      seats={players.map(p => ({
        key: p.id,
        name: nameOf(p.index),
        score: p.score,
        targetScore,
        isMe: p.index === myIndex,
        active: p.index === currentPlayerIndex,
        out: p.eliminated,
        ...onlineSeatState(p, livesMode),
      }))}
      timeRemaining={timeRemaining}
      turnSeconds={turnSeconds}
      current={current.word}
      history={buildHistory(chain, entry => nameOf(entry.playerIndex))}
      input={input}
      inputRef={inputRef}
      placeholder={isMyTurn ? 'Type a Chinese word…' : `Waiting for ${turnPlayer?.name ?? '…'}…`}
      inputDisabled={!isMyTurn}
      onInput={setInput}
      onKey={handleKey}
      onPlay={handleSubmit}
      onLeave={onLeave}
      notice={error ? <MoveFeedback title={onlineMoveErrorText(error)} />
        : current.newChain ? (
          // One message: a New Chain, with the points of the move that ended the chain
          <NewChainNotice key={chain.length} reason={current.newChain} scored={success && scored ? { label: scoreTitle, breakdown: moveBreakdown(points, scored.speedMultiplier, scored.score, bonus, bonusType), points: scored.score } : null} />
        )
        : success && scored && (
          <MoveFeedback key={chain.length} title={scoreTitle} score={scored.score}>
            {moveBreakdown(points, scored.speedMultiplier, scored.score, bonus, bonusType)}
          </MoveFeedback>
        )}
      wrong={error || null}
    />
  );
}
