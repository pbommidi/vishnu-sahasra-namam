// Extracts Śaṅkara's segmentation at verse level: Sastry (1927) prints the
// running name-count after each name-verse of his Devanagari text, e.g.
//   "... भूतात्मा भूतभावनः (9) ॥ १४ ॥"
// The OCR garbles some of these (862 for 362, 888 for 383 ...). We repair a
// count only when it is impossible (non-monotonic) and its neighbours fix it,
// and we report every repair.
// Output: data/build/verse-counts.json  [{verse:1..107, mbhVerse:14..120, end:N, raw, repaired}]
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';

const s = fs.readFileSync(ROOT + 'sources/raw/sastry-1927-ambuda-ocr.txt', 'utf8');
const start = s.indexOf('विश्वं विष्णु');
const text = s.slice(start);
const DIG = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9 };
const toNum = t => +[...t.replace(/\s/g, '')].map(c => DIG[c] ?? c).join('');

// count in parentheses, then the verse number between double dandas
const re = /\(\s*([0-9 ]{1,6})\s*\)\s*॥\s*([०-९0-9]{1,3})\s*॥/g;
const raw = [];
let m;
while ((m = re.exec(text))) raw.push({ count: toNum(m[1]), verseRaw: toNum(m[2]), at: m.index });

// Sastry numbers verses as in the Mahābhārata chapter: 14 … 120.
// OCR sometimes reads ५ as १ etc., so we place by sequence, not by label.
// Place each marker by its printed verse label when that label is plausible
// (within a few verses of where we are); otherwise assume the next verse.
const placed = new Map();
let expectVerse = 14;
for (const r of raw) {
  if (expectVerse > 120) break;
  let v = expectVerse;
  if (r.verseRaw >= expectVerse && r.verseRaw <= expectVerse + 4) v = r.verseRaw;
  // count plausibility: about 9.3 names a verse
  placed.set(v, { verse: v - 13, mbhVerse: v, raw: r.count, verseLabel: r.verseRaw });
  expectVerse = v + 1;
}
const out = [];
for (let v = 14; v <= 120; v++) out.push(placed.get(v) || { verse: v - 13, mbhVerse: v, raw: NaN, verseLabel: null, missing: true });
// Repair: a count must lie strictly between its neighbours; with ~9.3 names a
// verse, anything outside [prev+4, next-4] is an OCR error.
const repairs = [];
for (let i = 0; i < out.length; i++) {
  let prev = 0;
  for (let j = i - 1; j >= 0; j--) if (Number.isFinite(out[j].end)) { prev = out[j].end; break; }
  const next = i + 1 < out.length ? out[i + 1].raw : 1001;
  let v = out[i].raw;
  if (Number.isNaN(v)) { out[i].end = NaN; continue; }
  if (!(v > prev + 3 && (Number.isNaN(next) || v < next - 3) && v - prev <= 16)) {
    // try common digit confusions: 8<->3, 1<->5, 6<->5, 9<->0 in each place
    const swaps = { '8': ['3', '6'], '3': ['8'], '1': ['5', '7'], '5': ['1', '6'], '6': ['5', '8'], '9': ['0'], '0': ['9'], '7': ['1'] };
    const str = String(v); let fixed = null;
    for (let k = 0; k < str.length && !fixed; k++) {
      for (const rep of swaps[str[k]] || []) {
        const cand = +(str.slice(0, k) + rep + str.slice(k + 1));
        if (cand > prev + 3 && cand < next - 3 && cand - prev <= 16) { fixed = cand; break; }
      }
    }
    repairs.push({ verse: out[i].verse, raw: v, fixed });
    v = fixed ?? NaN;
  }
  out[i].end = v;
  out[i].repaired = v !== out[i].raw;
}
// last verse must end at 1000
if (out.length === 107 && out[106].end !== 1000) repairs.push({ verse: 107, raw: out[106].end, note: 'expected 1000' });

console.log('verse count markers found:', raw.length, 'placed:', out.length);
console.log('repairs:', JSON.stringify(repairs));
const missing = out.filter(o => Number.isNaN(o.end));
console.log('unrepaired:', missing.map(o => o.verse));
fs.mkdirSync(ROOT + 'data/build', { recursive: true });
fs.writeFileSync(ROOT + 'data/build/verse-counts.json', JSON.stringify(out, null, 1));
