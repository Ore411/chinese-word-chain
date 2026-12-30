/** A room code is four digits ("0042"). It stays text: a leading zero is part of the code. */
export const ROOM_CODE_LENGTH = 4;

/**
 * What was typed or pasted, as the code it means: full-width digits (００４２, from a Chinese keyboard) become 0–9 and spaces around the code are dropped.
 * Nothing else is ever removed or cut off, so a wrong code can never quietly turn into another table: letters and extra digits stay, and `roomCodeProblem` says what is wrong.
 */
export function normalizeRoomCode(raw: string): string {
  return raw.trim().replace(/[０-９]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0xfee0));
}

/** Exactly four digits, 0000 to 9999 */
export function isCompleteRoomCode(code: string): boolean {
  return /^[0-9]{4}$/.test(code);
}

/** Why this text can no longer become a room code by typing on: something that is not a digit, or too many digits. Null while it is still fine. */
export function roomCodeProblem(code: string): 'characters' | 'length' | null {
  if (/[^0-9]/.test(code)) return 'characters';
  return code.length > ROOM_CODE_LENGTH ? 'length' : null;
}
