// Builds data/build/names-core.json: the 1,000 names in Sastry's (Śaṅkara's)
// numbering with Devanagari pausal forms, verse assignment and checks.
//
// Devanagari forms come from the HF witness re-segmented to Sastry's numbering
// (see seq-align.mjs); every form is then checked against the verse text.
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';
import { sequenceAlign } from './seq-align.mjs';
import { alignToVerses, core } from './align-names.mjs';
import { skel } from '../lib/align.mjs';
import { devToIast } from '../../src/lib/translit.js';

const S = JSON.parse(fs.readFileSync(ROOT + 'data/build/sastry-entries.json'));
const H = JSON.parse(fs.readFileSync(ROOT + 'sources/raw/hf-gnumanth-vsn.json'));
const st = JSON.parse(fs.readFileSync(ROOT + 'data/stotram.json'));
const VC = JSON.parse(fs.readFileSync(ROOT + 'data/build/verse-counts.json'));
const verses = st.sections.find(s => s.id === 'stotram').verses.filter(v => v.kind === 'nama');

// Splits that Sastry makes where the witness has one name. Devanagari for the
// parts is written out by hand from the verse text.
const SPLITS = {
  'निधिरव्ययः': ['निधिः', 'अव्ययः'],
};

const ops = sequenceAlign(S.map(x => x.nameRoman), H.map(x => devToIast(x.sanskrit)));
const names = [];
for (const o of ops) {
  const s = S.slice(o.a[0], o.a[1]), h = H.slice(o.b[0], o.b[1]);
  if (o.op === '1:1') names.push({ n: s[0].n, dev: h[0].sanskrit.trim(), witness: { hf: h[0].id, op: '1:1' } });
  else if (o.op === 'merge') names.push({ n: s[0].n, dev: h.map(x => x.sanskrit.trim()).join(' '), witness: { hf: h.map(x => x.id), op: 'merge' } });
  else if (o.op === 'split') {
    const parts = SPLITS[h[0].sanskrit.trim()];
    if (!parts) throw new Error('no split table entry for ' + h[0].sanskrit);
    s.forEach((x, k) => names.push({ n: x.n, dev: parts[k], witness: { hf: h[0].id, op: 'split' } }));
  }
}
if (names.length !== 1000) throw new Error('expected 1000 names, got ' + names.length);
names.forEach((x, i) => { if (x.n !== i + 1) throw new Error('numbering gap at ' + (i + 1)); });

// Normalise spacing/hyphen conventions in the witness (it writes some
// compounds with hyphens or spaces) — keep multi-word names (genitive phrases)
// as words separated by a single space.
for (const x of names) x.dev = x.dev.replace(/[-‐]/g, '').replace(/\s+/g, ' ').trim();

// Corrections to the witness's Devanagari, each justified by the verse text
// and at least one further witness (BORI CE 13.135 and/or Sastry 1927).
const CORRECTIONS = {
  262: { dev: 'वर्धमानः', why: 'Witness typo वर्तमानः; verse, CE 13.135.41c and Sastry (Vardhamanah) read वर्धमानः.' },
  449: { dev: 'सत्रम्', why: 'Witness सत्त्रम्; verse, CE 13.135.61a and Sastry read सत्रम्.' },
  616: { dev: 'स्वङ्गः', why: 'Witness स्वाङ्गः; verse, CE 13.135.79a and Sastry (Svangah) read स्वङ्गः.' },
  642: { dev: 'कालनेमिनिहा', why: 'Witness typo कालनेमीनिहा; verse and CE 13.135.82a read कालनेमिनिहा.' },
  649: { dev: 'केशिहा', why: 'Witness typo केशीहा; verse and CE 13.135.82c read केशिहा.' },
  831: { dev: 'अनघः', why: 'Witness has 831/832 in reverse order; verse (अमूर्तिरनघोऽचिन्त्यो), CE 13.135.102c and Sastry (831 Anaghah, 832 Achintyah) agree.' },
  832: { dev: 'अचिन्त्यः', why: 'Witness has 831/832 in reverse order; verse (अमूर्तिरनघोऽचिन्त्यो), CE 13.135.102c and Sastry (831 Anaghah, 832 Achintyah) agree.' },
  212: { dev: 'सत्यः', why: 'Witness सत्यम्; verse (सत्यः सत्यपराक्रमः), CE 13.135.36a and Sastry (Satyah) read सत्यः.' },
  668: { dev: 'ब्रह्मी', why: 'Witness ब्राह्मी; verse (ब्राह्मणो ब्रह्मी), CE 13.135.84 and Sastry (Brahmi) read ब्रह्मी.' },
  682: { dev: 'स्तुतिः', why: 'Witness स्तुतः; verse (स्तोत्रं स्तुतिः स्तोता), CE and Sastry (682. The act of praising, Stutih) read स्तुतिः.' },
  755: { dev: 'सत्यमेधाः', why: 'Witness सत्यमेधः; verse and CE read सत्यमेधा (as-stem, nom. सत्यमेधाः).' },
  828: { dev: 'सप्तैधाः', why: 'Witness typo सप्तधैधाः; verse, CE 13.135.102a and Sastry (Saptaidhāh) read सप्तैधाः.' },
};
// Readings where the recited (vulgate) verse text differs from CE + Sastry.
// The name follows CE + Sastry; the verse keeps the recited reading.
const VARIANTS = {
  512: { recited: 'सात्त्वतांपतिः', ce: 'सात्वतां पतिः', note: 'CE 13.135.67c and Sastry (Satvatāmpatih) read sātvatāṃ patiḥ; the recited text has sāttvatāṃpatiḥ.' },
  120: { recited: 'शाश्वतस्थाणुः', ce: 'शाश्वतः स्थाणुः', note: 'CE 13.135.26c and Sastry (Sasvatassthanuh) read two words śāśvataḥ sthāṇuḥ (one name); the vulgate compounds them.' },
  427: { recited: 'स्थावरस्थाणुः', ce: 'स्थावरः स्थाणुः', note: 'CE 13.135.59a and Sastry (Sthavarassthānuh) read two words sthāvaraḥ sthāṇuḥ (one name); the recited text compounds them.' },
  936: { recited: 'चतुरश्रः', ce: 'चतुरस्रः', note: 'CE 13.135.113c and Sastry (Chaturasrah) read caturasraḥ; the recited text has caturaśraḥ.' },
};
// Names that occur in the verse only in a sandhi-altered shape the simple
// matcher cannot see (e.g. श → छ after a stop, ī + vowel → y). Each was
// checked by eye against the verse.
const SANDHI_VERIFIED = new Set([251, 479, 581, 600, 729, 821, 909]);
for (const [n, c] of Object.entries(CORRECTIONS)) { const x = names[+n - 1]; x.witnessDev = x.dev; x.dev = c.dev; x.correction = c.why; }
for (const [n, v] of Object.entries(VARIANTS)) { const x = names[+n - 1]; if (x.dev !== v.ce) x.witnessDev = x.dev; x.variant = v; x.dev = v.ce; }

// Verse assignment
const { result } = alignToVerses(names.map(x => x.dev), verses.map(v => v.dev));
for (const r of result) names[r.i].verse = r.verse;

// Check 1: per-verse cumulative counts vs Sastry's printed counts
const ends = []; { let c = 0; for (let v = 1; v <= 107; v++) { c += names.filter(x => x.verse === v).length; ends.push(c); } }
// Sastry's printed running counts (raw OCR values, in printed order) must each
// appear among our verse-end counts. The OCR's verse labels drift in places,
// so we compare the sequences, not label-by-label.
const printed = VC.map(x => x.raw).filter(Number.isFinite);
const endSet = new Set(ends);
const matched = printed.filter(c => endSet.has(c));
const unmatched = printed.filter(c => !endSet.has(c));
const countCheck = { printedCounts: printed.length, matched: matched.length, unmatched, ourEnds: ends };
console.log(`Sastry printed verse-end counts found among ours: ${matched.length}/${printed.length}; unmatched (OCR-damaged): ${unmatched.join(', ')}`);

// Check 2: each name's skeleton (minus final) occurs in its verse, in order
let notFound = [];
for (let v = 1; v <= 107; v++) {
  const V = skel(verses[v - 1].dev); let pos = 0;
  for (const x of names.filter(y => y.verse === v)) {
    const words = x.dev.split(' ');
    let ok = true;
    for (const w of words) {
      const c = core(w).replace(/^[ािीुूृेैोौ]/, ''); // initial vowel may merge by sandhi
      const at = V.indexOf(c, pos);
      if (at < 0) { ok = false; break; }
      pos = at + c.length;
    }
    x.inVerse = ok || SANDHI_VERIFIED.has(x.n) || !!x.variant;
    if (!x.inVerse) notFound.push(`${x.n} ${x.dev} (v${v})`);
  }
}
console.log('names not found verbatim in their verse:', notFound.length); console.log(notFound.join('\n'));

fs.writeFileSync(ROOT + 'data/build/names-core.json', JSON.stringify({ names, countCheck }, null, 1));
