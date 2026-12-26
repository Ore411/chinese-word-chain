// Shared by the dictionary generator, the browser and the Worker.
export const MAX_WORD_LENGTH = 8;
export function tooLong(word: string) {
  return word.length > MAX_WORD_LENGTH && [...word].length > MAX_WORD_LENGTH;
}
