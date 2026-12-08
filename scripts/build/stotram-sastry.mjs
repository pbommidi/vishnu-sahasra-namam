// Extracts Sastry's translation (with Śaṅkara's comments) of the Pūrva Bhāga
// (MBh 13.135.1–13) and the Phalaśruti (13.135.121–142), keyed by CE verse.
// Output: data/commentary/stotram-sastry.json  { "13.135.1": "text", ... }
import fs from 'node:fs';
import { ROOT } from '../lib/paths.mjs';

const s = fs.readFileSync(ROOT + 'sources/raw/sastry-1927-ambuda-ocr.txt', 'utf8');
const clean = t => t.replace(/\n\n\d{0,3}\s*VISHNU\s+[SB]AHAS[RH]ANAMA\s*\d{0,3}/g, ' ')
  .replace(/VISHNU\s+[SB]AHAS[RH]ANAMA\s*\d{0,3}/g, ' ').replace(/(\w)- (\w)/g, '$1$2').replace(/\s+/g, ' ').trim();

function passages(text, from, to) {
  const out = {};
  let pos = 0;
  for (let n = from; n <= to; n++) {
    const re = new RegExp('(?:^|[\\s.:"”])' + n + '\\.\\s+(?=[A-Z"“])', 'g');
    re.lastIndex = pos;
    const m = re.exec(text);
    if (!m) continue;
    const start = m.index + m[0].length;
    let end = text.length;
    for (let k = n + 1; k <= to + 1; k++) {
      const r2 = new RegExp('(?:^|[\\s.:"”])' + k + '\\.\\s+(?=[A-Z"“])', 'g');
      r2.lastIndex = start;
      const m2 = r2.exec(text);
      if (m2) { end = m2.index; break; }
    }
    out[n] = clean(text.slice(start, end));
    pos = start;
  }
  return out;
}

const a = s.indexOf('Sri Vaisampayana said');
const b = s.indexOf('THE THOUSAND NAMES');
const purva = passages(s.slice(a, b), 1, 13);
const c = s.indexOf('PHALA SRUTI');
const d = s.indexOf('विश्वं विष्णु', c) > 0 ? s.indexOf('॥', c) : s.length;
const phala = passages(s.slice(c, d > c ? d : undefined), 121, 142);

const out = {};
for (const [n, t] of Object.entries({ ...purva, ...phala })) out['13.135.' + n] = t;
// The last Phalaśruti passage runs into the closing matter; cut at the end-marker.
for (const k of Object.keys(out)) out[k] = out[k].replace(/\s*(Thus ends|THE END|Here ends).*$/s, '').trim();
const missing = [...Array(13).keys()].map(i => i + 1).concat([...Array(22).keys()].map(i => i + 121)).filter(n => !out['13.135.' + n]);
console.log('Sastry stotram passages:', Object.keys(out).length, 'missing:', missing.join(' ') || 'none');
fs.writeFileSync(ROOT + 'data/commentary/stotram-sastry.json', JSON.stringify(out));
