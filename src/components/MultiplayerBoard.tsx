'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import type { RoomState, ChainMode } from '@/hooks/useMultiplayerGame';
import VocabReview from '@/components/VocabReview';
import TeahouseTable from '@/components/TeahouseTable';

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
  onRematch: () => void;
  onLeave: () => void;
}

export default function MultiplayerBoard({
  roomState, myIndex, isMyTurn, isHost, serverError, roomId, onSubmit, onStart, onRematch, onLeave,
}: Props) {
  const [input, setInput] = useState('');
  const [selectedTime, setSelectedTime] = useState<15 | 30 | 60>(30);
  const [gameMode, setGameMode] = useState<'endless' | 'first-to-x' | 'lives'>('endless');
  const [selectedTarget, setSelectedTarget] = useState<number>(100);
  const [selectedLives, setSelectedLives] = useState<number>(3);
  const [selectedChainMode, setSelectedChainMode] = useState<ChainMode>('learner');
  const inputRef = useRef<HTMLInputElement>(null);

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
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
        <div className="text-2xl font-bold text-white">Room <span className="text-emerald-400 tracking-widest">{roomId.toUpperCase()}</span></div>

        {/* Share code */}
        <div className="bg-slate-800 rounded-2xl px-8 py-4 border border-slate-700 w-full max-w-sm">
          <p className="text-slate-400 text-xs mb-1">Share this code with friends:</p>
          <div className="text-4xl font-bold tracking-[0.3em] text-emerald-400 mb-3">{roomId.toUpperCase()}</div>
          <p className="text-slate-500 text-xs">{players.length} / 10 players joined</p>
        </div>

        {/* Player list */}
        <div className="w-full max-w-sm flex flex-col gap-2">
          {players.map((p) => (
            <div key={p.id} className={`flex items-center gap-3 px-4 py-2 rounded-xl ${playerBg(p.index)}`}>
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

        {/* Settings + start (host only) */}
        {isHost ? (
          <div className="flex flex-col items-center gap-4 w-full max-w-sm">
            {/* Game mode */}
            <div className="w-full">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 text-center">Game mode</p>
              <div className="flex gap-2">
                {(['endless', 'first-to-x', 'lives'] as const).map(m => (
                  <button key={m} onClick={() => setGameMode(m)}
                    className={`flex-1 py-2 rounded-xl font-semibold text-xs transition-colors ${
                      gameMode === m ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {m === 'endless' ? 'Endless' : m === 'first-to-x' ? 'First to X' : '❤️ Lives'}
                  </button>
                ))}
              </div>
            </div>

            {/* Target score (First-to-X) */}
            {gameMode === 'first-to-x' && (
              <div className="w-full">
                <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 text-center">Target score</p>
                <div className="flex gap-2">
                  {[100, 200, 500].map(t => (
                    <button key={t} onClick={() => setSelectedTarget(t)}
                      className={`flex-1 py-2 rounded-xl font-semibold text-sm transition-colors ${
                        selectedTarget === t ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      {t} pts
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Lives per player */}
            {gameMode === 'lives' && (
              <div className="w-full">
                <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 text-center">Lives per player</p>
                <div className="flex gap-2">
                  {[1, 2, 3].map(l => (
                    <button key={l} onClick={() => setSelectedLives(l)}
                      className={`flex-1 py-2 rounded-xl font-semibold text-sm transition-colors ${
                        selectedLives === l ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      {'❤️'.repeat(l)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chain mode */}
            <div className="w-full">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 text-center">Chain mode</p>
              <div className="flex gap-2">
                {(['learner', 'advanced'] as const).map(m => (
                  <button key={m} onClick={() => setSelectedChainMode(m)}
                    className={`flex-1 py-2 rounded-xl font-semibold text-xs transition-colors ${
                      selectedChainMode === m ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {m === 'learner' ? '🎓 Learner' : '⚡ Advanced'}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-1.5 text-center">
                {selectedChainMode === 'advanced'
                  ? 'Advanced: exact character matches only'
                  : 'Learner: similar sounds also count'}
              </p>
            </div>

            {/* Time per turn */}
            <div className="w-full">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 text-center">Time per turn</p>
              <div className="flex gap-2">
                {([15, 30, 60] as const).map(t => (
                  <button key={t} onClick={() => setSelectedTime(t)}
                    className={`flex-1 py-2 rounded-xl font-semibold text-sm transition-colors ${
                      selectedTime === t ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {t === 15 ? '15 sec' : t === 30 ? '30 sec' : '1 min'}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => onStart(
                selectedTime,
                gameMode === 'first-to-x' ? selectedTarget : null,
                gameMode === 'lives' ? selectedLives : null,
                selectedChainMode,
              )}
              disabled={players.length < 2}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-colors"
            >
              {players.length < 2 ? 'Need at least 2 players' : `Start Game (${players.length} players)`}
            </button>
          </div>
        ) : (
          <p className="text-slate-400 text-sm">Waiting for host to start…</p>
        )}
        {/* Show current chain mode selection to non-hosts (read-only) */}
        {!isHost && roomState.chainMode && (
          <div className={`text-xs px-3 py-1.5 rounded-lg font-mono ${roomState.chainMode === 'advanced' ? 'bg-amber-900/60 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>
            {roomState.chainMode === 'advanced' ? '⚡ Advanced Mode' : '🎓 Learner Mode'}
          </div>
        )}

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

        <VocabReview chain={chain} />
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
      chainMode={chainMode}
      input={input}
      inputRef={inputRef}
      placeholder={isMyTurn ? 'Type a Chinese word…' : `Waiting for ${turnPlayer?.name ?? '…'}…`}
      inputDisabled={!isMyTurn}
      onInput={setInput}
      onKey={handleKey}
      onPlay={handleSubmit}
      onLeave={onLeave}
      notice={error && <div className="mb-1 text-sm text-red-300" role="alert">✗ {error}</div>}
    />
  );
}
