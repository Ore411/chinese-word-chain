import type { Syllable } from './pinyin';
import { initialsCompatible, finalsRelation } from './pinyin';

export interface WordEntry {
  simplified: string;
  pinyin: string;
  english: string;
  firstChar: string;
  lastChar: string;
  firstSyllable: Syllable;
  lastSyllable: Syllable;
  wordLength: number;
  isChengyu: boolean;
  hskLevel: number | null;
}

/** Learner = all connections allowed. Advanced = exact character only. */
export type ChainMode = 'learner' | 'advanced';

export type ConnectionType =
  | 'exactChar'
  | 'exactInitialExactFinal'
  | 'familyInitialExactFinal'
  | 'exactInitialStrongFinal'
  | 'familyInitialStrongFinal'
  | 'weakMusicalFinal'
  | 'invalid';

export type InvalidReason = 'not-found' | 'already-used' | 'no-connection' | 'advanced-only';

export interface MoveResult {
  valid: boolean;
  connectionType: ConnectionType;
  baseScore: number;
  lengthBonus: number;
  chengyuBonus: number;
  speedMultiplier: number;
  totalScore: number;
  reason?: InvalidReason;
}

// The multiplier always matches the clock: with a 30 s turn, 30 s left = 3.0×,
// 29 s = 2.9×, 28 s = 2.8× … Every turn timer holds on the full time for one extra
// second before it starts counting down, so the first two seconds are worth 3.0×.
export const MAX_SPEED_MULTIPLIER = 3;
export function calcSpeedMultiplier(timeRemaining: number, turnSeconds: number): number {
  const left = Math.min(Math.max(timeRemaining, 0), turnSeconds);
  return Math.max(0.1, Math.round((left / turnSeconds) * MAX_SPEED_MULTIPLIER * 10) / 10);
}

const BASE_SCORES: Record<ConnectionType, number> = {
  exactChar: 10,
  exactInitialExactFinal: 8,
  familyInitialExactFinal: 6,
  exactInitialStrongFinal: 5,
  familyInitialStrongFinal: 3,
  weakMusicalFinal: 2,
  invalid: 0,
};

function lengthBonus(wordLength: number): number {
  if (wordLength === 2) return 0;
  if (wordLength === 3) return 2;
  if (wordLength === 4) return 4;
  return 6; // 5+
}

function classifyConnection(prev: WordEntry, next: WordEntry): ConnectionType {
  // Exact character takes priority
  if (prev.lastChar === next.firstChar) return 'exactChar';

  const ps = prev.lastSyllable;
  const ns = next.firstSyllable;

  const finalRel = finalsRelation(ps.final, ns.final);
  if (finalRel === 'invalid') return 'invalid';

  const exactInitial = ps.initial === ns.initial;
  const familyInitial = !exactInitial && initialsCompatible(ps.initial, ns.initial);

  if (!exactInitial && !familyInitial) return 'invalid';

  if (finalRel === 'weakMusical') return 'weakMusicalFinal';

  if (finalRel === 'exact') {
    return exactInitial ? 'exactInitialExactFinal' : 'familyInitialExactFinal';
  }

  // strongSimilar
  return exactInitial ? 'exactInitialStrongFinal' : 'familyInitialStrongFinal';
}

export function evaluateMove(
  prev: WordEntry,
  next: WordEntry,
  usedWords: Set<string>,
  timeRemaining = 30,
  turnSeconds = 30,
  chainMode: ChainMode = 'learner',
): MoveResult {
  const invalid = (connectionType: ConnectionType = 'invalid', reason?: InvalidReason): MoveResult =>
    ({ valid: false, connectionType, baseScore: 0, lengthBonus: 0, chengyuBonus: 0, speedMultiplier: 1, totalScore: 0, reason });

  if (usedWords.has(next.simplified)) return invalid('invalid', 'already-used');

  const connectionType = classifyConnection(prev, next);
  if (connectionType === 'invalid') return invalid('invalid', 'no-connection');

  // Advanced mode: only exact character matches are allowed
  if (chainMode === 'advanced' && connectionType !== 'exactChar') return invalid('exactChar', 'advanced-only');

  const base = BASE_SCORES[connectionType];
  const cb = next.isChengyu ? 5 : 0;
  const lb = cb > 0 ? 0 : lengthBonus(next.wordLength); // chengyu bonus replaces length bonus
  const mult = calcSpeedMultiplier(timeRemaining, turnSeconds);

  return {
    valid: true,
    connectionType,
    baseScore: base,
    lengthBonus: lb,
    chengyuBonus: cb,
    speedMultiplier: mult,
    totalScore: Math.round((base + lb + cb) * mult),
  };
}

export function findValidMoves(prev: WordEntry, dictionary: WordEntry[], usedWords: Set<string>): WordEntry[] {
  return dictionary.filter(entry => {
    if (usedWords.has(entry.simplified)) return false;
    return classifyConnection(prev, entry) !== 'invalid';
  });
}

export { BASE_SCORES };
