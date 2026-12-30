import { activeWinner, DEFAULT_TARGET_SCORE, reachedTarget } from '../../src/lib/matchGoal';
import type { DifficultyGroup } from '../../src/lib/difficulty';
import { lookupSubmission } from '../../src/lib/lexicon';
import { Server, getServerByName, routePartykitRequest, type Connection, type WSMessage } from 'partyserver';
import { MOVE_ERROR_TEXT, evaluateMove, type WordEntry, type ChainMode, type WordBonusType } from '../../src/lib/gameRules';
import { STARTING_LIVES, MAX_TIMEOUTS, TIMEOUT_PENALTY } from '../../src/lib/timeoutRules';
import { isPastDeadline, secondsLeft, tickLeft } from '../../src/lib/turnClock';
import { isDeadEnd, nextActivePlayer, pickNewChainWord, pickOpeningWord, registerFailure, type NewChainReason } from '../../src/lib/newChain';
import { effectiveChainMode } from '../../src/lib/features';
import type { QuickSeries, RematchAction } from '../../src/lib/quickMatch';
import { parseDictionary } from './dictionary';

import { CodePool, HEARTBEAT_MS, LEASE_MS, RECONNECT_MS, RESERVE_MS, type Access, type Claim } from './roomDirectory';
import { handleRooms } from './roomRoutes';
import { isQuickRoom, NUMERIC_ROOM, OLD_ROOM, ROOM_MESSAGES, type RoomIssue } from '../../src/lib/roomProtocol';

interface Env {
  RoomDirectory: DurableObjectNamespace<RoomDirectory>;
  GameRoom: DurableObjectNamespace<GameRoom>;
  QuickQueue: DurableObjectNamespace<QuickQueue>;
  ASSETS: Fetcher;
}

// ── Types ────────────────────────────────────────────────────────────────────

interface ChainEntry {
  word: WordEntry;
  playedBy: string; // public player id or 'start'
  playerIndex: number;
  score: number;
  connectionType: string;
  timeBonus?: number; // missing on moves saved before GAME-18
  /** The word bonus inside `score` (GAME-11); missing on moves saved before it: 0 */
  bonusScore?: number;
  bonusType?: WordBonusType;
  /** The link points, the level bonus (both inside `score`) and the level of the word (GAME-22); missing on older moves */
  baseScore?: number;
  levelBonus?: number;
  level?: DifficultyGroup | null;
  /** Only on a starting word the server chose after the first one: why the chain was replaced (a New Chain). Scores nothing. */
  newChain?: NewChainReason;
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
  starterId?: string; // retained through the lobby, independent of winner and last turn
  quick?: QuickSeries;
  players: PlayerInfo[];
  chain: ChainEntry[];
  currentPlayerIndex: number;
  turnSeconds: number;
  timeRemaining: number;
  targetScore: number | null;
  winnerId?: string | null;  // absent in snapshots from before ACA-10
  livesMode: number | null;    // Lives mode: starting lives per player (1/2/3)
  chainMode: ChainMode;        // 'learner' | 'advanced'
  gameOverReason: string | null;
  lastMoveError: string | null;
  /** Who ran out of time on the word on the table, one after the other. A word played in time clears it; a New Chain clears it. */
  failedPlayers: number[];
  /** Counts the turns, and is saved with the room: a timer, a word or a restart that belongs to an earlier turn is ignored (no double timeout, no double New Chain) */
  turnId: number;
  /** When the turn on the table ends, in milliseconds since 1970. A room that is woken up again resumes its clock from this. */
  turnDeadline: number | null;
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
  | { type: 'rematch'; action?: RematchAction; turnId?: number; revision?: number }
  | { type: 'play'; word: string; turnId?: number };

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

function clientIdOf(conn: Connection): string | undefined {
  return (conn.state as { clientId?: string } | null)?.clientId;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TURN_SECONDS = 30;
const MAX_PLAYERS = 10;

// A single queue of live sockets. Reserve both seats before disclosing the room
// to the pair. No player names or browser IDs are broadcast in the queue.
export class QuickQueue extends Server<Env> {
  private waiting = new Map<string, Connection>();
  private matching = new Set<string>();

  onClose(conn: Connection) {
    const id = clientIdOf(conn);
    if (id && this.waiting.get(id) === conn) this.waiting.delete(id);
  }

  async onMessage(sender: Connection, raw: WSMessage) {
    if (typeof raw !== 'string' || clientIdOf(sender)) return;
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    const id = msg?.clientId;
    if (msg?.type !== 'search' || typeof id !== 'string' || !id || id.length > 100) return;
    if (this.waiting.has(id) || this.matching.has(id)) {
      sender.send(JSON.stringify({ type: 'error', message: 'Already searching in another tab.' }));
      return;
    }
    sender.setState({ clientId: id });
    const first = this.waiting.entries().next().value;
    if (!first) {
      this.waiting.set(id, sender);
      sender.send(JSON.stringify({ type: 'searching' }));
      return;
    }

    const [otherId, other] = first;
    this.waiting.delete(otherId);
    this.matching.add(id);
    this.matching.add(otherId);
    try {
      const roomId = 'q-' + crypto.randomUUID();
      const room = await getServerByName<Env, GameRoom>(this.env.GameRoom, roomId);
      await room.reserveQuick([otherId, id]);
      if (other.readyState !== 1 || sender.readyState !== 1) throw new Error('Player left');
      const paired = JSON.stringify({ type: 'paired', roomId });
      other.send(paired);
      sender.send(paired);
    } catch {
      for (const conn of [other, sender]) {
        if (conn.readyState === 1) conn.send(JSON.stringify({ type: 'error', message: 'Could not start this match. Please try again.' }));
      }
    } finally {
      this.matching.delete(id);
      this.matching.delete(otherId);
    }
  }
}

export class RoomDirectory extends Server<Env> {
  private pool = new CodePool(this.ctx.storage.sql, fn => this.ctx.storage.transactionSync(fn));

  onStart() { this.pool.init(Date.now()); }
  claim() { return this.pool.claim(Date.now()); }
  lookup(code: string, network: string, hasVersion: boolean) {
    const now = Date.now();
    const row = NUMERIC_ROOM.test(code) ? this.pool.lookup(code) : undefined;
    const current = row?.active && row.until_ms > now ? row.generation : null;
    if (!hasVersion && !this.pool.canLookUp(network, now, !current)) return { busy: true };
    return { current, expired: !!row?.generation && !current, chargedAt: !hasVersion && !current ? now : null };
  }
  confirmLegacy(network: string, chargedAt: number) { this.pool.confirmLegacy(network, chargedAt); }
  migrating() { return this.pool.legacyWindow(Date.now()); }
  activate(claim: Claim) { return this.pool.activate(claim, Date.now()); }
  renew(claim: Claim) { return this.pool.renew(claim, Date.now()); }
  release(claim: Claim) { this.pool.release(claim, Date.now()); }
  allow(ip: string, create: boolean) {
    // A large class may create many rooms behind a single NAT. Budget connections
    // separately so that an exhausted creation quota never blocks reconnects.
    return this.pool.allow((create ? 'c:' : 'j:') + ip, Date.now(), create ? 90 : 360);
  }
}

const directory = (env: Env) => getServerByName<Env, RoomDirectory>(env.RoomDirectory, 'private-v1');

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
    failedPlayers: [],
    turnId: 0,
    turnDeadline: null,
  };

  // Kept outside RoomState: seat reservations never go over the client socket.
  private reserved?: string[];

  async reserveQuick(ids: [string, string]) {
    if (this.reserved || this.state.players.length || ids[0] === ids[1]) throw new Error('Invalid reservation');
    this.reserved = ids;
    this.state.quick = { game: 0, wins: [0, 0], offeredBy: null, revision: 0 };
    await this.ctx.storage.put({ reserved: ids, state: this.state });
  }

  // Stored outside the public state. A fresh generation has a fresh Durable
  // Object, so even late timers and old connections cannot address a new game.
  private access?: Access;
  private closed = false;
  private legacyCandidate = false;

  async reservePrivate(claim: Claim, creator: string) {
    if (this.name !== 'p-' + claim.generation || this.access || this.closed || this.state.players.length) {
      throw new Error('Invalid reservation');
    }
    this.access = { ...claim, creator, leaseUntil: Date.now() + LEASE_MS, expires: Date.now() + RESERVE_MS };
    await this.scheduleExpiry();
  }

  async hasLegacyRoom(migrating: boolean) {
    if (!OLD_ROOM.test(this.name) || this.closed) return false;
    if (!this.access && migrating && this.legacyCandidate) {
      const owner = this.state.players.find(p => p.id === this.state.hostId);
      if (!owner) return false;
      this.access = { code: this.name, generation: '', creator: owner.clientId, leaseUntil: null, expires: Date.now() + RECONNECT_MS };
      await this.scheduleExpiry();
      await this.loadWords();
      await this.resumeTurn();
    }
    return !!this.access && !this.expired();
  }

  private present() {
    return [...this.getConnections()].some(c => c.readyState === 1 && !!this.playerFor(c));
  }

  acceptsInvitation(code: string, generation: string) {
    return this.access?.code === code && this.access.generation === generation && !this.expired();
  }

  private expired() {
    if (this.closed || !this.access) return this.closed;
    const { leaseUntil, expires } = this.access;
    return (leaseUntil !== null && leaseUntil <= Date.now()) || (expires <= Date.now() && !this.present());
  }

  private async scheduleExpiry(delay = HEARTBEAT_MS) {
    if (!this.access || this.closed) return;
    const now = Date.now();
    const hardStop = this.access.leaseUntil ?? Infinity;
    // Frequent joins and exits must not push the next lease renewal back indefinitely.
    const heartbeat = delay === HEARTBEAT_MS ? Math.max(now, hardStop - LEASE_MS + HEARTBEAT_MS) : Infinity;
    const next = Math.min(now + delay, this.access.expires, hardStop, heartbeat);
    await Promise.all([this.ctx.storage.put('access', this.access), this.ctx.storage.setAlarm(next)]);
  }

  async onAlarm() {
    const access = this.access;
    if (!access) return;
    if (!this.expired()) {
      if (!this.present()) return this.scheduleExpiry(RECONNECT_MS);
      const now = Date.now();
      access.expires = now + RECONNECT_MS;
      if (!access.generation) return this.scheduleExpiry();
      try {
        // Use the time BEFORE the RPC. The room must stop before the directory
        // may reuse its slot, even after an outage or a delayed alarm.
        if (await (await directory(this.env)).renew(access)) {
          access.leaseUntil = now + LEASE_MS;
          return this.scheduleExpiry();
        }
      } catch {
        return this.scheduleExpiry(60_000);
      }
    }
    this.closed = true;
    this.stopTimer();
    for (const c of this.getConnections()) this.unavailable(c, 'expired');
    await this.ctx.storage.delete(['access', 'state', 'usedWords']);
    // An unreachable directory also frees this generation at the hard deadline.
    if (access.generation) await (await directory(this.env)).release(access);
  }

  private unavailable(conn: Connection, issue: RoomIssue) {
    conn.send(JSON.stringify({ type: 'unavailable', issue, message: ROOM_MESSAGES[issue] }));
    conn.close(4004, issue);
  }

  private words = new Map<string, WordEntry>();
  private dict: WordEntry[] = [];
  private usedWords = new Set<string>();
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  async onStart() {
    // Restore the state, its used words and any private reservations together.
    const saved = await this.ctx.storage.get<RoomState | string[]>(['state', 'usedWords', 'reserved']);
    this.reserved = saved.get('reserved') as string[] | undefined;
    const savedState = saved.get('state') as RoomState | undefined;
    if (savedState) {
      this.state = { ...savedState, failedPlayers: savedState.failedPlayers ?? [], turnId: savedState.turnId ?? 0, turnDeadline: savedState.turnDeadline ?? null };
    }
    const savedUsed = saved.get('usedWords') as string[] | undefined;
    if (savedUsed) this.usedWords = new Set(savedUsed);
    // The server uses regular (non-hibernating) sockets. After a restart
    // both players must reconnect before a fresh game can begin.
    if (this.state.quick) {
      for (const player of this.state.players) player.connected = false;
      this.state.quick.offeredBy = null;
      this.state.quick.revision++;
    }
    if (this.name && !isQuickRoom(this.name)) {
      this.access = await this.ctx.storage.get<Access>('access');
      this.legacyCandidate = !!savedState?.players.length && OLD_ROOM.test(this.name);
      if (this.expired() || !this.access) return;
    }
    await this.loadWords();
    await this.resumeTurn();
  }

  /** A room that was running when the Worker stopped goes on with the time that was left: the clock restarts from the deadline, or the turn ends at once when it has passed. */
  private async resumeTurn() {
    if (this.state.status !== 'playing') return;
    const deadline = this.state.turnDeadline ?? Date.now() + this.state.timeRemaining * 1000;
    const left = secondsLeft(deadline, Date.now());
    if (left <= 0) {
      this.state.timeRemaining = 0;
      await this.handleTurnTimeout(this.state.turnId);
    } else {
      this.startTimer(left, deadline);
    }
  }

  /** The deadline decides, not the counter: when it has passed, the turn ends now (exactly once, the turn id is checked) and the caller must not score anything. */
  private expireIfDue(): boolean {
    if (this.state.status !== 'playing' || !isPastDeadline(this.state.turnDeadline, Date.now())) return false;
    this.stopTimer();
    this.state.timeRemaining = 0;
    return this.applyTurnTimeout(this.state.turnId);
  }

  private async loadWords() {
    if (this.dict.length) return;
    this.words = await getDictionary(this.env);
    this.dict = [...this.words.values()];
  }

  async onConnect(conn: Connection) {
    // No state is disclosed before a seat is confirmed.
    if (!this.access && !this.reserved) return this.unavailable(conn, 'missing');
    if (this.expired()) return this.unavailable(conn, 'expired');
    await this.loadWords();
  }

  async onMessage(sender: Connection, raw: WSMessage) {
    if (this.expired()) return this.unavailable(sender, 'expired');
    if (typeof raw !== 'string') return;
    let msg: ClientMsg;
    try { msg = JSON.parse(raw) as ClientMsg; } catch { return; }

    if (!msg) return;
    if (msg.type === 'join') await this.handleJoin(sender, msg.name, msg.clientId);
    else if (msg.type === 'start') await this.handleStart(sender, msg.turnSeconds, msg.chainMode);
    else if (msg.type === 'setMode') await this.handleSetMode(sender, msg.chainMode);
    else if (msg.type === 'rematch') await this.handleRematch(sender, msg.action, msg.turnId, msg.revision);
    else if (msg.type === 'play') await this.handlePlay(sender, msg.word, msg.turnId);
  }

  async onClose(conn: Connection) {
    const player = this.playerFor(conn);
    if (!player) return;
    // Another open tab or a finished reconnect keeps the player present
    const stillHere = [...this.getConnections()].some(c => c !== conn && clientIdOf(c) === player.clientId);
    if (stillHere) return;

    this.touchRoom();
    if (this.state.quick || this.state.status !== 'waiting') {
      // Keep a reserved seat on disconnect. An active turn still has its deadline.
      player.connected = false;
      if (this.state.quick) {
        this.state.quick.offeredBy = null;
        this.state.quick.revision++;
      }
      this.broadcastState();
      await this.saveState();
    } else {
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
    if (!this.playerFor(conn)) return;
    // Only public seat fields go over the wire, including when sending a saved final result.
    const players = this.state.players.map(({ id, index, name, score, connected, timeouts, lives, eliminated }) =>
      ({ id, index, name, score, connected, timeouts, lives, eliminated }));
    this.send(conn, { type: 'state', state: { ...this.state, players }, you: this.playerFor(conn)?.index ?? null });
  }

  private broadcastState() {
    for (const conn of this.getConnections()) this.sendState(conn);
  }

  // ── Handlers ──────────────────────────────────────────────────────────────

  private touchRoom() {
    if (!this.access || this.closed) return;
    this.access.expires = Date.now() + RECONNECT_MS;
    this.ctx.waitUntil(this.scheduleExpiry());
  }

  private async handleJoin(conn: Connection, name: string, clientId: string) {
    if (typeof clientId !== 'string' || !clientId || clientId.length > 100) return;
    if (this.name && !this.access && !this.reserved) return this.unavailable(conn, 'missing');
    if (this.expired()) return this.unavailable(conn, 'expired');
    if (this.access && !this.state.hostId && this.access.creator !== clientId) return this.unavailable(conn, 'waiting');

    if ((this.state.quick && !this.reserved?.includes(clientId)) ||
        (clientIdOf(conn) && clientIdOf(conn) !== clientId)) {
      this.send(conn, { type: 'error', message: 'This match is reserved for two other players.' });
      return;
    }

    // Reconnect: player already exists with this clientId
    if (this.state.players.some(p => p.clientId === clientId)) {
      conn.setState({ clientId });
      this.playerFor(conn)!.connected = true;
      this.touchRoom();
      if (this.quickReady()) return this.beginQuick();
      this.broadcastState();
      await this.saveState();
      return;
    }

    if (this.state.status !== 'waiting') {
      this.unavailable(conn, 'playing');
      return;
    }
    if (this.state.players.length >= MAX_PLAYERS) {
      this.unavailable(conn, 'full');
      return;
    }

    const index = this.state.players.length;
    const trimmedName = String(name ?? '').trim().slice(0, 20) || `Player ${index + 1}`;
    const id = crypto.randomUUID();
    this.state.players.push({ id, clientId, index, name: trimmedName, score: 0, connected: true, timeouts: 0, lives: 0, eliminated: false });
    conn.setState({ clientId });

    if (!this.state.quick && !this.state.hostId) this.state.hostId = id;
    this.touchRoom();
    if (this.quickReady()) {
      this.sendState(conn); // both seats observe waiting → playing for the start bell
      return this.beginQuick();
    }

    this.broadcastState();
    await this.saveState();
  }

  private quickReady() {
    return this.state.quick && this.state.status === 'waiting' &&
      this.state.players.length === 2 && this.state.players.every(p => p.connected);
  }

  private async beginQuick() {
    const previous = this.state.chain[0]?.word.simplified;
    const word = pickOpeningWord(this.dict, new Set(previous ? [previous] : [])) ?? pickOpeningWord(this.dict);
    if (!word) throw new Error('No starting word available');
    await this.startGame(word, TURN_SECONDS, DEFAULT_TARGET_SCORE, STARTING_LIVES, 'learner');
  }

  private async handleStart(conn: Connection, turnSeconds: number, chainMode: ChainMode = 'learner') {
    if (this.state.status !== 'waiting' || this.state.quick) return;
    if (this.state.hostId !== this.playerFor(conn)?.id) {
      this.send(conn, { type: 'error', message: 'Only the host can start the game' });
      return;
    }
    if (this.state.players.length < 2) {
      this.send(conn, { type: 'error', message: 'Need at least 2 players to start' });
      return;
    }
    const startWord = pickOpeningWord(this.dict);
    if (!startWord) {
      this.send(conn, { type: 'error', message: 'No starting word available' });
      return;
    }
    const validSeconds = [15, 30, 60].includes(turnSeconds) ? turnSeconds : TURN_SECONDS;
    const validChainMode: ChainMode = effectiveChainMode(chainMode);
    await this.startGame(startWord, validSeconds, DEFAULT_TARGET_SCORE, STARTING_LIVES, validChainMode);
  }

  /** The host picks Learner or Advanced in the lobby; everyone in the room sees it at once. */
  private async handleSetMode(conn: Connection, chainMode: ChainMode) {
    if (this.state.status !== 'waiting' || this.state.quick) return;
    if (this.state.hostId !== this.playerFor(conn)?.id) return;
    this.state.chainMode = effectiveChainMode(chainMode);
    this.broadcastState();
    await this.saveState();
  }

  private async handleRematch(conn: Connection, action?: RematchAction, turnId?: number, revision?: number) {
    if (this.state.status !== 'game-over') return;
    const quick = this.state.quick;
    if (quick) {
      const player = this.playerFor(conn);
      if (!player || !this.state.players.every(p => p.connected) ||
          turnId !== this.state.turnId || revision !== quick.revision) return;
      if (action === 'offer' && !quick.offeredBy) {
        quick.offeredBy = player.id;
        delete quick.response;
      } else if (action === 'accept' && quick.offeredBy && quick.offeredBy !== player.id) {
        return this.beginQuick();
      } else if (action === 'decline' && quick.offeredBy) {
        quick.response = quick.offeredBy === player.id ? 'Request cancelled.' : 'Rematch declined.';
        quick.offeredBy = null;
      } else return;
      quick.revision++;
      this.broadcastState();
      await this.saveState();
      return;
    }
    if (this.state.hostId !== this.playerFor(conn)?.id) {
      this.send(conn, { type: 'error', message: 'Only the host can start a rematch' });
      return;
    }
    this.stopTimer();
    this.usedWords = new Set();
    this.state.starterId ??= this.state.players[this.state.chain[0]?.playerIndex]?.id;
    this.state.players = this.state.players.filter(p => p.connected);
    this.state.players.forEach((p, i) => { p.index = i; });
    this.state.status = 'waiting';
    this.state.chain = [];
    this.state.targetScore = null;
    this.state.livesMode = null;
    this.state.chainMode = 'learner';
    this.state.winnerId = null;
    this.state.gameOverReason = null;
    this.state.lastMoveError = null;
    this.state.failedPlayers = [];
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

  private async handlePlay(conn: Connection, simplified: string, turnId?: number) {
    if (this.state.status !== 'playing') return;

    const player = this.playerFor(conn);
    if (!player) return;
    if (player.index !== this.state.currentPlayerIndex) {
      this.send(conn, { type: 'error', message: 'Not your turn' });
      return;
    }
    // A word typed for an earlier turn (the clock ran out, or the chain was replaced meanwhile) is never scored against the word on the table now,
    // and neither is one that arrives after the deadline, even when the clock has not ticked yet
    const stale = (turnId !== undefined && turnId !== this.state.turnId) || this.state.timeRemaining <= 0;
    const expired = this.expireIfDue();
    if (stale || expired) {
      this.send(conn, { type: 'error', message: 'That turn is already over' });
      if (expired) await this.saveState();
      return;
    }
    // From here until the move is applied nothing waits, so a second word cannot be checked against the same turn

    const { entry, reason } = lookupSubmission(simplified, word => this.words.get(word));
    if (!entry) {
      this.state.lastMoveError = MOVE_ERROR_TEXT[reason];
      this.broadcastState();
      return;
    }

    const prevWord = this.state.chain[this.state.chain.length - 1].word;
    // The speed comes from the time that is really left, so a tick that came late does not give a larger bonus than the deadline allows
    const timeLeft = this.state.turnDeadline === null ? this.state.timeRemaining : Math.min(this.state.timeRemaining, secondsLeft(this.state.turnDeadline, Date.now()));
    const result = evaluateMove(prevWord, entry, this.usedWords, timeLeft, this.state.turnSeconds);
    if (!result.valid) {
      this.state.lastMoveError = MOVE_ERROR_TEXT[result.reason ?? 'no-connection'];
      this.broadcastState();
      return;
    }

    this.stopTimer();
    this.state.lastMoveError = null;
    this.state.failedPlayers = [];   // a word in time clears the series of failures
    player.connected = true;

    const score = result.totalScore;
    this.state.chain.push({
      word: entry, playedBy: player.id, playerIndex: player.index,
      score, connectionType: result.connectionType, timeBonus: result.timeBonus,
      bonusScore: result.bonusScore, bonusType: result.bonusType,
      baseScore: result.baseScore, levelBonus: result.levelBonus, level: result.level,
    });
    this.usedWords.add(simplified);
    this.state.players[player.index].score += score;

    // Check if player hit target score (first-to-X mode)
    if (reachedTarget(player.score, this.state.targetScore)) {
      this.state.winnerId = player.id;
      this.state.turnDeadline = null;
      this.finishGame();
      this.state.gameOverReason = `${player.name} reached ${this.state.targetScore} points!`;
      this.broadcastState();
      await this.saveState();
      return;
    }

    // Nothing can follow this word: a New Chain at once, nobody loses anything. Otherwise the next player is up.
    if (isDeadEnd(this.dict, entry, this.usedWords)) {
      this.beginNewChain('dead-end', player.index);
    } else {
      this.advanceToNextPlayer();
      this.startTimer();
    }
    this.broadcastState();
    await this.saveState();
  }

  // ── Game flow ──────────────────────────────────────────────────────────────

  private async startGame(startWord: WordEntry, turnSeconds: number = TURN_SECONDS, targetScore: number | null = null, livesMode: number | null = null, chainMode: ChainMode = 'learner') {
    this.usedWords = new Set([startWord.simplified]);

    // Draw once. A rematch rotates from the previous opening seat, even
    // after a timeout, a New Chain, a reconnect or a win by the other seat.
    const prior = this.state.players.findIndex(p => p.id === this.state.starterId);
    const firstPlayer = prior < 0
      ? Math.floor(Math.random() * this.state.players.length)
      : (prior + 1) % this.state.players.length;
    this.state.starterId = this.state.players[firstPlayer].id;
    const quick = this.state.quick;
    if (quick) {
      quick.game++;
      delete quick.response;
      quick.offeredBy = null;
      quick.revision++;
    }
    this.state.status = 'playing';
    this.state.turnSeconds = turnSeconds;
    this.state.targetScore = targetScore;
    this.state.livesMode = livesMode;
    this.state.chainMode = effectiveChainMode(chainMode);
    this.state.chain = [{
      word: startWord, playedBy: 'start', playerIndex: firstPlayer,
      score: 0, connectionType: '', timeBonus: 0,
    }];
    this.state.currentPlayerIndex = firstPlayer;
    this.state.timeRemaining = turnSeconds;
    this.state.winnerId = null;
    this.state.gameOverReason = null;
    this.state.lastMoveError = null;
    this.state.failedPlayers = [];
    this.state.players.forEach(p => { p.score = 0; p.timeouts = 0; p.lives = livesMode ?? 0; p.eliminated = false; });

    this.startTimer();
    this.broadcastState();
    await this.saveState();
  }

  /** Starts the clock of a new turn (a fresh turn id, the full time), or, with `seconds` and `deadline`, takes up the turn that was running. */
  private startTimer(seconds?: number, deadline?: number) {
    this.stopTimer();
    if (seconds === undefined) this.state.turnId += 1;
    const serial = this.state.turnId;
    this.state.timeRemaining = seconds ?? this.state.turnSeconds;
    this.state.turnDeadline = deadline ?? Date.now() + this.state.timeRemaining * 1000;
    this.timerInterval = setInterval(async () => {
      if (serial !== this.state.turnId || this.state.status !== 'playing') return;
      // One second less than shown, or what the deadline allows when this tick is late
      this.state.timeRemaining = tickLeft(this.state.turnDeadline ?? Date.now(), Date.now());
      this.broadcastState();
      if (this.state.timeRemaining <= 0) {
        this.stopTimer();
        await this.handleTurnTimeout(serial);
      }
    }, 1000);
  }

  private async handleTurnTimeout(serial: number) {
    if (this.applyTurnTimeout(serial)) await this.saveState();
  }

  /** The time-out itself, in one synchronous step (nothing waits in between, so no word or second time-out can slip in): true when it ended the turn. */
  private applyTurnTimeout(serial: number): boolean {
    if (serial !== this.state.turnId || this.state.status !== 'playing') return false;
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
        this.stopTimer();
        this.state.turnDeadline = null;
        this.state.winnerId = active[0]?.id ?? null;
        this.finishGame();
        this.state.gameOverReason =
          active.length === 1 ? `${active[0].name} is the last player standing!` : 'All players eliminated';
        this.broadcastState();
        return true;
      }
    }

    // The word goes to the next player; only when every player who is still in the game has failed on it, one after the other, the chain is replaced
    const { series, allFailed } = registerFailure(this.state.failedPlayers, player.index, this.state.players);
    this.state.failedPlayers = series;
    if (allFailed) {
      this.beginNewChain('all-failed', player.index);
    } else {
      this.advanceToNextPlayer();
      this.startTimer();
    }
    this.broadcastState();
    return true;
  }

  /**
   * Replaces the chain by a fresh starting word that is unused, playable and has as many follow-ups as possible. Scores, lives, strikes,
   * used words and the history stay; the player after `lastActor` is up, with a new clock. When every chain is used up, the game ends in order.
   */
  private beginNewChain(reason: NewChainReason, lastActor: number) {
    const word = pickNewChainWord(this.dict, this.usedWords);
    if (!word) {
      this.stopTimer();
      this.state.turnDeadline = null;
      this.state.winnerId = activeWinner(this.state.players);
      this.finishGame();
      this.state.gameOverReason = 'Every chain is used up — the game ends here.';
      return;
    }
    const next = nextActivePlayer(lastActor, this.state.players);
    this.usedWords.add(word.simplified);
    this.state.chain.push({ word, playedBy: 'start', playerIndex: next, score: 0, connectionType: '', timeBonus: 0, newChain: reason });
    this.state.failedPlayers = [];
    this.state.lastMoveError = null;
    this.state.currentPlayerIndex = next;
    this.startTimer();
  }

  private finishGame() {
    this.state.status = 'game-over';
    const winner = this.state.players.find(p => p.id === this.state.winnerId);
    if (winner && this.state.quick) this.state.quick.wins[winner.index]++;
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

  /** One write for the state and its used words, so a restart can never find one without the other. */
  private async saveState() {
    if (this.closed) return;
    await this.ctx.storage.put({ state: this.state, usedWords: [...this.usedWords] });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleRooms(request, {
      directory: () => directory(env),
      room: name => getServerByName<Env, GameRoom>(env.GameRoom, name),
      route: req => routePartykitRequest(req, env as unknown as Record<string, unknown>),
    });
  },
} satisfies ExportedHandler<Env>;
