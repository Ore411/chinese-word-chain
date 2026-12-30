/** A public code is a string, even when all four positions are zero. */
export const NUMERIC_ROOM = /^[0-9]{4}$/;
export const OLD_ROOM = /^[a-z0-9]{4}$/;
export const GENERATION = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function isQuickRoom(id: string) {
  return id.startsWith('q-') && GENERATION.test(id.slice(2));
}

export const ROOM_MESSAGES = {
  invalid: 'Enter a 4-digit room code.',
  missing: 'Room not found. Please check the code.',
  expired: 'This room has expired.',
  full: 'This room is full.',
  playing: 'This game has already started.',
  create: 'Unable to create a room. Please try again.',
  offline: 'Unable to reach the room. Please try again.',
  capacity: 'All room codes are in use. Please try again later.',
  busy: 'Too many attempts. Please wait a minute and try again.',
  waiting: 'The host hasn’t entered yet. Please try again.',
} as const;
export type RoomIssue = keyof typeof ROOM_MESSAGES;

/** Only temporary socket failures may retry. Always keep the original version. */
export function roomRetryDelay(issue: RoomIssue, attempt: number): number | null {
  if (issue === 'busy') return attempt === 0 ? 60_000 : null;
  if (issue === 'waiting' || issue === 'offline') return [2000, 5000, 10_000][attempt] ?? null;
  return null;
}
export interface Invitation { code: string; generation: string | null }
export function invitationPath({ code, generation }: Invitation) {
  return '/room/' + code + (generation ? '?v=' + generation : '');
}
