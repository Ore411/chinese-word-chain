// Who sees the welcome: only somebody who has never played on this device. The store is a small module like the mute setting in lib/sound.ts,
// so the menu can show it, the Academy can replay it, and nothing else needs to know.

const KEY = 'onboardingDone';

/** Entries that only exist after somebody has played, saved a word or changed a setting. Any of them means: not new here. */
export const PLAYED_BEFORE_KEYS = ['myVocabulary', 'vocabularyDisplay', 'playerName', 'mpClientId', 'pinyinNoticeHidden', 'soundMuted', 'musicMuted'] as const;

/** True for a first visit. When the storage cannot be read the welcome stays away: it could never be remembered and would come back every time. */
export function isNewcomer(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    return storage.getItem(KEY) === null && PLAYED_BEFORE_KEYS.every(key => storage.getItem(key) === null);
  } catch {
    return false;
  }
}

/** null: not decided yet in this visit. The answer is kept, so changing a setting behind the open welcome does not close it. */
let open: boolean | null = null;
const listeners = new Set<() => void>();

function set(value: boolean) {
  open = value;
  listeners.forEach(notify => notify());
}

export function subscribeWelcome(notify: () => void): () => void {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function isWelcomeOpen(): boolean {
  if (open === null) {
    try { open = isNewcomer(window.localStorage); } catch { open = false; }
  }
  return open;
}

/** Finished or skipped: it does not come back by itself */
export function closeWelcome(): void {
  try { window.localStorage.setItem(KEY, '1'); } catch { /* it just stays closed for this visit */ }
  set(false);
}

/** Asked for from the Academy */
export function replayWelcome(): void {
  set(true);
}
