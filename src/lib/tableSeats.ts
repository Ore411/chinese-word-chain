import type { PlayerInfo } from '@/hooks/useMultiplayerGame';

/**
 * What an online seat shows under the score, exactly as before: "out" once eliminated, otherwise "offline" while the connection is gone,
 * otherwise the lives left (lives games) or the missed turns (games without lives).
 */
export function onlineSeatState(p: Pick<PlayerInfo, 'eliminated' | 'connected' | 'lives' | 'timeouts'>, livesMode: number | null): { note?: string; lives?: number; strikes?: number } {
  if (p.eliminated) return { note: 'out' };
  if (!p.connected) return { note: 'offline' };
  return livesMode ? { lives: Math.max(0, p.lives) } : { strikes: Math.max(0, p.timeouts) };
}
