import { bandText } from './band';

export type Example = { sense: string; topic: string; sentence: string; pinyin: string; english: string };
export type Learning = {
  estimate?: { level: number; confidence: 'medium' | 'low'; task?: string };
  reading?: string;
  example?: Example;
};
export type LearningIndex = Record<string, Learning>;

export function levelLabel(level: number, estimate?: Learning['estimate']) {
  return bandText(level) + (estimate?.confidence === 'low' ? ' · Uncertain estimate' : ' · Estimated');
}
