import { notFound } from 'next/navigation';
import StudyPreview from './StudyPreview';

export const metadata = { title: 'Study Flashcards · MandoMino', robots: { index: false, follow: false } };

/** Development-only preview of the flashcards with test data that never touches the real storage (?s=front, answer, done …). 404 in production. */
export default async function StudyPreviewPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { s } = await searchParams;
  return <StudyPreview scenario={s ?? 'index'} />;
}
