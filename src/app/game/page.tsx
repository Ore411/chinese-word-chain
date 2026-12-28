'use client';

import ScorePopup from '@/components/ScorePopup';
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { loadDifficulty, parseSelection } from '@/lib/difficulty';
import { useGameState } from '@/hooks/useGameState';
import { effectiveChainMode } from '@/lib/features';
import type { GameMode, ComputerLevel, ChainMode } from '@/hooks/useGameState';
import GameBoard from '@/components/GameBoard';
import { TeahouseConfirmDialog } from '@/components/teahouse';
import DictionaryLoading from '@/components/DictionaryLoading';
import KeepWordsDialog from '@/components/results/KeepWordsDialog';
import { wordsToOffer } from '@/lib/keepWords';
import { getSavedWords, saveWords } from '@/lib/vocabulary';
import type { ReviewWord } from '@/lib/results';
import { GAME_NAME } from '@/lib/brand';
import { useGameMusic } from '@/lib/gameMusic';

function GameContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const mode = (searchParams.get('mode') ?? 'vs-computer') as GameMode;
  const selection = parseSelection(searchParams.get('vocabulary'));
  const levelParam = searchParams.get('level');
  const computerLevel = (levelParam ? parseInt(levelParam) : null) as ComputerLevel;
  const timeParam = searchParams.get('time');
  const initialTurnSeconds = timeParam && [15, 30, 60].includes(parseInt(timeParam)) ? parseInt(timeParam) : undefined;
  const chainModeParam = searchParams.get('chainMode');
  const chainMode: ChainMode = effectiveChainMode(chainModeParam === 'advanced' ? 'advanced' : 'learner');

  const [modal, setModal] = useState<'quit' | 'keep' | 'review' | null>(null);
  const [offer, setOffer] = useState<ReviewWord[]>([]);

  const {
    dictionaryLoading, status, mode: activeMode, computerLevel: activeComputerLevel,
    chainMode: activeChainMode,
    chain, scores, currentPlayer, timeRemaining, isComputerThinking, gameOverReason,
    lastMoveResult, lives, turnSeconds,
    submitWord, startGame, resetGame, finishGame,
  } = useGameState();

  useGameMusic(status === 'playing', activeMode);   // the game music of this kind of game plays while it is running (never while loading or on the results)

  // A question about leaving belongs to the game that is running. When the game ends, the results page takes over and asks for itself.
  const [seenStatus, setSeenStatus] = useState(status);
  if (status !== seenStatus) {
    setSeenStatus(status);
    if (status === 'game-over') setModal(null);
  }

  useEffect(() => {
    if (status !== 'ready') return;
    if (!selection) {
      startGame(mode, computerLevel, initialTurnSeconds, chainMode);
      return;
    }
    let active = true;
    // No clock runs while the optional index loads. A missing asset must never lock the board.
    const fallback = () => { if (active) startGame(mode,computerLevel,initialTurnSeconds,chainMode); };
    const timeout = setTimeout(()=>{ fallback(); active=false; },8000);
    loadDifficulty().then(index=>{
      if (active) startGame(mode,computerLevel,initialTurnSeconds,chainMode,{selection,index});
    }, fallback).finally(()=>clearTimeout(timeout));
    return () => { active=false; clearTimeout(timeout); };
  }, [status, mode, computerLevel, initialTurnSeconds, chainMode, startGame, selection]);

  if (dictionaryLoading || status === 'loading' || status === 'ready') return <DictionaryLoading />;

  const isSolo = mode === 'solo';
  const isPlaying = status === 'playing';

  function handleMenuClick() {
    if (status === 'game-over') {
      router.push('/');
      return;
    }
    // Leaving a running game: first ask whether to keep the words played so far (that question also says the progress is lost)
    const words = wordsToOffer(chain, activeChainMode, new Set(getSavedWords().map(w => w.hanzi)));
    if (words.length > 0) { setOffer(words); setModal('keep'); } else { setModal('quit'); }
  }

  return (
    <div className="fixed inset-x-0 top-[var(--app-top,0px)] h-[var(--app-height,100dvh)] flex flex-col bg-slate-900 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] group/game has-[[data-teahouse],[data-teahouse-screen]]:bg-[#2a130a]">
      <header className="flex-none flex items-center justify-between px-4 py-3 short:py-1 typing:hidden border-b border-slate-700 group-has-[[data-teahouse],[data-teahouse-screen]]/game:hidden">
        <button
          onClick={handleMenuClick}
          className="text-slate-400 hover:text-white text-sm transition-colors w-32 text-left"
        >
          ← Menu
        </button>

        <span className="text-white font-semibold tracking-wide">{GAME_NAME}</span>

        {/* Right slot: Stop & Review button for practice mode */}
        <div className="w-32 flex justify-end">
          {isSolo && isPlaying && (
            <button
              onClick={() => setModal('review')}
              className="text-xs bg-slate-700 hover:bg-amber-600 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
            >
              Stop & Review
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        <ScorePopup chain={chain} mode={mode} />
        <GameBoard
          chain={chain}
          scores={scores}
          currentPlayer={currentPlayer}
          timeRemaining={timeRemaining}
          isComputerThinking={isComputerThinking}
          gameOverReason={gameOverReason}
          lastMoveResult={lastMoveResult}
          mode={mode}
          computerLevel={activeComputerLevel}
          chainMode={activeChainMode}
          turnSeconds={turnSeconds}
          status={status}
          lives={lives}
          onSubmit={submitWord}
          onReset={resetGame}
          onFinish={() => setModal('review')}
          onLeave={handleMenuClick}
        />
      </div>

      {/* Quit game (all modes). If the game has just ended, the results page takes over instead. */}
      <TeahouseConfirmDialog
        open={modal === 'quit'}
        title="Quit game?"
        message="Are you sure you want to quit the game? Your current progress will be lost."
        confirmLabel="Quit game"
        onConfirm={() => router.push('/')}
        onCancel={() => setModal(null)}
      />

      {/* Leaving with words played: keep them in My Vocabulary? (all modes) */}
      <KeepWordsDialog
        open={modal === 'keep'}
        words={offer}
        leavingMidGame
        onSave={words => saveWords(words.map(w => ({ hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning })))}
        onLeave={() => router.push('/')}
        onStay={() => setModal(null)}
      />

      {/* Stop practice & review (solo only) */}
      <TeahouseConfirmDialog
        open={modal === 'review'}
        title="Stop practice?"
        message="Are you sure you want to stop and review the vocabulary?"
        confirmLabel="Review vocabulary"
        confirmTone="primary"
        onConfirm={() => { setModal(null); finishGame(); }}
        onCancel={() => setModal(null)}
      />
    </div>
  );
}

export default function GamePage() {
  return (
    <Suspense>
      <GameContent />
    </Suspense>
  );
}
