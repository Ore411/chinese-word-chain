/** Public state only. The server keeps the two reserved client IDs private. */
export interface QuickSeries {
  game: number;
  wins: [number, number];
  offeredBy: string | null;
  response?: 'Request cancelled.' | 'Rematch declined.';
  revision: number;
}

export type RematchAction = 'offer' | 'accept' | 'decline';
