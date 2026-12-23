/** A room code is four lowercase letters or digits ("cw8v"). Shown in capitals, kept in lowercase in the address. */
export const ROOM_CODE_LENGTH = 4;

/** Whatever was typed or pasted, reduced to the characters a room code can hold: lowercase letters and digits, at most four. */
export function normalizeRoomCode(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, ROOM_CODE_LENGTH);
}

export function isCompleteRoomCode(code: string): boolean {
  return code.length === ROOM_CODE_LENGTH;
}
