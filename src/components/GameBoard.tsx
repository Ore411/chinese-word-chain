'use client';

import { useState, useEffect, useRef, KeyboardEvent } from 'react';
import VocabReview from '@/components/VocabReview';
import SaveWordsPanel from '@/components/SaveWordsPanel';
import TeahouseTable from '@/components/TeahouseTable';

function shortMeaning(english: string, n = 2) {
  return english.split(';').slice(0, n).join(';').trim();
}
import type { ChainEntry, GameMode, GameOverReason, VsSubmode, ComputerLevel, ChainMode } from '@/hooks/useGameState';
import type { MoveResult, ConnectionType, InvalidReason } from '@/lib/gameRules';
import { toToneMarks } from '@/lib/pinyin';

const CONNECTION_LABELS: Record<ConnectionType, string> = {
  exactChar: 'Exact character +10',
  exactInitialExactFinal: 'Same sound +8',
  familyInitialExactFinal: 'Same final, related initial +6',
  exactInitialStrongFinal: 'Same initial, similar final +5',
  familyInitialStrongFinal: 'Related sound +3',
  weakMusicalFinal: 'Musical rhyme +2',
  invalid: 'Invalid',
};

const CONNECTION_COLORS: Record<ConnectionType, string> = {
  exactChar: 'text-emerald-400',
  exactInitialExactFinal: 'text-sky-400',
  familyInitialExactFinal: 'text-sky-300',
  exactInitialStrongFinal: 'text-violet-400',
  familyInitialStrongFinal: 'text-violet-300',
  weakMusicalFinal: 'text-amber-400',
  invalid: 'text-red-400',
};

const REASON_MESSAGES: Record<InvalidReason, string> = {
  'not-found': 'Not found in the dictionary',
  'already-used': 'Already used in this chain',
  'no-connection': 'Doesn’t connect to the previous word',
  'advanced-only': 'Advanced Mode accepts exact character matches only',
};

function FeedbackBanner({ result }: { result: MoveResult }) {
  if (result.valid) {
    const ct = result.connectionType as ConnectionType;
    const bonus = result.chengyuBonus || result.lengthBonus;
    const bonusLabel = result.chengyuBonus ? `成语 +${result.chengyuBonus}` : result.lengthBonus ? `length +${result.lengthBonus}` : null;
    return (
      <div className="animate-fb-pop mb-2 rounded-xl border border-emerald-700/60 bg-emerald-900/30 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm font-semibold ${CONNECTION_COLORS[ct]}`}>✓ {CONNECTION_LABELS[ct]}</span>
          <span className="text-emerald-300 font-bold text-lg leading-none">+{result.totalScore}</span>
        </div>
        <div className="text-slate-400 text-xs mt-1 font-mono">
          ({result.baseScore} base{bonusLabel ? ` + ${bonusLabel}` : ''}) × {result.speedMultiplier.toFixed(1)} speed = +{result.totalScore} pts
        </div>
      </div>
    );
  }
  const reason: InvalidReason = result.reason ?? 'no-connection';
  return (
    <div className="animate-fb-shake mb-2 rounded-xl border border-red-700/60 bg-red-900/25 px-3 py-2">
      <span className="text-red-400 text-sm font-semibold">✗ {REASON_MESSAGES[reason]}</span>
    </div>
  );
}

const SUBMODE_LABELS: Record<VsSubmode, string> = {
  'first-to-x': '🏆 First to 50',
  'fixed-rounds': '🎯 10 Rounds',
  'lives': '❤️ 3 Lives',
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

  const playerColor = (p: 0 | 1) =>
    mode === 'vs-computer'
      ? p === 0 ? 'text-emerald-400' : 'text-rose-400'
      : p === 0 ? 'text-sky-400' : 'text-amber-400';

  // ── Game Over ──────────────────────────────────────────────────────────────
  if (isGameOver) {
    const loser: 0 | 1 = currentPlayer;
    const winner: 0 | 1 | null = mode === 'solo' ? null : loser === 0 ? 1 : 0;

    // For submode wins, use score comparison (both finished their turns)
    const submodeWinner: 0 | 1 | null =
      gameOverReason === 'target-reached' || gameOverReason === 'rounds-complete'
        ? scores[0] > scores[1] ? 0 : scores[1] > scores[0] ? 1 : null
        : winner;

    const gameOverTitle = () => {
      if (gameOverReason === 'target-reached') return '🏆 Target reached!';
      if (gameOverReason === 'rounds-complete') return '🎯 Rounds complete!';
      if (gameOverReason === 'no-valid-moves') return 'No valid moves!';
      if (vsSubmode === 'lives' || mode === 'pass-and-play') return '💔 Out of lives!';
      if (mode === 'solo' && gameOverReason === null) return '📖 Practice session complete!';
      return 'Time ran out!';
    };

    const winnerText = () => {
      if (submodeWinner === null) return "It's a draw!";
      if (submodeWinner === 0 && mode === 'vs-computer') return 'You win!';
      return `${playerName(submodeWinner)} wins!`;
    };

    return (
      <div className="h-full overflow-y-auto">
      <div className="flex flex-col items-center gap-6 text-center px-4 py-8">
        <h2 className="text-4xl font-bold text-white">{mode === 'solo' && gameOverReason === null ? 'Practice Done' : 'Game Over'}</h2>
        <div className="flex items-center gap-3">
          {vsSubmode && (
            <div className="text-xs text-slate-500 uppercase tracking-wider">{SUBMODE_LABELS[vsSubmode]}</div>
          )}
          {computerLevel != null && (
            <div className="text-xs bg-violet-900 text-violet-300 px-2 py-0.5 rounded font-mono">Computer: HSK ≤{computerLevel}</div>
          )}
        </div>
        <p className="text-slate-400 text-lg">{gameOverTitle()}</p>

        {mode !== 'solo' && (
          <div className={`text-xl font-semibold ${submodeWinner !== null ? playerColor(submodeWinner as 0 | 1) : 'text-slate-300'}`}>
            {winnerText()}
          </div>
        )}

        <div className="flex gap-8">
          {mode !== 'solo' ? (
            <>
              <div className="text-center">
                <div className={`text-3xl font-bold ${playerColor(0)}`}>{scores[0]}</div>
                <div className="text-slate-400 text-sm">{playerName(0)}</div>
              </div>
              <div className="text-center">
                <div className={`text-3xl font-bold ${playerColor(1)}`}>{scores[1]}</div>
                <div className="text-slate-400 text-sm">{playerName(1)}</div>
              </div>
            </>
          ) : (
            <div className="text-center">
              <div className="text-4xl font-bold text-emerald-400">{scores[0]}</div>
              <div className="text-slate-400">Final score</div>
            </div>
          )}
        </div>

        <button
          onClick={onReset}
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold transition-colors"
        >
          Play Again
        </button>

        {mode === 'solo' && (
          <SaveWordsPanel
            words={chain
              .filter(e => e.playedBy !== 'start')
              .map(e => ({
                hanzi: e.word.simplified,
                pinyin: toToneMarks(e.word.pinyin),
                meaning: shortMeaning(e.word.english),
              }))}
          />
        )}

        <VocabReview chain={chain} />
      </div>
      </div>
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
      chainMode={chainMode}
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
      footer={
        <>
          {imeHint && <div className="mt-2 text-center text-xs text-slate-500 short:hidden typing:hidden">{imeHint}</div>}
          {mode === 'solo' && onFinish && (
            <button
              onClick={onFinish}
              className="typing:hidden short:mt-1 short:py-1 w-full mt-2 py-2 rounded-xl border border-slate-600 text-slate-300 hover:border-amber-500 hover:text-amber-400 text-sm transition-colors"
            >
              Stop & Review Vocabulary
            </button>
          )}
        </>
      }
    />
  );
}
