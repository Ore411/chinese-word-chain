export const collectionLabels = {
  daily: 'Everyday life', internet: 'Internet slang', youth: 'Youth slang',
  sport: 'Sports & fitness', food: 'Food & drinks', work: 'Work & business',
  health: 'Health & medicine', tech: 'Technology & AI',
};
export type Collection = keyof typeof collectionLabels;
