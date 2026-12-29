'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { lookupSubmission } from '@/lib/lexicon';
import { loadDictionary, lookupWord } from '@/lib/dictionary';
import type { WordEntry, MoveResult, ConnectionType, ChainMode, WordBonusType } from '@/lib/gameRules';
import { evaluateMove, invalidMove } from '@/lib/gameRules';
import type { DifficultyGroup } from '@/lib/difficulty';
import { effectiveChainMode } from '@/lib/features';
export type { ChainMode };
import { suggestPractice, type Practice } from '@/lib/practiceVocabulary';
import { pickComputerMove } from '@/lib/computerPlayer';
import { isDeadEnd, nextActivePlayer, pickNewChainWord, pickOpeningWord, registerFailure, type FlowPlayer, type NewChainReason } from '@/lib/newChain';
import { reachedTarget } from '@/lib/matchGoal';
import { STARTING_LIVES } from '@/lib/timeoutRules';
import { playSound, playMoveReward, playGameStartIfNew, playCountdownTick, playTimeoutGong } from '@/lib/sound';
import { clockCue } from '@/lib/countdownSound';

export type GameMode = 'vs-computer' | 'solo' | 'pass-and-play';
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
  timeBonus: number;
  /** The word bonus that was part of `score` (GAME-11). Optional: a chain saved before the bonus has none, which counts as 0. */
  bonusScore?: number;
  bonusType?: WordBonusType;
  /** The link points, the level bonus (both inside `score`) and the level of the word (GAME-22); missing on older moves */
  baseScore?: number;
  levelBonus?: number;
  level?: DifficultyGroup | null;
  /** Only on a starting word the game chose after the first one: why the chain was replaced (a New Chain). Scores nothing. */
  newChain?: NewChainReason;
}

const TURN_SECONDS = 30;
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

  // Refs so callbacks always see current values
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const computerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnSecondsRef = useRef<number>(TURN_SECONDS);
  const dictionaryRef = useRef<WordEntry[]>([]);
  const chainRef = useRef<ChainEntry[]>([]);
  const scoresRef = useRef<[number, number]>([0, 0]);
  const chainModeRef = useRef<ChainMode>('learner');
  const modeRef = useRef<GameMode>('vs-computer');
  const practiceRef = useRef<Practice | undefined>(undefined);
  const computerLevelRef = useRef<ComputerLevel>(null);
  const currentPlayerRef = useRef<0 | 1>(0);
  const livesRef = useRef<[number, number]>([STARTING_LIVES, STARTING_LIVES]);
  /** Who ran out of time on the word on the table, one after the other. A word played in time clears it; a New Chain clears it. */
  const failedRef = useRef<number[]>([]);

  useEffect(() => { chainRef.current = chain; }, [chain]);
  useEffect(() => { scoresRef.current = scores; }, [scores]);
  useEffect(() => { chainModeRef.current = chainMode; }, [chainMode]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { computerLevelRef.current = computerLevel; }, [computerLevel]);
  useEffect(() => { currentPlayerRef.current = currentPlayer; }, [currentPlayer]);
  useEffect(() => { livesRef.current = lives; }, [lives]);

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
    handOver: (next: 0 | 1, word: WordEntry, chainNow: ChainEntry[], usedNow: Set<string>, scoresNow: [number, number]) => void;
    newChain: (reason: NewChainReason, next: 0 | 1, chainNow: ChainEntry[], scoresNow: [number, number]) => void;
    computerMove: (afterWord: WordEntry, afterChain: ChainEntry[], afterUsed: Set<string>, afterScores: [number, number]) => void;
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

  // Resolve the winning move before a handover, a computer response or a new chain.
  const checkGoal = useCallback((newScores: [number, number]) => {
    if (modeRef.current === 'solo' || !newScores.some(score => reachedTarget(score))) return false;
    stopTimer();
    stopComputer();
    setScores(newScores);
    scoresRef.current = newScores;
    setStatus('game-over');
    setGameOverReason('target-reached');
    return true;
  }, [stopTimer, stopComputer]);

  useEffect(() => {
    const flow = {
      // The next turn starts on `word`: the computer answers after a short think, everybody else gets the clock.
      handOver(next: 0 | 1, word: WordEntry, chainNow: ChainEntry[], usedNow: Set<string>, scoresNow: [number, number]) {
        setCurrentPlayer(next);
        currentPlayerRef.current = next;
        if (modeRef.current === 'vs-computer' && next === 1) {
          setIsComputerThinking(true);
          computerTimerRef.current = setTimeout(() => flowRef.current?.computerMove(word, chainNow, usedNow, scoresNow), COMPUTER_THINKING_MS);
        } else {
          setIsComputerThinking(false);
          startTimer();
        }
      },

      // The chain cannot go on: a fresh starting word joins the history, nothing else changes (scores, lives, used words, who is next).
      newChain(reason: NewChainReason, next: 0 | 1, chainNow: ChainEntry[], scoresNow: [number, number]) {
        const used = usedSet(chainNow);
        const dict = dictionaryRef.current;
        const word = (practiceRef.current && suggestPractice(dict,dict,used,practiceRef.current,true))
          ?? pickNewChainWord(dict, used);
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
        const entry: ChainEntry = { word, playedBy: 'start', score: 0, connectionType: '', timeBonus: 0, newChain: reason };
        const withStart = [...chainNow, entry];
        setChain(withStart);
        chainRef.current = withStart;
        failedRef.current = [];
        flow.handOver(next, word, withStart, usedSet(withStart), scoresNow);
      },

      computerMove(afterWord: WordEntry, afterChain: ChainEntry[], afterUsed: Set<string>, afterScores: [number, number]) {
        computerTimerRef.current = null;
        const dict = dictionaryRef.current;
        const move = pickComputerMove(afterWord, dict, afterUsed, computerLevelRef.current, practiceRef.current);

        if (!move) {
          // Nothing can follow this word: a dead end that was not caught earlier. A New Chain, no life lost.
          setIsComputerThinking(false);
          flow.newChain('dead-end', 0, afterChain, afterScores);
          return;
        }

        // The computer always answers two seconds into the turn, so it always gets the full time bonus (+2).
        const ts = turnSecondsRef.current;
        const computerTimeRemaining = ts - 2;
        const result = evaluateMove(afterWord, move, afterUsed, computerTimeRemaining, ts);
        setLastMoveResult(result);
        const entry: ChainEntry = {
          word: move, playedBy: 1,
          score: result.totalScore, connectionType: result.connectionType, timeBonus: result.timeBonus,
          bonusScore: result.bonusScore, bonusType: result.bonusType,
          baseScore: result.baseScore, levelBonus: result.levelBonus, level: result.level,
        };
        const newChain = [...afterChain, entry];
        const newScores: [number, number] = [afterScores[0], afterScores[1] + result.totalScore];
        const newUsed = new Set([...afterUsed, move.simplified]);
        failedRef.current = [];

        setIsComputerThinking(false);
        if (checkGoal(newScores)) {
          setChain(newChain);
          chainRef.current = newChain;
          return;
        }

        setScores(newScores);
        scoresRef.current = newScores;
        if (isDeadEnd(dict, move, newUsed)) {
          flow.newChain('dead-end', 0, newChain, newScores);
        } else {
          setChain(newChain);
          chainRef.current = newChain;
          flow.handOver(0, move, newChain, newUsed, newScores);
        }
      },
    };
    flowRef.current = flow;

    // Running out of time. In a competitive game the player loses a life. Then the word goes
    // to the next player; only when everyone has failed on it, one after the other, the chain is replaced.
    handleTimeoutRef.current = () => {
      const currentMode = modeRef.current;
      const livesGame = currentMode !== 'solo';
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
      if (allFailed) {
        flow.newChain('all-failed', next, chainNow, scoresRef.current);
      } else {
        flow.handOver(next, chainNow[chainNow.length - 1].word, chainNow, usedSet(chainNow), scoresRef.current);
      }
    };
  }, [startTimer, stopTimer, checkGoal]);

  const startGame = useCallback((selectedMode: GameMode, selectedComputerLevel?: ComputerLevel, selectedTurnSeconds?: number, selectedChainMode?: ChainMode, practice?: Practice) => {
    turnSecondsRef.current = selectedTurnSeconds ?? TURN_SECONDS;
    setTurnSeconds(turnSecondsRef.current);
    playGameStartIfNew();
    const cm = effectiveChainMode(selectedChainMode);
    setChainMode(cm);
    chainModeRef.current = cm;
    const dict = dictionaryRef.current;
    practiceRef.current = practice;
    const startWord = (practice && suggestPractice(dict,dict,new Set(),practice,true)) ?? pickOpeningWord(dict);
    // Without a starting word there is nothing to play: the game ends in order instead of starting on a made-up word
    const initialChain: ChainEntry[] = startWord ? [{ word: startWord, playedBy: 'start', score: 0, connectionType: '', timeBonus: 0 }] : [];
    const initialLives: [number, number] = [STARTING_LIVES, STARTING_LIVES];

    stopComputer();
    failedRef.current = [];
    setMode(selectedMode);
    modeRef.current = selectedMode;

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
    if (status !== 'playing' || isComputerThinking || timerRef.current === null) return;

    // A word that is not accepted never ends a turn: it shows why, the clock keeps running, and nothing is lost or replaced.
    const reject = (result: MoveResult) => {
      playSound('wrong');
      setLastMoveResult(result);
    };

    const { entry, reason } = lookupSubmission(simplified, lookupWord);
    if (!entry) {
      reject(invalidMove(reason));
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
    playMoveReward({ baseScore: result.baseScore, timeBonus: result.timeBonus, bonusType: result.bonusType, totalScore: result.totalScore });
    stopTimer();
    failedRef.current = [];

    const player = currentPlayerRef.current;
    const newEntry: ChainEntry = {
      word: entry, playedBy: player, score: result.totalScore, connectionType: result.connectionType, timeBonus: result.timeBonus,
      bonusScore: result.bonusScore, bonusType: result.bonusType,
      baseScore: result.baseScore, levelBonus: result.levelBonus, level: result.level,
    };
    const newChain = [...prevChain, newEntry];
    const newUsed = new Set([...used, simplified]);
    const newScores: [number, number] = [...scoresRef.current] as [number, number];
    newScores[player] += result.totalScore;

    const currentMode = modeRef.current;
    const dict = dictionaryRef.current;
    if (checkGoal(newScores)) {
      setChain(newChain);
      chainRef.current = newChain;
      return;
    }
    setScores(newScores);
    scoresRef.current = newScores;

    // The turn passes on: to the computer, to the other player, or (practice) back to you
    const next: 0 | 1 = currentMode === 'solo' ? 0 : player === 0 ? 1 : 0;
    if (isDeadEnd(dict, entry, newUsed)) {
      // Nothing can follow this word: a New Chain at once, with nobody losing a life
      flowRef.current?.newChain('dead-end', next, newChain, newScores);
    } else {
      setChain(newChain);
      chainRef.current = newChain;
      flowRef.current?.handOver(next, entry, newChain, newUsed, newScores);
    }
  }, [status, isComputerThinking, stopTimer, checkGoal]);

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
    setComputerLevel(null);
    computerLevelRef.current = null;
    practiceRef.current = undefined;
    setStatus('ready');
  }, [stopTimer, stopComputer]);

  return {
    dictionaryLoading, status, mode, computerLevel, chainMode, chain, scores, currentPlayer,
    timeRemaining, isComputerThinking, gameOverReason, lastMoveResult,
    lives,
    turnSeconds,
    submitWord, startGame, resetGame, finishGame,
  };
}
