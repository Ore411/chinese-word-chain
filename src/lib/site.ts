// The address of the game, in one place. Both values are set for the build (Next.js writes NEXT_PUBLIC_ values into the pages, so each must be read by its full name):
//   NEXT_PUBLIC_SITE_URL            the address the game has now, e.g. https://example.com
//   NEXT_PUBLIC_PREVIOUS_SITE_URL   the address it had before; only needed as long as players may bring their data along (/transfer)

/** The exact origin of a configured address, or null: https only (http on this computer), nothing after the host */
export function parseOrigin(value: string | undefined): string | null {
  if (!value) return null;
  let url: URL;
  try { url = new URL(value.trim()); } catch { return null; }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null;
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
  return url.origin;
}

export const SITE_ORIGIN = parseOrigin(process.env.NEXT_PUBLIC_SITE_URL);
export const PREVIOUS_ORIGIN = parseOrigin(process.env.NEXT_PUBLIC_PREVIOUS_SITE_URL);

export interface TransferPair { from: string; to: string }

/** The two addresses data can be moved between, or null when they are not both configured and different */
export function transferPair(site = SITE_ORIGIN, previous = PREVIOUS_ORIGIN): TransferPair | null {
  return site && previous && site !== previous ? { from: previous, to: site } : null;
}

/** What this window is in a transfer: the old address, the new one, or neither (any other host, a preview, a page inside a frame) */
export type TransferRole = 'source' | 'target' | 'none';

export function transferRole(origin: string, framed: boolean, pair = transferPair()): TransferRole {
  if (!pair || framed) return 'none';
  return origin === pair.from ? 'source' : origin === pair.to ? 'target' : 'none';
}
