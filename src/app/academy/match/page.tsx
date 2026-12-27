import type { Metadata } from 'next';
import GuidedMatch from '@/components/academy/GuidedMatch';

export const metadata: Metadata = { title: 'Guided match' };

/** The guided match of the Academy, in the same frame as a real game */
export default function GuidedMatchPage() {
  return (
    <main className="fixed inset-x-0 top-[var(--app-top,0px)] h-[var(--app-height,100dvh)] bg-[var(--tea-wood-900)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]">
      <GuidedMatch />
    </main>
  );
}
