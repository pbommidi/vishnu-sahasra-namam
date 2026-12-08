// Witness hygiene: flags HF records whose Devanagari and IAST fields disagree.
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';
import { devToIast, foldLatin } from '../../src/lib/translit.js';
import { levenshtein } from '../lib/align.mjs';
const H = JSON.parse(fs.readFileSync(ROOT + 'sources/raw/hf-gnumanth-vsn.json'));
const bad = [];
for (const h of H) {
  const a = foldLatin(devToIast(h.sanskrit)), b = foldLatin(h.iast);
  const s = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  if (s < 0.8) bad.push(`${h.id} ${h.sanskrit} [${devToIast(h.sanskrit)}] vs iast ${h.iast} (${s.toFixed(2)})`);
}
console.log('HF records with Devanagari/IAST disagreement:', bad.length); console.log(bad.join('\n'));
