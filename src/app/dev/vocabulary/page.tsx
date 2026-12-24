import { notFound } from 'next/navigation';
import VocabularyPreview from './VocabularyPreview';

export const metadata = { title: 'My Vocabulary · MandoMino', robots: { index: false, follow: false } };

/** Development-only preview of My Vocabulary with test data that never touches the real storage (?s=five, 500 …). 404 in production. */
export default async function VocabularyPreviewPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { s } = await searchParams;
  return <VocabularyPreview scenario={s ?? 'index'} />;
}
