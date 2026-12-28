'use client';

import { useSyncExternalStore } from 'react';
import { transferRole, type TransferRole } from '@/lib/site';

const never = () => () => {};
const here = (): TransferRole => transferRole(window.location.origin, window.top !== window);

/** Null on the server and while the page starts: only the browser knows the address it is on */
export function useTransferRole(): TransferRole | null {
  return useSyncExternalStore<TransferRole | null>(never, here, () => null);
}
