'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { lookupSubmission } from '@/lib/lexicon';
import { loadDictionary, lookupWord } from '@/lib/dictionary';
import type { WordEntry, MoveResult, ConnectionType, ChainMode, WordBonusType } from '@/lib/gameRules';
import { evaluateMove } from '@/lib/gameRules';
import { effectiveChainMode } from '@/lib/features';
export type { ChainMode };
import { pickComputerMove } from '@/lib/computerPlayer';
import { isDeadEnd, nextActivePlayer, pickNewChainWord, pickOpeningWord, registerFailure, type FlowPlayer, type NewChainReason } from '@/lib/newChain';
import { STARTING_LIVES } from '@/lib/timeoutRules';
import { playSound, playMoveReward, playGameStartIfNew, playCountdownTick, playTimeoutGong } from '@/lib/sound';
import { clockCue } from '@/lib/countdownSound';

export type GameMode = 'vs-computer' | 'solo' | 'pass-and-play';
export type VsSubmode = 'first-to-x' | 'fixed-rounds' | 'lives';
// null = no restriction (all words); 1–6 = max HSK level for computer's pool
export type ComputerLevel = 1 | 2 | 3 | 4 | 5 | 6 | null;
export type GameStatus = 'loading' | 'ready' | 'playing' | 'game-over';
/** 'exhausted': no unused word is left to start another chain, so the game ends in order (decided on points). */
export type GameOverReason = 'timeout' | 'no-valid-moves' | 'target-reached' | 'rounds-complete' | 'exhausted';

export interface ChainEntry {
  word: WordEntry;
  playedBy: 0 | 1 | 'start';
  score: number;
  connectionType: ConnectionType | '';
  speedMultiplier: number;
  /** The word bonus that was part of `score` (GAME-11). Optional: a chain saved before the bonus has none, which counts as 0. */
  bonusScore?: number;
  bonusType?: WordBonusType;
  /** Only on a starting word the game chose after the first one: why the chain was replaced (a New Chain). Scores nothing. */
  newChain?: NewChainReason;
}

const TURN_SECONDS = 30;
const FIRST_TO_X_TARGET = 50;
const ROUNDS_TOTAL = 10;
const COMPUTER_THINKING_MS = 1200;

function usedSet(chain: ChainEntry[]): Set<string> {
  return new Set(chain.map(e => e.word.simplified));
}

/** Everybody who can take a turn in the mode. Offline nobody is ever out: a player without lives ends the game. */
function seatsOf(mode: GameMode): FlowPlayer[] {
  return mode === 'solo' ? [{ index: 0, eliminated: false }] : [{ index: 0, eliminated: false }, { index: 1, eliminated: false }];
}

export function useGameState() {
  const [dictionaryLoading, setDictionaryLoading] = useState(true);
  const [mode, setMode] = useState<GameMode>('vs-computer');
  const [vsSubmode, setVsSubmode] = useState<VsSubmode | null>(null);
  const [computerLevel, setComputerLevel] = useState<ComputerLevel>(null);
  const [status, setStatus] = useState<GameStatus>('loading');
  const [chain, setChain] = useState<ChainEntry[]>([]);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [currentPlayer, setCurrentPlayer] = useState<0 | 1>(0);
  const [timeRemaining, setTimeRemaining] = useState(TURN_SECONDS);
  const timeRemainingRef = useRef(TURN_SECONDS);
  const [turnSeconds, setTurnSeconds] = useState(TURN_SECONDS);
  const [chainMode, setChainMode] = useState<ChainMode>('learner');
  const [isComputerThinking, setIsComputerThinking] = useState(false);
  const [gameOverReason, setGameOverReason] = useState<GameOverReason | null>(null);
  const [lastMoveResult, setLastMoveResult] = useState<MoveResult | null>(null);
  const [lives, setLives] = useState<[number, number]>([STARTING_LIVES, STARTING_LIVES]);
  const [playerTurnsLeft, setPlayerTurnsLeft] = useState(ROUNDS_TOTAL);

  // Refs so callbacks always see current values
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const computerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnSecondsRef = useRef<number>(TURN_SECONDS);
  const dictionaryRef = useRef<WordEntry[]>([]);
  const chainRef = useRef<ChainEntry[]>([]);
  const scoresRef = useRef<[number, number]>([0, 0]);
  const chainModeRef = useRef<ChainMode>('learner');
  const modeRef = useRef<GameMode>('vs-computer');
  const vsModeRef = useRef<VsSubmode | null>(null);
  const computerLevelRef = useRef<ComputerLevel>(null);
  const currentPlayerRef = useRef<0 | 1>(0);
  const livesRef = useRef<[number, number]>([STARTING_LIVES, STARTING_LIVES]);
  const playerTurnsLeftRef = useRef(ROUNDS_TOTAL);
  /** Who ran out of time on the word on the table, one after the other. A word played in time clears it; a New Chain clears it. */
  const failedRef = useRef<number[]>([]);

  useEffect(() => { chainRef.current = chain; }, [chain]);
  useEffect(() => { scoresRef.current = scores; }, [scores]);
  useEffect(() => { chainModeRef.current = chainMode; }, [chainMode]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { vsModeRef.current = vsSubmode; }, [vsSubmode]);
  useEffect(() => { computerLevelRef.current = computerLevel; }, [computerLevel]);
  useEffect(() => { currentPlayerRef.current = currentPlayer; }, [currentPlayer]);
  useEffect(() => { livesRef.current = lives; }, [lives]);
  useEffect(() => { playerTurnsLeftRef.current = playerTurnsLeft; }, [playerTurnsLeft]);

  useEffect(() => {
    loadDictionary().then(data => {
      dictionaryRef.current = data;
      setDictionaryLoading(false);
      setStatus('ready');
    });
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopComputer = useCallback(() => {
    if (computerTimerRef.current) {
      clearTimeout(computerTimerRef.current);
      computerTimerRef.current = null;
    }
  }, []);

  // The turn flow below calls itself in a circle (a timeout may hand the word to the computer, whose move may end the chain …),
  // so it is kept in one object that every callback reaches through a ref and that is refreshed on every render.
  const handleTimeoutRef = useRef<() => void>(() => {});
  const flowRef = useRef<{
    handOver: (next: 0 | 1, word: WordEntry, chainNow: ChainEntry[], usedNow: Set<string>, scoresNow: [number, number], turnsLeft: number) => void;
    newChain: (reason: NewChainReason, next: 0 | 1, chainNow: ChainEntry[], scoresNow: [number, number], turnsLeft: number) => void;
    computerMove: (afterWord: WordEntry, afterChain: ChainEntry[], afterUsed: Set<string>, afterScores: [number, number], turnsLeft: number) => void;
  } | null>(null);

  const startTimer = useCallback(() => {
    stopTimer();
    timeRemainingRef.current = turnSecondsRef.current;
    setTimeRemaining(timeRemainingRef.current);
    timerRef.current = setInterval(() => {
      timeRemainingRef.current -= 1;
      setTimeRemaining(timeRemainingRef.current);
      // The clock's own second is the cue (no timer of its own): a quiet knock at 3, 2 and 1 left, one soft gong when the time runs out, whatever follows (the next player, a New Chain, the end of the game)
      const cue = clockCue(timeRemainingRef.current);
      if (cue === 'tick') playCountdownTick(); else if (cue === 'timeout') playTimeoutGong();
      if (timeRemainingRef.current <= 0) {
        stopTimer();
        setLastMoveResult(null);
        handleTimeoutRef.current();
      }
    }, 1000);
  }, [stopTimer]);

  useEffect(() => stopTimer, [stopTimer]);
  useEffect(() => stopComputer, [stopComputer]);

  const checkSubmodWin = useCallback((newScores: [number, number], turnsLeft: number): boolean => {
    const submode = vsModeRef.current;
    if (!submode) return false;

    if (submode === 'first-to-x') {
      if (newScores[0] >= FIRST_TO_X_TARGET || newScores[1] >= FIRST_TO_X_TARGET) {
        setScores(newScores);
        scoresRef.current = newScores;
        setStatus('game-over');
        setGameOverReason('target-reached');
        return true;
      }
    }

    if (submode === 'fixed-rounds' && turnsLeft <= 0) {
      setScores(newScores);
      scoresRef.current = newScores;
      setStatus('game-over');
      setGameOverReason('rounds-complete');
      return true;
    }

    return false;
  }, []);

  useEffect(() => {
    const flow = {
      // The next turn starts on `word`: the computer answers after a short think, everybody else gets the clock.
      handOver(next: 0 | 1, word: WordEntry, chainNow: ChainEntry[], usedNow: Set<string>, scoresNow: [number, number], turnsLeft: number) {
        setCurrentPlayer(next);
        currentPlayerRef.current = next;
        if (modeRef.current === 'vs-computer' && next === 1) {
          setIsComputerThinking(true);
          computerTimerRef.current = setTimeout(() => flowRef.current?.computerMove(word, chainNow, usedNow, scoresNow, turnsLeft), COMPUTER_THINKING_MS);
        } else {
          setIsComputerThinking(false);
          startTimer();
        }
      },

      // The chain cannot go on: a fresh starting word joins the history, nothing else changes (scores, lives, used words, who is next).
      newChain(reason: NewChainReason, next: 0 | 1, chainNow: ChainEntry[], scoresNow: [number, number], turnsLeft: number) {
        const used = usedSet(chainNow);
        const word = pickNewChainWord(dictionaryRef.current, used);
        if (!word) {
          // Every chain is used up: the game ends in order
          stopTimer();
          setChain(chainNow);
          chainRef.current = chainNow;
          setIsComputerThinking(false);
          setStatus('game-over');
          setGameOverReason('exhausted');
          return;
        }
        const entry: ChainEntry = { word, playedBy: 'start', score: 0, connectionType: '', speedMultiplier: 1, newChain: reason };
        const withStart = [...chainNow, entry];
        setChain(withStart);
        chainRef.current = withStart;
        failedRef.current = [];
        flow.handOver(next, word, withStart, usedSet(withStart), scoresNow, turnsLeft);
      },

      computerMove(afterWord: WordEntry, afterChain: ChainEntry[], afterUsed: Set<string>, afterScores: [number, number], turnsLeft: number) {
        computerTimerRef.current = null;
        const dict = dictionaryRef.current;
        const move = pickComputerMove(afterWord, dict, afterUsed, computerLevelRef.current);

        if (!move) {
          // Nothing can follow this word: a dead end that was not caught earlier. A New Chain, no life lost.
          setIsComputerThinking(false);
          flow.newChain('dead-end', 0, afterChain, afterScores, turnsLeft);
          return;
        }

        // The computer always answers two seconds into the turn, so it always scores in the first third (×3).
        const ts = turnSecondsRef.current;
        const computerTimeRemaining = ts - 2;
        const result = evaluateMove(afterWord, move, afterUsed, computerTimeRemaining, ts);
        setLastMoveResult(result);
        const entry: ChainEntry = {
          word: move, playedBy: 1,
          score: result.totalScore, connectionType: result.connectionType, speedMultiplier: result.speedMultiplier,
          bonusScore: result.bonusScore, bonusType: result.bonusType,
        };
        const newChain = [...afterChain, entry];
        const newScores: [number, number] = [afterScores[0], afterScores[1] + result.totalScore];
        const newUsed = new Set([...afterUsed, move.simplified]);
        failedRef.current = [];

        setIsComputerThinking(false);
        if (checkSubmodWin(newScores, turnsLeft)) {
          setChain(newChain);
          chainRef.current = newChain;
          return;
        }

        setScores(newScores);
        scoresRef.current = newScores;
        if (isDeadEnd(dict, move, newUsed)) {
          flow.newChain('dead-end', 0, newChain, newScores, turnsLeft);
        } else {
          setChain(newChain);
          chainRef.current = newChain;
          flow.handOver(0, move, newChain, newUsed, newScores, turnsLeft);
        }
      },
    };
    flowRef.current = flow;

    // Running out of time. First to X and fixed rounds end the game; in the lives games the player loses a life. Then the word goes
    // to the next player; only when everyone has failed on it, one after the other, the chain is replaced.
    handleTimeoutRef.current = () => {
      const currentMode = modeRef.current;
      const submode = vsModeRef.current;
      const livesGame = (currentMode === 'vs-computer' && submode === 'lives') || currentMode === 'pass-and-play';

      if (currentMode === 'vs-computer' && !livesGame) {
        setStatus('game-over');
        setGameOverReason('timeout');
        return;
      }

      // Against the computer the one who failed is always you
      const who: 0 | 1 = currentMode === 'pass-and-play' ? currentPlayerRef.current : 0;
      if (livesGame) {
        const newLives: [number, number] = [...livesRef.current] as [number, number];
        newLives[who] -= 1;
        setLives(newLives);
        livesRef.current = newLives;
        if (newLives[who] <= 0) {
          setStatus('game-over');
          setGameOverReason('timeout');
          return;
        }
      }

      const seats = seatsOf(currentMode);
      const { series, allFailed } = registerFailure(failedRef.current, who, seats);
      failedRef.current = series;
      const next = nextActivePlayer(who, seats) as 0 | 1;
      const chainNow = chainRef.current;
      const turnsLeft = playerTurnsLeftRef.current;
      if (allFailed) {
        flow.newChain('all-failed', next, chainNow, scoresRef.current, turnsLeft);
      } else {
        flow.handOver(next, chainNow[chainNow.length - 1].word, chainNow, usedSet(chainNow), scoresRef.current, turnsLeft);
      }
    };
  }, [startTimer, stopTimer, checkSubmodWin]);

  const startGame = useCallback((selectedMode: GameMode, selectedVsSubmode?: VsSubmode, selectedComputerLevel?: ComputerLevel, selectedTurnSeconds?: number, selectedChainMode?: ChainMode) => {
    turnSecondsRef.current = selectedTurnSeconds ?? TURN_SECONDS;
    setTurnSeconds(turnSecondsRef.current);
    playGameStartIfNew();
    const cm = effectiveChainMode(selectedChainMode);
    setChainMode(cm);
    chainModeRef.current = cm;
    const dict = dictionaryRef.current;
    const startWord = pickOpeningWord(dict);
    // Without a starting word there is nothing to play: the game ends in order instead of starting on a made-up word
    const initialChain: ChainEntry[] = startWord ? [{ word: startWord, playedBy: 'start', score: 0, connectionType: '', speedMultiplier: 1 }] : [];
    const initialLives: [number, number] = [STARTING_LIVES, STARTING_LIVES];

    stopComputer();
    failedRef.current = [];
    setMode(selectedMode);
    modeRef.current = selectedMode;

    const submode = selectedMode === 'vs-computer' ? (selectedVsSubmode ?? null) : null;
    setVsSubmode(submode);
    vsModeRef.current = submode;

    const level = selectedMode === 'vs-computer' ? (selectedComputerLevel ?? null) : null;
    setComputerLevel(level);
    computerLevelRef.current = level;

    setChain(initialChain);
    chainRef.current = initialChain;
    setScores([0, 0]);
    scoresRef.current = [0, 0];
    setCurrentPlayer(0);
    currentPlayerRef.current = 0;
    setGameOverReason(null);
    setLastMoveResult(null);
    setIsComputerThinking(false);
    setLives(initialLives);
    livesRef.current = initialLives;
    setPlayerTurnsLeft(ROUNDS_TOTAL);
    playerTurnsLeftRef.current = ROUNDS_TOTAL;
    if (!startWord) {
      stopTimer();
      setGameOverReason('exhausted');
      setStatus('game-over');
      return;
    }
    setStatus('playing');
    startTimer();
  }, [startTimer, stopTimer, stopComputer]);

  const submitWord = useCallback((simplified: string) => {
    if (status !== 'playing' || isComputerThinking) return;

    // A word that is not accepted never ends a turn: it shows why, the clock keeps running, and nothing is lost or replaced.
    const reject = (result: MoveResult) => {
      playSound('wrong');
      setLastMoveResult(result);
    };

    const { entry, reason } = lookupSubmission(simplified, lookupWord);
    if (!entry) {
      reject({ valid: false, connectionType: 'invalid', baseScore: 0, bonusScore: 0, bonusType: 'none', speedMultiplier: 1, totalScore: 0, reason });
      return;
    }

    const prevChain = chainRef.current;
    const prevWord = prevChain[prevChain.length - 1].word;
    const used = usedSet(prevChain);
    const result = evaluateMove(prevWord, entry, used, timeRemainingRef.current, turnSecondsRef.current);

    if (!result.valid) {
      reject(result);
      return;
    }

    setLastMoveResult(result);
    // the musical reward of a move typed here (Solo, Pass & Play and the player in vs Computer); the computer's own words are silent
    playMoveReward({ baseScore: result.baseScore, speedMultiplier: result.speedMultiplier, bonusType: result.bonusType, totalScore: result.totalScore });
    stopTimer();
    failedRef.current = [];

    const player = currentPlayerRef.current;
    const newEntry: ChainEntry = {
      word: entry, playedBy: player, score: result.totalScore, connectionType: result.connectionType, speedMultiplier: result.speedMultiplier,
      bonusScore: result.bonusScore, bonusType: result.bonusType,
    };
    const newChain = [...prevChain, newEntry];
    const newUsed = new Set([...used, simplified]);
    const newScores: [number, number] = [...scoresRef.current] as [number, number];
    newScores[player] += result.totalScore;

    const currentMode = modeRef.current;
    const dict = dictionaryRef.current;
    let turnsLeft = playerTurnsLeftRef.current;

    if (currentMode === 'vs-computer') {
      // Decrement rounds counter for fixed-rounds mode
      turnsLeft -= 1;
      setPlayerTurnsLeft(turnsLeft);
      playerTurnsLeftRef.current = turnsLeft;

      // Check if player already hit target (first-to-x) before computer responds
      if (vsModeRef.current === 'first-to-x' && newScores[0] >= FIRST_TO_X_TARGET) {
        setChain(newChain);
        chainRef.current = newChain;
        setScores(newScores);
        scoresRef.current = newScores;
        setStatus('game-over');
        setGameOverReason('target-reached');
        return;
      }
    }

    setScores(newScores);
    scoresRef.current = newScores;

    // The turn passes on: to the computer, to the other player, or (practice) back to you
    const next: 0 | 1 = currentMode === 'solo' ? 0 : player === 0 ? 1 : 0;
    if (isDeadEnd(dict, entry, newUsed)) {
      // Nothing can follow this word: a New Chain at once, with nobody losing a life
      flowRef.current?.newChain('dead-end', next, newChain, newScores, turnsLeft);
    } else {
      setChain(newChain);
      chainRef.current = newChain;
      flowRef.current?.handOver(next, entry, newChain, newUsed, newScores, turnsLeft);
    }
  }, [status, isComputerThinking, stopTimer]);

  const finishGame = useCallback(() => {
    stopTimer();
    stopComputer();
    setGameOverReason(null);
    setStatus('game-over');
  }, [stopTimer, stopComputer]);

  const resetGame = useCallback(() => {
    stopTimer();
    stopComputer();
    failedRef.current = [];
    const empty: ChainEntry[] = [];
    setChain(empty);
    chainRef.current = empty;
    setScores([0, 0]);
    scoresRef.current = [0, 0];
    setCurrentPlayer(0);
    currentPlayerRef.current = 0;
    setTimeRemaining(turnSecondsRef.current);
    setGameOverReason(null);
    setLastMoveResult(null);
    setIsComputerThinking(false);
    setLives([STARTING_LIVES, STARTING_LIVES]);
    livesRef.current = [STARTING_LIVES, STARTING_LIVES];
    setPlayerTurnsLeft(ROUNDS_TOTAL);
    playerTurnsLeftRef.current = ROUNDS_TOTAL;
    setComputerLevel(null);
    computerLevelRef.current = null;
    setStatus('ready');
  }, [stopTimer, stopComputer]);

  return {
    dictionaryLoading, status, mode, vsSubmode, computerLevel, chainMode, chain, scores, currentPlayer,
    timeRemaining, isComputerThinking, gameOverReason, lastMoveResult,
    lives, playerTurnsLeft,
    firstToXTarget: FIRST_TO_X_TARGET,
    roundsTotal: ROUNDS_TOTAL,
    turnSeconds,
    submitWord, startGame, resetGame, finishGame,
  };
}
