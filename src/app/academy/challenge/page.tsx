import type { Metadata } from 'next';
import IndependentPlay from '@/components/academy/IndependentPlay';

export const metadata: Metadata = { title: 'Two moves on your own' };

/** A free chain of two links, in the same frame as a real game */
export default function IndependentPlayPage() {
  return (
    <main className="fixed inset-x-0 top-[var(--app-top,0px)] h-[var(--app-height,100dvh)] bg-[var(--tea-wood-900)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]">
      <IndependentPlay />
    </main>
  );
}
