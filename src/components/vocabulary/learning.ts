import type { Collection } from '../../lib/collections';
import { bandText } from './band';

export type Example = { sense: string; topic: string; sentence: string; pinyin: string; english: string };
export const usageLabels = { modern: 'Modern everyday', slang: 'Internet slang' };
export type Learning = {
  collection?: Collection;
  category?: string;
  displayPinyin?: string;
  usage?: keyof typeof usageLabels;
  estimate?: { level: number; confidence: 'medium' | 'low'; task?: string };
  reading?: string;
  example?: Example;
  alternative?: { reading: string; example: Example };
};
export type LearningIndex = Record<string, Learning>;

export function levelLabel(level: number, estimate?: Learning['estimate']) {
  return bandText(level) + (estimate?.confidence === 'low' ? ' · Uncertain estimate' : ' · Estimated');
}
