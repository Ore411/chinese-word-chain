import { notFound } from 'next/navigation';
import ResultsPreview from './ResultsPreview';

export const metadata = { title: 'Results · MandoMino', robots: { index: false, follow: false } };

/** Development-only preview of the post-game screens with fixed data (?s=online-victory …). It answers 404 in production. */
export default async function ResultsPreviewPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { s } = await searchParams;
  return <ResultsPreview scenario={s ?? 'index'} />;
}
