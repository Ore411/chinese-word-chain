// New competitive matches use one shared goal. A running room keeps its saved value,
// including null (no score limit). Only the server chooses the goal online.
export const DEFAULT_TARGET_SCORE = 100;

export function reachedTarget(score: number, target: number | null = DEFAULT_TARGET_SCORE): boolean {
  return target !== null && score >= target;
}

type Contender = { id: string; score: number; eliminated: boolean };

/** Also resolves rooms saved before the server sent winnerId. A tie has no single winner. */
export function activeWinner(players: readonly Contender[]): string | null {
  const active = players.filter(p => !p.eliminated);
  const best = Math.max(...active.map(p => p.score));
  const leaders = active.filter(p => p.score === best);
  return leaders.length === 1 ? leaders[0].id : null;
}
