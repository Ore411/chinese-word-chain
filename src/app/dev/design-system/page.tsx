import { notFound } from 'next/navigation';
import DesignSystemPreview from './DesignSystemPreview';

export const metadata = { title: 'Design system · MandoMino', robots: { index: false, follow: false } };

/** Development-only preview of the Teahouse design system. It answers 404 in production and is linked from nowhere. */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <DesignSystemPreview />;
}
