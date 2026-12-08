// Helpers for comparing Devanagari text across editions that differ in
// spacing, sandhi spelling (anusvāra vs class nasal), punctuation and OCR noise.

// Reduce Devanagari to a comparison skeleton: drop spaces, punctuation, digits,
// avagraha, ZW(N)J; write every nasal before a consonant as anusvāra; drop
// virama and visarga; map independent vowels to their dependent signs so that
// vowel sandhi across word boundaries compares cleanly.
const INDEP = { 'अ': '', 'आ': 'ा', 'इ': 'ि', 'ई': 'ी', 'उ': 'ु', 'ऊ': 'ू', 'ऋ': 'ृ', 'ए': 'े', 'ऐ': 'ै', 'ओ': 'ो', 'औ': 'ौ' };

export function skel(s) {
  return (s || '')
    .replace(/[ङञणनम]्(?=[क-ह])/g, 'ं')
    .replace(/[\s‌‍।॥|ऽ'’\-–—,.;:!?()\[\]{}0-9०-९]/g, '')
    .replace(/[्ः]/g, '')
    .replace(/ॐ/g, '')
    .replace(/[अआइईउऊऋएऐओऔ]/g, c => INDEP[c]);
}

export function levenshtein(a, b) {
  a = [...a]; b = [...b];
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function similarity(a, b) {
  const A = skel(a), B = skel(b);
  const L = Math.max([...A].length, [...B].length);
  return L ? 1 - levenshtein(A, B) / L : 1;
}
