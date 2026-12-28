import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TransferScreen from '@/components/transfer/TransferScreen';
import { transferPair } from '@/lib/site';

export const metadata: Metadata = { title: 'Move your data · MandoMino', robots: { index: false, follow: false } };

/** Copies the player's data from the old address of the game to the new one. It only exists when both addresses are configured. */
export default function TransferPage() {
  const pair = transferPair();
  if (!pair) notFound();
  return <TransferScreen from={pair.from} to={pair.to} />;
}
