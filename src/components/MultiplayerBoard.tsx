'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import type { RoomState } from '@/hooks/useMultiplayerGame';
import { TeahouseButton, TeahouseNotification } from '@/components/teahouse';
import type { RematchAction } from '@/lib/quickMatch';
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
  connected: boolean;
  serverError: string | null;
  roomId: string;
  onSubmit: (word: string) => void;
  onRematch: (action?: RematchAction) => void;
  onLeave: () => void;
}

export default function MultiplayerBoard({
  roomState, myIndex, isMyTurn, isHost, connected, serverError, roomId, onSubmit, onRematch, onLeave,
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

  const { quick, starterId } = roomState;
  const table = quick ? 'Quick Match · Game ' + quick.game : 'Table ' + roomId.toUpperCase();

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

    const meta = [table, targetScore ? `First to ${targetScore}` : null, livesMode ? `${livesMode} ${livesMode === 1 ? 'life' : 'lives'}` : null].filter(Boolean).join(' · ');

    return (
      <GameResults
        kind="competitive"
        reviewPresentation="scroll"
        tone={tone}
        title={title}
        detail={onlineReasonText(gameOverReason)}
        meta={meta}
        entries={entries}
        chain={chain.map(entry => entry.timeBonus === undefined ? { ...entry, connectionType: '' } : entry)}
        chainMode={effectiveChainMode(chainMode)}
        playAgain={isHost ? onRematch : undefined}
        rematchActions={quick && me ? guard => {
          const other = players.find(p => p.id !== me.id)!;
          const myOffer = quick.offeredBy === me.id;
          const canPlay = connected && other.connected;
          const next = starterId === me.id ? other.name + ' starts next.' : 'You start next.';
          const status = !connected ? 'Reconnecting…' : !other.connected ? 'Opponent disconnected.'
            : !quick.offeredBy ? [quick.response, next].filter(Boolean).join(' ') : myOffer ? 'Waiting for a reply…' : other.name + ' wants a rematch.';
          return (
            <>
              <TeahouseNotification title={'Series · You ' + quick.wins[me.index] + ' – ' + quick.wins[other.index] + ' ' + other.name}>
                {status} {canPlay && quick.offeredBy && next}
              </TeahouseNotification>
              {canPlay && !myOffer && (
                <TeahouseButton fullWidth onClick={guard(() => onRematch(quick.offeredBy ? 'accept' : 'offer'))}>
                  {quick.offeredBy ? 'Accept rematch' : 'Request rematch'}
                </TeahouseButton>
              )}
              {canPlay && quick.offeredBy && (
                <TeahouseButton variant="secondary" size="sm" fullWidth onClick={() => onRematch('decline')}>
                  {myOffer ? 'Cancel request' : 'Decline'}
                </TeahouseButton>
              )}
            </>
          );
        } : undefined}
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
      subtitle={quick ? table : `${table} · ${turnSeconds}s per move${targetScore ? ` · first to ${targetScore}` : ''}`}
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
          <NewChainNotice key={chain.length} reason={current.newChain} scored={success && scored && scored.timeBonus !== undefined ? { label: scoreTitle, breakdown: moveBreakdown(points, scored.timeBonus, scored.score, bonus, bonusType), points: scored.score } : null} />
        )
        : success && scored && scored.timeBonus !== undefined && (
          <MoveFeedback key={chain.length} title={scoreTitle} score={scored.score}>
            {moveBreakdown(points, scored.timeBonus, scored.score, bonus, bonusType)}
          </MoveFeedback>
        )}
      wrong={error || null}
    />
  );
}
