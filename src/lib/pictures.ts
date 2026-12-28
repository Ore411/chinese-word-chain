// Pictures that must be on screen the moment they are shown (UI-26): a tile never turns towards the player before its picture is there.

/** Emergency exit: a picture that is still not loaded after this time (the network hangs) no longer holds up the menu */
export const PICTURE_WAIT_MS = 6000;
/** A loaded picture whose decode() gives no answer counts as ready after this time */
export const DECODE_WAIT_MS = 500;

type Picture = Pick<HTMLImageElement, 'complete' | 'naturalWidth' | 'decode' | 'addEventListener' | 'removeEventListener'>;

/** Resolves when the promise settles, however it ends, or when the time is up. Never rejects. */
function settled(work: Promise<unknown>, limit: number): Promise<void> {
  return new Promise(resolve => {
    const timer = setTimeout(resolve, limit);
    const done = () => { clearTimeout(timer); resolve(); };
    work.then(done, done);
  });
}

/** Loaded first (load or error), decoded second: decode() may reject while the picture is still loading, which says nothing about the picture */
async function ready(picture: Picture): Promise<void> {
  if (!picture.complete) {
    await new Promise<void>(resolve => {
      const done = () => {
        picture.removeEventListener('load', done);
        picture.removeEventListener('error', done);
        resolve();
      };
      picture.addEventListener('load', done);
      picture.addEventListener('error', done);
    });
  }
  if (picture.naturalWidth === 0) return;   // broken: there is nothing to wait for
  await settled((async () => picture.decode())(), DECODE_WAIT_MS);
}

/** Resolves when every picture is loaded and decoded, or has failed; at the latest after `limit`. It never rejects. */
export function picturesReady(pictures: readonly Picture[], limit = PICTURE_WAIT_MS): Promise<void> {
  return settled(Promise.all(pictures.map(ready)), limit);
}

const kept = new Map<string, HTMLImageElement>();

/** Loads and decodes pictures in advance and holds on to them, as a precaution against the browser dropping them. A picture that failed is asked for again next time. */
export function keepPictures(sources: readonly string[]): void {
  for (const src of sources) {
    if (kept.has(src)) continue;
    const image = new window.Image();
    kept.set(src, image);
    image.onerror = () => { kept.delete(src); };
    image.src = src;
    void picturesReady([image]);
  }
}
