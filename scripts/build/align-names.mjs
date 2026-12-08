// Aligns a sequence of Devanagari names (pausal forms) to the 107 name-verses.
// For each verse, finds how many of the next names tile the verse text best,
// comparing sandhi-insensitive skeletons. Returns per-name verse numbers.
import { skel, levenshtein } from '../lib/align.mjs';

// Pausal-form names lose their final sound under sandhi in running text;
// compare on the name minus its last letter group.
export function core(name) {
  const k = [...skel(name)];
  return (k.length > 3 ? k.slice(0, -1) : k).join('');
}

export function alignToVerses(names, verses) {
  const result = []; // {i, verse}
  let p = 0;
  for (let vi = 0; vi < verses.length; vi++) {
    const V = skel(verses[vi]);
    let best = null;
    const isLast = vi === verses.length - 1;
    for (let k = 3; k <= 16 && p + k <= names.length; k++) {
      const cat = names.slice(p, p + k).map(core).join('');
      // compare the concatenation against the verse; lengths differ by the
      // dropped finals, so score on edit distance normalised by verse length
      const d = levenshtein(cat, V) / V.length;
      if (!best || d < best.d) best = { k, d };
    }
    if (isLast) best = { k: names.length - p, d: levenshtein(names.slice(p).map(core).join(''), V) / V.length };
    for (let j = 0; j < best.k; j++) result.push({ i: p + j, verse: vi + 1, score: +(1 - best.d).toFixed(3) });
    p += best.k;
  }
  return { result, consumed: p };
}
