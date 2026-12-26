// Stable at the spelling level. Never merge homographs by converting script or stripping punctuation.
export function lexicalId(simplified: string): string {
  if (!simplified) throw new Error('Missing lexicon key');
  return 'mm:' + simplified;
}

export function linkSaved<T extends {hanzi: string}>(saved: T, ids: ReadonlySet<string>) {
  const id = saved.hanzi ? lexicalId(saved.hanzi) : null;
  return { ...saved, lexiconId: id && ids.has(id) ? id : null };
}
