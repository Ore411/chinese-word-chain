/**
 * Enter and the on-screen / IME keyboards. Typing Chinese with Pinyin, the Enter key first confirms the composition (the candidate becomes text) and must not
 * also submit the word. Browsers disagree about how that Enter looks:
 *   Chrome, Firefox  keydown with isComposing = true
 *   Safari (iOS, macOS)  compositionend comes first, then a keydown with keyCode 229 and isComposing = false
 * So an Enter is ignored while a composition is running, when the event says so, when it is the 229 of Safari, and for a moment after compositionend.
 */
export interface EnterEvent {
  key: string;
  isComposing?: boolean;
  keyCode?: number;
}

/** After compositionend, a keydown Enter this soon belongs to the confirmation (milliseconds) */
export const COMPOSITION_GRACE_MS = 80;

export function isSubmitEnter(event: EnterEvent, composing: boolean, sinceCompositionEnd: number): boolean {
  if (event.key !== 'Enter') return false;
  if (composing || event.isComposing || event.keyCode === 229) return false;
  return !(sinceCompositionEnd >= 0 && sinceCompositionEnd < COMPOSITION_GRACE_MS);
}

/** Only a completed submission with no Chinese characters bypasses the dictionary.
 * This says nothing about the language of text being composed. */
export function needsCharacters(value: string): boolean {
  return !!value.trim() && !/\p{Script=Han}/u.test(value);
}

export function hasUmlaut(marked: string): boolean {
  return /[üǖǘǚǜ]/iu.test(marked);
}
