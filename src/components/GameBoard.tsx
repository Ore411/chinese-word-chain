'use client';

import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import TeahouseTable from '@/components/TeahouseTable';
import { TeahouseButton } from '@/components/teahouse';
import MoveFeedback, { MOVE_ERROR_TEXT } from './MoveFeedback';
import GameResults from '@/components/results/GameResults';
import { offlineReasonText, offlineTone, offlineWinner, rankPlayers } from '@/lib/results';
import type { ChainEntry, GameMode, GameOverReason, VsSubmode, ComputerLevel, ChainMode } from '@/hooks/useGameState';
import NewChainNotice from '@/components/NewChainNotice';
import { CONNECTION_LABELS, moveBreakdown, type MoveResult } from '@/lib/gameRules';

/** The feedback on the last move, in the shared compact notification: jade and gold for a valid word (with the points on the right), cinnabar for a rejected one. */
function FeedbackBanner({ result }: { result: MoveResult }) {
  if (result.valid) {
    return (
      <MoveFeedback title={`${CONNECTION_LABELS[result.connectionType]} +${result.baseScore}`} score={result.totalScore}>
        {moveBreakdown(result.baseScore, result.speedMultiplier, result.totalScore)}
      </MoveFeedback>
    );
  }
  // A rejected word only says why: the clock keeps running, nothing is lost
  return <MoveFeedback title={MOVE_ERROR_TEXT[result.reason ?? 'no-connection']} />;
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
  // Re-key the feedback banner on every new result so its animation replays.
  const [feedback, setFeedback] = useState<{ result: MoveResult | null; key: number }>({ result: null, key: 0 });
  if (feedback.result !== lastMoveResult) {
    setFeedback({ result: lastMoveResult, key: feedback.key + 1 });
  }
  const feedbackKey = feedback.key;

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
    setInput('');
    inputRef.current?.focus();
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) handleSubmit();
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
    const detail = mode === 'solo' ? undefined : offlineReasonText(mode, vsSubmode, gameOverReason);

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
        detail={detail}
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
  // A starting word (the first one, or the one a New Chain brought) has nothing before it on the table
  const previous = chain.length > 1 && currentWord.playedBy !== 'start' ? chain[chain.length - 2] : null;
  const roundsPlayed = roundsTotal - playerTurnsLeft;
  const byLabel = (entry: ChainEntry) =>
    entry.playedBy === 'start' ? 'starting word' : `${playerName(entry.playedBy)} +${entry.score}`;

  const subtitle = [
    mode === 'solo' ? `Practice · ${chain.length} ${chain.length === 1 ? 'word' : 'words'}`
      : vsSubmode === 'first-to-x' ? `First to ${firstToXTarget}`
      : vsSubmode === 'fixed-rounds' ? `Round ${Math.min(roundsPlayed + 1, roundsTotal)} of ${roundsTotal}`
      : vsSubmode === 'lives' ? '3 lives'
      : `${turnSeconds}s per move`,
    chainMode === 'advanced' ? 'Advanced' : null,
    computerLevel != null ? `HSK ≤${computerLevel}` : null,
  ].filter(Boolean).join(' · ');

  // One message at a time. A New Chain is told once (after a dead end it carries the points of the move that caused it, when that was yours);
  // a word that was refused after it replaces the message, because that one needs an answer.
  const ender = currentWord.newChain === 'dead-end' ? chain[chain.length - 2] : undefined;
  const ownMove = ender && ender.playedBy !== 'start' && (mode !== 'vs-computer' || ender.playedBy === 0) && lastMoveResult?.valid ? lastMoveResult : null;
  const notice = currentWord.newChain && !(lastMoveResult && !lastMoveResult.valid)
    ? <NewChainNotice key={chain.length} reason={currentWord.newChain} scored={ownMove && { label: `${CONNECTION_LABELS[ownMove.connectionType]} +${ownMove.baseScore}`, breakdown: moveBreakdown(ownMove.baseScore, ownMove.speedMultiplier, ownMove.totalScore), points: ownMove.totalScore }} />
    : lastMoveResult && <FeedbackBanner key={feedbackKey} result={lastMoveResult} />;

  const seats = (mode === 'solo' ? [0] as const : [0, 1] as const).map(p => ({
    key: String(p),
    name: playerName(p),
    score: scores[p],
    isMe: p === 0 && mode !== 'pass-and-play',
    active: mode === 'solo' || currentPlayer === p,
    lives: mode === 'pass-and-play' ? lives[p]
      : vsSubmode === 'lives' && p === 0 ? lives[0] : undefined,
    note: mode !== 'pass-and-play' && vsSubmode === 'lives' && p === 1 ? '∞' : undefined,   // against the computer only you have lives
  }));

  return (
    <TeahouseTable
      subtitle={subtitle}
      seats={seats}
      timerPaused={isComputerThinking}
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
      notice={notice}
      wrong={lastMoveResult && !lastMoveResult.valid ? feedbackKey : null}
      footer={
        <>
          {imeHint && <div className="mt-2 text-center rounded-[var(--tea-radius-sm)] bg-[var(--tea-wood-950)] px-2 py-1 text-xs text-[var(--tea-muted)] short:hidden typing:hidden">{imeHint}</div>}
          {mode === 'solo' && onFinish && (
            <div className="typing:hidden mt-2 short:mt-1 short:[--tea-button-h-sm:44px]">
              <TeahouseButton variant="secondary" size="sm" fullWidth onClick={onFinish}>Stop & Review Vocabulary</TeahouseButton>
            </div>
          )}
        </>
      }
    />
  );
}
