import { useEffect } from 'react';

// Release the menu soundtrack during a lesson without changing anyone's music setting.
const listeners = new Set<() => void>();
let rooms = 0;

export function subscribeListening(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function isListening() { return rooms > 0; }

export function useQuietRoom() {
  useEffect(() => {
    rooms++;
    listeners.forEach(notify => notify());
    return () => {
      rooms--;
      listeners.forEach(notify => notify());
    };
  }, []);
}
