'use client';

import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import TeahouseTable from '@/components/TeahouseTable';
import GameResults from '@/components/results/GameResults';
import { offlineReasonText, offlineTone, offlineWinner, rankPlayers } from '@/lib/results';
import type { ChainEntry, GameMode, GameOverReason, VsSubmode, ComputerLevel, ChainMode } from '@/hooks/useGameState';
import { CONNECTION_LABELS, type MoveResult, type ConnectionType, type InvalidReason } from '@/lib/gameRules';

const CONNECTION_COLORS: Record<ConnectionType, string> = {
  sameCharacter: 'text-emerald-400',
  samePronunciation: 'text-sky-400',
  differentTone: 'text-sky-300',
  relatedInitial: 'text-violet-400',
  sameFinal: 'text-violet-300',
  invalid: 'text-red-400',
};

const REASON_MESSAGES: Record<InvalidReason, string> = {
  'not-found': 'Not found in the dictionary',
  'already-used': 'Already used in this chain',
  'no-connection': 'Doesn’t connect to the previous word',
};

function FeedbackBanner({ result }: { result: MoveResult }) {
  if (result.valid) {
    const ct = result.connectionType as ConnectionType;
    const bonusLabel = result.chengyuBonus ? `成语 +${result.chengyuBonus}` : result.lengthBonus ? `length +${result.lengthBonus}` : null;
    return (
      <div className="animate-fb-pop typing:hidden mb-2 rounded-xl border border-[#b98a43]/70 bg-[#142a1f]/90 px-3 py-2 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm font-semibold ${CONNECTION_COLORS[ct]}`}>✓ {CONNECTION_LABELS[ct]} +{result.baseScore}</span>
          <span className="text-emerald-300 font-bold text-lg leading-none">+{result.totalScore}</span>
        </div>
        <div className="text-[#d6c8ae] text-xs mt-1 font-mono">
          ({result.baseScore}{bonusLabel ? ` + ${bonusLabel}` : ''}) × {result.speedMultiplier.toFixed(1)} speed = +{result.totalScore} pts
        </div>
      </div>
    );
  }
  const reason: InvalidReason = result.reason ?? 'no-connection';
  return (
    <div className="animate-fb-shake mb-2 rounded-xl border border-[#b5301f]/80 bg-[#3a120c]/90 px-3 py-2 shadow-lg">
      <span className="text-red-400 text-sm font-semibold">✗ {REASON_MESSAGES[reason]}</span>
    </div>
  );
}

const SUBMODE_LABELS: Record<VsSubmode, string> = {
  'first-to-x': 'First to 50',
  'fixed-rounds': '10 Rounds',
  'lives': '3 Lives',
};

interface GameBoardProps {
  chain: ChainEntry[];
  scores: [number, number];
  currentPlayer: 0 | 1;
  timeRemaining: number;
  isComputerThinking: boolean;
  gameOverReason: GameOverReason | null;
  lastMoveResult: MoveResult | null;
  mode: GameMode;
  vsSubmode: VsSubmode | null;
  computerLevel: ComputerLevel;
  chainMode?: ChainMode;
  status: string;
  lives: [number, number];
  playerTurnsLeft: number;
  firstToXTarget: number;
  roundsTotal: number;
  turnSeconds: number;
  onSubmit: (word: string) => void;
  onReset: () => void;
  onFinish?: () => void;
  onLeave: () => void;
}

export default function GameBoard({
  chain, scores, currentPlayer, timeRemaining,
  isComputerThinking, gameOverReason, lastMoveResult,
  mode, vsSubmode, computerLevel, chainMode = 'learner', status, lives, playerTurnsLeft, firstToXTarget, roundsTotal,
  turnSeconds,
  onSubmit, onReset, onFinish, onLeave,
}: GameBoardProps) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === 'playing' && !isComputerThinking) inputRef.current?.focus();
  }, [status, isComputerThinking, currentPlayer]);
  useEffect(() => { if (lastMoveResult?.valid) setInput(''); }, [chain.length, lastMoveResult?.valid]);

  // Re-key the feedback banner on every new result so its animation replays.
  const [feedbackKey, setFeedbackKey] = useState(0);
  useEffect(() => { if (lastMoveResult) setFeedbackKey(k => k + 1); }, [lastMoveResult]);

  const imeHint = (() => {
    if (typeof navigator === 'undefined') return null;
    const ua = navigator.userAgent;
    const isMac = /Mac/.test(navigator.platform ?? ua);
    const isWin = /Win/.test(navigator.platform ?? ua);
    const isIOS = /iPhone|iPad|iPod/.test(ua);
    const isAndroid = /Android/.test(ua);
    if (isIOS || isAndroid) return 'Hold the globe key to switch to Chinese keyboard';
    if (isMac) return 'Switch to Chinese: Ctrl+Space (or Caps Lock if configured)';
    if (isWin) return 'Switch to Chinese: Win+Space';
    return 'Switch to Chinese: check your OS input method settings';
  })();

  function handleSubmit() {
    if (!input.trim()) return;
    onSubmit(input.trim());
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSubmit();
  }

  const currentWord = chain[chain.length - 1];
  const isGameOver = status === 'game-over';

  const playerName = (p: 0 | 1) => {
    if (mode === 'vs-computer') return p === 0 ? 'You' : 'Computer';
    if (mode === 'pass-and-play') return p === 0 ? 'Player 1' : 'Player 2';
    return 'You';
  };

  // ── Game Over ──────────────────────────────────────────────────────────────
  if (isGameOver) {
    const winner = offlineWinner(mode, currentPlayer, gameOverReason, scores);
    const tone = offlineTone(mode, winner);
    const title = mode === 'solo' ? 'Practice complete'
      : winner === null ? "It's a draw"
      : mode === 'vs-computer' ? (winner === 0 ? 'You win!' : 'Computer wins')
      : `${playerName(winner)} wins`;
    const showLives = mode === 'pass-and-play' || vsSubmode === 'lives';

    // Ranking: the winner first (a game decided by lives can be won with fewer points), a draw shares first place
    const { ranked } = rankPlayers(
      ([0, 1] as const).map(p => ({ id: String(p), name: playerName(p), score: scores[p] })),
      winner === null ? null : String(winner),
    );
    const entries = ranked.map(r => {
      const p = Number(r.player.id) as 0 | 1;
      const hasLives = showLives && (mode === 'pass-and-play' || p === 0);   // against the computer only you have lives
      return {
        id: r.player.id,
        name: r.player.name,
        position: r.position,
        score: r.player.score,
        isYou: mode === 'vs-computer' && p === 0,
        isWinner: r.isWinner,
        lives: hasLives ? { current: Math.max(0, lives[p]), max: 3 } : undefined,   // every lives game starts with 3
      };
    });

    const meta = [
      mode === 'pass-and-play' ? 'Pass & Play' : null,
      vsSubmode ? SUBMODE_LABELS[vsSubmode] : null,
      computerLevel != null ? `Computer HSK ≤${computerLevel}` : null,
      chainMode === 'advanced' ? 'Advanced' : null,
    ].filter(Boolean).join(' · ');

    return (
      <GameResults
        kind={mode === 'solo' ? 'practice' : 'competitive'}
        tone={tone}
        title={title}
        detail={mode === 'solo' ? undefined : offlineReasonText(mode, vsSubmode, gameOverReason)}
        meta={meta || undefined}
        entries={entries}
        practiceScore={scores[0]}
        chain={chain}
        chainMode={chainMode}
        playAgain={onReset}
        onMenu={onLeave}
      />
    );
  }

  // ── Playing ───────────────────────────────────────────────────────────────
  if (!currentWord) return null;
  const previous = chain.length > 1 ? chain[chain.length - 2] : null;
  const roundsPlayed = roundsTotal - playerTurnsLeft;
  const byLabel = (entry: ChainEntry) =>
    entry.playedBy === 'start' ? 'starting word' : `${playerName(entry.playedBy)} +${entry.score}`;

  const subtitle = [
    mode === 'solo' ? `Practice · ${chain.length} words`
      : vsSubmode === 'first-to-x' ? `First to ${firstToXTarget}`
      : vsSubmode === 'fixed-rounds' ? `Round ${Math.min(roundsPlayed + 1, roundsTotal)} of ${roundsTotal}`
      : vsSubmode === 'lives' ? '3 lives'
      : `${turnSeconds}s per move`,
    chainMode === 'advanced' ? 'Advanced' : null,
    computerLevel != null ? `HSK ≤${computerLevel}` : null,
  ].filter(Boolean).join(' · ');

  const seats = (mode === 'solo' ? [0] as const : [0, 1] as const).map(p => ({
    key: String(p),
    name: playerName(p),
    score: scores[p],
    isMe: p === 0 && mode !== 'pass-and-play',
    active: mode === 'solo' || currentPlayer === p,
    status: mode === 'pass-and-play' ? '♥'.repeat(Math.max(0, lives[p]))
      : vsSubmode === 'lives' ? (p === 0 ? '♥'.repeat(Math.max(0, lives[0])) : '∞') : undefined,
  }));

  return (
    <TeahouseTable
      subtitle={subtitle}
      seats={seats}
      timeRemaining={timeRemaining}
      turnSeconds={turnSeconds}
      current={currentWord.word}
      previous={previous && { word: previous.word, by: byLabel(previous) }}
      input={input}
      inputRef={inputRef}
      placeholder={isComputerThinking ? 'Computer thinking…'
        : mode === 'pass-and-play' ? `${playerName(currentPlayer)}: type a word…`
        : 'Type a Chinese word…'}
      inputDisabled={isComputerThinking || status !== 'playing'}
      onInput={setInput}
      onKey={handleKey}
      onPlay={handleSubmit}
      onLeave={onLeave}
      notice={lastMoveResult && <FeedbackBanner key={feedbackKey} result={lastMoveResult} />}
      wrong={lastMoveResult && !lastMoveResult.valid ? feedbackKey : null}
      footer={
        <>
          {imeHint && <div className="mt-2 text-center text-xs text-[#d6c8ae] [text-shadow:0_1px_5px_rgba(0,0,0,0.85)] short:hidden typing:hidden">{imeHint}</div>}
          {mode === 'solo' && onFinish && (
            <button
              onClick={onFinish}
              className="typing:hidden short:mt-1 short:py-1 w-full mt-2 py-2 rounded-xl border border-[#b98a43]/70 bg-[#2a130a]/55 text-[#f0e4cc] hover:border-[#e0b36b] hover:text-[#f7e9c6] text-sm transition-colors"
            >
              Stop & Review Vocabulary
            </button>
          )}
        </>
      }
    />
  );
}
