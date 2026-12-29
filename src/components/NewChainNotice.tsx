'use client';

import { useEffect, useState } from 'react';
import { TeahouseNotification } from '@/components/teahouse';
import { NEW_CHAIN_DETAIL, NEW_CHAIN_TITLE, type NewChainReason } from '@/lib/newChain';

/** How long the message stays on the table. */
export const NEW_CHAIN_NOTICE_MS = 4000;

/** The move that ended the chain, when it is the player's own: its points join this one message instead of a second one. */
export interface ScoredMove {
  /** “Same Character +4” */
  label: string;
  /** “4 link + 2 Advanced + 2 time = +8 pts” */
  breakdown: string;
  points: number;
}

/**
 * “New Chain – 新的接龙”: the short message above the input when the game replaced the chain by itself (a dead end, or nobody found a word).
 * One message only: after a dead end it also carries the points of the move that ended the chain (so there is no second banner),
 * and while the keyboard is open it keeps the title and the compact score. It stays for the chain's first moments; mount it with a `key` that changes with every new chain.
 */
export default function NewChainNotice({ reason, scored }: { reason: NewChainReason; scored?: ScoredMove | null }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), NEW_CHAIN_NOTICE_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className="mb-2 typing:[&_p+p]:hidden">
      <TeahouseNotification compact tone="reward" title={NEW_CHAIN_TITLE} trailing={scored ? `+${scored.points}` : undefined}>
        {scored ? `${scored.label} · ${scored.breakdown}. ${NEW_CHAIN_DETAIL[reason]}` : NEW_CHAIN_DETAIL[reason]}
      </TeahouseNotification>
      {scored && <div className="hidden typing:block text-center text-xs text-[var(--tea-gold-300)]">{scored.breakdown}</div>}
    </div>
  );
}
