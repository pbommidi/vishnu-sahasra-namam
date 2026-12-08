// Client-side search over the 1,000 names.
// Searchable: number, IAST / simple English spelling (diacritic-insensitive:
// "Vishnu", "Viṣṇu", "vishnuh" all match), Devanagari, Telugu script, English
// meaning, Telugu meaning, and śloka number ("s12", "śloka 12", "శ్లోకం 12").
import { foldLatin, foldIndic } from './lib/translit.js';

export function buildIndex(namas) {
  for (const x of namas) {
    x._latin = [x.iast, x.simple, x.namavali.iast, x.sastry.heading].map(foldLatin).join('\n');
    x._en = (x.meaning.en || '').toLowerCase();
    x._indic = [x.dev, x.te, x.namavali.dev, x.namavali.te].map(foldIndic).join('\n');
    x._teMean = foldIndic(x.meaning.te || '');
  }
}

export function parseQuery(raw) {
  const q = (raw || '').trim();
  if (!q) return { kind: 'all' };
  let m;
  if ((m = /^(?:s|sl|śl|shloka|śloka|sloka|श्लोक|శ్లోకం?)\s*[:.]?\s*(\d{1,3})$/i.exec(q))) return { kind: 'shloka', n: +m[1] };
  if (/^\d{1,4}$/.test(q)) return { kind: 'number', n: +q };
  return { kind: 'text', q };
}

export function search(namas, raw) {
  const p = parseQuery(raw);
  if (p.kind === 'all') return namas;
  if (p.kind === 'shloka') return namas.filter(x => x.shloka === p.n);
  if (p.kind === 'number') return namas.filter(x => x.n === p.n || String(x.n).startsWith(String(p.n)) && String(p.n).length >= 2);
  const q = p.q;
  const latin = foldLatin(q), indic = foldIndic(q), lower = q.toLowerCase();
  const hasIndic = /[ऀ-ॿఀ-౿]/.test(q);
  return namas.filter(x => {
    if (hasIndic) return x._indic.includes(indic) || x._teMean.includes(indic);
    if (latin.length && x._latin.includes(latin)) return true;
    return lower.length >= 3 && x._en.includes(lower);
  });
}
