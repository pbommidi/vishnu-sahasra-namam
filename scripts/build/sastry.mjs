// Parses R. Ananthakrishna Sastry's 1927 English translation of Śaṅkara's
// Bhāṣya (Ambuda OCR text) into per-name entries:
//   { n, gloss, nameRoman, body, vya, page, xref:[...], sloka }
// "Vya." marks the start of the appended Vyākhyā / Nāmakārikā, which records
// other commentators' readings (per Sastry's preface, mostly Parāśara Bhaṭṭa).
//
// Headings are found by number + "(Name)" pattern; when several candidates
// exist for a number, the one whose romanised name best matches a reference
// list (HF dataset IAST) is preferred. The reference list is used ONLY to pick
// among Sastry's own headings, never to supply text.
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';
import { foldLatin } from '../../src/lib/translit.js';
import { levenshtein } from '../lib/align.mjs';

const raw = fs.readFileSync(ROOT + 'sources/raw/sastry-1927-ambuda-ocr.txt', 'utf8');
const hf = JSON.parse(fs.readFileSync(ROOT + 'sources/raw/hf-gnumanth-vsn.json', 'utf8'));

const startIdx = raw.indexOf('THE THOUSAND NAMES');
const endIdx = raw.indexOf('विश्वं विष्णु', startIdx);
const T = raw.slice(startIdx, endIdx > 0 ? endIdx : undefined);

// Page markers: each scanned page begins a paragraph, usually with
// "<page> VISHNU SAHASRANAMA" or "VISHNU SAHASRANAMA <page>".
const pageAt = [];
{
  // The heading "THE THOUSAND NAMES" falls on p. 23 of the 1927 edition.
  const re = /(?:^|\n\n)(?:(\d{1,3})\s+VISHNU\s+[SB]AHASRANAMA|VISHNU\s+[SB]AHASRANAMA\s+(\d{1,3})(?![.\d])|(\d{1,3})\s(?!\d)|(VISHNU\s+[SB]AHASRANAMA))/g;
  let m, last = 23;
  pageAt.push({ at: 0, page: 23 });
  while ((m = re.exec(T))) {
    const pg = m[4] ? last + 1 : +(m[1] || m[2] || m[3]);
    const ok = (m[3] || m[4]) ? (pg === last + 1 || pg === last + 2) : (pg > last && pg <= last + 3);
    if (ok) { pageAt.push({ at: m.index, page: pg }); last = pg; }
  }
}
const pageOf = pos => { let p = null; for (const x of pageAt) { if (x.at <= pos) p = x.page; else break; } return p; };

const simName = (a, b) => {
  const A = foldLatin(a), B = foldLatin(b);
  const L = Math.max(A.length, B.length) || 1;
  return 1 - levenshtein(A, B) / L;
};

// Similarity to the reference list in a window around n: the reference is
// segmented differently in places, so its index can be off by one or two.
const refSim = (n, name) => {
  let best = 0;
  for (let k = Math.max(1, n - 3); k <= Math.min(1000, n + 3); k++) best = Math.max(best, simName(name, hf[k - 1].iast));
  return best;
};

// Candidate headings: "<n>. <Gloss> (<Name>)." or "<n>. <Name>." (no gloss)
const cands = new Map();
const add = (n, c) => { if (n >= 1 && n <= 1000) (cands.get(n) || cands.set(n, []).get(n)).push(c); };
{
  const re1 = /(?<![\d\-–(,])(\d{1,4})\s*[.,:]\s+([A-Z"'‘(](?:(?!\d{1,4}\.\s)(?:[^()]|\([^()]{0,40}\))){0,160}?)[.,]?\s*\(([A-Z][^()]{1,60}?)\)\.?/g;
  let m;
  while ((m = re1.exec(T))) add(+m[1], { at: m.index, end: m.index + m[0].length, gloss: m[2].trim(), name: m[3].trim().replace(/\.$/, ''), kind: 'gloss' });
  const re2 = /(?<![\d\-–(,])(\d{1,4})\s*[.,:]\s+([A-Z][a-zāīūṛṣśṇṭḍñṅṃḥüäöâîû]+(?:\s[a-z]+)?)\.\s/g;
  while ((m = re2.exec(T))) add(+m[1], { at: m.index, end: m.index + m[0].length, gloss: '', name: m[2].trim(), kind: 'bare' });
  // "<n>. <Name> (<Gloss>)." — name first, English in parentheses
  const re3 = /(?<![\d\-–(,])(\d{1,4})\s*\.\s+([A-Z][a-zāīūṛṣśṇṭḍñṅṃḥüäöâîû]+)\s*\(([A-Za-z][^()]{1,40}?)\)\.?/g;
  while ((m = re3.exec(T))) add(+m[1], { at: m.index, end: m.index + m[0].length, gloss: m[3].trim(), name: m[2].trim(), kind: 'name-first' });
  // Number lost to OCR: "<Gloss> (<Name>)." directly after the previous entry.
}

// Hand-verified overrides (exact anchors into the OCR text).
const OVR = JSON.parse(fs.readFileSync(ROOT + 'data/build/sastry-overrides.json', 'utf8'));
const forced = new Map();
for (const [k, o] of Object.entries(OVR)) {
  if (k.startsWith('_') || !o.anchor) continue;
  const at = T.indexOf(o.anchor);
  if (at < 0) throw new Error('override anchor not found for ' + k + ': ' + o.anchor);
  const endRel = o.headEnd ? T.indexOf(o.headEnd, at) + o.headEnd.length : at + o.anchor.length;
  forced.set(+k, { at, end: endRel, gloss: o.gloss, name: o.name, kind: 'override', sim: 1, note: o.note });
}

// Choose a monotonic chain maximising name similarity to the reference.
const chosen = new Array(1001).fill(null);
let lastAt = 0;
for (let n = 1; n <= 1000; n++) {
  const list = (cands.get(n) || []).filter(c => c.at > lastAt && c.at < lastAt + 60000);
  let best = null;
  for (const c of list) {
    const s = refSim(n, c.name);
    // penalise distance from previous heading (prefer the nearest plausible)
    const score = s - (c.at - lastAt) / 400000 - (/^Vya/.test(c.gloss) ? 0.5 : 0);
    if (!best || score > best.score) best = { ...c, score, sim: s };
  }
  if (forced.has(n)) best = forced.get(n);
  if (best && best.sim >= 0.45) { chosen[n] = best; lastAt = best.at; }
}

// Second pass: for unnumbered headings between two found neighbours, look for
// a "(Name)" whose name matches the reference.
for (let n = 1; n <= 1000; n++) {
  if (chosen[n]) continue;
  let a = 0, b = T.length;
  for (let k = n - 1; k >= 1; k--) if (chosen[k]) { a = chosen[k].end; break; }
  for (let k = n + 1; k <= 1000; k++) if (chosen[k]) { b = chosen[k].at; break; }
  const seg = T.slice(a, b);
  const re = /([A-Z][^().]{0,120}?)\s*\(([A-Z][^()]{1,50}?)\)\.?/g;
  let m, best = null;
  while ((m = re.exec(seg))) {
    const s = refSim(n, m[2]);
    if (!best || s > best.s) best = { s, at: a + m.index, end: a + m.index + m[0].length, gloss: m[1].trim(), name: m[2].trim(), kind: 'unnumbered' };
  }
  if (best && best.s >= 0.75) chosen[n] = { ...best, sim: best.s };
}

// Bodies: text from the end of heading n to the start of the next found heading.
const entries = [];
for (let n = 1; n <= 1000; n++) {
  const c = chosen[n];
  if (!c) { entries.push({ n, found: false }); continue; }
  let nextAt = T.length;
  for (let k = n + 1; k <= 1000; k++) if (chosen[k]) { nextAt = chosen[k].at; break; }
  let body = T.slice(c.end, nextAt);
  // strip running heads / page numbers / verse markers
  const slokas = [...body.matchAll(/\(\s*S'?[lL]o\.?\s*(\d{1,3})\s*\)/g)].map(m => +m[1]);
  const xrefs = [...body.slice(0, 80).matchAll(/\((\d{1,4}(?:\s*(?:,|and)\s*\d{1,4})*)\.?\)/g)]
    .flatMap(m => m[1].split(/,|and/).map(x => +x.trim())).filter(x => x >= 1 && x <= 1000 && x !== n);
  body = body
    .replace(/\n\n\d{0,3}\s*VISHNU\s+[SB]AHASRANAMA\s*\d{0,3}/g, ' ')
    .replace(/VISHNU\s+[SB]AHASRANAMA\s*\d{0,3}/g, ' ')
    .replace(/\(\s*S'?[lL]o\.?\s*\d{1,3}\s*\)/g, ' ')
    .replace(/^\s*(\(\d{1,4}(?:\s*(?:,|and)\s*\d{1,4})*\.?\)\s*)+/, '')
    .replace(/(\w)- (\w)/g, '$1$2')       // rejoin hyphenated line breaks
    .replace(/\s+/g, ' ').trim();
  const vi = body.search(/(?:^|\s)Vya\s*\.\s/);
  const shankara = vi >= 0 ? body.slice(0, vi).trim() : body;
  const vya = vi >= 0 ? body.slice(vi).replace(/^\s*Vya\s*\.\s*/, '').trim() : '';
  entries.push({
    n, found: true, kind: c.kind, matchScore: +c.sim.toFixed(2),
    gloss: c.gloss.replace(/^NAMA\s+/, '').replace(/^SAHASRANAMA\s+/, ''), nameRoman: OVR[n]?.fixName || c.name,
    sastryNote: c.note || null,
    shankara, vya, page: pageOf(c.at), xrefs: [...new Set(xrefs)], slokaMarks: slokas,
  });
}

const found = entries.filter(e => e.found).length;
const weak = entries.filter(e => e.found && e.matchScore < 0.7);
console.log('headings found', found, '/ 1000');
console.log('missing', entries.filter(e => !e.found).map(e => e.n).join(' '));
console.log('weak matches (<0.7):', weak.length);
for (const e of weak.slice(0, 60)) console.log(' ', e.n, '|', e.nameRoman, '| gloss:', e.gloss.slice(0, 50));
fs.mkdirSync(ROOT + 'data/build', { recursive: true });
fs.writeFileSync(ROOT + 'data/build/sastry-entries.json', JSON.stringify(entries, null, 1));
