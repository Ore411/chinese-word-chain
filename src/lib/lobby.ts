import { OLD_ROOM } from './roomProtocol';
import type { PlayerInfo } from '@/hooks/useMultiplayerGame';

export const MAX_PLAYERS = 10;
/** The lobby always shows at least this many seats, so a small table still looks like a table */
export const MIN_VISIBLE_SEATS = 4;

export interface Seat {
  /** 1-based seat number */
  number: number;
  /** Absent for an empty seat */
  player?: PlayerInfo;
}

/**
 * The seats shown in the lobby: every player in order, filled up with empty seats to at least
 * `minSeats` (never more than `maxSeats`). A full table has no empty seats.
 */
export function lobbySeats(players: PlayerInfo[], minSeats = MIN_VISIBLE_SEATS, maxSeats = MAX_PLAYERS): Seat[] {
  const count = Math.min(maxSeats, Math.max(minSeats, players.length));
  return Array.from({ length: count }, (_, i) => ({ number: i + 1, player: players[i] }));
}

// Never turn a malformed address into a plausible code on the tiles.
export function roomCodeChars(roomId: string): string[] {
  return OLD_ROOM.test(roomId.toLowerCase()) ? [...roomId.toUpperCase()] : [];
}
