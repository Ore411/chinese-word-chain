import { GENERATION, NUMERIC_ROOM, ROOM_MESSAGES, type Invitation, type RoomIssue } from './roomProtocol';

/** Only an explicit Create Room action can book a code. Lookup is read-only.
 * The private browser ID is never part of the invitation or the socket URL. */
export async function requestRoom(host: string, action: { createFor: string } | { code: string }, signal: AbortSignal): Promise<Invitation | string> {
  const creating = 'createFor' in action;
  const protocol = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host) ? 'http' : 'https';
  const failure = creating ? ROOM_MESSAGES.create : ROOM_MESSAGES.offline;
  if (!creating && !NUMERIC_ROOM.test(action.code)) return ROOM_MESSAGES.invalid;
  try {
    const response = await fetch(protocol + '://' + host + '/api/rooms' + (creating ? '' : '/' + action.code), {
      method: 'POST', headers: { 'X-MandoMino': '1' }, body: creating ? action.createFor : undefined,
      cache: 'no-store', credentials: 'omit', redirect: 'error', signal,
    });
    const data = await response.json();
    if (!response.ok) return Object.hasOwn(ROOM_MESSAGES, data.issue) ? ROOM_MESSAGES[data.issue as RoomIssue] : failure;
    if (typeof data.code !== 'string' || !NUMERIC_ROOM.test(data.code) || (!creating && data.code !== action.code)) return failure;
    if (!(!creating && data.generation === null) && !(typeof data.generation === 'string' && GENERATION.test(data.generation))) return failure;
    return {code: data.code, generation: data.generation};
  } catch {
    return failure;
  }
}
