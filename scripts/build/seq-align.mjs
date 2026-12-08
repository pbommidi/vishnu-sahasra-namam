// Aligns Sastry's numbered sequence (canonical) to the HF Devanagari sequence
// (witness), allowing 1:1, merge (one Sastry name = two HF names) and split
// (two Sastry names = one HF name). Prints every non-1:1 operation.
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';
import { foldLatin, devToIast } from '../../src/lib/translit.js';
import { levenshtein } from '../lib/align.mjs';

export function sequenceAlign(A, B) {
  // A: Sastry roman names, B: HF iast names
  const sim = (a, b) => { const x = foldLatin(a), y = foldLatin(b); const L = Math.max(x.length, y.length) || 1; return 1 - levenshtein(x, y) / L; };
  const n = A.length, m = B.length, INF = 1e9;
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF));
  const P = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  D[0][0] = 0;
  const band = 12;
  for (let i = 0; i <= n; i++) {
    for (let j = Math.max(0, i - band); j <= Math.min(m, i + band); j++) {
      if (D[i][j] >= INF) continue;
      const base = D[i][j];
      const tryOp = (ii, jj, c, op) => { if (ii <= n && jj <= m && base + c < D[ii][jj]) { D[ii][jj] = base + c; P[ii][jj] = { i, j, op }; } };
      if (i < n && j < m) tryOp(i + 1, j + 1, 1 - sim(A[i], B[j]), '1:1');
      if (i < n && j + 1 < m) tryOp(i + 1, j + 2, 0.35 + (1 - sim(A[i], B[j] + B[j + 1])), 'merge');
      if (i + 1 < n && j < m) tryOp(i + 2, j + 1, 0.35 + (1 - sim(A[i] + A[i + 1], B[j])), 'split');
    }
  }
  const ops = []; let i = n, j = m;
  while (i > 0 || j > 0) { const p = P[i][j]; if (!p) throw new Error('no path at ' + i + ',' + j); ops.push({ ...p, i2: i, j2: j }); i = p.i; j = p.j; }
  return ops.reverse().map(o => ({ op: o.op, a: [o.i, o.i2], b: [o.j, o.j2] }));
}

import { pathToFileURL } from "node:url";
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = JSON.parse(fs.readFileSync(ROOT + 'data/build/sastry-entries.json'));
  const H = JSON.parse(fs.readFileSync(ROOT + 'sources/raw/hf-gnumanth-vsn.json'));
  const ops = sequenceAlign(S.map(x => x.nameRoman), H.map(x => devToIast(x.sanskrit)));
  for (const o of ops.filter(o => o.op !== '1:1'))
    console.log(o.op, 'Sastry', S.slice(o.a[0], o.a[1]).map(x => x.n + ' ' + x.nameRoman).join(' + '), ' <->  HF', H.slice(o.b[0], o.b[1]).map(x => x.id + ' ' + x.sanskrit).join(' + '));
  const weak = [];
  for (const o of ops.filter(o => o.op === '1:1')) {
    const a = S[o.a[0]], b = H[o.b[0]];
    const x = foldLatin(a.nameRoman), y = foldLatin(devToIast(b.sanskrit));
    const s = 1 - levenshtein(x, y) / Math.max(x.length, y.length);
    if (s < 0.7) weak.push(`${a.n} ${a.nameRoman} ~ HF${b.id} ${b.iast} (${s.toFixed(2)})`);
  }
  console.log('weak 1:1 pairs:', weak.length); console.log(weak.join('\n'));
}
