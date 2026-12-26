import extra from '../../../public/core-levels.json';
import legacy from '../../../public/hsk-levels.json';

export function bandText(level: number) {
  return '≈ HSK ' + (level === 7 ? '7–9' : level);
}

export function playedBand(word: string, fallback?: number | null) {
  const level = (legacy as Record<string, number>)[word] ?? (extra as Record<string,number>)[word] ?? fallback;
  return level ? bandText(level) : null;
}
