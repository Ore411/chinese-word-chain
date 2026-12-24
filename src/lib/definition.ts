// Presentation only. Keep CC-CEDICT and saved records intact, including their classifiers.
const hanzi = /\p{Script=Han}/u;
const reference = /^(?:(?:old |erhua |erroneous |Taiwan )?variant of|see(?: also)?|same as|also written|also called|cf\.?|abbr\. (?:for|of|to)|short form of)\s+(.+)$/i;

// Semicolons within examples and usage notes belong to the same sense.
function splitSenses(text: string): string[] {
  const senses: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if ('([（'.includes(text[i])) depth++;
    if (')]）'.includes(text[i])) depth = Math.max(0, depth - 1);
    if (!depth && ';；'.includes(text[i])) {
      senses.push(text.slice(start, i));
      start = i + 1;
    }
  }
  return [...senses, text.slice(start)];
}

function clean(text: string): string {
  // Simplify paired spellings, including names and truncated entries in the local export.
  return text
    .replace(/([\p{Script=Han}\d\p{Script=Greek}∼…，·]+)\|\s*([\p{Script=Han}\d\p{Script=Greek}∼…，·]+)/gu,
      (_, traditional, simplified) => simplified === '…' ? traditional + '…' : simplified)
    // Only numbered readings immediately after Hanzi, never general bracketed text.
    .replace(/([\p{Script=Han}…])\|?\s*\[(?:[a-zü: '·,0-5-]*[a-zü][0-5][a-zü: '·,0-5-]*\]|[a-zü\p{Script=Greek}: '·,0-5-]*…$)/giu, '$1')
    .replace(/\(\s*\)/g, ' ')
    .replace(/,\s*(?:see(?: also)?|abbr\. (?:for|of|to)|also written|variant of)\s+[\p{Script=Han}·…]+\s*$/iu, '')
    .replace(/\s+/g, ' ').replace(/\s+([,，.)])/g, '$1')
    .replace(/^[\s,，;/|]+|[\s,，;/|]+$/g, '');
}

export function definitionSenses(raw: string): string[] {
  const senses = new Set<string>();
  let fallback = '';
  const text = raw.trim()
    .replace(/^\/(.*)\/$/, (_, body: string) => body.replaceAll('/', ';'))
    .replace(/[(（]\s*CL\s*[:：][^()（）]*(?:[)）]|$)/gi, ' ')
    .replace(/\(([^()]*)\)/g, (note, body: string) =>
      reference.test(body.trim()) && hanzi.test(body) ? ' ' : note)
    .replace(/\b(?:also |Taiwan |Beijing |coll\. |colloquial |old |former )pr\.\s*(?:\[[^\]]*(?:\]|$)|…$)/gi, ' ');

  for (const part of splitSenses(text)) {
    const sense = clean(part
      .replace(/\bCL\s*[:：].*$/i, '')
      .replace(/\s*[,，]?\s*\((?:see(?: also)?|abbr\. for|variant of)\s+[^)]*…$/i, '')
    );
    if (/^(?:or )?\[[a-zü: '0-5-]+[a-zü][1-5]\](?: etc)?$/i.test(sense)) continue;
    if (!sense || sense === '…') continue;
    // Only treat a dictionary pointer as metadata when it actually names a Chinese form.
    const ref = reference.exec(sense);
    if (ref && hanzi.test(ref[1])) {
      const target = ref[1].match(/^([\p{Script=Han}·]+)\s*[,，]\s*(.+)$/u);
      // e.g. "abbr. for 上海汽車工業集團|上海汽车工业集团, Shanghai Automotive Industry Corp."
      if (target && /^[a-z]/i.test(target[2])) senses.add(target[2]);
      else fallback ||= 'Related word · ' + ref[1];
      continue;
    }
    senses.add(sense);
  }
  if (!senses.size && raw.trim()) return [fallback || 'Translation unavailable'];
  return [...senses];
}

export function formatDefinition(raw: string, limit = Infinity): string {
  return definitionSenses(raw).slice(0, limit).join('; ');
}
