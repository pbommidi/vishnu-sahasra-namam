// Derives nāmāvalī forms for all 1,000 names and compares them with three
// independent witnesses: HF dataset (MIT), Sanskrit Wikisource nāmāvalī
// (CC BY-SA), and sanskritdocuments vishnaam (local cross-check only).
// Output: data/build/namavali.json with per-name form, rule, and witness votes.
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';
import { namavali } from '../lib/namavali.mjs';
import { skel } from '../lib/align.mjs';

const { names } = JSON.parse(fs.readFileSync(ROOT + 'data/build/names-core.json'));
const H = JSON.parse(fs.readFileSync(ROOT + 'sources/raw/hf-gnumanth-vsn.json'));
const wsRaw = fs.readFileSync(ROOT + 'sources/raw/wikisource-namavali.wiki', 'utf8');
const WS = wsRaw.split('\n').filter(l => /^#\s*ॐ/.test(l)).map(l => l.replace(/^#\s*/, '').replace(/\/[^/]*\//g, '').trim());
let SD = [];
try {
  const sdRaw = fs.readFileSync(ROOT + 'sources/external-crosscheck/vishnaam.html', 'utf8');
  SD = sdRaw.replace(/<[^>]*>/g, '\n').split('\n').map(l => l.trim()).filter(l => /^[०-९]+\s+ॐ/.test(l))
    .map(l => l.replace(/^[०-९]+\s+/, '').replace(/।.*$/, '').trim());
} catch { /* handled below */ }
if (!SD.length) {
  // Without the second witness the attestation statuses would be understated;
  // keep the committed result instead of overwriting it.
  console.warn('sanskritdocuments witness not present (git-ignored): keeping existing data/build/namavali.json');
  process.exit(0);
}
const HFN = H.map(h => h.namavali);

const norm = f => skel((f || '').replace(/ॐ|नमः|नमो/g, ''));
function vote(list, around, ours) {
  if (!list.length) return null;
  const target = norm(ours);
  let best = null;
  for (let k = Math.max(0, around - 6); k <= Math.min(list.length - 1, around + 6); k++) {
    const t = norm(list[k]);
    const same = t === target;
    if (same) return { agree: true, form: list[k], idx: k + 1 };
    // remember the witness entry that shares the longest prefix (the same name)
    let p = 0; while (p < t.length && p < target.length && t[p] === target[p]) p++;
    if (!best || p > best.p) best = { p, form: list[k], idx: k + 1 };
  }
  return { agree: false, form: best?.form, idx: best?.idx };
}

// The HF nāmāvalī field is not used as a witness: it appends -āya to every
// stem (मनुाय, भोक्तााय), i.e. it is machine-generated, not an edition.
// Attestation is therefore counted over the two human-prepared lists.
const { WORD_SPLIT } = await import('../lib/namavali.mjs');
const TRADITIONAL_LAST_WORD_ONLY = { 454: 'ॐ ज्ञानमुत्तमाय नमः', 732: 'ॐ पदमनुत्तमाय नमः' };
const out = [];
const stats = { derived: 0, attestedBoth: 0, attestedOne: 0, unattested: 0 };
for (const x of names) {
  const { form, rule } = namavali(x.dev);
  const hfIdx = Array.isArray(x.witness.hf) ? x.witness.hf[0] - 1 : x.witness.hf - 1;
  const w = { wikisource: vote(WS, hfIdx, form), sanskritdocuments: vote(SD, hfIdx, form) };
  const voters = Object.values(w).filter(Boolean);
  const agreeN = voters.filter(v => v.agree).length;
  let status = agreeN === 2 ? 'attested-both' : agreeN === 1 ? 'attested-one' : 'grammar-only';
  stats.derived++;
  stats[agreeN === 2 ? 'attestedBoth' : agreeN === 1 ? 'attestedOne' : 'unattested']++;
  const rec = { n: x.n, dev: x.dev, namavali: form, rule, status, witnesses: w };
  if (TRADITIONAL_LAST_WORD_ONLY[x.n]) rec.traditionalReading = TRADITIONAL_LAST_WORD_ONLY[x.n];
  out.push(rec);
}
console.log(stats);
for (const o of out.filter(o => o.status === 'grammar-only'))
  console.log(o.n, o.dev, '→', o.namavali, '[' + o.rule + '] | WS:', o.witnesses.wikisource?.form, '| SD:', o.witnesses.sanskritdocuments?.form);
fs.writeFileSync(ROOT + 'data/build/namavali.json', JSON.stringify(out, null, 1));
