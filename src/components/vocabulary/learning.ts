export type Example = { sense: string; topic: string; sentence: string; pinyin: string; english: string };
export type Learning = {
  estimate?: { level: number; confidence: 'medium' | 'low'; task: string };
  example?: Example;
};
export type LearningIndex = Record<string, Learning>;

export function levelLabel(level: number, estimate?: Learning['estimate']) {
  return 'HSK ' + level + (estimate?.confidence === 'low' ? ' · Uncertain estimate' : ' · Estimated');
}
