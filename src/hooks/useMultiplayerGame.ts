'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import usePartySocket from 'partysocket/react';
import { playSound, playMoveReward, playCountdownTick, playTimeoutGong, ringGameStart } from '@/lib/sound';
import { clockSnapshotOf, onlineClockCue, type ClockSnapshot, type HeardCue } from '@/lib/countdownSound';
import { ROOM_MESSAGES, roomRetryDelay, type RoomIssue } from '@/lib/roomProtocol';
import type { DifficultyGroup } from '@/lib/difficulty';
import { playedLinkPoints } from '@/lib/linkCategory';
import type { QuickSeries, RematchAction } from '@/lib/quickMatch';
import { judgeState, snapshotOf, type PendingInput, type RejectionSnapshot } from '@/lib/ownRejection';

export interface WordEntry {
  simplified: string;
  pinyin: string;
  english: string;
  firstChar: string;
  lastChar: string;
  wordLength: number;
  isChengyu: boolean;
  hskLevel: number | null;
}

export interface ChainEntry {
  word: WordEntry;
  playedBy: string;
  playerIndex: number;
  score: number;
  connectionType: string;
  timeBonus?: number; // absent in pre-GAME-18 rooms
  /** The word bonus inside `score` (GAME-11); missing on moves of a room that began before it: 0 */
  bonusScore?: number;
  bonusType?: 'none' | 'length' | 'chengyu' | 'long';
  /** The link points, the level bonus (both inside `score`) and the level of the word (GAME-22); missing on older moves */
  baseScore?: number;
  levelBonus?: number;
  level?: DifficultyGroup | null;
  /** Only on a starting word the server chose after the first one: why the chain was replaced (a New Chain) */
  newChain?: 'dead-end' | 'all-failed';
}

export interface PlayerInfo {
  id: string;
  index: number;
  name: string;
  score: number;
  connected: boolean;
  timeouts: number;
  lives: number;
  eliminated: boolean;
}

export type RoomStatus = 'waiting' | 'playing' | 'game-over';
export type ChainMode = 'learner' | 'advanced';

export interface RoomState {
  status: RoomStatus;
  hostId: string | null;
  quick?: QuickSeries;
  starterId?: string;
  players: PlayerInfo[];
  chain: ChainEntry[];
  currentPlayerIndex: number;
  turnSeconds: number;
  timeRemaining: number;
  targetScore: number | null;
  winnerId?: string | null;
  livesMode: number | null;
  chainMode: ChainMode;
  gameOverReason: string | null;
  lastMoveError: string | null;
  /** Who ran out of time on the word on the table, one after the other (cleared by a word in time and by a New Chain) */
  failedPlayers?: number[];
  /** Which turn it is; a word is sent with it, so the server can tell a word for an earlier turn */
  turnId?: number;
}

type ServerMsg =
  | { type: 'state'; state: RoomState; you: number | null }
  | { type: 'error'; message: string }
  | { type: 'unavailable'; issue?: RoomIssue; message: string };

// The online server (party/). Local development uses `npm run server:dev`.
export const PARTYKIT_HOST = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? (
  process.env.NODE_ENV === 'development'
    ? 'localhost:8787'
    : 'chinese-word-chain.mandarin-word-chain-claude.workers.dev'
);

export function getOrCreateClientId(): string {
  const key = 'mpClientId';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}

export function useMultiplayerGame(roomId: string, playerName: string, generation?: string) {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [myIndex, setMyIndex] = useState<number | null>(null);
  // Connection status for the lobby: false while the socket is closed or reconnecting
  const [connected, setConnected] = useState(false);
  // Set when the server refuses us because the table has no free seat
  const [roomFull, setRoomFull] = useState(false);
  const [unavailable, setUnavailable] = useState<RoomIssue | null>(null);
  const retryCount = useRef(0);

  // Sound effects: track chain growth so we only chime on our own accepted move.
  const prevChainLenRef = useRef(0);
  const prevStatusRef = useRef<RoomStatus | null>(null);
  // The gong for a refused word of our own: the word that waits for its verdict, and the state before the one that arrives (see lib/ownRejection.ts)
  // The clock's sounds: the state before, and the last second that was answered (see lib/countdownSound.ts)
  const prevClockRef = useRef<ClockSnapshot | null>(null);
  const heardClockRef = useRef<HeardCue | null>(null);
  const pendingRef = useRef<PendingInput | null>(null);
  const prevSnapshotRef = useRef<RejectionSnapshot | null>(null);

  const ws = usePartySocket({
    host: PARTYKIT_HOST,
    party: 'game-room',
    room: roomId,
    query: generation ? { v: generation } : undefined,
    onOpen() {
      setConnected(true);
      pendingRef.current = null; prevSnapshotRef.current = null;   // joining or reconnecting never makes a sound for an old refusal
      prevChainLenRef.current = 0; prevStatusRef.current = null;   // nor for the words that are already on the table
      prevClockRef.current = null; heardClockRef.current = null;   // nor for a clock that is already running
      // Fires on first connect and every reconnect; the server matches us by clientId.
      ws.send(JSON.stringify({ type: 'join', name: playerName || localStorage.getItem('playerName'), clientId: getOrCreateClientId() }));
    },
    onClose() {
      setConnected(false);
      pendingRef.current = null; prevSnapshotRef.current = null; prevClockRef.current = null;
    },
    onMessage(e: MessageEvent) {
      const msg = JSON.parse(e.data as string) as ServerMsg;
      if (msg.type === 'state') {
        retryCount.current = 0;
        setUnavailable(null);
        const chain = msg.state.chain;
        // The bell rings once, for everyone, when a lobby becomes a game: never on joining or reconnecting
        if ((prevStatusRef.current === 'waiting' || prevStatusRef.current === 'game-over') && msg.state.status === 'playing' && chain.length <= 1) ringGameStart();
        prevStatusRef.current = msg.state.status;
        // Chime when a word was added and it was our own move (a New Chain adds a starting word after a move: look at all that is new).
        if (chain.length > prevChainLenRef.current && prevChainLenRef.current > 0 && msg.you !== null) {
          const added = chain.slice(prevChainLenRef.current);
          // one reward, for the newest word of ours that the table confirmed, by what the server scored it with
          const own = added.filter(e => e.playedBy !== 'start' && e.playerIndex === msg.you).at(-1);
          if (own && own.timeBonus !== undefined) playMoveReward({ baseScore: playedLinkPoints(own), timeBonus: own.timeBonus, bonusType: own.bonusType, totalScore: own.score });
        }
        prevChainLenRef.current = chain.length;
        // A word of ours that the server refused: the gong plays once, for the state that answers it (the refusal reaches everybody in the table state)
        const snapshot = snapshotOf(msg.state);
        const verdict = judgeState(msg.you !== null ? pendingRef.current : null, prevSnapshotRef.current, snapshot, Date.now());
        pendingRef.current = msg.you !== null ? verdict.pending : null;
        prevSnapshotRef.current = snapshot;
        if (verdict.play) playSound('wrong');
        // The table's clock, for every player at the table: a knock at 3, 2 and 1 left, one soft gong when the time ran out (also one that the server ended at once because a late word came in)
        const clock = clockSnapshotOf(msg.state);
        const heard = onlineClockCue(prevClockRef.current, clock, msg.you, heardClockRef.current);
        prevClockRef.current = clock;
        heardClockRef.current = heard.heard;
        if (heard.cue === 'tick') playCountdownTick(); else if (heard.cue === 'timeout') playTimeoutGong();
        setRoomState(msg.state);
        setMyIndex(msg.you);
        setServerError(null);
      } else if (msg.type === 'unavailable') {
        const issue = msg.issue && Object.hasOwn(ROOM_MESSAGES, msg.issue) ? msg.issue :
          (Object.keys(ROOM_MESSAGES) as RoomIssue[]).find(key => ROOM_MESSAGES[key] === msg.message) ?? 'offline';
        if (issue === 'full') setRoomFull(true);
        else setUnavailable(issue);
      } else if (msg.type === 'error') {
        // Server rejected our move (invalid word / connection / not your turn), or the table is full.
        if (/full/i.test(msg.message)) { setRoomFull(true); return; }
        pendingRef.current = null;   // this answer already has its sound
        // "That turn is already over" is the answer to a late word: the time-out has its own gong, there is no second one for the word
        if (!/already over/i.test(msg.message)) playSound('wrong');
        setServerError(msg.message);
      }
    },
  });

  const turnId = roomState?.turnId;
  // Keep ordinary network recovery in PartySocket. On an explicit refusal
  // stop its immediate retries and use the server-specific delay instead.
  useEffect(() => {
    if (!roomFull && !unavailable) return;
    ws.close();
    if (!unavailable) return;
    const delay = roomRetryDelay(unavailable, retryCount.current);
    if (delay === null) return;
    const timer = window.setTimeout(() => {
      retryCount.current++;
      setUnavailable(null);
      ws.reconnect();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [roomFull, unavailable, ws]);

  const submitWord = useCallback((word: string) => {
    if (ws) pendingRef.current = { turnId, at: Date.now() };   // our word waits for its verdict, in this turn
    ws?.send(JSON.stringify({ type: 'play', word, turnId }));
  }, [ws, turnId]);

  const startGame = useCallback((turnSeconds: 15 | 30 | 60, targetScore: number | null, livesMode: number | null, chainMode: ChainMode = 'learner') => {
    ws?.send(JSON.stringify({ type: 'start', turnSeconds, targetScore, livesMode, chainMode }));
  }, [ws]);

  const setChainMode = useCallback((chainMode: ChainMode) => {
    ws?.send(JSON.stringify({ type: 'setMode', chainMode }));
  }, [ws]);

  const revision = roomState?.quick?.revision;
  const rematch = useCallback((action?: RematchAction) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'rematch', action, turnId, revision }));
  }, [ws, turnId, revision]);

  const myPlayer = myIndex === null ? undefined : roomState?.players[myIndex];
  const isMyTurn = myIndex !== null && roomState?.currentPlayerIndex === myIndex;
  const isHost = myPlayer !== undefined && roomState?.hostId === myPlayer.id;

  return { roomState, myIndex, isMyTurn, isHost, serverError, connected, roomFull, unavailable, submitWord, startGame, setChainMode, rematch };
}
