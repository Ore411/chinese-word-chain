import { Server, routePartykitRequest, type Connection, type WSMessage } from 'partyserver';
import { evaluateMove, findValidMoves, type WordEntry, type ChainMode } from '../../src/lib/gameRules';
import { effectiveChainMode } from '../../src/lib/features';
import { parseDictionary } from './dictionary';

interface Env {
  GameRoom: DurableObjectNamespace<GameRoom>;
  ASSETS: Fetcher;
}

// ── Types ────────────────────────────────────────────────────────────────────

interface ChainEntry {
  word: WordEntry;
  playedBy: string; // public player id or 'start'
  playerIndex: number;
  score: number;
  connectionType: string;
  speedMultiplier: number;
}

type RoomStatus = 'waiting' | 'playing' | 'game-over';

export interface PlayerInfo {
  id: string;       // public id, safe to show to everyone in the room
  clientId: string; // private id from localStorage; never sent to clients
  index: number;
  name: string;
  score: number;
  connected: boolean;
  timeouts: number;    // 0–3 (used in endless mode)
  lives: number;       // current lives (used in lives mode)
  eliminated: boolean;
}

export interface RoomState {
  status: RoomStatus;
  hostId: string | null;
  players: PlayerInfo[];
  chain: ChainEntry[];
  currentPlayerIndex: number;
  turnSeconds: number;
  timeRemaining: number;
  targetScore: number | null;  // First-to-X mode
  livesMode: number | null;    // Lives mode: starting lives per player (1/2/3)
  chainMode: ChainMode;        // 'learner' | 'advanced'
  gameOverReason: string | null;
  lastMoveError: string | null;
}

type PublicState = Omit<RoomState, 'players'> & { players: Omit<PlayerInfo, 'clientId'>[] };

// ── Message types ────────────────────────────────────────────────────────────

type ServerMsg =
  | { type: 'state'; state: PublicState; you: number | null }
  | { type: 'error'; message: string };

type ClientMsg =
  | { type: 'join'; name: string; clientId: string }
  | { type: 'start'; turnSeconds: number; targetScore: number | null; livesMode: number | null; chainMode: ChainMode }
  | { type: 'setMode'; chainMode: ChainMode }
  | { type: 'rematch' }
  | { type: 'play'; word: string };

// ── Dictionary ───────────────────────────────────────────────────────────────

let cachedDict: Promise<Map<string, WordEntry>> | null = null;

function getDictionary(env: Env): Promise<Map<string, WordEntry>> {
  cachedDict ??= env.ASSETS.fetch('https://assets.local/dictionary.tsv')
    .then(async res => {
      if (!res.ok) throw new Error('Failed to load dictionary');
      return parseDictionary(await res.text());
    })
    .catch(e => { cachedDict = null; throw e; });
  return cachedDict;
}

function pickStartingWord(dict: WordEntry[]): WordEntry {
  const pool = dict.filter(e => e.wordLength === 2 && e.hskLevel !== null && e.hskLevel <= 4);
  const source = pool.length > 0 ? pool : dict.filter(e => e.wordLength === 2);
  return source[Math.floor(Math.random() * source.length)];
}

function clientIdOf(conn: Connection): string | undefined {
  return (conn.state as { clientId?: string } | null)?.clientId;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TURN_SECONDS = 30;
const MAX_PLAYERS = 10;
const MAX_TIMEOUTS = 3;
const TIMEOUT_PENALTY = 5;

// ── Room server ──────────────────────────────────────────────────────────────

export class GameRoom extends Server<Env> {
  private state: RoomState = {
    status: 'waiting',
    hostId: null,
    players: [],
    chain: [],
    currentPlayerIndex: 0,
    turnSeconds: TURN_SECONDS,
    timeRemaining: TURN_SECONDS,
    targetScore: null,
    livesMode: null,
    chainMode: 'learner',
    gameOverReason: null,
    lastMoveError: null,
  };

  private words = new Map<string, WordEntry>();
  private dict: WordEntry[] = [];
  private usedWords = new Set<string>();
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  async onStart() {
    this.words = await getDictionary(this.env);
    this.dict = [...this.words.values()];
    const saved = await this.ctx.storage.get<RoomState>('state');
    if (saved) this.state = saved;
    const savedUsed = await this.ctx.storage.get<string[]>('usedWords');
    if (savedUsed) this.usedWords = new Set(savedUsed);
  }

  onConnect(conn: Connection) {
    this.sendState(conn);
  }

  async onMessage(sender: Connection, raw: WSMessage) {
    if (typeof raw !== 'string') return;
    let msg: ClientMsg;
    try { msg = JSON.parse(raw) as ClientMsg; } catch { return; }

    if (msg.type === 'join') await this.handleJoin(sender, msg.name, msg.clientId);
    else if (msg.type === 'start') await this.handleStart(sender, msg.turnSeconds, msg.targetScore, msg.livesMode, msg.chainMode);
    else if (msg.type === 'setMode') await this.handleSetMode(sender, msg.chainMode);
    else if (msg.type === 'rematch') await this.handleRematch(sender);
    else if (msg.type === 'play') await this.handlePlay(sender, msg.word);
  }

  async onClose(conn: Connection) {
    const player = this.playerFor(conn);
    if (!player) return;
    // Another open tab or a finished reconnect keeps the player present
    const stillHere = [...this.getConnections()].some(c => c !== conn && clientIdOf(c) === player.clientId);
    if (stillHere) return;

    if (this.state.status === 'playing') {
      // Mark offline but keep in game — timer will handle their turn naturally
      player.connected = false;
      this.broadcastState();
      await this.saveState();
    } else if (this.state.status === 'waiting') {
      this.state.players = this.state.players.filter(p => p !== player);
      this.state.players.forEach((p, i) => { p.index = i; });
      if (this.state.hostId === player.id) {
        this.state.hostId = this.state.players[0]?.id ?? null;
      }
      this.broadcastState();
      await this.saveState();
    }
  }

  private playerFor(conn: Connection): PlayerInfo | undefined {
    const clientId = clientIdOf(conn);
    return clientId ? this.state.players.find(p => p.clientId === clientId) : undefined;
  }

  private send(conn: Connection, msg: ServerMsg) {
    conn.send(JSON.stringify(msg));
  }

  private sendState(conn: Connection) {
    const players = this.state.players.map(({ clientId: _private, ...p }) => p);
    this.send(conn, { type: 'state', state: { ...this.state, players }, you: this.playerFor(conn)?.index ?? null });
  }

  private broadcastState() {
    for (const conn of this.getConnections()) this.sendState(conn);
  }

  // ── Handlers ──────────────────────────────────────────────────────────────

  private async handleJoin(conn: Connection, name: string, clientId: string) {
    if (typeof clientId !== 'string' || !clientId) return;

    // Reconnect: player already exists with this clientId
    if (this.state.players.some(p => p.clientId === clientId)) {
      conn.setState({ clientId });
      this.playerFor(conn)!.connected = true;
      this.broadcastState();
      await this.saveState();
      return;
    }

    if (this.state.status !== 'waiting') {
      this.send(conn, { type: 'error', message: 'Game already in progress' });
      return;
    }
    if (this.state.players.length >= MAX_PLAYERS) {
      this.send(conn, { type: 'error', message: 'Room is full (max 10 players)' });
      return;
    }

    const index = this.state.players.length;
    const trimmedName = String(name ?? '').trim().slice(0, 20) || `Player ${index + 1}`;
    const id = crypto.randomUUID();
    this.state.players.push({ id, clientId, index, name: trimmedName, score: 0, connected: true, timeouts: 0, lives: 0, eliminated: false });
    conn.setState({ clientId });

    if (!this.state.hostId) this.state.hostId = id;

    this.broadcastState();
    await this.saveState();
  }

  private async handleStart(conn: Connection, turnSeconds: number, targetScore: number | null, livesMode: number | null, chainMode: ChainMode = 'learner') {
    if (this.state.status !== 'waiting') return;
    if (this.state.hostId !== this.playerFor(conn)?.id) {
      this.send(conn, { type: 'error', message: 'Only the host can start the game' });
      return;
    }
    if (this.state.players.length < 2) {
      this.send(conn, { type: 'error', message: 'Need at least 2 players to start' });
      return;
    }
    const validSeconds = [15, 30, 60].includes(turnSeconds) ? turnSeconds : TURN_SECONDS;
    const validTarget = targetScore && [100, 200, 500].includes(targetScore) ? targetScore : null;
    const validLives = livesMode && [1, 2, 3].includes(livesMode) ? livesMode : null;
    const validChainMode: ChainMode = effectiveChainMode(chainMode);
    // Only one mode at a time — lives takes priority if both sent
    await this.startGame(validSeconds, validLives ? null : validTarget, validLives, validChainMode);
  }

  /** The host picks Learner or Advanced in the lobby; everyone in the room sees it at once. */
  private async handleSetMode(conn: Connection, chainMode: ChainMode) {
    if (this.state.status !== 'waiting') return;
    if (this.state.hostId !== this.playerFor(conn)?.id) return;
    this.state.chainMode = effectiveChainMode(chainMode);
    this.broadcastState();
    await this.saveState();
  }

  private async handleRematch(conn: Connection) {
    if (this.state.status !== 'game-over') return;
    if (this.state.hostId !== this.playerFor(conn)?.id) {
      this.send(conn, { type: 'error', message: 'Only the host can start a rematch' });
      return;
    }
    this.stopTimer();
    this.usedWords = new Set();
    this.state.status = 'waiting';
    this.state.chain = [];
    this.state.targetScore = null;
    this.state.livesMode = null;
    this.state.chainMode = 'learner';
    this.state.gameOverReason = null;
    this.state.lastMoveError = null;
    this.state.currentPlayerIndex = 0;
    this.state.players.forEach(p => {
      p.score = 0;
      p.timeouts = 0;
      p.lives = 0;
      p.eliminated = false;
    });
    this.broadcastState();
    await this.saveState();
  }

  private async handlePlay(conn: Connection, simplified: string) {
    if (this.state.status !== 'playing') return;

    const player = this.playerFor(conn);
    if (!player) return;
    if (player.index !== this.state.currentPlayerIndex) {
      this.send(conn, { type: 'error', message: 'Not your turn' });
      return;
    }

    const entry = this.words.get(simplified);
    if (!entry) {
      this.state.lastMoveError = 'Word not found in dictionary';
      this.broadcastState();
      return;
    }

    const prevWord = this.state.chain[this.state.chain.length - 1].word;
    const result = evaluateMove(prevWord, entry, this.usedWords, this.state.timeRemaining, this.state.turnSeconds, effectiveChainMode(this.state.chainMode));
    if (!result.valid) {
      this.state.lastMoveError =
        result.reason === 'already-used' ? 'Word already used' :
        result.reason === 'copied-character' ? 'Copied character' :
        'Invalid connection';
      this.broadcastState();
      return;
    }

    this.stopTimer();
    this.state.lastMoveError = null;
    player.connected = true;

    const score = result.totalScore;
    this.state.chain.push({
      word: entry, playedBy: player.id, playerIndex: player.index,
      score, connectionType: result.connectionType, speedMultiplier: result.speedMultiplier,
    });
    this.usedWords.add(simplified);
    this.state.players[player.index].score += score;

    // Check if player hit target score (first-to-X mode)
    if (this.state.targetScore !== null && this.state.players[player.index].score >= this.state.targetScore) {
      this.state.status = 'game-over';
      this.state.gameOverReason = `${player.name} reached ${this.state.targetScore} points!`;
      this.broadcastState();
      await this.saveState();
      return;
    }

    // Check if the chain is now stuck (no valid moves from this new word)
    if (findValidMoves(entry, this.dict, this.usedWords).length === 0) {
      this.state.status = 'game-over';
      this.state.gameOverReason = 'No valid moves left — chain complete!';
      this.broadcastState();
      await this.saveState();
      return;
    }

    this.advanceToNextPlayer();
    this.broadcastState();
    await this.saveState();
    this.startTimer();
  }

  // ── Game flow ──────────────────────────────────────────────────────────────

  private async startGame(turnSeconds: number = TURN_SECONDS, targetScore: number | null = null, livesMode: number | null = null, chainMode: ChainMode = 'learner') {
    const startWord = pickStartingWord(this.dict);
    this.usedWords = new Set([startWord.simplified]);

    const firstPlayer = Math.floor(Math.random() * this.state.players.length);
    this.state.status = 'playing';
    this.state.turnSeconds = turnSeconds;
    this.state.targetScore = targetScore;
    this.state.livesMode = livesMode;
    this.state.chainMode = effectiveChainMode(chainMode);
    this.state.chain = [{
      word: startWord, playedBy: 'start', playerIndex: firstPlayer,
      score: 0, connectionType: '', speedMultiplier: 1,
    }];
    this.state.currentPlayerIndex = firstPlayer;
    this.state.timeRemaining = turnSeconds;
    this.state.gameOverReason = null;
    this.state.lastMoveError = null;
    this.state.players.forEach(p => { p.score = 0; p.timeouts = 0; p.lives = livesMode ?? 0; p.eliminated = false; });

    this.broadcastState();
    await this.saveState();
    this.startTimer();
  }

  private startTimer() {
    this.stopTimer();
    this.state.timeRemaining = this.state.turnSeconds;
    // Hold the full time for one extra second so the first two seconds are worth 3.0×
    let holdFirstTick = true;
    this.timerInterval = setInterval(async () => {
      if (holdFirstTick) { holdFirstTick = false; return; }
      this.state.timeRemaining -= 1;
      this.broadcastState();
      if (this.state.timeRemaining <= 0) {
        this.stopTimer();
        await this.handleTurnTimeout();
      }
    }, 1000);
  }

  private async handleTurnTimeout() {
    const player = this.state.players[this.state.currentPlayerIndex];
    player.score -= TIMEOUT_PENALTY;

    if (this.state.livesMode !== null) {
      // Lives mode: lose a life, eliminate at 0
      player.lives -= 1;
      if (player.lives <= 0) {
        player.eliminated = true;
      }
    } else {
      // Endless / First-to-X mode: timeout strikes
      player.timeouts += 1;
      if (player.timeouts >= MAX_TIMEOUTS) {
        player.eliminated = true;
      }
    }

    if (player.eliminated) {
      const active = this.state.players.filter(p => !p.eliminated);
      if (active.length < 2) {
        this.state.status = 'game-over';
        this.state.gameOverReason =
          active.length === 1 ? `${active[0].name} is the last player standing!` : 'All players eliminated';
        this.broadcastState();
        await this.saveState();
        return;
      }
    }

    this.advanceToNextPlayer();
    this.broadcastState();
    await this.saveState();
    this.startTimer();
  }

  private advanceToNextPlayer() {
    const total = this.state.players.length;
    let next = (this.state.currentPlayerIndex + 1) % total;
    for (let i = 0; i < total; i++) {
      if (!this.state.players[next].eliminated) break;
      next = (next + 1) % total;
    }
    this.state.currentPlayerIndex = next;
  }

  private stopTimer() {
    if (this.timerInterval) { clearInterval(this.timerInterval); this.timerInterval = null; }
  }

  private async saveState() {
    await this.ctx.storage.put('state', this.state);
    await this.ctx.storage.put('usedWords', [...this.usedWords]);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (await routePartykitRequest(request, env as unknown as Record<string, unknown>)) ?? new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
