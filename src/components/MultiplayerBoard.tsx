'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import type { RoomState, ChainMode } from '@/hooks/useMultiplayerGame';
import VocabReview from '@/components/VocabReview';
import TeahouseTable from '@/components/TeahouseTable';
import { unlockGameAudio } from '@/lib/sound';
import ModeTiles, { chainModeDescription } from '@/components/ModeTiles';
import { RULESET_CHOICE, effectiveChainMode } from '@/lib/features';
import PinyinNotice, { usePinyinNoticeHidden } from '@/components/PinyinNotice';

// 10 distinct colours cycling for players
const PLAYER_COLORS = [
  'text-sky-400', 'text-amber-400', 'text-emerald-400', 'text-rose-400',
  'text-violet-400', 'text-orange-400', 'text-teal-400', 'text-pink-400',
  'text-lime-400', 'text-cyan-400',
];
const PLAYER_BG = [
  'bg-sky-900/60', 'bg-amber-900/60', 'bg-emerald-900/60', 'bg-rose-900/60',
  'bg-violet-900/60', 'bg-orange-900/60', 'bg-teal-900/60', 'bg-pink-900/60',
  'bg-lime-900/60', 'bg-cyan-900/60',
];

function playerColor(index: number) { return PLAYER_COLORS[index % PLAYER_COLORS.length]; }
function playerBg(index: number) { return PLAYER_BG[index % PLAYER_BG.length]; }

const MAX_TIMEOUTS = 3;

function Strikes({ count }: { count: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: MAX_TIMEOUTS }).map((_, i) => (
        <span key={i} className={`text-xs ${i < count ? 'text-red-400' : 'text-slate-700'}`}>✕</span>
      ))}
    </div>
  );
}

interface Props {
  roomState: RoomState;
  myIndex: number | null;
  isMyTurn: boolean;
  isHost: boolean;
  serverError: string | null;
  roomId: string;
  onSubmit: (word: string) => void;
  onStart: (turnSeconds: 15 | 30 | 60, targetScore: number | null, livesMode: number | null, chainMode: ChainMode) => void;
  onChainMode: (chainMode: ChainMode) => void;
  onRematch: () => void;
  onLeave: () => void;
}

export default function MultiplayerBoard({
  roomState, myIndex, isMyTurn, isHost, serverError, roomId, onSubmit, onStart, onChainMode, onRematch, onLeave,
}: Props) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  // Remind everyone in the room once to turn on a Pinyin keyboard before the game starts
  const [pinyinNoticeDone, setPinyinNoticeDone] = useState(false);
  const pinyinNoticeHidden = usePinyinNoticeHidden();
  const showPinyinNotice = !pinyinNoticeDone && !pinyinNoticeHidden;

  useEffect(() => { if (isMyTurn && roomState.status === 'playing') inputRef.current?.focus(); }, [isMyTurn, roomState.status]);

  function handleSubmit() {
    if (!input.trim()) return;
    onSubmit(input.trim());
    setInput('');
  }
  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSubmit();
  }

  const { players, chain, currentPlayerIndex, turnSeconds, timeRemaining, targetScore, livesMode, chainMode, status, gameOverReason, lastMoveError, hostId } = roomState;

  // ── Waiting / Lobby ───────────────────────────────────────────────────────
  if (status === 'waiting') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-2 text-center px-4 py-1">
        {showPinyinNotice && <PinyinNotice confirmLabel="Got it" onConfirm={() => setPinyinNoticeDone(true)} />}
        {/* Share code */}
        <div className="bg-slate-800 rounded-2xl px-6 py-2 border border-slate-700 w-full max-w-sm">
          <p className="text-slate-400 text-xs mb-1">Share this code with friends:</p>
          <div className="text-3xl font-bold tracking-[0.3em] text-emerald-400">{roomId.toUpperCase()}</div>
          <p className="text-slate-500 text-xs">{players.length} / 10 players joined</p>
        </div>

        {/* Player list */}
        <div className="w-full max-w-sm flex flex-col gap-2 max-h-[15dvh] min-h-[3.5rem] overflow-y-auto">
          {players.map((p) => (
            <div key={p.id} className={`flex items-center gap-3 px-4 py-1.5 rounded-xl shrink-0 ${playerBg(p.index)}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${playerColor(p.index)}`}>
                {p.index + 1}
              </span>
              <span className={`font-medium ${playerColor(p.index)} ${!p.connected ? 'opacity-40' : ''}`}>{p.name}</span>
              {!p.connected && <span className="text-xs text-slate-500">reconnecting…</span>}
              {p.id === hostId && p.connected && <span className="text-xs text-slate-500 ml-auto">host</span>}
              {p.index === myIndex && <span className="text-xs text-emerald-500 ml-auto">you</span>}
            </div>
          ))}
          {players.length < 2 && (
            <div className="flex items-center gap-2 text-slate-500 text-sm justify-center py-2">
              <span className="w-2 h-2 rounded-full bg-slate-500 animate-pulse" />
              Waiting for more players…
            </div>
          )}
        </div>

        {/* Chain mode: only the host chooses, everyone sees the choice live */}
        <div className="flex flex-col items-center gap-2 w-full max-w-sm">
          {RULESET_CHOICE && (
            <>
              <ModeTiles value={roomState.chainMode} onChange={isHost ? onChainMode : undefined} tileHeight="clamp(84px, 17dvh, 190px)" />
              <p className="text-sm text-slate-300 text-center min-h-[2.7em]" aria-live="polite">
                {chainModeDescription(roomState.chainMode)}
              </p>
            </>
          )}
          <p className="text-xs text-slate-500 whitespace-nowrap">
            3 lives · 30 seconds per turn · all words{isHost || !RULESET_CHOICE ? '' : ' · the host chooses the mode'}
          </p>
          {isHost ? (
            <button
              onClick={() => { unlockGameAudio(); onStart(30, null, 3, RULESET_CHOICE ? roomState.chainMode : 'learner'); }}
              disabled={players.length < 2}
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-2xl border-2 border-[#b98a43] text-xl font-bold transition-colors"
            >
              {players.length < 2 ? 'Waiting for a second player…' : 'Start Game'}
            </button>
          ) : (
            <p className="text-slate-400 text-sm">Waiting for the host to start…</p>
          )}
        </div>

        <button onClick={onLeave} className="text-slate-500 hover:text-white text-sm transition-colors">← Leave room</button>
      </div>
    );
  }

  // ── Game Over ─────────────────────────────────────────────────────────────
  if (status === 'game-over') {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const winner = sorted[0]?.score > (sorted[1]?.score ?? 0) ? sorted[0] : null;

    return (
      <div className="h-full overflow-y-auto">
      <div className="flex flex-col items-center gap-6 text-center px-4 py-8">
        <h2 className="text-4xl font-bold text-white">Game Over</h2>
        <p className="text-slate-400">
          {gameOverReason === 'timeout' ? 'Time ran out!' : gameOverReason ?? 'Game ended'}
        </p>

        {winner ? (
          <div className={`text-xl font-semibold ${playerColor(winner.index)}`}>
            {winner.index === myIndex ? 'You win! 🎉' : `${winner.name} wins!`}
          </div>
        ) : (
          <div className="text-slate-300 text-xl">It&apos;s a draw!</div>
        )}

        {/* Final leaderboard */}
        <div className="w-full max-w-sm flex flex-col gap-2">
          {sorted.map((p, rank) => {
            const medal = rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : null;
            const pct = targetScore ? Math.min(100, (p.score / targetScore) * 100) : null;
            return (
              <div key={p.id} className={`flex flex-col px-4 py-3 rounded-xl ${rank === 0 ? 'ring-2 ring-emerald-500' : ''} ${playerBg(p.index)}`}>
                <div className="flex items-center gap-3">
                  <span className="text-lg w-6 text-center">{medal ?? <span className="text-slate-500 text-sm">{rank + 1}</span>}</span>
                  <div className="flex-1 text-left">
                    <span className={`font-semibold ${playerColor(p.index)}`}>
                      {p.name}{p.index === myIndex ? ' (you)' : ''}
                    </span>
                    {p.eliminated && <span className="text-xs text-red-400 ml-2">eliminated</span>}
                    <div>
                      {livesMode ? (
                        <span className="text-xs">{Array.from({ length: livesMode }).map((_, i) => i < p.lives ? '❤️' : '🖤').join('')}</span>
                      ) : (
                        <Strikes count={p.timeouts} />
                      )}
                    </div>
                  </div>
                  <span className={`font-bold text-xl ${rank === 0 ? playerColor(p.index) : 'text-slate-300'}`}>{p.score}</span>
                  {targetScore && <span className="text-slate-500 text-xs">/ {targetScore}</span>}
                </div>
                {pct !== null && (
                  <div className="mt-2 w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
                    <div className={`h-full rounded-full ${rank === 0 ? 'bg-emerald-400' : 'bg-slate-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          {isHost ? (
            <button onClick={onRematch} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold transition-colors">
              Play Again
            </button>
          ) : (
            <div className="text-slate-400 text-sm px-6 py-3">Waiting for host to start again…</div>
          )}
          <button onClick={onLeave} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-semibold transition-colors">
            Leave
          </button>
        </div>

        <VocabReview chain={chain} chainMode={effectiveChainMode(chainMode)} />
      </div>
      </div>
    );
  }

  // ── Playing ───────────────────────────────────────────────────────────────
  const current = chain[chain.length - 1];
  if (!current) return null;
  const previous = chain.length > 1 ? chain[chain.length - 2] : null;
  const nameOf = (index: number) => (index === myIndex ? 'You' : players.find(p => p.index === index)?.name ?? '?');
  const turnPlayer = players.find(p => p.index === currentPlayerIndex);
  const error = lastMoveError ?? serverError;

  return (
    <TeahouseTable
      subtitle={`Table ${roomId.toUpperCase()} · ${turnSeconds}s per move${targetScore ? ` · first to ${targetScore}` : ''}`}
      seats={players.map(p => ({
        key: p.id,
        name: nameOf(p.index),
        score: p.score,
        isMe: p.index === myIndex,
        active: p.index === currentPlayerIndex,
        out: p.eliminated,
        status: p.eliminated ? 'out'
          : !p.connected ? 'offline'
          : livesMode ? '♥'.repeat(Math.max(0, p.lives))
          : '✕'.repeat(Math.max(0, p.timeouts)),
      }))}
      timeRemaining={timeRemaining}
      turnSeconds={turnSeconds}
      current={current.word}
      previous={previous && {
        word: previous.word,
        by: previous.playedBy === 'start' ? 'starting word' : `${nameOf(previous.playerIndex)} +${previous.score}`,
      }}
      input={input}
      inputRef={inputRef}
      placeholder={isMyTurn ? 'Type a Chinese word…' : `Waiting for ${turnPlayer?.name ?? '…'}…`}
      inputDisabled={!isMyTurn}
      onInput={setInput}
      onKey={handleKey}
      onPlay={handleSubmit}
      onLeave={onLeave}
      notice={error && <div className="mb-1 text-sm text-[#f0a08f] [text-shadow:0_1px_5px_rgba(0,0,0,0.85)]" role="alert">✗ {error}</div>}
      wrong={error || null}
    />
  );
}
