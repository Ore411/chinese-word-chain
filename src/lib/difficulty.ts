export const groups = ['beginner', 'intermediate', 'advanced'] as const;
export type DifficultyGroup = typeof groups[number];
export const groupNames = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
export const levels = [1,2,3,4,5,6,7,8,9,'7-9'] as const;
export type Level = typeof levels[number];
export type Selection = DifficultyGroup | Level;
export type DifficultyIndex = Readonly<Record<string, number>>;
export const levelText = (level: Level) => '≈ HSK ' + (level === '7-9' ? '7–9' : level);
export const levelGroup = (level: Level): DifficultyGroup =>
  level === '7-9' || level >= 7 ? 'advanced' : level <= 3 ? 'beginner' : 'intermediate';

export function parseSelection(value: string | null): Selection | null {
  return [...groups,...levels].find(v => String(v) === value) ?? null;
}

// Version 1. 1–9 are estimates, 10 is the *combined* band, 11–13 are group only.
// A negative sign omits a word from suggested practice, never from human play.
export function encodeDifficulty(group: DifficultyGroup, level: Level | null, practice: boolean) {
  if (!groups.includes(group) || (level !== null && (!levels.includes(level) || levelGroup(level) !== group))) {
    throw Error('Inconsistent difficulty');
  }
  const value = level === null ? groups.indexOf(group)+11 : level === '7-9' ? 10 : level;
  return practice ? value : -value;
}
export function difficulty(code?: number) {
  if (!code || !Number.isInteger(code) || Math.abs(code)>13) return null;
  const value = Math.abs(code);
  const level = levels[value-1] ?? null;
  return { group: level ? levelGroup(level) : groups[value-11], level, practice: code>0 };
}
export function matchesSelection(code: number | undefined, selection: Selection) {
  const entry = difficulty(code);
  return !!entry && (entry.group === selection || entry.level === selection);
}
export function difficultyLabel(code?: number) {
  const d = difficulty(code);
  if (!d) return null;
  return groupNames[d.group] + (d.level ? ' · ' + levelText(d.level) : '');
}

// Hash exact spellings, including supplementary Han, without disclosing searched words.
export const shardCount = 16;
export function shardFor(word: string) {
  let id = 0;
  for (const ch of word) id = (id*31 + ch.codePointAt(0)!) % shardCount;
  return id;
}
const parts = new Map<number, Promise<DifficultyIndex>>();
function loadPart(id: number): Promise<DifficultyIndex> {
  const cached = parts.get(id);
  if (cached) return cached;
  const request = fetch('/difficulty/v1/'+id+'.json').then(async response => {
    if (!response.ok) throw Error('Difficulty unavailable');
    const data = await response.json() as DifficultyIndex;
    if (!data || typeof data!=='object' || Array.isArray(data) ||
        Object.values(data).some(code => !difficulty(code))) throw Error('Invalid difficulty data');
    return Object.assign(Object.create(null),data) as DifficultyIndex;
  }).catch(error => { parts.delete(id); throw error; });
  parts.set(id,request);
  return request;
}
export async function loadDifficulty(words?: readonly string[]): Promise<DifficultyIndex> {
  const ids = words ? [...new Set(words.map(shardFor))] : Array.from({length:shardCount},(_,i)=>i);
  const loaded = await Promise.all(ids.map(loadPart));
  if (!words) return Object.assign(Object.create(null),...loaded);
  const byId = new Map(ids.map((id,i)=>[id,loaded[i]]));
  const result: Record<string,number> = Object.create(null);
  for (const word of words) {
    const code = byId.get(shardFor(word))?.[word];
    if (code) result[word] = code;
  }
  return result;
}
