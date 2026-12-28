// The conversation between the two windows. The old address opens the new one; the new one says "ready"; only then does the old one hand over the data, to exactly
// that window at exactly that address. Every message is checked for its window and its origin, and every message is sent to one named origin, never to '*'.
import { applyTransfer, checkTransfer, type TransferData, type TransferFailure, type TransferResult } from './data';

const APP = 'mandomino-transfer';
export const TRANSFER_PATH = '/transfer';
/** The new window asks again until it is answered: the old one can be asleep in the background for a moment */
export const READY_EVERY_MS = 1000;
/** After this time without an answer the player is told; both sides keep listening */
export const SILENCE_MS = 20_000;

type Message =
  | { app: typeof APP; kind: 'ready' }
  | { app: typeof APP; kind: 'data'; id: string; data: unknown }
  | { app: typeof APP; kind: 'done' | 'declined'; id: string }
  | { app: typeof APP; kind: 'failed'; id: string };

interface Peer { postMessage(message: unknown, targetOrigin: string): void; readonly closed: boolean }
interface MessageLike { origin: string; source: unknown; data: unknown }
/** The parts of `window` that are used */
export interface Host {
  addEventListener(name: 'message', listener: (event: MessageLike) => void): void;
  removeEventListener(name: 'message', listener: (event: MessageLike) => void): void;
  setInterval(run: () => void, ms: number): number;
  clearInterval(id: number): void;
  setTimeout(run: () => void, ms: number): number;
  clearTimeout(id: number): void;
}

function read(value: unknown): Message | null {
  if (typeof value !== 'object' || value === null || (value as { app?: unknown }).app !== APP) return null;
  const { kind, id } = value as { kind?: unknown; id?: unknown };
  if (kind === 'ready') return { app: APP, kind };
  if (typeof id !== 'string') return null;
  if (kind === 'data') return { app: APP, kind, id, data: (value as { data?: unknown }).data };
  if (kind === 'done' || kind === 'declined' || kind === 'failed') return { app: APP, kind, id };
  return null;
}

export type SendState = 'blocked' | 'opening' | 'silent' | 'sent' | 'done' | 'declined' | 'failed' | 'closed';

/** The old address. Call it directly in the click, or the browser blocks the window. Returns a function that ends it. */
export function sendTransfer({ host, open, to, id, data, onState }: {
  host: Host; open: (url: string) => Peer | null; to: string; id: string; data: TransferData; onState: (state: SendState) => void;
}): () => void {
  let peer: Peer | null = null;
  try { peer = open(`${to}${TRANSFER_PATH}`); } catch { /* the same as blocked */ }
  if (!peer || peer.closed) { onState('blocked'); return () => {}; }
  const target = peer;
  let state: SendState = 'opening';
  const set = (next: SendState) => { if (next !== state) { state = next; onState(next); } };

  const onMessage = (event: MessageLike) => {
    if (event.source !== target || event.origin !== to) return;
    const message = read(event.data);
    if (message?.kind === 'ready') {
      target.postMessage({ app: APP, kind: 'data', id, data } satisfies Message, to);
      set('sent');
    } else if (message && message.kind !== 'data' && message.id === id) {
      set(message.kind);
      if (message.kind !== 'failed') stop();   // after a failure the player can try again over there
    }
  };
  const watch = host.setInterval(() => { if (target.closed) { set('closed'); stop(); } }, 1000);
  const silence = host.setTimeout(() => { if (state === 'opening') set('silent'); }, SILENCE_MS);
  function stop() {
    host.removeEventListener('message', onMessage);
    host.clearInterval(watch);
    host.clearTimeout(silence);
  }
  host.addEventListener('message', onMessage);
  onState('opening');
  return stop;
}

export type ReceiveState =
  | { step: 'waiting' | 'silent' | 'invalid' | 'declined' }
  | { step: 'offer'; data: TransferData; failure?: TransferFailure }
  | { step: 'done'; result: TransferResult };

/** The new address, in the window that the old one has opened. Nothing is saved before `accept()`. */
export function receiveTransfer({ host, opener, from, storage, onState }: {
  host: Host; opener: Peer; from: string; storage: () => Storage; onState: (state: ReceiveState) => void;
}): { accept: () => void; decline: () => void; stop: () => void } {
  let offer: { id: string; data: TransferData } | null = null;
  const post = (message: Message) => { try { opener.postMessage(message, from); } catch { /* the old window is gone */ } };
  const ask = () => post({ app: APP, kind: 'ready' });

  const onMessage = (event: MessageLike) => {
    if (event.source !== opener || event.origin !== from) return;
    const message = read(event.data);
    if (message?.kind !== 'data') return;
    stop();   // the first answer counts
    const data = checkTransfer(message.data);
    if (!data) { post({ app: APP, kind: 'failed', id: message.id }); onState({ step: 'invalid' }); return; }
    offer = { id: message.id, data };
    onState({ step: 'offer', data });
  };
  const again = host.setInterval(ask, READY_EVERY_MS);
  const silence = host.setTimeout(() => onState({ step: 'silent' }), SILENCE_MS);
  function stop() {
    host.removeEventListener('message', onMessage);
    host.clearInterval(again);
    host.clearTimeout(silence);
  }
  host.addEventListener('message', onMessage);
  ask();

  return {
    stop,
    accept() {
      if (!offer) return;
      const { id, data } = offer;
      let outcome: ReturnType<typeof applyTransfer>;
      try { outcome = applyTransfer(storage(), data); } catch { outcome = { ok: false, reason: 'storage' }; }
      if (!outcome.ok) { post({ app: APP, kind: 'failed', id }); onState({ step: 'offer', data, failure: outcome.reason }); return; }
      offer = null;
      post({ app: APP, kind: 'done', id });
      onState({ step: 'done', result: outcome.result });
    },
    decline() {
      if (!offer) return;
      post({ app: APP, kind: 'declined', id: offer.id });
      offer = null;
      onState({ step: 'declined' });
    },
  };
}
